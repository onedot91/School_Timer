import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import pg from 'pg';
import { splitStorageState } from '../../src/lib/storageV2Codec.js';

// Before/after cost of change reads with a production-sized ledger (2026-12-07: 13,703 rows, 23 students,
// about 643 rows and 450 KB of JSON a student, 17% of rows in the last 14 days). Synthetic data only.
// Run: LC_ALL=C node --import tsx tests/storage/recentHistoryReadsBenchmark.ts
const categories = process.argv.includes('--teacher-categories');
const students = Array.from({ length: 23 }, (_, index) => index + 1);
const ROWS_PER_STUDENT = 643, RECENT_SHARE = 0.17, RUNS = 30;
const directory = await mkdtemp(join(tmpdir(), 'school-history-bench-'));
const invoke = (program: string, args: string[], input?: string) => execFileSync(program, args, {
  input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024,
});
invoke('initdb', ['-D', `${directory}/data`, '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
invoke('pg_ctl', ['-D', `${directory}/data`, '-l', `${directory}/postgres.log`, '-o', `-F -h '' -k ${directory} -p 55493 -c shared_buffers=128MB -c work_mem=2MB -c log_temp_files=0`, '-w', 'start']);
const client = new pg.Client({ host: directory, port: 55493, user: 'postgres', database: 'postgres' });
try {
  await client.connect();
  await client.query('create role anon; create role authenticated; create role service_role;');
  for (const file of ['app_settings.sql', 'classword.sql', 'library_competition.sql', 'storage_v2.sql', 'storage_today_friend_v2.sql', 'storage_rewards_v2.sql',
    'newspaper_questions.sql', 'storage_classword_v2.sql', 'storage_audit_v2.sql', 'storage_scoped_v2.sql', 'storage_read_performance.sql',
    'storage_library_placement_v2.sql', 'storage_scoped_polling.sql', 'storage_scope_history_read_performance.sql', 'storage_scoped_read_execution.sql', 'storage_snapshot_execution.sql',
    'storage_ancestor_locks.sql', 'storage_command_round_trips.sql', 'storage_scope_read_buffers.sql', 'storage_student_read_gate.sql', 'storage_student_changes.sql', 'storage_teacher_history_window.sql', 'storage_student_history_window.sql']) {
    await client.query(await readFile(new URL(`../../supabase/${file}`, import.meta.url), 'utf8'));
  }
  const now = Date.now();
  const at = new Date(now - 400 * 86_400_000).toISOString();
  const seed = { ...(categories ? { studentLife: { letters: [] }, classDonation: { enabled: true, totalAmount: 0, targetAmount: 500, history: [] } } : {}),
    currencyBalances: Object.fromEntries(students.map(s => [s, 1000])),
    currencyHistory: Object.fromEntries(students.map(s => [s, [{ id: `seed-${s}`, studentNumber: s, delta: 0, before: 1000, after: 1000, reason: 'manual', createdAt: at }]])),
    studentEconomy: Object.fromEntries(students.map(s => [s, { note: `합성 ${s}` }])) };
  const encoded = splitStorageState(seed);
  await client.query("insert into app_settings(id,value,updated_at) values('school-timer-main',$1,$2)", [seed, at]);
  await client.query('select storage_set_maintenance(true)');
  await client.query('select storage_bootstrap($1,$2,$3,$4,$5)', [at, seed, JSON.stringify(encoded.resources), JSON.stringify(encoded.wallets), JSON.stringify(encoded.history)]);
  await client.query('select storage_set_maintenance(false,true)');
  // Grow each student's ledger from the seed row: 17% in the last 14 days, the rest older.
  await client.query(`insert into wallet_ledger(resource_key,entry_id,student_number,delta,balance_before,balance_after,reason,created_at,operation_id,historical,sort_order,value)
    select t.resource_key||'-'||g, t.entry_id||'-'||g, t.student_number, t.delta, t.balance_before, t.balance_after,
      (array['weekly_mission','auction_win','pet_feed','daily_emotion','manual','stock_trade'])[1+g%6], c.created_at, t.operation_id||'-'||g, t.historical, g,
      jsonb_set(jsonb_set(t.value,'{data,id}',to_jsonb(t.entry_id||'-'||g)),'{data,createdAt}',to_jsonb(c.created_at))
        ||jsonb_build_object('memo',repeat('합성 기록 ',40))
    from wallet_ledger t cross join generate_series(1,$1::int) g
    cross join lateral (select case when g<=$1::int*$2::float then now()-g*interval '1 hour' else now()-(20+g)*interval '1 day' end created_at) c`,
    [ROWS_PER_STUDENT - 1, RECENT_SHARE]);
  if (categories) {
    await client.query(await readFile(new URL('../../supabase/storage_recent_history_reads.sql', import.meta.url), 'utf8'));
    await client.query(`insert into storage_resources(resource_key,category,value,deleted)
      select '/'||c,c,jsonb_build_object('kind','array','member',c,'parentKey',''),false
      from unnest(array['studentCircleDrawing','studentNumberBaseball','otherData']) c;
      insert into storage_resources(resource_key,category,value,deleted)
      select parent||'/@'||g,c,jsonb_build_object('kind','value','parentKey',parent,'order',g,'member','@'||g,
        'data',repeat(md5(g::text),case c when 'studentLife' then 10 when 'studentCircleDrawing' then 46
        when 'studentNumberBaseball' then 22 else 4 end)),g<=1518 or g between 3501 and 4208
      from generate_series(1,6100) g cross join lateral (select case when g<=2796 then 'studentLife'
        when g<=3099 then 'studentCircleDrawing' when g<=3437 then 'studentNumberBaseball' else 'otherData' end c) x
      cross join lateral (select case when c='studentLife' then '/studentLife/letters' else '/'||c end parent) y`);
  }
  await client.query('vacuum analyze');
  const facts = (await client.query("select count(*)::int rows, round(avg(octet_length(to_jsonb(l)::text)))::int avg_json, round(sum(octet_length(to_jsonb(l)::text))/1048576.0,1)::float mb from wallet_ledger l")).rows[0];

  const scope = { resources: [{ path: '/studentEconomy', students: [5] }], wallets: [5], history: [5], writeResources: [], writeWallets: [] };
  const studentManifest = (await client.query('select storage_load_scope_changes($1,null)->\'manifest\' m', [scope])).rows[0].m as Record<string, string>;
  const teacherManifest = (await client.query('select storage_load_teacher_changes_v2(null)->\'manifest\' m')).rows[0].m as Record<string, string>;
  const allWalletsStale = Object.fromEntries(Object.entries(teacherManifest).map(([key, value]) => [key, key.startsWith('wallet:') ? 'stale' : value]));
  const cases: [string, string, unknown[]][] = [
    ['학생 첫 읽기(1명)', 'select storage_load_scope_changes($1,null)::text t', [scope]],
    ['학생 잔액 바뀐 뒤 읽기(1명)', 'select storage_load_scope_changes($1,$2)::text t', [scope, { ...studentManifest, 'wallet:5': 'stale' }]],
    ['교사 잔액 바뀐 뒤 읽기(23명)', 'select storage_load_teacher_changes_v2($1)::text t', [allWalletsStale]],
  ];
  if (categories) {
    cases.splice(0, cases.length,
      ...[[], ['studentLife'], ['studentCircleDrawing'], ['studentLife','studentCircleDrawing','studentNumberBaseball']].map(
        (keys): [string, string, unknown[]] => [keys.join('+') || 'unchanged', 'select storage_load_teacher_changes_v2($1)::text t',
          [{ ...teacherManifest, ...Object.fromEntries(keys.map(key => ['resource:' + key, 'stale'])) }]]),
      ['wallets', 'select storage_load_teacher_changes_v2($1)::text t', [allWalletsStale]]);
  }
  const measure = async () => {
    const out: Record<string, { ms: number; kb: number }> = {};
    for (const [name, sql, params] of cases) {
      for (let warm = 0; warm < 3; warm += 1) await client.query(sql, params);
      const times: number[] = []; let bytes = 0;
      for (let run = 0; run < RUNS; run += 1) {
        const started = performance.now();
        const result = await client.query(sql, params);
        times.push(performance.now() - started); bytes = Buffer.byteLength(result.rows[0].t);
      }
      times.sort((a, b) => a - b);
      out[name] = { ms: Math.round(times[Math.floor(RUNS / 2)] * 10) / 10, kb: Math.round(bytes / 1024) };
    }
    return out;
  };
  // pg_stat_database is flushed late, so temporary files are counted from the server log (log_temp_files=0).
  const tempMb = async () => {
    const log = await readFile(`${directory}/postgres.log`, 'utf8');
    return Math.round([...log.matchAll(/temporary file: .*size (\d+)/g)].reduce((sum, match) => sum + Number(match[1]), 0) / 104857.6) / 10;
  };
  const before = await measure();
  const tempBefore = await tempMb();
  await client.query(await readFile(new URL(categories ? '../../supabase/storage_teacher_category_reads.sql'
    : '../../supabase/storage_recent_history_reads.sql', import.meta.url), 'utf8'));
  await client.query('analyze wallet_ledger');
  const tempPatch = await tempMb();
  const after = await measure();
  const tempAfter = await tempMb();
  if (categories) {
    const pool = new pg.Pool({ host: directory, port: 55493, user: 'postgres', database: 'postgres', max: 23, statement_timeout: 8000 });
    try {
      const start = performance.now();
      await Promise.all([
        client.query('select storage_load_teacher_changes_v2($1)', [{ ...teacherManifest, 'resource:studentLife': 'stale' }]),
        ...students.map(async student => {
          const id = 'test-donation-' + student;
          const args = [student, 6, id, 2, { id, recipient: student, title: '테스트', content: '합성 기부' }];
          const sql = 'select donate_to_class_goal_v2($1,$2,$3,$4,$5) result';
          const first = await pool.query(sql, args);
          const replay = await pool.query(sql, args);
          assert.deepEqual(first.rows, replay.rows);
          assert.equal(first.rows[0].result.balance, 994);
        }),
      ]);
      const audit = await client.query(`select (select count(*)::int from wallet_ledger where reason='class_donation') debits,
        (select count(*)::int from storage_receipts where action='class_donation') receipts,
        (select (value->>'data')::int from storage_resources where resource_key='/classDonation/totalAmount') total,
        storage_reconcile_wallets() mismatches`);
      assert.deepEqual(audit.rows[0], { debits: 23, receipts: 23, total: 138, mismatches: [] });
      console.log('Concurrent teacher read and 23 donations with replays:', audit.rows[0], Math.round(performance.now() - start), 'ms');
    } finally {
      await pool.end();
    }
  }
  // Each phase runs every case 33 times; the patch itself writes one small file while building its index.
  console.log(JSON.stringify({ ledger: facts, runs: RUNS, before, after,
    tempMbBefore: tempBefore, tempMbPatch: Math.round((tempPatch - tempBefore) * 10) / 10, tempMbAfter: Math.round((tempAfter - tempPatch) * 10) / 10 }, null, 2));
} finally {
  await client.end().catch(() => {});
  invoke('pg_ctl', ['-D', `${directory}/data`, '-m', 'fast', '-w', 'stop']);
}
