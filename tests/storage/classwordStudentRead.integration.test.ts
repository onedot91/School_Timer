import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import handler from '../../api/classword.js';
import { getDailyClasswordQuiz } from '../../src/lib/classwordQuiz.js';
import { createDeviceSessionToken } from '../../src/server/deviceSession.js';
import { splitStorageState } from '../../src/lib/storageV2Codec.js';

// classword_student_read.sql returns, in one call, the rows the student classword screen read separately.
// Synthetic data only.
const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
const json = (value: unknown) => `${literal(JSON.stringify(value))}::jsonb`;
const TODAY = '2026-09-04', SECRET = 'test-device-session-secret-that-is-at-least-32-characters';
const students = Array.from({ length: 23 }, (_, index) => index + 1);

test('real PostgreSQL: the student classword read returns the separate reads\' rows and the API accepts them', {
  skip: process.env.STORAGE_AUCTION_PSQL_TEST !== '1', timeout: 120_000,
}, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'school-classword-read-'));
  const invoke = (program: string, args: string[], input?: string) => execFileSync(program, args, {
    input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
  });
  invoke('initdb', ['-D', `${directory}/data`, '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  invoke('pg_ctl', ['-D', `${directory}/data`, '-l', `${directory}/postgres.log`, '-o', `-F -h '' -k ${directory} -p 55494`, '-w', 'start']);
  const args = ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-h', directory, '-p', '55494', '-U', 'postgres', '-d', 'postgres'];
  const query = (sql: string) => invoke('psql', args, sql).trim();
  const sqlFile = async (file: string) => query(await readFile(new URL(`../../supabase/${file}`, import.meta.url), 'utf8'));
  try {
    query('create role anon; create role authenticated; create role service_role;');
    for (const file of ['app_settings.sql', 'classword.sql', 'library_competition.sql', 'storage_v2.sql', 'storage_today_friend_v2.sql', 'storage_rewards_v2.sql',
      'newspaper_questions.sql', 'storage_classword_v2.sql']) await sqlFile(file);

    const question = getDailyClasswordQuiz(TODAY);
    const rewardEntry = `weekly-mission-classword_quiz_correct-3-${TODAY}`;
    const source = {
      currencyBalances: Object.fromEntries(students.map(s => [s, s === 3 ? 107 : 100])),
      currencyHistory: { 3: [{ id: rewardEntry, studentNumber: 3, delta: 7, before: 100, after: 107, reason: 'weekly_mission', createdAt: `${TODAY}T00:20:01.000Z` }] },
    };
    const encoded = splitStorageState(source);
    // Synthetic rows are seeded with triggers off: the guards accept only writes made through the commands.
    query(`set session_replication_role=replica;
      insert into classword_rounds(round_date,topic) values('${TODAY}',''),('2026-09-03','');
      insert into classword_entries(round_date,initial,word,student_number,created_at) values
        ('${TODAY}','ㄴ','나무',5,'${TODAY}T00:12:00Z'),('${TODAY}','ㄱ','가방',3,'${TODAY}T00:10:00.123456Z'),('2026-09-03','ㄷ','다리',3,'2026-09-03T00:10:00Z');
      insert into classword_quiz_completions(quiz_date,question_id,student_number,completed_at) values
        ('${TODAY}',${literal(question.id)},5,'${TODAY}T00:21:00Z'),('${TODAY}',${literal(question.id)},3,'${TODAY}T00:20:00Z'),('2026-09-03','old',3,'2026-09-03T00:20:00Z');
      insert into weekly_mission_rewards(student_number,week_key,mission_type,reward_amount,source_event_id) values
        (3,'${TODAY}','classword_quiz_correct',7,${literal(question.id)}),(3,'${TODAY}','classword_word_entry',5,'x');
      set session_replication_role=origin;`);

    query(`insert into app_settings(id,value,updated_at) values('school-timer-main',${json(source)},'2026-09-01T00:00:00Z');
      select storage_set_maintenance(true);
      select storage_bootstrap('2026-09-01T00:00:00Z',${json(source)},${json(encoded.resources)},${json(encoded.wallets)},${json(encoded.history)});
      select storage_set_maintenance(false,true);`);

    await sqlFile('classword_student_read.sql');
    await sqlFile('classword_student_read.sql');
    const read = JSON.parse(query(`select classword_student_read('${TODAY}',3)`)) as Record<string, unknown[]>;
    // The rows the separate reads selected, in their order.
    const separate = (sql: string) => JSON.parse(query(`select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (${sql}) t`)) as unknown[];
    assert.deepEqual(read.rounds, separate(`select round_date,topic from classword_rounds where round_date='${TODAY}'`));
    assert.deepEqual(read.entries, separate(`select id,round_date,initial,word,student_number,created_at,updated_at from classword_entries where round_date='${TODAY}' order by created_at`));
    assert.deepEqual(read.quizzes, []);
    assert.deepEqual(read.completions, separate(`select quiz_date,question_id,student_number,completed_at from classword_quiz_completions where quiz_date='${TODAY}' order by student_number`));
    assert.deepEqual(read.rewards, [{ reward_amount: 7 }]);
    assert.deepEqual(read.ledger, separate(`select delta,reason,balance_before,balance_after from wallet_ledger where student_number=3 and entry_id=${literal(rewardEntry)}`));
    assert.equal(read.ledger.length, 1);

    for (const role of ['anon', 'authenticated']) {
      assert.equal(query(`select has_function_privilege('${role}','classword_student_read(date,integer)','execute')`), 'f');
    }
    assert.equal(query("select has_function_privilege('service_role','classword_student_read(date,integer)','execute')"), 't');

    // The API turns the real response into the student's board and quiz.
    mock.timers.enable({ apis: ['Date'], now: new Date(`${TODAY}T01:00:00.000Z`) });
    const env = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_ROLE_KEY, secret: process.env.DEVICE_SESSION_SECRET, fetch: globalThis.fetch };
    process.env.SUPABASE_URL = 'https://school-timer.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test'; process.env.DEVICE_SESSION_SECRET = SECRET;
    globalThis.fetch = async () => Response.json(read);
    let body: { board: { entries: { studentNumber: number }[] }; quiz: Record<string, unknown> } | undefined, statusCode = 200;
    const response = { setHeader: () => undefined, status: (code: number) => { statusCode = code; return response; }, json: (value: unknown) => { body = value as typeof body; } };
    try {
      await handler({ method: 'GET', query: { student: '1', dateKey: TODAY }, headers: {
        cookie: `__Host-school-timer-device=${createDeviceSessionToken({ role: 'student', studentNumber: 3 }, SECRET)}`, 'sec-fetch-site': 'same-origin',
      } }, response);
    } finally {
      mock.timers.reset();
      globalThis.fetch = env.fetch;
      for (const [name, value] of [['SUPABASE_URL', env.url], ['SUPABASE_SERVICE_ROLE_KEY', env.key], ['DEVICE_SESSION_SECRET', env.secret]] as const) {
        if (value === undefined) delete process.env[name]; else process.env[name] = value;
      }
    }
    assert.equal(statusCode, 200);
    assert.deepEqual(body?.board.entries.map(entry => entry.studentNumber), [3, 5]);
    assert.equal(body?.quiz.completed, true);
    assert.equal(body?.quiz.rewardAmount, 7);

    await sqlFile('classword_student_read_rollback.sql');
    assert.equal(query("select count(*) from pg_proc where proname='classword_student_read'"), '0');
  } finally {
    invoke('pg_ctl', ['-D', `${directory}/data`, '-m', 'fast', '-w', 'stop']);
  }
});
