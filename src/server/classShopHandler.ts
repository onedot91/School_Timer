import { randomInt } from 'node:crypto';
import {
  applyClassShopCommand, ClassShopRejection, normalizeClassShopSales, parseClassShopCommand, type ClassShopCommand,
} from '../lib/classShop.js';
import { isClassShopCashier } from '../lib/classShopConfig.js';
import { storageResourceKey } from '../lib/storageV2Codec.js';
import type { DeviceSession } from './deviceSession.js';
import { logStorageFailure } from './storageFailureDiagnostics.js';
import { parseStorageScope } from './storageScope.js';
import {
  commitScopedStorageMutationAndLoad, loadScopedStorageSnapshot, prepareStorageCommand, StorageRepositoryError,
  type ScopedStorageSnapshot, type StorageConfiguration,
} from './storageV2Repository.js';

interface ClassShopResponse {
  status: (statusCode: number) => ClassShopResponse;
  json: (body: unknown) => void;
}

const SALES_PATH = '/classShopSales';
const ACTION = 'class-shop';
// 요청 ID는 무작위라서 주인이 바뀌거나 기기가 다시 등록돼도 같은 요청을 찾을 수 있게 한 이름을 쓴다.
const ACTOR_KEY = 'class-shop';
const RETRY_LIMIT = 5;

const salesScope = parseStorageScope({ resources: [{ path: SALES_PATH }], wallets: [], history: [], writeResources: [], writeWallets: [] });

const commandScope = (buyer: number) => {
  const economy = storageResourceKey('studentEconomy', String(buyer));
  return parseStorageScope({
    resources: [{ path: SALES_PATH }, { path: economy }, { path: '/auctionItems' }, { path: '/auctionBids' }, { path: '/auctionAwards' }],
    wallets: [buyer], history: [buyer],
    writeResources: [{ path: SALES_PATH }], writeWallets: [buyer],
    revisionKeys: [`wallet:${buyer}`, economy, 'scope:auctionItems:shared', 'scope:auctionBids:shared', 'scope:auctionAwards:shared'],
  });
};

const salesOf = (snapshot: ScopedStorageSnapshot) => ({ sales: normalizeClassShopSales(snapshot.value.classShopSales) });

const execute = async (configuration: StorageConfiguration, requestId: string, command: ClassShopCommand) => {
  const scope = commandScope(command.buyer);
  const createdAt = new Date().toISOString();
  for (let attempt = 0; attempt < RETRY_LIMIT; attempt += 1) {
    try {
      const prepared = await prepareStorageCommand(configuration, ACTOR_KEY, requestId, scope, { action: ACTION, payload: command }, salesScope);
      if (prepared.receipt.found) return salesOf(prepared.snapshot);
      const committed = await commitScopedStorageMutationAndLoad(configuration, {
        snapshot: prepared.snapshot, value: applyClassShopCommand(prepared.snapshot.value, command, { requestId, createdAt }),
        actorKey: ACTOR_KEY, requestId, action: ACTION, payload: command, result: { applied: true },
      }, salesScope);
      if (committed.saved) {
        if (!committed.snapshot) throw new StorageRepositoryError(502, 'STORAGE_INVALID_RESPONSE');
        return salesOf(committed.snapshot);
      }
    } catch (error) {
      const retryable = error instanceof StorageRepositoryError && error.code === 'STORAGE_SERIALIZATION_RETRY';
      if (!retryable || attempt + 1 >= RETRY_LIMIT) throw error;
    }
    if (attempt + 1 < RETRY_LIMIT) await new Promise((resolve) => setTimeout(resolve, 25 * 2 ** attempt + randomInt(40)));
  }
  throw new StorageRepositoryError(409, 'STORAGE_CONFLICT');
};

/** `body`가 없으면 영수증 조회, 있으면 계산 또는 취소다. */
export const handleClassShopRequest = async (
  configuration: StorageConfiguration, session: DeviceSession, response: ClassShopResponse, body?: Record<string, unknown>,
) => {
  const startedAt = Date.now();
  if (session.role !== 'teacher' && !isClassShopCashier(session.studentNumber)) {
    response.status(403).json({ error: 'CLASS_SHOP_CASHIER_REQUIRED' });
    return;
  }
  try {
    if (!body) {
      response.status(200).json(salesOf(await loadScopedStorageSnapshot(configuration, salesScope)));
      return;
    }
    const command = parseClassShopCommand(body.classShop);
    if (!command || typeof body.requestId !== 'string' || !/^[a-zA-Z0-9-]{8,100}$/.test(body.requestId)) {
      response.status(400).json({ error: 'CLASS_SHOP_INVALID_REQUEST' });
      return;
    }
    response.status(200).json(await execute(configuration, body.requestId, command));
  } catch (error) {
    if (error instanceof ClassShopRejection) {
      response.status(400).json({ error: error.code, businessRejected: true });
      return;
    }
    logStorageFailure(error, { route: '/api/student-economy', stage: 'command', startedAt });
    if (error instanceof StorageRepositoryError) response.status(error.status).json({ error: error.code });
    else response.status(502).json({ error: 'CLASS_SHOP_FAILED' });
  }
};
