// Access checks: drift report (report only). Compares the live dump's
// policies, grants and realtime publication with what this repo's
// migrations 0001–0005 define, for the tables the doctor website relies on.
// Reads files only; writes docs/access-drift.md.
//
// Policies are matched by table + name. Their expressions are compared after
// normalising pg_dump's formatting (case, spaces, parentheses, quotes,
// `AS uid`-style aliases and casts); an expression that still differs is
// listed with both versions, to check by eye. Grants are compared only for
// the tables the migrations create (doctors, doctor_notes); the patient
// app's tables keep Supabase's default grants, which the migrations don't
// touch.
//
// Effective privileges: a Supabase project grants every new `public` table
// to anon, authenticated and service_role by default, and pg_dump does not
// revoke that. So the migrations and the local fixture are simulated from
// those defaults, while the dump (an exact ACL) stands for production. A
// fixture that keeps table-wide grants production doesn't have is a
// difference (found 7 Dec 2026: local doctor_notes had table-wide UPDATE).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { fixtureGrantsSql, ROLES } from './fixtureGrants.mjs';
import { LIVE_PUBLICATION, LIVE_PUBLICATION_SOURCE } from './livePublication.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const TABLES = ['doctor_notes', 'doctors', 'wounds', 'appointments', 'users', 'objects'];
const GRANT_TABLES = ['doctors', 'doctor_notes'];
// Listed for information only (the migrations don't change their grants).
const INFO_TABLES = ['users', 'wounds', 'appointments', 'objects'];

const publicSql = readFileSync(path.join(root, 'tests/access/base_schema.sql'), 'utf8');
const live =
  publicSql + '\n' + readFileSync(path.join(root, 'tests/access/storage_policies.sql'), 'utf8');
const migDir = path.join(root, 'supabase/migrations');
const repo = readdirSync(migDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(path.join(migDir, f), 'utf8'))
  .join('\n');

const stripComments = (sql) => sql.replace(/--[^\n]*/g, '');
const unquote = (s) => s.replace(/"/g, '');
const tableOf = (qualified) => unquote(qualified).split('.').pop().toLowerCase();

/** Expressions compared loosely: pg_dump adds parens, aliases and casts. */
const norm = (expr) =>
  (expr ?? '')
    .toLowerCase()
    .replace(/"/g, '')
    // Postgres stores `x in (a, b)` as `x = ANY (ARRAY[a, b])`.
    .replace(/=\s*any\s*\(\s*array\s*\[([^\]]*)\]\s*\)/g, ' in ($1)')
    .replace(/\s+as\s+[a-z_]+/g, '')
    .replace(/::[a-z_ ]+(\[\])?/g, '')
    .replace(/\bpublic\./g, '')
    .replace(/[()\s]/g, '');

/** Balanced-paren body after a keyword (USING / WITH CHECK). */
function clause(stmt, keyword) {
  const m = new RegExp(`\\b${keyword}\\s*\\(`, 'i').exec(stmt);
  if (!m) return null;
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < stmt.length; i++) {
    if (stmt[i] === '(') depth++;
    else if (stmt[i] === ')' && --depth === 0) return stmt.slice(m.index + m[0].length, i);
  }
  return null;
}

function policies(sql) {
  const out = new Map();
  for (const raw of stripComments(sql).split(';')) {
    const s = raw.trim();
    const m = /^create\s+policy\s+"([^"]+)"\s+on\s+([\w."]+)(.*)$/is.exec(s);
    if (!m) continue;
    const table = tableOf(m[2]);
    if (!TABLES.includes(table)) continue;
    const rest = m[3];
    out.set(`${table} · ${m[1]}`, {
      command: (
        /\bfor\s+(all|select|insert|update|delete)\b/i.exec(rest)?.[1] ?? 'all'
      ).toLowerCase(),
      roles: (/\bto\s+([\w", ]+?)(?=\s+using|\s+with|$)/is.exec(rest)?.[1] ?? 'public')
        .toLowerCase()
        .replace(/["\s]/g, ''),
      using: clause(rest, 'using'),
      check: clause(rest, 'with\\s+check'),
    });
  }
  return out;
}

const ALL_PRIVS = [
  'select',
  'insert',
  'update',
  'delete',
  'truncate',
  'references',
  'trigger',
  'maintain',
];

/**
 * Effective (table, privilege, column|*, role) set from the statements in order.
 * tables: the tables to track (null = all). defaults: start each CREATE TABLE
 * with Supabase's default grants (ALL to anon, authenticated, service_role).
 */
function grants(sql, { tables = GRANT_TABLES, defaults = false } = {}) {
  const set = new Set();
  const created = new Set();
  const tracked = (t) => !tables || tables.includes(t);
  const apply = (verb, table, privList, roles) => {
    const privs = [];
    for (const part of privList.match(/\w+(?:\s*\([^)]*\))?/g) ?? []) {
      const [, priv, cols] = /^(\w+)\s*(?:\(([^)]*)\))?/.exec(part);
      const p = priv.toLowerCase();
      if (p === 'all') for (const q of ALL_PRIVS) privs.push([q, '*']);
      else if (cols)
        for (const c of cols.split(',')) privs.push([p, unquote(c.trim()).toLowerCase()]);
      else privs.push([p, '*']);
    }
    for (const role of roles)
      for (const [p, c] of privs) {
        const key = `${table} · ${p} · ${c} · ${role}`;
        if (verb === 'grant') set.add(key);
        // A table-level REVOKE also takes away that privilege's column grants.
        else if (c === '*') {
          for (const k of [...set])
            if (k.startsWith(`${table} · ${p} · `) && k.endsWith(` · ${role}`)) set.delete(k);
        } else set.delete(key);
      }
  };
  for (const raw of stripComments(sql).split(';')) {
    const s = raw.trim().replace(/\s+/g, ' ');
    const create = /^create table (?:if not exists )?([\w."]+)/i.exec(s);
    if (create) {
      const table = tableOf(create[1]);
      if (!/^"?public"?\./i.test(create[1]) || !tracked(table)) continue;
      created.add(table);
      if (defaults) apply('grant', table, 'all', ROLES);
      continue;
    }
    const roleList = (r) =>
      r
        .toLowerCase()
        .replace(/"/g, '')
        .split(',')
        .map((x) => x.trim());
    const every =
      /^(grant|revoke) (.+?) on all tables in schema "?public"? (?:to|from) (.+)$/i.exec(s);
    if (every) {
      for (const table of created)
        apply(every[1].toLowerCase(), table, every[2], roleList(every[3]));
      continue;
    }
    const m = /^(grant|revoke) (.+?) on (?:table )?([\w."]+) (?:to|from) (.+)$/i.exec(s);
    if (!m) continue;
    const table = tableOf(m[3]);
    if (!tracked(table)) continue;
    apply(m[1].toLowerCase(), table, m[2], roleList(m[4]));
  }
  // Only the website's roles; postgres/service_role grants are Supabase's own.
  return new Set([...set].filter((k) => /· (anon|authenticated)$/.test(k)));
}

function publication(sql) {
  const out = new Set();
  for (const m of stripComments(sql).matchAll(
    /alter publication\s+"?supabase_realtime"?\s+add table\s+(?:only\s+)?([^;]+)/gi,
  ))
    for (const t of m[1].split(',')) out.add(tableOf(t.trim()));
  // 0004 adds tables in a loop: `add table public.%I`, t over a literal array.
  const loop = /foreach\s+\w+\s+in\s+array\s+array\[([^\]]+)\]/i.exec(sql);
  if (loop && /alter publication supabase_realtime add table/i.test(sql))
    for (const t of loop[1].split(',')) out.add(unquote(t.trim().replace(/'/g, '')).toLowerCase());
  // Drop the format() template (`public.%I`) picked up by the first match.
  return new Set([...out].filter((t) => /^[a-z_]+$/.test(t)));
}

const lines = [
  '# Access checks: drift report (live vs migrations 0001–0005)',
  '',
  `Generated by \`scripts/access/drift-report.mjs\` on ${new Date().toISOString().slice(0, 10)}.`,
  'Report only: nothing is changed. Live = `tests/access/base_schema.sql` +',
  '`tests/access/storage_policies.sql` (schema dumps of the hosted project).',
  '',
];

const lp = policies(live);
const rp = policies(repo);
lines.push('## Policies', '', '| Table · policy | Finding |', '|---|---|');
let policyDiffs = 0;
for (const key of [...new Set([...lp.keys(), ...rp.keys()])].sort()) {
  const l = lp.get(key);
  const r = rp.get(key);
  let finding = null;
  if (!r) finding = 'live only (not in 0001–0005; patient app or added by hand)';
  else if (!l) finding = '**in 0001–0005 but not live**';
  else {
    const diffs = [];
    if (l.command !== r.command) diffs.push(`command live ${l.command} / repo ${r.command}`);
    if (l.roles !== r.roles) diffs.push(`roles live ${l.roles} / repo ${r.roles}`);
    if (norm(l.using) !== norm(r.using))
      diffs.push(`USING differs: live \`${l.using ?? '—'}\` / repo \`${r.using ?? '—'}\``);
    if (norm(l.check) !== norm(r.check))
      diffs.push(`WITH CHECK differs: live \`${l.check ?? '—'}\` / repo \`${r.check ?? '—'}\``);
    finding = diffs.length ? `**${diffs.join('; ')}**` : 'same';
  }
  if (finding !== 'same' && !finding.startsWith('live only')) policyDiffs++;
  lines.push(`| ${key} | ${finding.replace(/\|/g, '\\|')} |`);
}

const lg = grants(live);
// The migrations ran on a project with Supabase's default grants.
const rg = grants(repo, { defaults: true });
lines.push('', `## Grants to anon / authenticated (${GRANT_TABLES.join(', ')})`, '');
const onlyLive = [...lg].filter((g) => !rg.has(g)).sort();
const onlyRepo = [...rg].filter((g) => !lg.has(g)).sort();
if (!onlyLive.length && !onlyRepo.length) lines.push('Same in both.');
for (const g of onlyLive) lines.push(`- **live only:** ${g}`);
for (const g of onlyRepo) lines.push(`- **repo only:** ${g}`);

// The local fixture (tests/access): the dump on a stack with Supabase's
// default grants, then the grants migration prepare.mjs writes. Compared with
// production (the dump's exact ACL) for every table, table-wide and by column.
const prod = grants(publicSql, { tables: null });
const fixture = grants(publicSql + '\n' + fixtureGrantsSql(publicSql), {
  tables: null,
  defaults: true,
});
const fixtureOnly = [...fixture].filter((g) => !prod.has(g)).sort();
const prodOnly = [...prod].filter((g) => !fixture.has(g)).sort();
lines.push(
  '',
  '## Local fixture vs production: effective privileges, all tables',
  '',
  'Fixture = the dump applied on a stack with Supabase default grants, then',
  '`00000000000001_live_grants.sql` (scripts/access/fixtureGrants.mjs).',
  '',
);
if (!fixtureOnly.length && !prodOnly.length)
  lines.push(`Same in both (${prod.size} grants to anon / authenticated).`);
for (const g of fixtureOnly) lines.push(`- **local fixture only:** ${g}`);
for (const g of prodOnly) lines.push(`- **production only:** ${g}`);

// Grants on the patient app's tables (storage grants come from the raw
// storage dump, when present).
const storageRawPath = path.join(root, 'tests/access/dumps/storage_raw.sql');
const info = grants(
  live + (existsSync(storageRawPath) ? '\n' + readFileSync(storageRawPath, 'utf8') : ''),
  { tables: INFO_TABLES },
);
lines.push(
  '',
  `## Live grants to anon / authenticated, for information (${INFO_TABLES.join(', ')})`,
  '',
);
lines.push(
  'Supabase grants these to anon and authenticated by default; RLS decides which rows',
  'they reach (rows 1 and 11 of the access checks). Bold = anon.',
  '',
);
if (!info.size) lines.push('None found in the dump.');
for (const g of [...info].sort()) lines.push(`- ${g.includes('· anon') ? '**' + g + '**' : g}`);

// The dump has no publication membership; use the hosted query's list then.
const dumped = publication(live);
const lpub = dumped.size ? dumped : new Set(LIVE_PUBLICATION);
const rpub = publication(repo);
lines.push('', '## Realtime publication (supabase_realtime)', '');
lines.push(
  dumped.size
    ? 'Live = the publication statements in the dump.'
    : `Live = the ${LIVE_PUBLICATION_SOURCE} (the dump has no publication statements).`,
  '',
);
let pubDiffs = 0;
for (const t of [...new Set([...lpub, ...rpub])].sort()) {
  const same = lpub.has(t) === rpub.has(t);
  if (!same) pubDiffs++;
  lines.push(
    `- ${t}: ${lpub.has(t) ? 'live' : '**not live**'} / ${rpub.has(t) ? 'in 0004' : '**not in 0004**'}`,
  );
}

const total =
  policyDiffs + onlyLive.length + onlyRepo.length + fixtureOnly.length + prodOnly.length + pubDiffs;
lines.push('', `**Differences to review: ${total}**`, '');
writeFileSync(path.join(root, 'docs/access-drift.md'), lines.join('\n'));
console.log(`docs/access-drift.md written: ${total} difference(s) to review.`);
