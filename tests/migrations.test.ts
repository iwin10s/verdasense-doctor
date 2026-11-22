/**
 * Static guards on supabase/migrations (stage 5 step 1; nothing is applied
 * from here). They catch rule breaks before the owner runs the SQL:
 * area stays derived (no wound_area_cm2), no anon access, the patient
 * app's existing policies are never dropped or altered, and every new
 * table has RLS on.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'supabase/migrations');
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort();
const sql = (f: string) => readFileSync(path.join(dir, f), 'utf8');
const code = (f: string) => sql(f).replace(/--.*$/gm, ''); // ignore comments

describe('supabase migrations (stage 5 step 1)', () => {
  it('exist and are ordered', () => {
    expect(files.length).toBeGreaterThanOrEqual(4);
    expect(files.every((f) => /^\d{14}_[a-z_]+\.sql$/.test(f))).toBe(true);
  });
  it.each(files)('%s: never mentions wounds.wound_area_cm2', (f) => {
    expect(sql(f)).not.toMatch(/wound_area_cm2/);
  });
  it.each(files)('%s: no grant to anon, no policy for anon or public', (f) => {
    expect(code(f)).not.toMatch(/grant[^;]*\bto\s+[^;]*\banon\b/i);
    expect(code(f)).not.toMatch(/create policy[^;]*\bto\s+(anon|public)\b/i);
  });
  it.each(files)('%s: never drops or alters an existing policy', (f) => {
    expect(code(f)).not.toMatch(/\b(drop|alter)\s+policy\b/i);
  });
  it('every created table has row level security enabled', () => {
    const all = files.map(code).join('\n');
    const tables = [...all.matchAll(/create table\s+public\.(\w+)/gi)].map((m) => m[1]);
    expect(tables.sort()).toEqual(['doctor_notes', 'doctors']);
    for (const t of tables)
      expect(all).toMatch(new RegExp(`alter table public\\.${t} enable row level security`, 'i'));
  });
  it('doctor access to patient-app tables is SELECT only', () => {
    const read = code('20261122120002_doctor_read_access.sql');
    const policies = [...read.matchAll(/create policy[\s\S]*?;/gi)].map((m) => m[0]);
    expect(policies.length).toBe(7);
    expect(policies.every((p) => /for select to authenticated/i.test(p))).toBe(true);
  });
  it('doctor_notes UPDATE: any active doctor (decision 3), not only the author', () => {
    const notes = code('20261122120003_doctor_notes.sql');
    const update = notes.match(/create policy[^;]*for update[^;]*;/i)?.[0] ?? '';
    expect(update).toMatch(/"doctor_notes: doctors edit"/);
    expect(update).toMatch(/using \(public\.is_doctor\(\)\)/);
    expect(update).not.toMatch(/doctor_id\s*=\s*\(select auth\.uid\(\)\)/);
    expect(notes).toMatch(/grant update \(body\) on public\.doctor_notes to authenticated/);
  });
  it('doctor_notes INSERT is narrowed to wound_id, patient_id, doctor_id, body', () => {
    const narrow = code('20261122120005_doctor_notes_insert_columns.sql');
    expect(narrow).toMatch(/revoke insert on public\.doctor_notes from authenticated/i);
    const grant = narrow.match(
      /grant insert \(([^)]*)\) on public\.doctor_notes to authenticated/i,
    );
    expect(
      grant?.[1]
        ?.split(',')
        .map((c) => c.trim())
        .sort(),
    ).toEqual(['body', 'doctor_id', 'patient_id', 'wound_id']);
    // Revoke comes before the column grant, so the grant is what remains.
    expect(narrow.search(/revoke insert/i)).toBeLessThan(narrow.search(/grant insert/i));
    expect(narrow).not.toMatch(/\b(updated_by|updated_at|created_at)\b/);
  });
  it('appointments is not constrained in stage 5 (status check is backlog)', () => {
    expect(files.some((f) => /appointments_status/.test(f))).toBe(false);
  });
  it('appointment statuses stay the lowercase values the app writes', () => {
    const all = files.map(code).join('\n');
    expect(all).not.toMatch(/'Confirmed'|'Cancelled'/);
  });
});
