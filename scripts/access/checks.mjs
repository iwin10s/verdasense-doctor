// Access checks (plan §8.1): the 12 rows plus row 13 (owner, 7 Dec 2026), run against the LOCAL Supabase
// stack only (tests/access), signed in as each test account with the
// publishable (anon) key, like the website and the patient app.
//
//   node scripts/access/checks.mjs
//
// Needs: `supabase --workdir tests/access start` + `db reset` (fresh data),
// and `supabase --workdir tests/access functions serve` for row 9.
// URL and keys come from `supabase --workdir tests/access status -o env`
// (the stack's local demo keys); the script refuses any non-local URL and
// never reads .env. Test accounts use @access.test addresses; no real data.
// Prints PASS/FAIL per row, writes docs/access-checks.md, exits 1 on a FAIL.
// Preflight (needs `psql`): refuses to run unless the local doctor_notes
// privileges equal production's (see PRODUCTION_NOTE_PRIVILEGES).
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { createClient } from '@supabase/supabase-js';

const root = path.resolve(import.meta.dirname, '../..');

// --- Local stack only -------------------------------------------------------
const status = execFileSync('supabase', ['--workdir', 'tests/access', 'status', '-o', 'env'], {
  cwd: root,
  encoding: 'utf8',
});
const env = Object.fromEntries(
  [...status.matchAll(/^([A-Z_]+)="?([^"\n]*)"?$/gm)].map((m) => [m[1], m[2]]),
);
const URL_ = env.API_URL;
const ANON = env.ANON_KEY ?? env.PUBLISHABLE_KEY;
const SERVICE = env.SERVICE_ROLE_KEY ?? env.SECRET_KEY;
if (!URL_ || !ANON || !SERVICE) throw new Error('Local stack not running (supabase status).');
const host = new URL(URL_).hostname;
if (!['127.0.0.1', 'localhost'].includes(host))
  throw new Error(`Refusing to run against ${host}: local stack only.`);

// --- Preflight: the fixture's privileges must equal production's ------------
// Hosted result, checked 7 Dec 2026 with the same query. Row 8 once failed
// because the local stack kept its default table-wide grants (the fixture
// now resets them: scripts/access/fixtureGrants.mjs); this stops a fixture
// that drifts again before any row runs.
const PRODUCTION_NOTE_PRIVILEGES = {
  table_wide_update: false,
  doctor_id: false,
  patient_id: false,
  body: true,
};
const DB_URL = env.DB_URL;
if (!DB_URL || !['127.0.0.1', 'localhost'].includes(new URL(DB_URL).hostname))
  throw new Error('Refusing to run: no local DB_URL in `supabase status`.');
const privilegeRow = execFileSync(
  'psql',
  [
    DB_URL,
    '-AtX',
    '-F',
    ',',
    '-c',
    "select has_table_privilege('authenticated', 'public.doctor_notes', 'UPDATE'), " +
      "has_column_privilege('authenticated', 'public.doctor_notes', 'doctor_id', 'UPDATE'), " +
      "has_column_privilege('authenticated', 'public.doctor_notes', 'patient_id', 'UPDATE'), " +
      "has_column_privilege('authenticated', 'public.doctor_notes', 'body', 'UPDATE')",
  ],
  { encoding: 'utf8' },
)
  .trim()
  .split(',');
const localNotePrivileges = Object.fromEntries(
  Object.keys(PRODUCTION_NOTE_PRIVILEGES).map((k, i) => [k, privilegeRow[i] === 't']),
);
const show = (p) =>
  Object.entries(p)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
console.log(`Preflight, doctor_notes UPDATE for authenticated: ${show(localNotePrivileges)}`);
if (show(localNotePrivileges) !== show(PRODUCTION_NOTE_PRIVILEGES)) {
  console.error(
    `Refusing to run: production is ${show(PRODUCTION_NOTE_PRIVILEGES)}.\n` +
      'Re-run prepare.mjs and `db reset` (the fixture must include 00000000000001_live_grants.sql).',
  );
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, SERVICE, opts);
const anon = createClient(URL_, ANON, opts);

const PASSWORD = 'access-check-local-only';
const ACCOUNTS = {
  doctor1: 'doctor1@access.test',
  doctor2: 'doctor2@access.test',
  patientA: 'patient-a@access.test',
  patientB: 'patient-b@access.test',
};

const must = (res, what) => {
  if (res.error) throw new Error(`Setup failed (${what}): ${res.error.message}`);
  return res.data;
};

// --- Setup: accounts, rows, a photo -----------------------------------------
async function account(email) {
  const created = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  let user = created.data?.user;
  if (!user) {
    const list = must(await admin.auth.admin.listUsers({ perPage: 1000 }), 'list users');
    user = list.users.find((u) => u.email === email);
    if (!user) throw new Error(`Setup failed (create ${email}): ${created.error?.message}`);
  }
  const client = createClient(URL_, ANON, opts);
  must(await client.auth.signInWithPassword({ email, password: PASSWORD }), `sign in ${email}`);
  const { data } = await client.auth.getSession();
  return { id: user.id, client, token: data.session.access_token };
}

const doctor1 = await account(ACCOUNTS.doctor1);
const doctor2 = await account(ACCOUNTS.doctor2);
const A = await account(ACCOUNTS.patientA);
const B = await account(ACCOUNTS.patientB);

for (const [u, name, email] of [
  [A, 'Patient A', ACCOUNTS.patientA],
  [B, 'Patient B', ACCOUNTS.patientB],
])
  must(await admin.from('users').upsert({ user_id: u.id, email, name }), `users row ${name}`);
must(
  await admin.from('doctors').upsert([
    { user_id: doctor1.id, display_name: 'Access One' },
    { user_id: doctor2.id, display_name: 'Access Two' },
  ]),
  'doctors rows',
);

const BUCKET = 'wound-images';
const buckets = must(await admin.storage.listBuckets(), 'list buckets');
if (!buckets.some((b) => b.id === BUCKET))
  must(await admin.storage.createBucket(BUCKET, { public: false }), 'create bucket');
const photo = `${A.id}/access-check.png`;
must(
  await admin.storage
    .from(BUCKET)
    .upload(photo, new Uint8Array([137, 80, 78, 71]), { contentType: 'image/png', upsert: true }),
  'upload photo',
);

const wound = async (userId) =>
  must(
    await admin.from('wounds').insert({ user_id: userId, image_url: photo }).select('id').single(),
    'wound row',
  ).id;
const woundA1 = await wound(A.id);
const woundA2 = await wound(A.id);
const woundB1 = await wound(B.id);

// One confirmed booking per slot (appointments_one_confirmed_per_slot): each
// patient gets its own hour. Run after a fresh `db reset`; a rerun clashes.
const appointment = async (userId, time) =>
  must(
    await admin
      .from('appointments')
      .insert({
        user_id: userId,
        date: '2030-01-07',
        time,
        status: 'confirmed',
        patient_name: 'Access test',
        phone: '000',
      })
      .select('id')
      .single(),
    'appointment row',
  ).id;
const apptA = await appointment(A.id, '10:00');
await appointment(B.id, '11:00');

// Doctor 1's notes on A1 and B1 (also the positive control for doctor inserts).
const noteInsert = (client, woundId, patientId, doctorId, body) =>
  client
    .from('doctor_notes')
    .insert({ wound_id: woundId, patient_id: patientId, doctor_id: doctorId, body })
    .select('id')
    .single();
const noteA = must(
  await noteInsert(doctor1.client, woundA1, A.id, doctor1.id, 'Access check note A.'),
  'note A',
);
must(await noteInsert(doctor1.client, woundB1, B.id, doctor1.id, 'Access check note B.'), 'note B');

// For row 13: a T.I.M.E. assessment and a recommendation snapshot per patient,
// written as service_role like the backend. The snapshot guard trigger needs a
// retrieval snapshot of the same assessment version first. Neutral values.
const confirmed = { source: 'model_confirmed' };
async function recommendationChain(userId, woundId, hashChar) {
  const assessment = must(
    await admin
      .from('time_assessments')
      .insert({
        user_id: userId,
        wound_id: woundId,
        granulation_pct: 60,
        slough_pct: 30,
        necrotic_pct: 10,
        infection: 'Not infected',
        moisture: 'Moderate',
        edge: 'Advancing',
        field_provenance: Object.fromEntries(
          [
            'necrotic_pct',
            'slough_pct',
            'granulation_pct',
            'infection',
            'moisture',
            'edge',
            'notes',
          ].map((f) => [f, confirmed]),
        ),
      })
      .select('id')
      .single(),
    'time assessment',
  );
  const hash = hashChar.repeat(64);
  const retrieval = must(
    await admin
      .from('retrieval_snapshots')
      .insert({
        assessment_id: assessment.id,
        user_id: userId,
        assessment_hash: hash,
        fingerprint_version: 'access-check',
        kb_release_id: 'access-check',
        kb_revision: 'access-check',
        retrieval_config_id: 'access-check',
        status: 'pending',
      })
      .select('id')
      .single(),
    'retrieval snapshot',
  );
  must(
    await admin
      .from('recommendation_snapshots')
      .insert({
        assessment_id: assessment.id,
        retrieval_snapshot_id: retrieval.id,
        user_id: userId,
        assessment_hash: hash,
        trigger_kind: 'initial',
        status: 'failed',
      })
      .select('id')
      .single(),
    'recommendation snapshot',
  );
}
await recommendationChain(A.id, woundA1, 'a');
await recommendationChain(B.id, woundB1, 'b');

// --- Checks -----------------------------------------------------------------
const results = [];
const extras = [];
function record(list, n, as, check, expected, actual, pass) {
  list.push({ n, as, check, expected, actual, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  #${n}  ${as}  ${check}  ${expected} → ${actual}`);
}
const row = (...a) => record(results, ...a);
const extra = (...a) => record(extras, ...a);
const refused = (res) => Boolean(res.error) || (Array.isArray(res.data) && res.data.length === 0);
/** Refused by RLS or a grant (42501), not by a key, check or unique rule. */
const denied = (res) => res.error?.code === '42501';
const describe = (res) =>
  res.error
    ? `refused (${res.error.code ?? res.error.message})`
    : `${res.data?.length ?? 0} row(s)`;

// 1
{
  const w = await A.client.from('wounds').select('id').eq('user_id', B.id);
  const n = await A.client.from('doctor_notes').select('id').eq('patient_id', B.id);
  row(
    1,
    'Patient A',
    "select patient B's wounds / notes",
    '0 rows',
    `wounds ${describe(w)}, notes ${describe(n)}`,
    !w.error && w.data.length === 0 && !n.error && n.data.length === 0,
  );
}
// 2 (doctor_id = Doctor 1, a real doctor, so only RLS can refuse it)
{
  const r = await noteInsert(A.client, woundA2, A.id, doctor1.id, 'Patient writes a note.');
  row(
    2,
    'Patient A',
    'insert into doctor_notes',
    'refused (42501)',
    r.error ? `refused (${r.error.code})` : 'INSERTED',
    denied(r),
  );
}
// 3
{
  const r = await A.client.from('doctor_notes').select('id, patient_id');
  const own = !r.error && r.data.length > 0 && r.data.every((x) => x.patient_id === A.id);
  row(
    3,
    'Patient A',
    'select own doctor_notes',
    'own rows only (≥1)',
    r.error ? `error ${r.error.code}` : `${r.data.length} row(s), all own: ${own}`,
    own,
  );
}
// 4
{
  const ids = (res, key) => new Set((res.data ?? []).map((x) => x[key]));
  const u = await doctor1.client.from('users').select('user_id');
  const w = await doctor1.client.from('wounds').select('user_id');
  const ap = await doctor1.client.from('appointments').select('user_id');
  const both = (s) => s.has(A.id) && s.has(B.id);
  const ok = both(ids(u, 'user_id')) && both(ids(w, 'user_id')) && both(ids(ap, 'user_id'));
  row(
    4,
    'Doctor',
    'select users / wounds / appointments',
    'all patients (A and B)',
    `users ${describe(u)}, wounds ${describe(w)}, appointments ${describe(ap)}`,
    ok,
  );
}
// 5
{
  const uw = await doctor1.client
    .from('wounds')
    .update({ image_url: 'changed-by-doctor' })
    .eq('id', woundA1)
    .select('id');
  const ua = await doctor1.client
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', apptA)
    .select('id');
  const w = must(
    await admin.from('wounds').select('image_url').eq('id', woundA1).single(),
    're-read wound',
  );
  const a = must(
    await admin.from('appointments').select('status').eq('id', apptA).single(),
    're-read appointment',
  );
  const unchanged = w.image_url === photo && a.status === 'confirmed';
  row(
    5,
    'Doctor',
    'update wounds / appointments',
    'refused, rows unchanged',
    `wounds ${describe(uw)}, appointments ${describe(ua)}, unchanged: ${unchanged}`,
    refused(uw) && refused(ua) && unchanged,
  );
}
// 6 (A2 has no note yet, so a refusal can't be the one-note-per-check rule)
{
  const r = await noteInsert(doctor1.client, woundA2, B.id, doctor1.id, 'Wrong patient.');
  row(
    6,
    'Doctor',
    "insert note for A's check with patient B's id",
    'refused (42501)',
    r.error ? `refused (${r.error.code})` : 'INSERTED',
    denied(r),
  );
  const ok = await noteInsert(doctor1.client, woundA2, A.id, doctor1.id, 'Right patient.');
  extra(
    '6c',
    'Doctor',
    "insert note for A's check with A's id (control)",
    'allowed',
    ok.error ? `refused (${ok.error.code})` : 'inserted',
    !ok.error,
  );
}
// 7
{
  const r = await doctor2.client
    .from('doctor_notes')
    .update({ body: 'Edited by doctor 2.' })
    .eq('id', noteA.id)
    .select('id');
  const n = must(
    await admin
      .from('doctor_notes')
      .select('body, doctor_id, updated_by')
      .eq('id', noteA.id)
      .single(),
    're-read note',
  );
  const ok =
    !r.error &&
    r.data.length === 1 &&
    n.body === 'Edited by doctor 2.' &&
    n.updated_by === doctor2.id &&
    n.doctor_id === doctor1.id;
  row(
    7,
    'Doctor 2',
    "update Doctor 1's note",
    'allowed; updated_by = Doctor 2, doctor_id unchanged',
    r.error
      ? `refused (${r.error.code})`
      : `updated_by ${n.updated_by === doctor2.id ? 'Doctor 2' : n.updated_by}, doctor_id ${n.doctor_id === doctor1.id ? 'Doctor 1' : n.doctor_id}`,
    ok,
  );
}
// 8
{
  const d = await doctor1.client
    .from('doctor_notes')
    .update({ doctor_id: doctor2.id })
    .eq('id', noteA.id)
    .select('id');
  const p = await doctor1.client
    .from('doctor_notes')
    .update({ patient_id: B.id })
    .eq('id', noteA.id)
    .select('id');
  const n = must(
    await admin.from('doctor_notes').select('doctor_id, patient_id').eq('id', noteA.id).single(),
    're-read note',
  );
  const unchanged = n.doctor_id === doctor1.id && n.patient_id === A.id;
  row(
    8,
    'Doctor',
    "update a note's doctor_id / patient_id",
    'refused (42501, column grant)',
    `doctor_id ${describe(d)}, patient_id ${describe(p)}, unchanged: ${unchanged}`,
    denied(d) && denied(p) && unchanged,
  );
}
// 9
const callEvents = (token) =>
  fetch(`${URL_}/functions/v1/list-clinic-events`, {
    method: 'POST',
    headers: {
      apikey: ANON,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ from: '2030-01-01', to: '2030-01-31' }),
  })
    .then((r) => r.status)
    .catch((e) => `unreachable (${e.cause?.code ?? e.message})`);
{
  const s = await callEvents(A.token);
  row(9, 'Patient A', 'call list-clinic-events', '403', String(s), s === 403);
}
// 10
{
  const r = await doctor1.client.storage.from(BUCKET).createSignedUrl(photo, 60);
  const code = r.data?.signedUrl ? (await fetch(r.data.signedUrl)).status : null;
  row(
    10,
    'Doctor',
    "signed URL for a patient's photo",
    'works (200)',
    r.error ? `refused (${r.error.message})` : `HTTP ${code}`,
    code === 200,
  );
  const b = await B.client.storage.from(BUCKET).createSignedUrl(photo, 60);
  extra(
    '10b',
    'Patient B',
    "signed URL for A's photo",
    'refused',
    b.error ? 'refused' : 'SIGNED',
    Boolean(b.error),
  );
}
// 11
{
  const parts = [];
  let ok = true;
  for (const t of ['users', 'wounds', 'appointments', 'doctor_notes', 'doctors']) {
    const r = await anon.from(t).select('*').limit(5);
    parts.push(`${t} ${describe(r)}`);
    ok &&= refused(r);
  }
  // A fresh wound with no note, so only the grant or RLS can refuse it.
  const ins = await noteInsert(anon, await wound(A.id), A.id, doctor1.id, 'Anon note.');
  parts.push(`note insert ${ins.error ? `refused (${ins.error.code})` : 'INSERTED'}`);
  ok &&= denied(ins);
  const up = await anon.from('wounds').update({ image_url: 'anon' }).eq('id', woundA1).select('id');
  parts.push(`wound update ${describe(up)}`);
  ok &&= refused(up);
  const s = await callEvents(null);
  parts.push(`list-clinic-events ${s}`);
  ok &&= s === 401 || s === 403;
  const su = await anon.storage.from(BUCKET).createSignedUrl(photo, 60);
  parts.push(`signed URL ${su.error ? 'refused' : 'SIGNED'}`);
  ok &&= Boolean(su.error);
  row(
    11,
    'Signed out (anon)',
    'rows 1–10 reads, writes, function, storage',
    'nothing',
    parts.join(', '),
    ok,
  );
}
// 12
// SUBSCRIBED only means the channel joined. After a fresh `db reset` the first
// postgres_changes subscription also starts Realtime's change reader, and rows
// inserted before it is ready are never delivered (7 Dec 2026: both inserts
// landed ~1 ms before the reader's connection started, so 0 own, 0 other).
// So wait for Realtime's "Subscribed to PostgreSQL" system message first.
{
  const seen = [];
  let ready;
  const readyNow = new Promise((resolve) => (ready = resolve));
  const channel = A.client
    .channel('access-check-wounds')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'wounds' }, (p) =>
      seen.push(p.new.user_id),
    )
    .on('system', {}, (m) => {
      if (m?.extension === 'postgres_changes') ready(m.status === 'ok' ? 'ready' : m.message);
    });
  await A.client.realtime.setAuth(A.token);
  const within = (promise, ms, fallback) =>
    Promise.race([promise, new Promise((r) => setTimeout(() => r(fallback), ms))]);
  const subscribed = await within(
    new Promise((resolve) =>
      channel.subscribe((s) => {
        if (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') resolve(s);
      }),
    ),
    10_000,
    'TIMED_OUT',
  );
  const changes =
    subscribed === 'SUBSCRIBED' ? await within(readyNow, 15_000, 'not ready after 15 s') : null;
  if (changes === 'ready') {
    await wound(B.id);
    await wound(A.id);
    const until = Date.now() + 10_000;
    while (Date.now() < until && !seen.includes(A.id)) await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => setTimeout(r, 1_000)); // let a stray B event arrive, if any
  }
  await A.client.removeChannel(channel);
  const ownOnly = seen.length > 0 && seen.every((u) => u === A.id);
  row(
    12,
    'Realtime',
    'patient A subscribes to wounds',
    'sees only own inserts',
    subscribed !== 'SUBSCRIBED'
      ? `subscribe ${subscribed}`
      : changes !== 'ready'
        ? `postgres_changes ${changes}`
        : `${seen.filter((u) => u === A.id).length} own, ${seen.filter((u) => u !== A.id).length} other`,
    changes === 'ready' && ownOnly && seen.includes(A.id),
  );
}

// 13 (owner, 7 Dec 2026): what the Notes tab reads behind the recommendation
// and the T.I.M.E. section. The doctor sees both patients' rows; patient B
// sees none of A's; signed out, the grants refuse both tables (42501).
{
  const TABLES = ['time_assessments', 'recommendation_snapshots'];
  const byPatient = async (client, table, userId) =>
    client.from(table).select('id, user_id').eq('user_id', userId);
  const parts = [];
  let ok = true;
  for (const table of TABLES) {
    const docA = await byPatient(doctor1.client, table, A.id);
    const docB = await byPatient(doctor1.client, table, B.id);
    const bReadsA = await byPatient(B.client, table, A.id);
    const anonAll = await anon.from(table).select('id');
    const docOk = [docA, docB].every((r) => !r.error && r.data.length >= 1);
    const bOk = !bReadsA.error && bReadsA.data.length === 0;
    const anonOk = denied(anonAll);
    ok &&= docOk && bOk && anonOk;
    parts.push(
      `${table}: doctor A ${describe(docA)} / B ${describe(docB)}, patient B → A ${describe(bReadsA)}, anon ${describe(anonAll)}`,
    );
  }
  row(
    13,
    'Doctor / Patient B / anon',
    'read time_assessments and recommendation_snapshots',
    "doctor: A and B (≥1 each); patient B: 0 of A's; anon: refused (42501)",
    parts.join('; '),
    ok,
  );
}

// --- Report -----------------------------------------------------------------
const passed = results.filter((r) => r.pass).length;
console.log(
  `\n${passed}/${results.length} passed` +
    (extras.every((e) => e.pass) ? '' : ' (an extra check failed)'),
);
const table = (list) => [
  '| # | As | Check | Expected | Actual | Result |',
  '|---|---|---|---|---|---|',
  ...list.map(
    (r) =>
      `| ${r.n} | ${r.as} | ${r.check} | ${r.expected} | ${r.actual.replace(/\|/g, '\\|')} | ${r.pass ? 'PASS' : '**FAIL**'} |`,
  ),
];
writeFileSync(
  path.join(root, 'docs/access-checks.md'),
  [
    '# Access checks (plan §8.1)',
    '',
    `Run on ${new Date().toISOString().slice(0, 10)} by \`scripts/access/checks.mjs\` against the local`,
    'Supabase stack (`tests/access`), whose schema is the live dump, untrimmed',
    "(`tests/access/base_schema.sql` + `storage_policies.sql`): these are production's",
    'policies, not a re-application of migrations 0001–0005. Differences between',
    'the two: `docs/access-drift.md`. Test accounts only (@access.test); no real data.',
    '',
    `**${passed}/${results.length} passed.**`,
    '',
    `Preflight (doctor_notes UPDATE for authenticated, local = production): ${show(localNotePrivileges)}.`,
    '',
    ...table(results),
    '',
    '## Extra checks (not counted)',
    '',
    ...table(extras),
    '',
    '## Differences from production in the local stack',
    '',
    '- No sign-up trigger: `on_auth_user_created` is on `auth.users`, which the',
    "  `public` dump leaves out; the script writes the patients' `users` rows itself.",
    '- Storage: only the live `storage.objects` policies are applied (RLS is on by',
    '  default locally). If `db reset` fails with "must be owner of table objects",',
    '  apply `tests/access/storage_policies.sql` as `supabase_admin` in the local',
    '  database instead, then rerun.',
    '- Realtime publication: `supabase db dump` leaves out publication membership,',
    '  so the local `supabase_realtime` tables (wounds, appointments, doctor_notes)',
    "  are mirrored from the hosted project's `pg_publication_tables` query (7 Dec",
    '  2026), not taken from the dump (`scripts/access/livePublication.mjs`).',
    '- Data: only the test rows this script creates; each run needs a fresh `db reset`.',
    '- Grants: a local stack grants every new `public` table to anon and authenticated by',
    "  default, and the dump doesn't revoke that, so prepare.mjs adds",
    "  `00000000000001_live_grants.sql`: revoke those defaults, re-apply the dump's grants.",
    '',
    '## Fixture findings',
    '',
    '- Row 8 (7 Dec 2026): the first run failed (doctor_id / patient_id updated) because',
    '  the local fixture had table-wide grants on doctor_notes (and every other table).',
    '  Hosted, verified the same day: table_wide_update=false, doctor_id=false,',
    '  patient_id=false, body=true, so production was correct and the failure was a',
    '  local-fixture artifact. Fixed: the grants migration above; drift-report.mjs now',
    "  compares the fixture's effective privileges with production's; checks.mjs refuses",
    '  to run when the preflight differs from production.',
    '',
    '## Patient app release item',
    '',
    "Rows 1, 2, 3 and 12 also count as the patient app's **two-account RLS test**",
    "(release checklist): patient A can't read or write patient B's data, and",
    "Realtime delivers only A's own rows.",
    '',
  ].join('\n'),
);
process.exit(passed === results.length && extras.every((e) => e.pass) ? 0 : 1);
