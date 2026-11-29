import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import handler from '../../api/shared-settings.js';
import { createDeviceSessionToken } from '../../src/server/deviceSession.js';
import { storageCommandScope } from '../../src/server/storageCommandScope.js';
import { splitStorageState, isStorageRecord } from '../../src/lib/storageV2Codec.js';
import { createStudentEconomyState } from '../../src/lib/studentEconomy.js';

const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
const json = (value: unknown) => `${literal(JSON.stringify(value))}::jsonb`;

test('weekly close reads no past ledger rows', () => {
  const scope = storageCommandScope('teacher.auction.weekly-close', { cycleKey: '2026-11-30' }, { role: 'teacher', expiresAt: Date.now() + 60_000 });
  assert.deepEqual(scope.history, []);
  assert.equal(scope.writeWallets.length, 23);
  assert.ok(scope.resources.some(resource => resource.path === '/currencyHistory'));
  assert.equal(scope.writeResources.some(resource => resource.path.startsWith('/currencyHistory')), false);
});

test('real PostgreSQL: weekly close appends ledger rows without reading past history', {
  skip: process.env.STORAGE_AUCTION_PSQL_TEST !== '1', timeout: 60000,
}, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'school-weekly-close-'));
  const invoke = (program: string, args: string[], input?: string) => execFileSync(program, args, {
    input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024,
  });
  invoke('initdb', ['-D', `${directory}/data`, '-U', 'postgres', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  invoke('pg_ctl', ['-D', `${directory}/data`, '-l', `${directory}/postgres.log`, '-o', `-F -h '' -k ${directory} -p 55491`, '-w', 'start']);
  const args = ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-h', directory, '-p', '55491', '-U', 'postgres', '-d', 'postgres'];
  const query = (sql: string) => invoke('psql', args, sql).trim();
  const asyncQuery = (sql: string): Promise<unknown> => new Promise((resolve, reject) => {
    const child = execFile('psql', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr)); else { try { resolve(JSON.parse(stdout.trim())); } catch (error) { reject(error); } }
    });
    child.stdin?.end(sql);
  });
  const previousEnv = { ...process.env }, previousFetch = globalThis.fetch;
  try {
    query('create role anon; create role authenticated; create role service_role;');
    for (const file of ['app_settings.sql', 'classword.sql', 'library_competition.sql', 'storage_v2.sql',
      'storage_scoped_v2.sql', 'storage_rewards_v2.sql', 'storage_command_round_trips.sql', 'storage_pending_deductions.sql', 'storage_teacher_currency.sql']) {
      query(await readFile(new URL(`../../supabase/${file}`, import.meta.url), 'utf8'));
    }
    const at = '2026-11-20T00:00:00.000Z';
    const students = Array.from({ length: 23 }, (_, index) => index + 1);
    const source = {
      currencyBalances: Object.fromEntries(students.map(number => [number, 1000])),
      currencyHistory: Object.fromEntries(students.map(number => [number, Array.from({ length: 30 }, (_, index) => ({
        id: `seed-${number}-${index}`, studentNumber: number, delta: 0, before: 1000, after: 1000, reason: 'manual', createdAt: at,
      }))])),
      studentEconomy: Object.fromEntries(students.map(number => [number, createStudentEconomyState()])),
      studentLife: { letters: [] },
      auctionItems: [{ id: 'item-1', name: 'synthetic' }],
    };
    const encoded = splitStorageState(source);
    query(`insert into app_settings(id,value,updated_at) values('school-timer-main',${json(source)},${literal(at)});
      select storage_set_maintenance(true);
      select storage_bootstrap(${literal(at)},${json(source)},${json(encoded.resources)},${json(encoded.wallets)},${json(encoded.history)});
      select storage_set_maintenance(false,true);`);
    const secret = 'weekly-close-test-only-secret-at-least-32-bytes';
    Object.assign(process.env, { SUPABASE_URL: 'https://weekly-close.invalid', SUPABASE_SERVICE_ROLE_KEY: 'synthetic',
      DEVICE_SESSION_SECRET: secret, STORAGE_PROTOCOL_VERSION: '2', STORAGE_COMBINED_COMMANDS: '1' });
    let historyRowsRead = 0;
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input)); assert.equal(url.origin, 'https://weekly-close.invalid');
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
      const snapshot = isStorageRecord(output) && isStorageRecord(output.snapshot) ? output.snapshot : output;
      if (isStorageRecord(snapshot) && Array.isArray(snapshot.history)) historyRowsRead += snapshot.history.length;
      return Response.json(output);
    };
    const call = async (id: string) => {
      let status = 0, body: unknown;
      const response = { setHeader() {}, status(value: number) { status = value; return this; }, json(value: unknown) { body = value; } };
      const token = createDeviceSessionToken({ role: 'teacher' }, secret);
      await handler({ method: 'POST', headers: { cookie: `__Host-school-timer-device=${token}`, 'sec-fetch-site': 'same-origin', 'x-storage-projection': '1' },
        body: { protocolVersion: 2, requestId: id, action: 'teacher.auction.weekly-close', payload: { cycleKey: '2026-11-30' } } }, response);
      return { status, body };
    };
    const ledgerCount = () => Number(query('select count(*) from wallet_ledger;'));
    const before = ledgerCount();

    const closed = await call('weekly-close-0001');
    assert.equal(closed.status, 200, JSON.stringify(closed.body));
    assert.ok(isStorageRecord(closed.body));
    assert.deepEqual(closed.body.result, { settled: true });
    assert.equal(historyRowsRead, 0);
    assert.ok(ledgerCount() > before);
    assert.equal(Number(query("select count(*) from wallet_ledger where entry_id like 'seed-%';")), 23 * 30);
    assert.deepEqual(JSON.parse(query('select storage_reconcile_wallets();')), []);
    assert.equal(query("select value#>>'{data}' from storage_resources where resource_key='/auctionItems/0/id' and not deleted;") === 'item-1', false);

    const again = await call('weekly-close-0002');
    assert.equal(again.status, 200);
    assert.ok(isStorageRecord(again.body));
    assert.deepEqual(again.body.result, { settled: false });
  } finally {
    process.env = previousEnv; globalThis.fetch = previousFetch;
    try { invoke('pg_ctl', ['-D', `${directory}/data`, '-m', 'immediate', 'stop']); } catch { /* already stopped */ }
  }
});
