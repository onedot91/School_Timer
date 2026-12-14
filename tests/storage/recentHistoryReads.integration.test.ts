import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { splitStorageState } from '../../src/lib/storageV2Codec.js';

// storage_recent_history_reads.sql: change reads build only the recent coin history in SQL instead of
// turning every ledger row into JSON and dropping most of it afterwards (2026-12-07 memory stalls).
// The responses must carry the same rows. History rows may come in another order (the browser sorts them by
// sort_order), so history arrays are compared after sorting by resource_key.
const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
const json = (value: unknown) => `${literal(JSON.stringify(value))}::jsonb`;
const students = Array.from({ length: 23 }, (_, index) => index + 1);

test('real PostgreSQL: recent-history change reads match the previous responses and roll back cleanly', {
  skip: process.env.STORAGE_AUCTION_PSQL_TEST !== '1', timeout: 120_000,
}, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'school-recent-history-'));
  const invoke = (program: string, args: string[], input?: string) => execFileSync(program, args, {
    input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
  });
  invoke('initdb', ['-D', `${directory}/data`, '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  invoke('pg_ctl', ['-D', `${directory}/data`, '-l', `${directory}/postgres.log`, '-o', `-F -h '' -k ${directory} -p 55492`, '-w', 'start']);
  const args = ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-h', directory, '-p', '55492', '-U', 'postgres', '-d', 'postgres'];
  const query = (sql: string) => invoke('psql', args, sql).trim();
  const sqlFile = async (file: string) => query(await readFile(new URL(`../../supabase/${file}`, import.meta.url), 'utf8'));
  try {
    query('create role anon; create role authenticated; create role service_role;');
    for (const file of ['app_settings.sql', 'classword.sql', 'library_competition.sql', 'storage_v2.sql', 'storage_today_friend_v2.sql', 'storage_rewards_v2.sql',
      'newspaper_questions.sql', 'storage_classword_v2.sql', 'storage_audit_v2.sql', 'storage_scoped_v2.sql', 'storage_read_performance.sql',
      'storage_library_placement_v2.sql', 'storage_scoped_polling.sql', 'storage_scope_history_read_performance.sql', 'storage_scoped_read_execution.sql', 'storage_snapshot_execution.sql',
      'storage_ancestor_locks.sql', 'storage_command_round_trips.sql', 'storage_scope_read_buffers.sql', 'storage_student_read_gate.sql', 'storage_student_changes.sql', 'storage_teacher_history_window.sql', 'storage_student_history_window.sql']) {
      await sqlFile(file);
    }
    const bodies = () => JSON.parse(query(`select jsonb_object_agg(oid::regprocedure::text,md5(prosrc)) from pg_proc
      where pronamespace='public'::regnamespace and proname in ('storage_load_scope','storage_load_scope_changes','storage_load_teacher_changes_v2')`)) as Record<string, string>;
    // The production bodies on 2026-12-07; the patch refuses any other version.
    const production = {
      'storage_load_scope(jsonb)': '8989e478b4e372f8d47aedeac36ec4f7',
      'storage_load_scope_changes(jsonb,jsonb)': '3853ce5e5c8b18362d5528121c15223b',
      'storage_load_teacher_changes_v2(jsonb)': 'b98fe8b08caaa885da7df5699af23468',
    };
    assert.deepEqual(bodies(), production);

    const recent = new Date(Date.now() - 86_400_000).toISOString();
    const old = '2026-01-05T00:00:00.000Z';
    const entry = (id: string, studentNumber: number, createdAt: string) => ({ id, studentNumber, delta: 1, before: 100, after: 101, reason: 'manual', createdAt });
    const source = {
      currencyBalances: Object.fromEntries(students.map(s => [s, 1000])),
      currencyHistory: Object.fromEntries(students.map(s => [s, [
        ...Array.from({ length: 6 }, (_, index) => entry(`old-${s}-${index}`, s, old)),
        entry(`recent-${s}`, s, recent),
      ]])),
      studentEconomy: Object.fromEntries(students.map(s => [s, { note: `합성 ${s}` }])),
      studentLife: { letters: [{ id: 'mail-1', recipient: 5, content: '합성' }, { id: 'mail-2', recipient: 3, content: '합성' }] },
      retained: 'synthetic untouched data',
    };
    const encoded = splitStorageState(source);
    query(`insert into app_settings(id,value,updated_at) values('school-timer-main',${json(source)},${literal(old)});
      select storage_set_maintenance(true);
      select storage_bootstrap(${literal(old)},${json(source)},${json(encoded.resources)},${json(encoded.wallets)},${json(encoded.history)});
      select storage_set_maintenance(false,true);
      update storage_resources set deleted=true, revision=revision+1 where resource_key='/studentLife/letters/@mail-2';`);
    assert.equal(query('select count(*) from storage_resources where deleted'), '1');

    const scope = { resources: [{ path: '/studentEconomy', students: [5] }], wallets: [5], history: [5], writeResources: [], writeWallets: [] };
    const responses = () => {
      const full = JSON.parse(query(`select storage_load_scope_changes(${json(scope)},null)`)) as { manifest: Record<string, string> };
      const studentKnown = { ...full.manifest, 'wallet:5': 'stale' };
      const teacherFull = JSON.parse(query('select storage_load_teacher_changes_v2(null)')) as { manifest: Record<string, string> };
      const teacherKnown = { ...teacherFull.manifest, 'wallet:3': 'stale', 'wallet:5': 'stale' };
      return {
        full,
        changed: JSON.parse(query(`select storage_load_scope_changes(${json(scope)},${json(studentKnown)})`)) as unknown,
        teacherFull,
        unchanged: JSON.parse(query(`select storage_load_teacher_changes_v2(${json(teacherFull.manifest)})`)) as unknown,
        allChanged: JSON.parse(query("select storage_load_teacher_changes_v2('{}')")) as unknown,
        mixed: JSON.parse(query(`select storage_load_teacher_changes_v2(${json({ ...teacherKnown, 'resource:studentLife': 'stale' })})`)) as unknown,
        teacherChanged: JSON.parse(query(`select storage_load_teacher_changes_v2(${json(teacherKnown)})`)) as unknown,
        commandSnapshot: JSON.parse(query(`select storage_load_scope(${json(scope)})`)) as unknown,
      };
    };
    // Sort every history array by resource_key so the comparison ignores row order only.
    const sorted = (value: unknown): unknown => Array.isArray(value) ? value.map(sorted)
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
        key === 'history' && Array.isArray(item) ? [...item].map(sorted).sort((a, b) => String(Reflect.get(Object(a), 'resource_key')).localeCompare(String(Reflect.get(Object(b), 'resource_key')))) : sorted(item)]))
      : value;
    const historyIds = (value: unknown) => [...JSON.stringify(value).matchAll(/"entry_id":\s*"([^"]+)"/g)].map(match => match[1]).sort();
    const before = sorted(responses()) as ReturnType<typeof responses>;
    assert.deepEqual(historyIds(before.changed), ['recent-5']);
    assert.deepEqual(historyIds(before.teacherChanged), ['recent-3', 'recent-5']);
    assert.equal(historyIds(before.commandSnapshot).length, 7, 'Commands keep the full ledger of their student');

    await sqlFile('storage_recent_history_reads.sql');
    const patched = bodies();
    assert.equal(patched['storage_load_scope(jsonb)'], production['storage_load_scope(jsonb)'], 'Command snapshots are unchanged');
    assert.notEqual(patched['storage_load_scope_changes(jsonb,jsonb)'], production['storage_load_scope_changes(jsonb,jsonb)']);
    assert.notEqual(patched['storage_load_teacher_changes_v2(jsonb)'], production['storage_load_teacher_changes_v2(jsonb)']);
    // Reads now ask SQL for the recent window instead of the full ledger.
    assert.equal(query("select count(*) from pg_proc where proname in ('storage_load_scope_changes','storage_load_teacher_changes_v2') and prosrc like '%storage_load_scope_recent_history(%' and prosrc not like '%storage_load_scope(%' and prosrc not like '%storage_recent_history_rows%'"), '2');
    assert.equal(query("select count(*) from pg_indexes where indexname='wallet_ledger_student_created'"), '1');

    assert.deepEqual(sorted(responses()), before, 'Responses carry the same rows after the patch');

    // The window function skips old rows without turning them into JSON.
    const window = JSON.parse(query(`select storage_load_scope_recent_history(${json(scope)},storage_teacher_history_since())`)) as unknown;
    assert.deepEqual(historyIds(window), ['recent-5']);

    // Re-applying is a no-op.
    const contracts = () => query("select jsonb_agg(jsonb_build_array(proname,md5(prosrc),proconfig) order by proname,oid) from pg_proc where pronamespace='public'::regnamespace;");
    const applied = contracts();
    await sqlFile('storage_recent_history_reads.sql');
    assert.equal(contracts(), applied);

    for (const role of ['anon', 'authenticated', 'service_role']) {
      assert.equal(query(`select has_function_privilege('${role}','storage_load_scope_recent_history(jsonb,timestamptz)','execute');`), 'f');
    }

    const teacherPrivileges = () => query("select proacl from pg_proc where oid='storage_load_teacher_changes_v2(jsonb)'::regprocedure");
    const privileges = teacherPrivileges();
    await sqlFile('storage_teacher_category_reads.sql');
    assert.equal(teacherPrivileges(), privileges);
    // Resource rows are keyed, and the codec orders array members by value.order and resource_key.
    const byKey = (result: ReturnType<typeof responses>) => Object.fromEntries(Object.entries(result).map(([name, row]) => {
      const snapshot = Reflect.get(Object(row), 'snapshot');
      if (snapshot && Array.isArray(snapshot.resources)) {
        snapshot.resources.sort((a: { resource_key: string }, b: { resource_key: string }) => a.resource_key.localeCompare(b.resource_key));
        snapshot.deletedKeys?.sort();
      }
      return [name, row];
    }));
    assert.deepEqual(byKey(sorted(responses()) as ReturnType<typeof responses>), byKey(structuredClone(before)), 'Teacher categories keep all fields, order bounds, revisions and tombstones');
    const optimized = contracts();
    await sqlFile('storage_teacher_category_reads.sql');
    assert.equal(contracts(), optimized);
    await sqlFile('storage_teacher_category_reads_rollback.sql');
    assert.equal(contracts(), applied);
    assert.deepEqual(sorted(responses()), before);

    await sqlFile('storage_recent_history_reads_rollback.sql');
    assert.deepEqual(bodies(), production);
    assert.equal(query("select count(*) from pg_proc where proname='storage_load_scope_recent_history'"), '0');
    assert.equal(query("select count(*) from pg_indexes where indexname='wallet_ledger_student_created'"), '0');
    assert.deepEqual(sorted(responses()), before, 'Rollback restores the same responses');
    assert.equal(query('select count(*) from wallet_ledger'), String(students.length * 7));
  } finally {
    invoke('pg_ctl', ['-D', `${directory}/data`, '-m', 'fast', '-w', 'stop']);
  }
});
