import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import handler from '../../api/student-economy.js';
import { createDeviceSessionToken, type DeviceSessionRegistration } from '../../src/server/deviceSession.js';
import { splitStorageState, isStorageRecord } from '../../src/lib/storageV2Codec.js';
import { createStudentEconomyState } from '../../src/lib/studentEconomy.js';

const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
const json = (value: unknown) => `${literal(JSON.stringify(value))}::jsonb`;
const cashier = (studentNumber: number): DeviceSessionRegistration => ({ role: 'student', studentNumber });

for (const combined of ['0', '1']) test(`real PostgreSQL: class shop sells, cancels, replays and stays consistent (combined=${combined})`, {
  skip: process.env.STORAGE_AUCTION_PSQL_TEST !== '1', timeout: 120000,
}, async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-23T03:00:00.000Z') });
  const directory = await mkdtemp(join(tmpdir(), 'school-class-shop-'));
  const invoke = (program: string, args: string[], input?: string) => execFileSync(program, args, {
    input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
  });
  const port = combined === '1' ? '55492' : '55491';
  invoke('initdb', ['-D', `${directory}/data`, '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  invoke('pg_ctl', ['-D', `${directory}/data`, '-l', `${directory}/postgres.log`, '-o', `-F -h '' -k ${directory} -p ${port}`, '-w', 'start']);
  const args = ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-h', directory, '-p', port, '-U', 'postgres', '-d', 'postgres'];
  const query = (sql: string) => invoke('psql', args, sql).trim();
  const asyncQuery = (sql: string): Promise<unknown> => new Promise((resolve, reject) => {
    const child = execFile('psql', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr)); else { try { resolve(JSON.parse(stdout.trim())); } catch (error) { reject(error); } }
    });
    child.stdin?.end(sql);
  });
  const previousEnv = { ...process.env }, previousFetch = globalThis.fetch;
  try {
    query('create role anon; create role authenticated; create role service_role;');
    for (const file of ['app_settings.sql', 'classword.sql', 'library_competition.sql', 'storage_v2.sql', 'storage_today_friend_v2.sql', 'storage_rewards_v2.sql',
      'newspaper_questions.sql', 'storage_classword_v2.sql', 'storage_audit_v2.sql', 'storage_scoped_v2.sql', 'storage_read_performance.sql',
      'storage_library_placement_v2.sql', 'storage_scoped_polling.sql', 'storage_scope_history_read_performance.sql', 'storage_scoped_read_execution.sql', 'storage_snapshot_execution.sql',
      'storage_ancestor_locks.sql', 'storage_command_round_trips.sql', 'storage_scope_read_buffers.sql', 'storage_student_read_gate.sql', 'storage_student_changes.sql', 'storage_teacher_history_window.sql', 'storage_student_history_window.sql',
      'storage_pending_deductions.sql', 'storage_teacher_currency.sql']) {
      query(await readFile(new URL(`../../supabase/${file}`, import.meta.url), 'utf8'));
    }
    const at = '2026-12-22T00:00:00.000Z';
    const numbers = Array.from({ length: 23 }, (_, index) => index + 1);
    const source = {
      currencyBalances: Object.fromEntries(numbers.map(number => [number, 100])),
      currencyHistory: Object.fromEntries(numbers.map(number => [number, [{ id: `seed-${number}`, studentNumber: number,
        delta: 0, before: 100, after: 100, reason: 'manual', createdAt: at }]])),
      studentEconomy: Object.fromEntries(numbers.map(number => [number, createStudentEconomyState()])),
      studentLife: { letters: [] },
      retained: 'synthetic untouched data',
    };
    const encoded = splitStorageState(source);
    query(`insert into app_settings(id,value,updated_at) values('school-timer-main',${json(source)},${literal(at)});
      select storage_set_maintenance(true);
      select storage_bootstrap(${literal(at)},${json(source)},${json(encoded.resources)},${json(encoded.wallets)},${json(encoded.history)});
      select storage_set_maintenance(false,true);`);
    const secret = 'class-shop-test-only-secret-at-least-32-bytes';
    Object.assign(process.env, { SUPABASE_URL: 'https://class-shop.invalid', SUPABASE_SERVICE_ROLE_KEY: 'synthetic',
      DEVICE_SESSION_SECRET: secret, STORAGE_PROTOCOL_VERSION: '2', STORAGE_COMBINED_COMMANDS: combined });
    let loseResponse = false;
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input)); assert.equal(url.origin, 'https://class-shop.invalid');
      const rpc = url.pathname.split('/').at(-1) ?? '';
      const body: unknown = JSON.parse(String(init?.body)); assert.ok(isStorageRecord(body));
      const parameters = Object.entries(body).map(([key, value]) => {
        assert.match(key, /^p_[a-z_]+$/);
        return `${key} => ${value === null ? 'null' : typeof value === 'string' ? literal(value) : json(value)}`;
      }).join(',');
      let output: unknown;
      try { output = await asyncQuery(`select public.${rpc}(${parameters});`); }
      catch (error) {
        const code = error instanceof Error ? /STORAGE_[A-Z_]+/.exec(error.message)?.[0] : undefined;
        if (!code) throw error;
        return Response.json({ message: code }, { status: 400 });
      }
      if (rpc.startsWith('storage_commit') && loseResponse) { loseResponse = false; throw new TypeError('synthetic lost response'); }
      return Response.json(output);
    };
    const call = async (request: { body?: unknown; session?: DeviceSessionRegistration; site?: string }) => {
      let status = 200, body: unknown;
      const response = { setHeader() {}, status(value: number) { status = value; return this; }, json(value: unknown) { body = value; } };
      const token = createDeviceSessionToken(request.session ?? cashier(2), secret);
      await handler({ method: request.body ? 'POST' : 'GET', query: request.body ? {} : { classShop: '1' },
        headers: { cookie: `__Host-school-timer-device=${token}`, 'sec-fetch-site': request.site ?? 'same-origin' }, body: request.body }, response);
      assert.ok(isStorageRecord(body));
      const sales = Array.isArray(body.sales) ? body.sales.filter(isStorageRecord) : [];
      return { status, error: body.error, sales };
    };
    const sell = (requestId: string, buyer: number, amount: number, session?: DeviceSessionRegistration) => (
      call({ session, body: { protocolVersion: 2, requestId, classShop: { type: 'sell', buyer, amount, cashier: 2 } } }));
    const cancel = (requestId: string, buyer: number, saleId: string) => (
      call({ session: cashier(12), body: { protocolVersion: 2, requestId, classShop: { type: 'cancel', buyer, saleId, cashier: 12 } } }));
    const balance = (student: number) => Number(query(`select balance from wallet_accounts where student_number=${student};`));
    const ledger = (student: number) => Number(query(`select count(*) from wallet_ledger where student_number=${student};`));

    assert.deepEqual(await call({}), { status: 200, error: undefined, sales: [] });

    const sold = await sell('sale-request-0001', 7, 30);
    assert.equal(sold.status, 200);
    assert.deepEqual(sold.sales.map(sale => [sale.id, sale.buyer, sale.amount, sale.cashier]), [['sale-request-0001', 7, 30, 2]]);
    assert.deepEqual([balance(7), balance(2), balance(8), ledger(7), ledger(8)], [70, 100, 100, 2, 1]);

    assert.equal((await sell('sale-request-0001', 7, 30, cashier(12))).status, 200);
    assert.equal(balance(7), 70, '같은 요청은 주인이 바뀌어도 한 번만 차감한다');
    assert.deepEqual([(await sell('sale-request-0001', 7, 31)).status, balance(7)], [409, 70]);

    loseResponse = true;
    assert.equal((await sell('sale-request-0002', 9, 40)).status, 502);
    assert.equal(balance(9), 60);
    const recovered = await sell('sale-request-0002', 9, 40);
    assert.deepEqual([recovered.status, recovered.sales.length, balance(9)], [200, 2, 60]);

    assert.deepEqual([(await sell('sale-request-0003', 9, 61)).error, balance(9)], ['CLASS_SHOP_INSUFFICIENT_CURRENCY', 60]);

    const race = await Promise.all(['a', 'b', 'c'].map(key => sell(`race-request-000${key}`, 10, 60)));
    assert.deepEqual(race.map(result => result.status).sort(), [200, 400, 400]);
    assert.equal(balance(10), 40);

    const canceled = await Promise.all(['a', 'b'].map(key => cancel(`cancel-request-${key}`, 7, 'sale-request-0001')));
    assert.deepEqual(canceled.map(result => result.status).sort(), [200, 400]);
    assert.deepEqual([balance(7), ledger(7)], [100, 3]);
    const listed = await call({ session: { role: 'teacher' } });
    assert.equal(listed.sales.length, 3);
    const receipt = listed.sales.find(sale => sale.id === 'sale-request-0001');
    assert.deepEqual([receipt?.canceledBy, typeof receipt?.canceledAt], [12, 'string']);

    assert.equal((await call({ session: cashier(7) })).status, 403);
    assert.deepEqual([(await sell('sale-request-0004', 8, 5, cashier(7))).status, balance(8)], [403, 100]);
    assert.equal((await call({ site: 'cross-site', body: { protocolVersion: 2, requestId: 'sale-request-0005',
      classShop: { type: 'sell', buyer: 8, amount: 5, cashier: 2 } } })).status, 403);
    assert.equal((await sell('sale-request-0006', 8, 0)).status, 400);

    t.mock.timers.setTime(Date.parse('2026-12-23T15:00:00.000Z'));
    assert.deepEqual([(await sell('sale-request-0007', 8, 5)).error, balance(8)], ['CLASS_SHOP_CLOSED', 100]);
    assert.equal((await sell('sale-request-0002', 9, 40)).status, 200, '자정 전에 저장된 요청은 자정 뒤에도 확인된다');

    for (const number of numbers.filter(number => ![7, 9, 10].includes(number))) assert.deepEqual([balance(number), ledger(number)], [100, 1]);
    assert.equal(query("select value->>'data' from storage_resources where resource_key='/retained';"), 'synthetic untouched data');
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of Object.keys(process.env)) if (!(key in previousEnv)) delete process.env[key];
    Object.assign(process.env, previousEnv);
    invoke('pg_ctl', ['-D', `${directory}/data`, '-m', 'immediate', '-w', 'stop']);
  }
});
