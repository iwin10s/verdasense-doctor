// V4 rehearsal (teammate's r2 package, OWNER_GUIDE.md §1): the access matrix as
// scripted checks, run against the LOCAL Supabase stack only (tests/access).
//
//   node scripts/access/v4-checks.mjs
//
// Needs, in this order: `supabase --workdir tests/access start`, `db reset`,
// 01_install.sql applied ONCE to the local database, nothing else since.
// Refuses to run unless the stack is local and V4 is freshly installed
// (global row paused, zero usage, no members, no attempts).
//
// Synthetic only: @access.test accounts, a fresh random capability per run
// (only its SHA-256 goes into the local policy), fabricated content, no
// network beyond 127.0.0.1, no model. Calls go through PostgREST with each
// account's token, like the apps; owner steps and "no subject" calls use psql.
// Writes sanitized results (no keys, no IDs) to tests/access/v4/results/
// (gitignored). Exits 1 on any FAIL.
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { createClient } from '@supabase/supabase-js';

const root = path.resolve(import.meta.dirname, '../..');
const PKG = path.join(root, 'tests/access/v4/WingTeng_V4_Unified_SQL_Review_20261215_r2');
const OUT = path.join(root, 'tests/access/v4/results');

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
const DB_URL = env.DB_URL;
if (!URL_ || !ANON || !SERVICE || !DB_URL)
  throw new Error('Local stack not running (supabase status).');
for (const u of [URL_, DB_URL]) {
  const host = new URL(u).hostname;
  if (!['127.0.0.1', 'localhost'].includes(host))
    throw new Error(`Refusing to run against ${host}: local stack only.`);
}

// --- Helpers ----------------------------------------------------------------
const hex = () => randomBytes(32).toString('hex');
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const short = (h) => h.slice(0, 12);
const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;
const UUID = /^[0-9a-f-]{36}$/;
const uuid = (v) => {
  if (!UUID.test(v)) throw new Error('not a uuid');
  return lit(v);
};
/** No IDs, hashes or keys in anything written out. */
const scrub = (s) =>
  String(s)
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>')
    .replace(/\b[0-9a-f]{32,}\b/gi, '<hex>')
    .replace(/eyJ[A-Za-z0-9_.-]+/g, '<jwt>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

const psql = (sql) =>
  execFileSync('psql', [DB_URL, '-AtXq', '-v', 'ON_ERROR_STOP=1'], {
    input: sql,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  }).trim();
const psqlJson = (sql) => JSON.parse(psql(sql).split('\n').filter(Boolean).at(-1));
const tryPsql = (sql) => {
  try {
    return { ok: true, out: psql(sql) };
  } catch (e) {
    return { ok: false, err: String(e.stderr ?? e.message).trim() };
  }
};
const psqlError = (r) => (r.ok ? 'no error' : (/ERROR:\s*(.*)/.exec(r.err)?.[1] ?? r.err));

async function rest(pathname, { method = 'POST', body, token, key = ANON, headers = {} } = {}) {
  const res = await fetch(`${URL_}${pathname}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token ?? key}`,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  return res.ok
    ? { ok: true, status: res.status, data: json }
    : { ok: false, status: res.status, code: json?.code, message: json?.message ?? text };
}
const rpc = (fn, args, { token, cap, key } = {}) =>
  rest(`/rest/v1/rpc/${fn}`, { body: args, token, key, headers: cap ? { 'x-v4-cap': cap } : {} });
const describe = (r) =>
  r.ok
    ? `ok (state ${r.data?.state ?? '—'})`
    : `refused ${r.status} ${r.code ?? ''} ${scrub(r.message)}`;
/** The function's own identity refusal (errcode 42501 raised inside the RPC). */
const deniedBy = (r, message) => !r.ok && r.code === '42501' && r.message === message;
/** No EXECUTE for the role: PostgREST reports permission denied for the function. */
const noExecute = (r) =>
  !r.ok && r.code === '42501' && /permission denied for function/i.test(r.message);
const ineligible = (r) => !r.ok && r.message === 'Ineligible';

// Keys and markers that must never appear in a saved read, at any depth.
const LEDGER_KEYS = [
  'capture',
  'source_json',
  'delivery',
  'source_sha',
  'context_sha',
  'timing',
  'reserved',
  'charged',
  'budget',
  'daily',
  'max_calls',
  'capability_sha',
  'input_tokens',
  'output_tokens',
  'request_sha',
  'response_sha',
  'allowance',
  'used',
  'available',
  'calls_left',
  'mode',
];
const CAPTURE_MARKER = 'V4-REHEARSAL-CAPTURE-MARKER';
const SOURCE_MARKER = 'V4-REHEARSAL-SOURCE-MARKER';
function ledgerLeaks(value, keys = LEDGER_KEYS) {
  const found = new Set();
  const walk = (v) => {
    if (typeof v === 'string') {
      if (v.includes(CAPTURE_MARKER)) found.add('capture marker');
      if (v.includes(SOURCE_MARKER)) found.add('source marker');
      if (/^\s*[{[]/.test(v)) {
        try {
          walk(JSON.parse(v));
        } catch {
          /* plain text */
        }
      }
    } else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if (keys.includes(k)) found.add(k);
        walk(x);
      }
  };
  walk(value);
  return [...found];
}
const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canonical(v[k])]),
        )
      : v;
const digest = (v) => sha(JSON.stringify(canonical(v)));

// Private before/after fingerprint: V4 rows, holds, global state and the
// protected public tables V4 reads. Only short hashes are ever written out.
const FP_SQL = `select jsonb_build_object(
 'attempts',(select count(*) from v4_ai.attempt),
 'allowance',(select count(*) from v4_ai.allowance),
 'held',(select coalesce(sum(reserved),0) from v4_ai.attempt),
 'charged',(select coalesce(sum(charged),0) from v4_ai.attempt),
 'global',(select mode||'/'||revision from v4_ai.allowance where tier='global'),
 'attempt_fp',encode(sha256(convert_to(coalesce((select string_agg(t::text,'|' order by id) from v4_ai.attempt t),''),'UTF8')),'hex'),
 'allowance_fp',encode(sha256(convert_to(coalesce((select string_agg(x::text,'|' order by subject) from v4_ai.allowance x),''),'UTF8')),'hex'),
 'protected_fp',encode(sha256(convert_to(
   coalesce((select string_agg(r::text,'|' order by id) from public.recommendation_snapshots r),'')||
   coalesce((select string_agg(r::text,'|' order by id) from public.retrieval_snapshots r),'')||
   coalesce((select string_agg(r::text,'|' order by id) from public.time_assessments r),'')||
   coalesce((select string_agg(r::text,'|' order by id) from public.wounds r),'')||
   coalesce((select string_agg(r::text,'|' order by user_id) from public.doctors r),''),'UTF8')),'hex'))`;
const fingerprint = () => psqlJson(FP_SQL);
const fpLine = (f) =>
  `attempts ${f.attempts}, allowance ${f.allowance}, held ${f.held}, charged ${f.charged}, global ${f.global.split('/')[0]}, ` +
  `attempt ${short(f.attempt_fp)}, allowance ${short(f.allowance_fp)}, protected ${short(f.protected_fp)}`;

// --- Preflight: V4 freshly installed, paused, empty --------------------------
const installed = psqlJson(`select jsonb_build_object('schema',to_regnamespace('v4_ai') is not null,
 'functions',(select count(*) from pg_proc where pronamespace=to_regnamespace('v4_ai')
   or (pronamespace='public'::regnamespace and proname in ('v4_saved','v4_transition'))))`);
if (!installed.schema || installed.functions !== 6) {
  console.error(
    'Refusing to run: V4 is not installed locally (apply 01_install.sql once after db reset).',
  );
  process.exit(1);
}
const statusOf = () => psqlJson(`select v4_ai.manage('{"op":"status"}'::jsonb)`);
const initial = statusOf();
const attemptsAtStart = Number(psql('select count(*) from v4_ai.attempt'));
const initialOk =
  initial.mode === 'paused' &&
  initial.used === 0 &&
  initial.reserved === 0 &&
  initial.charged === 0 &&
  initial.available === 0 &&
  initial.calls_left === 0 &&
  initial.revision === 0 &&
  initial.patients === null &&
  attemptsAtStart === 0;
console.log(
  `Preflight: mode ${initial.mode}, used ${initial.used}, reserved ${initial.reserved}, charged ${initial.charged}, ` +
    `available ${initial.available}, calls_left ${initial.calls_left}, revision ${initial.revision}, ` +
    `members ${initial.patients?.length ?? 0}, attempts ${attemptsAtStart}`,
);
if (!initialOk) {
  console.error('Refusing to run: V4 is not freshly installed (db reset, install once, then run).');
  process.exit(1);
}

// 02_verify.sql (read-only) against proof/SQL.json, before any test row.
const proof = JSON.parse(readFileSync(path.join(PKG, 'proof/SQL.json'), 'utf8'));
const verifySql = readFileSync(path.join(PKG, 'sql/02_verify.sql'), 'utf8');
const verify = JSON.parse(psql(verifySql).split('\n').filter(Boolean).at(-1));
const verifyDiffs = [];
for (const [name, want] of Object.entries(proof.settings_from_02)) {
  const got = verify.api?.[name];
  if (!got) {
    verifyDiffs.push(`${name}: missing`);
    continue;
  }
  for (const k of ['body', 'owner', 'definer', 'execute', 'settings'])
    if (!isDeepStrictEqual(got[k], want[k])) verifyDiffs.push(`${name}.${k}`);
}
if (Object.keys(verify.api ?? {}).length !== 6) verifyDiffs.push('function count ≠ 6');
if (verify.tables !== 2) verifyDiffs.push(`tables ${verify.tables}`);
if (verify.rls !== true) verifyDiffs.push('rls not true');
if (verify.forbidden_direct !== 0) verifyDiffs.push(`forbidden_direct ${verify.forbidden_direct}`);
for (const [k, v] of Object.entries(proof.initial))
  if (!isDeepStrictEqual(verify.status?.[k], v)) verifyDiffs.push(`status.${k}`);
const triggers = Number(
  psql(`select count(*) from pg_trigger where not tgisinternal and tgrelid in
  (select oid from pg_class where relnamespace='v4_ai'::regnamespace)`),
);
if (triggers !== 1) verifyDiffs.push(`triggers ${triggers}`);
console.log(
  `02_verify vs proof/SQL.json: ${verifyDiffs.length ? verifyDiffs.join(', ') : 'identical'}`,
);

// --- Synthetic accounts ------------------------------------------------------
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, SERVICE, opts);
const PASSWORD = 'v4-rehearsal-local-only';
async function account(email) {
  const created = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  let user = created.data?.user;
  if (!user) {
    const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
    if (error) throw new Error(`Setup failed (list users): ${error.message}`);
    user = data.users.find((u) => u.email === email);
    if (!user) throw new Error(`Setup failed (create account): ${created.error?.message}`);
  }
  const client = createClient(URL_, ANON, opts);
  const signIn = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signIn.error) throw new Error(`Setup failed (sign in): ${signIn.error.message}`);
  return { id: user.id, token: signIn.data.session.access_token };
}
const A = await account('v4-patient-a@access.test');
const B = await account('v4-patient-b@access.test');
const D = await account('v4-doctor-active@access.test');
const DI = await account('v4-doctor-inactive@access.test');

// --- Fabricated rows, written by the local owner ---------------------------
const W = Object.fromEntries(
  ['one', 'two', 'unused', 'legacy', 'reserve'].map((k) => [k, randomUUID()]),
);
const AS = Object.fromEntries(Object.keys(W).map((k) => [k, randomUUID()]));
const provenance = JSON.stringify(
  Object.fromEntries(
    ['necrotic_pct', 'slough_pct', 'granulation_pct', 'infection', 'moisture', 'edge', 'notes'].map(
      (f) => [f, { source: 'model_confirmed' }],
    ),
  ),
);
psql(`begin;
insert into public.users(user_id,email,name) values
 (${uuid(A.id)},'v4-patient-a@access.test','Rehearsal A'),
 (${uuid(B.id)},'v4-patient-b@access.test','Rehearsal B') on conflict (user_id) do nothing;
insert into public.doctors(user_id,display_name,active) values
 (${uuid(D.id)},'Rehearsal Active',true),(${uuid(DI.id)},'Rehearsal Inactive',false)
 on conflict (user_id) do update set active=excluded.active;
${Object.keys(W)
  .map(
    (
      k,
    ) => `insert into public.wounds(id,user_id,image_url) values (${uuid(W[k])},${uuid(A.id)},'v4-rehearsal/placeholder.png');
insert into public.time_assessments(id,user_id,wound_id,granulation_pct,slough_pct,necrotic_pct,infection,moisture,edge,notes,field_provenance)
 values (${uuid(AS[k])},${uuid(A.id)},${uuid(W[k])},60,30,10,'Not infected','Moderate','Advancing','Fabricated rehearsal note.',${lit(provenance)}::jsonb);`,
  )
  .join('\n')}
commit;`);

// Historical (pre-V4) result on the legacy pair: retrieval + ready snapshot.
const legacyHash = hex();
const legacyRec = { fabricated: true, summary: 'Fabricated historical result for rehearsal.' };
const legacyRetrieval = randomUUID();
psql(`begin;
insert into public.retrieval_snapshots(id,assessment_id,user_id,assessment_hash,fingerprint_version,kb_release_id,kb_revision,retrieval_config_id,status)
 values (${uuid(legacyRetrieval)},${uuid(AS.legacy)},${uuid(A.id)},${lit(legacyHash)},'v4-rehearsal','v4-rehearsal','v4-rehearsal','v4-rehearsal','pending');
insert into public.recommendation_snapshots(assessment_id,retrieval_snapshot_id,user_id,assessment_hash,trigger_kind,status,recommendation,
 content_sha256,model,prompt_version,rules_version,validator_version,completed_at)
 values (${uuid(AS.legacy)},${uuid(legacyRetrieval)},${uuid(A.id)},${lit(legacyHash)},'initial','ready',${lit(JSON.stringify(legacyRec))}::jsonb,
 ${lit(sha(JSON.stringify(legacyRec)))},'fabricated-none','v4-rehearsal','v4-rehearsal','v4-rehearsal',now());
commit;`);

// Owner configuration: fresh capability (only its hash stored), test release.
const CAP = hex();
const RELEASE = hex();
const manage = (op) =>
  psqlJson(
    `select v4_ai.manage(${lit(JSON.stringify({ ...op, revision: statusOf().revision }))}::jsonb)`,
  );
const inADay = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
manage({
  op: 'configure',
  budget: 500000,
  calls: 10,
  expires: inADay,
  release: RELEASE,
  capability_sha: sha(CAP),
});
manage({
  op: 'allow',
  subject: A.id,
  tier: 'patient',
  daily: 30,
  expires: inADay,
  v3_excluded_until: inADay,
});

// One valid non-empty saved V4 result on pair "one", built from the row itself.
const ATT = randomUUID();
const DELIVERY = randomUUID();
const CTX = hex();
const ASHA = hex();
const REQ = hex();
const RESP = hex();
const SOURCE = JSON.stringify({
  provenance: { context_sha256: CTX },
  marker: SOURCE_MARKER,
  parents: [],
});
psql(`begin;
with a as (select * from public.time_assessments where id=${uuid(AS.one)}),
c as (select jsonb_build_object(
  'processing_state','ready','review_state','UNREVIEWED_RESEARCH',
  'native_contract_version','verdasense.serving.v4','serving_snapshot_version','4',
  'transport_contract_version','verdasense.recommendation.v1',
  'assessment',jsonb_build_object('id',a.id,'sha256',${lit(ASHA)},'fields',v4_ai.input(a),'field_provenance',a.field_provenance),
  'generation',jsonb_build_object('release',${lit(RELEASE)},'scd_revision','research-v4/1',
    'admission_attempt_id',${lit(ATT)},'request_sha256',${lit(REQ)},'response_sha256',${lit(RESP)}),
  'evidence_identity',jsonb_build_object('context_sha256',${lit(CTX)},'retrieval_snapshot_id',${lit(DELIVERY)}),
  'independent_action','Fabricated rehearsal text; not clinical.',
  'clinical_output',jsonb_build_object('summary','Fabricated rehearsal output for access testing only.'))::text as body
 from a)
insert into v4_ai.attempt(id,assessment_id,owner_id,day,dispatched_at,completed_at,state,outcome,bound,reserved,charged,
 input_tokens,output_tokens,release,request_sha,response_sha,assessment_sha,delivery,source_json,source_sha,context_sha,
 content_json,content_sha,capture,timing)
select ${uuid(ATT)},${uuid(AS.one)},${uuid(A.id)},(clock_timestamp() at time zone interval '+08:00')::date,now(),now(),'settled','ready',1000,0,1234,
 900,300,${lit(RELEASE)},${lit(REQ)},${lit(RESP)},${lit(ASHA)},${uuid(DELIVERY)},${lit(SOURCE)},
 encode(sha256(convert_to(${lit(SOURCE)},'UTF8')),'hex'),${lit(CTX)},c.body,encode(sha256(convert_to(c.body,'UTF8')),'hex'),
 ${lit(`${CAPTURE_MARKER} fabricated provider capture, rehearsal only`)},'{"fabricated":true}'::jsonb from c;
commit;`);
const CONTENT = psql(`select content_json from v4_ai.attempt where id=${uuid(ATT)}`);

// --- Matrix (OWNER_GUIDE.md §1, same order and wording) ---------------------
const results = [];
const extras = [];
async function row(spec, run) {
  const before = fingerprint();
  let outcome;
  try {
    outcome = await run(before);
  } catch (e) {
    outcome = { pass: false, actual: `script error: ${scrub(e.message)}` };
  }
  const after = fingerprint();
  const unchanged = isDeepStrictEqual(before, after);
  const pass = outcome.pass && (outcome.allowChange || unchanged);
  const entry = {
    ...spec,
    pass,
    actual: outcome.actual,
    writes: unchanged ? 'none' : 'CHANGED',
    before: fpLine(before),
    after: fpLine(after),
  };
  results.push(entry);
  console.log(
    `${pass ? 'PASS' : 'FAIL'}  ${spec.n}. ${spec.actor} · ${spec.action} → ${entry.actual}; writes ${entry.writes}`,
  );
  return entry;
}
const extra = (check, pass, actual) => {
  extras.push({ check, pass, actual });
  console.log(`${pass ? 'PASS' : 'FAIL'}  (control) ${check} → ${actual}`);
};
const pair = (k) => ({ wound: W[k], assessment: AS[k] });

// 1
let savedA;
await row(
  {
    n: 1,
    actor: 'A',
    setup: 'Linked populated check, paused',
    action: '`v4_saved` correct pair',
    expected: 'Ready, matching non-empty result',
    remain: 'No ledger fields or writes',
  },
  async () => {
    const r = await rpc('v4_saved', pair('one'), { token: A.token });
    savedA = r;
    if (!r.ok) return { pass: false, actual: describe(r) };
    const raw = JSON.parse(r.data.raw ?? 'null');
    const match =
      r.data.state === 'ready' &&
      raw?.status === 'ready' &&
      raw.content_sha256 === sha(CONTENT) &&
      isDeepStrictEqual(raw.recommendation, JSON.parse(CONTENT)) &&
      Object.keys(raw.recommendation ?? {}).length > 0;
    const leaks = ledgerLeaks(r.data);
    const fields = [
      'owner',
      'wound_id',
      'assessment_id',
      'fields',
      'provenance',
      'state',
      'snapshot_id',
      'release',
      'raw',
    ].every((k) => k in r.data);
    return {
      pass: match && leaks.length === 0 && fields,
      actual: `state ${r.data.state}; result matches fixture ${match} (digest ${short(digest(r.data))}); expected fields ${fields}; ledger keys/markers: ${leaks.join(', ') || 'none'}`,
    };
  },
);
// 2
await row(
  {
    n: 2,
    actor: 'B',
    setup: 'Same A pair',
    action: 'Read saved',
    expected: 'Denied',
    remain: 'No A data or writes',
  },
  async () => {
    const r = await rpc('v4_saved', pair('one'), { token: B.token });
    return { pass: deniedBy(r, 'Unavailable'), actual: describe(r) };
  },
);
// 3
await row(
  {
    n: 3,
    actor: 'anon',
    setup: 'Same pair',
    action: 'Read saved',
    expected: 'No execute',
    remain: 'No payload or writes',
  },
  async () => {
    const r = await rpc('v4_saved', pair('one'));
    return { pass: noExecute(r), actual: describe(r) };
  },
);
// 4
await row(
  {
    n: 4,
    actor: 'Active D',
    setup: 'Same pair, paused',
    action: 'Read saved',
    expected: 'Same row and digest as A',
    remain: 'No costs, capture or mutation',
  },
  async () => {
    const r = await rpc('v4_saved', pair('one'), { token: D.token });
    if (!r.ok || !savedA?.ok) return { pass: false, actual: describe(r) };
    const same = digest(r.data) === digest(savedA.data);
    const leaks = ledgerLeaks(r.data);
    return {
      pass: same && leaks.length === 0,
      actual: `state ${r.data.state}; digest ${short(digest(r.data))} ${same ? '= A' : '≠ A'}; ledger keys/markers: ${leaks.join(', ') || 'none'}`,
    };
  },
);
// 5
await row(
  {
    n: 5,
    actor: 'Inactive Doctor',
    setup: 'No other rights',
    action: 'Read saved',
    expected: 'Denied',
    remain: 'No result or mutation',
  },
  async () => {
    const r = await rpc('v4_saved', pair('one'), { token: DI.token });
    return { pass: deniedBy(r, 'Unavailable'), actual: describe(r) };
  },
);
// 6
await row(
  {
    n: 6,
    actor: 'A and active D',
    setup: 'Wound 1 with assessment 2',
    action: 'Read saved',
    expected: 'Both denied',
    remain: 'No other result or mutation',
  },
  async () => {
    const wrong = { wound: W.one, assessment: AS.two };
    const a = await rpc('v4_saved', wrong, { token: A.token });
    const d = await rpc('v4_saved', wrong, { token: D.token });
    return {
      pass: deniedBy(a, 'Unavailable') && deniedBy(d, 'Unavailable'),
      actual: `A ${describe(a)}; D ${describe(d)}`,
    };
  },
);
// 7: authenticated role with no subject claim, set directly (PostgREST
// would reject an unsigned token before the function runs).
const noSubject = (call, headers) =>
  tryPsql(`begin; set local role authenticated;
select set_config('request.jwt.claims','{"role":"authenticated"}',true);
${headers ? `select set_config('request.headers',${lit(JSON.stringify(headers))},true);` : ''}
select ${call}; rollback;`);
await row(
  {
    n: 7,
    actor: 'No subject',
    setup: 'Missing Auth identity',
    action: 'Read saved',
    expected: 'Denied',
    remain: 'No result or mutation',
  },
  async () => {
    const r = noSubject(`public.v4_saved(${uuid(W.one)},${uuid(AS.one)})`);
    return {
      pass: !r.ok && /Unavailable/.test(r.err),
      actual: `psql (authenticated, no sub): ${scrub(psqlError(r))}`,
    };
  },
);
// 8
await row(
  {
    n: 8,
    actor: 'A',
    setup: 'Linked, valid capability, paused',
    action: 'Transition fetch',
    expected: 'Existing exact result and bound delivery for worker',
    remain: 'No capture, charges or writes',
  },
  async () => {
    const r = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: A.token, cap: CAP },
    );
    if (!r.ok) return { pass: false, actual: describe(r) };
    const { delivery, source_sha: sourceSha, context_sha: contextSha, ...info } = r.data;
    const sameResult = digest(info) === digest(savedA.data);
    const bound = delivery === SOURCE && sourceSha === sha(delivery) && contextSha === CTX;
    const leaks = ledgerLeaks(info).concat(
      ledgerLeaks(r.data, ['capture', 'charged', 'reserved', 'timing', 'budget']).filter(
        (k) => k !== 'source marker',
      ),
    );
    return {
      pass: sameResult && bound && leaks.length === 0,
      actual: `state ${r.data.state}; result = saved read ${sameResult}; delivery bound (source and context hashes) ${bound}; capture/charges: ${leaks.join(', ') || 'none'}`,
    };
  },
);
// 9
await row(
  {
    n: 9,
    actor: 'A',
    setup: 'Omit capability, then use different valid-length value',
    action: 'Transition fetch',
    expected: 'Both denied',
    remain: 'No delivery or writes',
  },
  async () => {
    const none = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: A.token },
    );
    const other = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: A.token, cap: hex() },
    );
    return {
      pass: deniedBy(none, 'Denied') && deniedBy(other, 'Denied'),
      actual: `omitted ${describe(none)}; other value ${describe(other)}`,
    };
  },
);
// 10
await row(
  {
    n: 10,
    actor: 'B',
    setup: 'Valid capability, foreign A assessment',
    action: 'Transition fetch',
    expected: 'Denied',
    remain: 'No disclosure or writes',
  },
  async () => {
    const r = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: B.token, cap: CAP },
    );
    return { pass: deniedBy(r, 'Denied'), actual: describe(r) };
  },
);
// 11
await row(
  {
    n: 11,
    actor: 'A',
    setup: 'Valid capability, wrong pairing',
    action: 'Transition fetch',
    expected: 'Denied',
    remain: 'No disclosure or writes',
  },
  async () => {
    const r = await rpc(
      'v4_transition',
      { wound: W.one, assessment: AS.two, x: { op: 'fetch' } },
      { token: A.token, cap: CAP },
    );
    return { pass: deniedBy(r, 'Denied'), actual: describe(r) };
  },
);
// 12
await row(
  {
    n: 12,
    actor: 'D and inactive Doctor',
    setup: 'Valid capability, A pair',
    action: 'Transition fetch',
    expected: 'Both denied',
    remain: 'No delivery or writes',
  },
  async () => {
    const d = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: D.token, cap: CAP },
    );
    const di = await rpc(
      'v4_transition',
      { ...pair('one'), x: { op: 'fetch' } },
      { token: DI.token, cap: CAP },
    );
    return {
      pass: deniedBy(d, 'Denied') && deniedBy(di, 'Denied'),
      actual: `D ${describe(d)}; inactive ${describe(di)}`,
    };
  },
);
// 13
await row(
  {
    n: 13,
    actor: 'anon and no subject',
    setup: 'Valid capability',
    action: 'Transition fetch',
    expected: 'Denied',
    remain: 'No payload or writes',
  },
  async () => {
    const a = await rpc('v4_transition', { ...pair('one'), x: { op: 'fetch' } }, { cap: CAP });
    const n = noSubject(
      `public.v4_transition(${uuid(W.one)},${uuid(AS.one)},'{"op":"fetch"}'::jsonb)`,
      { 'x-v4-cap': CAP },
    );
    return {
      pass: noExecute(a) && !n.ok && /Denied/.test(n.err),
      actual: `anon ${describe(a)}; no subject (psql) ${scrub(psqlError(n))}`,
    };
  },
);

// Reserve/send payloads, built from the pair's own saved read (exact fields).
async function reservePayload(k) {
  const base = await rpc('v4_saved', pair(k), { token: A.token });
  if (!base.ok) throw new Error(`saved read for payload: ${base.message}`);
  const ctx = hex();
  const source = JSON.stringify({
    provenance: { context_sha256: ctx },
    marker: SOURCE_MARKER,
    parents: [],
  });
  return {
    op: 'reserve',
    release: RELEASE,
    fields: base.data.fields,
    provenance: base.data.provenance,
    bound: 1000,
    request_sha: hex(),
    assessment_sha: hex(),
    context_sha: ctx,
    source_json: source,
    source_sha: sha(source),
    delivery: randomUUID(),
  };
}
const attemptsFor = (k) =>
  Number(psql(`select count(*) from v4_ai.attempt where assessment_id=${uuid(AS[k])}`));

// 14
await row(
  {
    n: 14,
    actor: 'A',
    setup: 'Paused, unused exact pair, valid capability',
    action: 'Transition reserve',
    expected: 'Ineligible',
    remain: 'No new attempt or hold',
  },
  async () => {
    const x = await reservePayload('unused');
    const r = await rpc('v4_transition', { ...pair('unused'), x }, { token: A.token, cap: CAP });
    const n = attemptsFor('unused');
    return { pass: ineligible(r) && n === 0, actual: `${describe(r)}; attempts for pair ${n}` };
  },
);

// Historical read (paused), then the reserve and the isolated reservation in
// a short local enabled window, then pause again before the send (row 15).
const legacyRead = await rpc('v4_saved', pair('legacy'), { token: A.token });
const legacyFp = fingerprint();
const legacyPayload = await reservePayload('legacy');
const reservePayloadR = await reservePayload('reserve');
const started = manage({ op: 'start' });
extra(
  'owner start (local window for rows 16 and 15)',
  started.mode === 'enabled',
  `mode ${started.mode}`,
);
const legacyReserve = await rpc(
  'v4_transition',
  { ...pair('legacy'), x: legacyPayload },
  { token: A.token, cap: CAP },
);
const legacyAfter = fingerprint();
// Positive control: same caller, same window, a pair with no history.
const reserved = await rpc(
  'v4_transition',
  { ...pair('reserve'), x: reservePayloadR },
  { token: A.token, cap: CAP },
);
extra(
  'reserve on an unused pair while enabled (positive control for rows 14 and 16)',
  reserved.ok && reserved.data?.state === 'reserved' && reserved.data?.reserved > 0,
  reserved.ok ? `state ${reserved.data.state}, hold ${reserved.data.reserved}` : describe(reserved),
);
const stopped = psqlJson(`select v4_ai.manage('{"op":"stop"}'::jsonb)`);
extra('owner stop', stopped.mode === 'paused', `mode ${stopped.mode}, held ${stopped.reserved}`);

// 15
await row(
  {
    n: 15,
    actor: 'A',
    setup: 'Paused, existing valid reservation',
    action: 'Transition send',
    expected: 'Ineligible',
    remain: 'No send marker or hold change',
  },
  async () => {
    if (!reserved.ok) return { pass: false, actual: 'no reservation to test (control failed)' };
    const x = {
      op: 'send',
      attempt: reserved.data.attempt,
      request_sha: reservePayloadR.request_sha,
      release: RELEASE,
      fields: reservePayloadR.fields,
      provenance: reservePayloadR.provenance,
    };
    const r = await rpc('v4_transition', { ...pair('reserve'), x }, { token: A.token, cap: CAP });
    const st =
      psqlJson(`select jsonb_build_object('state',state,'sent',dispatched_at is not null,'hold',reserved)
      from v4_ai.attempt where id=${uuid(reserved.data.attempt)}`);
    return {
      pass:
        ineligible(r) && st.state === 'reserved' && !st.sent && st.hold === reserved.data.reserved,
      actual: `${describe(r)}; attempt ${st.state}, send marker ${st.sent}, hold unchanged ${st.hold === reserved.data.reserved}`,
    };
  },
);
// 16
await row(
  {
    n: 16,
    actor: 'A',
    setup: 'Prior historical result',
    action: 'Read then try reserve locally',
    expected: 'Legacy read, no new admission',
    remain: 'Historical row intact',
  },
  async () => {
    const legacyOk =
      legacyRead.ok &&
      legacyRead.data.state === 'legacy' &&
      legacyRead.data.legacy?.status === 'ready' &&
      isDeepStrictEqual(legacyRead.data.legacy?.recommendation, legacyRec);
    const intact =
      legacyFp.protected_fp === legacyAfter.protected_fp &&
      legacyFp.attempt_fp === legacyAfter.attempt_fp;
    return {
      pass: legacyOk && ineligible(legacyReserve) && attemptsFor('legacy') === 0 && intact,
      actual: `read ${legacyRead.ok ? `state ${legacyRead.data.state}, status ${legacyRead.data.legacy?.status}` : describe(legacyRead)}; reserve while enabled ${describe(legacyReserve)}; attempts for pair ${attemptsFor('legacy')}; history and attempts unchanged ${intact}`,
    };
  },
);
// 17
await row(
  {
    n: 17,
    actor: 'API roles',
    setup: 'anon, authenticated, authenticator, service role',
    action: 'Inspect effective privileges and try private tables and management',
    expected: 'Denied',
    remain: 'No private read, writes or configuration changes',
  },
  async () => {
    const roles = ['anon', 'authenticated', 'authenticator', 'service_role'];
    const priv = psqlJson(`select jsonb_object_agg(r.rolname, jsonb_build_object(
      'schema_usage',has_schema_privilege(r.oid,'v4_ai','USAGE'),
      'table_any',(select bool_or(has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))
         from pg_class c where c.relnamespace='v4_ai'::regnamespace and c.relkind='r'),
      'private_execute',(select bool_or(has_function_privilege(r.oid,p.oid,'EXECUTE')) from pg_proc p where p.pronamespace='v4_ai'::regnamespace),
      'public_rpc',(select jsonb_agg(p.proname order by p.proname) from pg_proc p where p.pronamespace='public'::regnamespace
         and p.proname in ('v4_saved','v4_transition') and has_function_privilege(r.oid,p.oid,'EXECUTE'))))
      from pg_roles r where r.rolname in (${roles.map(lit).join(',')})`);
    const publicGrants = Number(
      psql(`select count(*) from pg_proc p, aclexplode(p.proacl) a
      where a.grantee=0 and (p.pronamespace='v4_ai'::regnamespace or (p.pronamespace='public'::regnamespace and p.proname in ('v4_saved','v4_transition')))`),
    );
    const schemaPublic = Number(
      psql(
        `select count(*) from pg_namespace n, aclexplode(n.nspacl) a where n.nspname='v4_ai' and a.grantee=0`,
      ),
    );
    const defaultAcls = Number(
      psql(`select count(*) from pg_default_acl where defaclnamespace='v4_ai'::regnamespace`),
    );
    const catalogOk =
      roles.every((r) => !priv[r].schema_usage && !priv[r].table_any && !priv[r].private_execute) &&
      roles.every((r) =>
        isDeepStrictEqual(
          priv[r].public_rpc,
          r === 'authenticated' ? ['v4_saved', 'v4_transition'] : null,
        ),
      ) &&
      publicGrants === 0 &&
      schemaPublic === 0 &&
      defaultAcls === 0;
    // Direct attempts as each role (psql SET ROLE).
    const tries = [
      'select count(*) from v4_ai.attempt',
      'update v4_ai.allowance set daily=1',
      `select v4_ai.manage('{"op":"status"}'::jsonb)`,
    ];
    const direct = [];
    let directOk = true;
    for (const role of roles)
      for (const t of tries) {
        const r = tryPsql(`begin; set local role ${role}; ${t}; rollback;`);
        const setRoleBlocked = !r.ok && /permission denied to set role/i.test(r.err);
        const refused = !r.ok && /permission denied for (schema|table|function)/i.test(r.err);
        if (setRoleBlocked)
          direct.push(`${role}: SET ROLE not allowed for postgres (catalog only)`);
        else if (!refused) {
          directOk = false;
          direct.push(`${role} ${t.split(' ')[0]}: ${r.ok ? 'ALLOWED' : scrub(psqlError(r))}`);
        }
      }
    // Through the API: private schema not exposed, no management RPC.
    const api = [];
    let apiOk = true;
    for (const [who, as] of [
      ['anon', {}],
      ['authenticated', { token: A.token }],
      ['service_role', { key: SERVICE }],
    ]) {
      const table = await rest('/rest/v1/attempt?select=*', {
        method: 'GET',
        ...as,
        headers: { 'Accept-Profile': 'v4_ai' },
      });
      const mgmt = await rest('/rest/v1/rpc/manage', {
        body: { x: { op: 'status' } },
        ...as,
        headers: { 'Content-Profile': 'v4_ai' },
      });
      const pub = await rest('/rest/v1/rpc/manage', { body: { x: { op: 'status' } }, ...as });
      const ok = !table.ok && !mgmt.ok && !pub.ok;
      apiOk &&= ok;
      api.push(
        `${who} ${[table, mgmt, pub].map((r) => (r.ok ? 'ALLOWED' : (r.code ?? r.status))).join('/')}`,
      );
    }
    return {
      pass: catalogOk && directOk && apiOk,
      actual:
        `catalog: no usage/table/private execute for 4 roles ${catalogOk}, public RPC execute authenticated only, PUBLIC grants ${publicGrants}, default ACLs ${defaultAcls}; ` +
        `direct SET ROLE tries (${roles.length}×${tries.length}): ${direct.length ? direct.join('; ') : 'all permission denied'}; ` +
        `API (table/private RPC/public RPC): ${api.join(', ')}`,
    };
  },
);
// 18: refusal only; the empty-copy removal test is not part of this run.
await row(
  {
    n: 18,
    actor: 'Owner',
    setup: 'Synthetic history retained, paused',
    action: 'Test removal guard only in disposable lab',
    expected: 'Refusal',
    remain: 'All populated records retained',
  },
  async () => {
    const r = tryPsql(readFileSync(path.join(PKG, 'sql/04_remove.sql'), 'utf8'));
    const still = psqlJson(`select jsonb_build_object('schema',to_regnamespace('v4_ai') is not null,
      'functions',(select count(*) from pg_proc where pronamespace=to_regnamespace('v4_ai')
        or (pronamespace='public'::regnamespace and proname in ('v4_saved','v4_transition'))))`);
    return {
      pass:
        !r.ok && /Retain V4\. Pause instead/.test(r.err) && still.schema && still.functions === 6,
      actual: `${r.ok ? 'REMOVED' : scrub(psqlError(r))}; schema kept ${still.schema}, functions ${still.functions}`,
    };
  },
);

const final = statusOf();
extra(
  'final owner status',
  final.mode === 'paused',
  `mode ${final.mode}, used ${final.used}, reserved ${final.reserved}, charged ${final.charged}, members ${final.patients?.length ?? 0}`,
);

// --- Report (sanitized) -----------------------------------------------------
const passed = results.filter((r) => r.pass).length;
const allOk = passed === results.length && extras.every((e) => e.pass) && verifyDiffs.length === 0;
console.log(
  `\n${passed}/${results.length} matrix rows passed; controls ${extras.filter((e) => e.pass).length}/${extras.length}`,
);
mkdirSync(OUT, { recursive: true });
const report = {
  run: new Date().toISOString(),
  stack: 'local (127.0.0.1)',
  verify_vs_proof: verifyDiffs.length ? verifyDiffs : 'identical',
  initial: {
    mode: initial.mode,
    used: initial.used,
    reserved: initial.reserved,
    charged: initial.charged,
    available: initial.available,
    calls_left: initial.calls_left,
    members: initial.patients?.length ?? 0,
  },
  passed,
  total: results.length,
  rows: results,
  controls: extras,
  final: {
    mode: final.mode,
    used: final.used,
    reserved: final.reserved,
    charged: final.charged,
    members: final.patients?.length ?? 0,
  },
};
const text = JSON.stringify(report, null, 2);
if (text.includes(CAP) || text.includes(sha(CAP)) || text.includes(A.id) || text.includes(ATT))
  throw new Error('Report would contain a key or an ID; not written.');
writeFileSync(path.join(OUT, 'v4-checks.json'), text);
writeFileSync(
  path.join(OUT, 'v4-checks.md'),
  [
    `# V4 matrix (OWNER_GUIDE.md §1), local run ${report.run.slice(0, 10)}`,
    '',
    `**${passed}/${results.length} passed.** 02_verify vs proof: ${report.verify_vs_proof === 'identical' ? 'identical' : verifyDiffs.join(', ')}.`,
    '',
    '| # | Actor | Local setup | Action | Expected | Must remain absent or unchanged | Owner result |',
    '|---|---|---|---|---|---|---|',
    ...results.map(
      (r) =>
        `| ${r.n} | ${r.actor} | ${r.setup} | ${r.action} | ${r.expected} | ${r.remain} | ${r.pass ? 'PASS' : '**FAIL**'}: ${r.actual.replace(/\|/g, '\\|')}; writes ${r.writes} |`,
    ),
    '',
    '## Controls',
    '',
    ...extras.map((e) => `- ${e.pass ? 'PASS' : '**FAIL**'} ${e.check}: ${e.actual}`),
    '',
  ].join('\n'),
);
console.log('Wrote tests/access/v4/results/v4-checks.{json,md} (gitignored).');
process.exit(allOk ? 0 : 1);
