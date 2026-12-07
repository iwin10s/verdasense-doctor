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
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { LIVE_PUBLICATION, LIVE_PUBLICATION_SOURCE } from './livePublication.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const TABLES = ['doctor_notes', 'doctors', 'wounds', 'appointments', 'users', 'objects'];
const GRANT_TABLES = ['doctors', 'doctor_notes'];
// Listed for information only (the migrations don't change their grants).
const INFO_TABLES = ['users', 'wounds', 'appointments', 'objects'];

const live =
  readFileSync(path.join(root, 'tests/access/base_schema.sql'), 'utf8') +
  '\n' +
  readFileSync(path.join(root, 'tests/access/storage_policies.sql'), 'utf8');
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

/** Effective (table, privilege, column|*, role) set from grant/revoke statements in order. */
function grants(sql, tables = GRANT_TABLES) {
  const set = new Set();
  for (const raw of stripComments(sql).split(';')) {
    const s = raw.trim().replace(/\s+/g, ' ');
    const m = /^(grant|revoke) (.+?) on (?:table )?([\w."]+) (?:to|from) (.+)$/i.exec(s);
    if (!m) continue;
    const table = tableOf(m[3]);
    if (!tables.includes(table)) continue;
    const roles = m[4]
      .toLowerCase()
      .replace(/"/g, '')
      .split(',')
      .map((r) => r.trim());
    const privs = [];
    for (const part of m[2].match(/\w+(?:\s*\([^)]*\))?/g) ?? []) {
      const [, priv, cols] = /^(\w+)\s*(?:\(([^)]*)\))?/.exec(part);
      const p = priv.toLowerCase();
      if (p === 'all')
        for (const q of [
          'select',
          'insert',
          'update',
          'delete',
          'truncate',
          'references',
          'trigger',
        ])
          privs.push([q, '*']);
      else if (cols)
        for (const c of cols.split(',')) privs.push([p, unquote(c.trim()).toLowerCase()]);
      else privs.push([p, '*']);
    }
    for (const role of roles)
      for (const [p, c] of privs) {
        const key = `${table} · ${p} · ${c} · ${role}`;
        if (m[1].toLowerCase() === 'grant') {
          set.add(key);
        } else if (c === '*') {
          for (const k of [...set])
            if (k.startsWith(`${table} · ${p} · `) && k.endsWith(` · ${role}`)) set.delete(k);
        } else {
          set.delete(key);
        }
      }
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
const rg = grants(repo);
lines.push('', `## Grants to anon / authenticated (${GRANT_TABLES.join(', ')})`, '');
const onlyLive = [...lg].filter((g) => !rg.has(g)).sort();
const onlyRepo = [...rg].filter((g) => !lg.has(g)).sort();
if (!onlyLive.length && !onlyRepo.length) lines.push('Same in both.');
for (const g of onlyLive) lines.push(`- **live only:** ${g}`);
for (const g of onlyRepo) lines.push(`- **repo only:** ${g}`);

// Grants on the patient app's tables (storage grants come from the raw
// storage dump, when present).
const storageRawPath = path.join(root, 'tests/access/dumps/storage_raw.sql');
const info = grants(
  live + (existsSync(storageRawPath) ? '\n' + readFileSync(storageRawPath, 'utf8') : ''),
  INFO_TABLES,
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

const total = policyDiffs + onlyLive.length + onlyRepo.length + pubDiffs;
lines.push('', `**Differences to review: ${total}**`, '');
writeFileSync(path.join(root, 'docs/access-drift.md'), lines.join('\n'));
console.log(`docs/access-drift.md written: ${total} difference(s) to review.`);
