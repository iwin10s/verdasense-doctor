// Access checks, step 1 (plan §8.1): check the live schema dumps and turn
// them into the local stack's migrations. Reads only files in this repo;
// talks to no server.
//
//   tests/access/base_schema.sql         live `public` schema, untrimmed (commit: owner's call)
//   tests/access/dumps/storage_raw.sql   live `storage` schema (gitignored)
//   → tests/access/storage_policies.sql  only the storage.objects policies (commit: owner's call)
//   → tests/access/supabase/migrations/  the dump, production's grants (fixtureGrants.mjs),
//                                         the storage policies and the realtime
//                                         publication, in that order (gitignored)
//   → tests/access/supabase/functions/   an unchanged copy of list-clinic-events,
//                                         for `functions serve` (gitignored)
//
// Exit 1 when a dump holds data, a likely secret or an email address that
// isn't a placeholder: review before committing anything.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { fixtureGrantsSql } from './fixtureGrants.mjs';
// The hosted supabase_realtime tables, mirrored when the dump has none.
import { LIVE_PUBLICATION } from './livePublication.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const dir = path.join(root, 'tests/access');
const PUBLIC = path.join(dir, 'base_schema.sql');
const STORAGE_RAW = path.join(dir, 'dumps/storage_raw.sql');
const STORAGE = path.join(dir, 'storage_policies.sql');
const MIGRATIONS = path.join(dir, 'supabase/migrations');

for (const f of [PUBLIC, STORAGE_RAW]) {
  if (!existsSync(f)) {
    console.error(`Missing ${path.relative(root, f)}: run the two dump commands first.`);
    process.exit(1);
  }
}
const publicSql = readFileSync(PUBLIC, 'utf8');
const storageRaw = readFileSync(STORAGE_RAW, 'utf8');

// --- 1. Scan: no data, no secrets, no real emails, nothing that calls out --
// A schema-only dump has no data rows except COPY blocks; INSERT/UPDATE text
// inside function bodies ($$ … $$) is code, so only INSERTs outside a body
// are flagged. Any URL or outbound call (database webhooks, pg_net) would let
// the local stack reach a real server, so those stop the run too.
const problems = [];
const scan = (name, sql) => {
  let inBody = false;
  sql.split('\n').forEach((line, i) => {
    const at = `${name}:${i + 1}`;
    const flag = (what) => problems.push(`${at} ${what}`);
    if (/^\s*COPY\s.+\sFROM\s+stdin/i.test(line)) flag(`data block: ${line.slice(0, 80)}`);
    if (!inBody && /^\s*INSERT\s+INTO\s/i.test(line)) flag(`data row: ${line.slice(0, 80)}`);
    // Dollar-quoted bodies: each $$ or $tag$ toggles in/out.
    if ((line.match(/\$[A-Za-z_]*\$/g) ?? []).length % 2 === 1) inBody = !inBody;

    if (/eyJ[A-Za-z0-9_-]{10,}/.test(line)) flag('looks like a JWT/key');
    if (/\b(sk|pk|rk)_(live|test)_[A-Za-z0-9]{8,}/.test(line)) flag('looks like an API key');
    if (/\bsb_(secret|publishable)_[A-Za-z0-9_-]{8,}/.test(line)) flag('Supabase API key');
    if (/GOCSPX-[A-Za-z0-9_-]{10,}/.test(line)) flag('Google client secret');
    if (/AIza[0-9A-Za-z_-]{20,}/.test(line)) flag('Google API key');
    if (/\b1\/\/[0-9A-Za-z_-]{20,}/.test(line)) flag('Google refresh token');
    if (/postgres(ql)?:\/\/[^\s:@/]+:[^\s@/]+@/i.test(line))
      flag('connection string with a password');
    if (/(service_role_key|secret_key|api[_-]?key|password)\s*[:=]?\s*'[^']+'/i.test(line))
      flag('secret-looking value');
    if (/\bUSER\s+MAPPING\b/i.test(line)) flag('user mapping (may hold a password)');
    if (/Bearer\s+[A-Za-z0-9._-]{20,}/.test(line)) flag('embeds a bearer token');
    if (/https?:\/\//i.test(line)) flag(`URL: ${line.trim().slice(0, 100)}`);
    if (/supabase\.co\b/i.test(line)) flag('hosted Supabase address');
    if (/\bhttp_request\b|\bnet\.http_|\bsupabase_functions\./i.test(line))
      flag('outbound call (webhook / pg_net)');
    for (const m of line.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)) {
      if (!/@(example\.(com|org|net|test)|access\.test)$/i.test(m[0]))
        flag(`email address (masked): ${m[0].replace(/^[^@]+/, '***')}`);
    }
  });
};
scan('base_schema.sql', publicSql);
scan('storage_raw.sql', storageRaw);
if (problems.length) {
  // Nothing is written: the local stack can't start from a dump that fails.
  console.error(`${problems.length} item(s) to review; nothing written:`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('Scan: no data, secrets, real emails, URLs or outbound calls.');

// --- 2. Version and publication notes (reported, not fatal) ---------------
const version = /Dumped from database version (\d+)/.exec(publicSql)?.[1];
if (version && version !== '17')
  console.warn(`Note: live database is Postgres ${version}; local config says 17.`);
const publication = publicSql.match(/ALTER PUBLICATION\s+"?supabase_realtime"?[^;]*;/gi) ?? [];
console.log(
  publication.length
    ? `Realtime: ${publication.length} publication statement(s) in the dump.`
    : `Realtime: none in the dump; mirroring the hosted list (${LIVE_PUBLICATION.join(', ')}).`,
);

// --- 3. Storage: keep only the policies on storage.objects ---------------
// RLS is already on for storage.objects in a local stack, and the table is
// owned by supabase_storage_admin, so an ALTER TABLE would fail the reset.
const statements = storageRaw.split(/;\s*\n/).map((s) => s.replace(/^--.*\n/gm, '').trim());
const keep = statements.filter((s) =>
  /^CREATE POLICY\s.+\sON\s+"?storage"?\."?objects"?/is.test(s),
);
const storageSql =
  '-- storage.objects policies, extracted unchanged from the live\n' +
  '-- `storage` schema dump by scripts/access/prepare.mjs. Do not edit by hand.\n\n' +
  keep.map((s) => s + ';').join('\n\n') +
  '\n';
writeFileSync(STORAGE, storageSql);

// --- 4. Local migrations, in order ---------------------------------------
rmSync(MIGRATIONS, { recursive: true, force: true });
mkdirSync(MIGRATIONS, { recursive: true });
writeFileSync(path.join(MIGRATIONS, '00000000000000_live_public.sql'), publicSql);
// Production's privileges, not the local stack's defaults (fixtureGrants.mjs).
writeFileSync(path.join(MIGRATIONS, '00000000000001_live_grants.sql'), fixtureGrantsSql(publicSql));
writeFileSync(path.join(MIGRATIONS, '00000000000002_live_storage_policies.sql'), storageSql);
// Only when the dump has none: adding a table twice would fail the reset.
if (!publication.length)
  writeFileSync(
    path.join(MIGRATIONS, '00000000000003_live_publication.sql'),
    '-- supabase_realtime tables mirrored from the hosted pg_publication_tables\n' +
      '-- query (7 Dec 2026), not from the dump: see\n' +
      '-- scripts/access/livePublication.mjs.\n' +
      `alter publication supabase_realtime add table ${LIVE_PUBLICATION.map((t) => `public.${t}`).join(', ')};\n`,
  );

// --- 5. The edge function, copied unchanged for local `functions serve` ----
const FUNCTIONS = path.join(dir, 'supabase/functions');
rmSync(FUNCTIONS, { recursive: true, force: true });
cpSync(
  path.join(root, 'supabase/functions/list-clinic-events'),
  path.join(FUNCTIONS, 'list-clinic-events'),
  {
    recursive: true,
  },
);

console.log(`Storage: ${keep.length} statement(s) kept from the storage dump.`);
console.log(
  'Wrote tests/access/storage_policies.sql, supabase/migrations/ and supabase/functions/ under tests/access.',
);
console.log('Next: node scripts/access/drift-report.mjs, then start the local stack.');
