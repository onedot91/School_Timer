import { normalizeSavedRandomDrawState } from '../../src/lib/randomDraw.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyTeacherStorageCommand } from '../../src/server/teacherStorageCommands.js';
import { hasDailyWritingReward } from '../../src/lib/dailyWriting.js';
import { createTournament, normalizeTournament, setTournamentWinner } from '../../src/lib/tournament.js';
import { createTeacherSettingsChanges } from '../../src/lib/teacherStorageCommand.js';
import { normalizeStudentLifeState } from '../../src/lib/studentLife.js';
import { AUCTION_ITEM_IDS, normalizeAuctionAwards, normalizeAuctionItems, normalizeCurrencyBalances, normalizeCurrencyHistory } from '../../src/lib/currency.js';
import { normalizeClassroomRoleMissionSettings, setClassroomRoleMissionStartForDate } from '../../src/lib/classroomRoleMission.js';
import { assembleStorageState, splitStorageState } from '../../src/lib/storageV2Codec.js';
const context = { requestId: 'request-1', createdAt: '2026-09-08T07:00:00.000Z' };
const apply = (value: unknown, action: string, payload: unknown, id = context.requestId) => {
  const result = applyTeacherStorageCommand(value, action, payload, { ...context, requestId: id });
  assert.ok(result);
  return result;
};
test('teacher sends one batch to selected recipients without duplicates or unrelated changes', () => {
  const originalLetter = { id: 'existing-5', recipient: 5, senderLabel: '선생님', senderStudentNumber: null, replyToId: null,
    title: '기존 편지', content: '보존할 편지', createdAt: context.createdAt, readAt: context.createdAt };
  const before = { currencyBalances: { '2': 127, '5': 93 }, futureField: { preserved: true }, studentLife: { letters: [originalLetter] } };
  const payload = { recipients: [2, 7, 24], senderLabel: '아기고마', title: '함께 읽기', content: '같은 내용의 편지' };
  const saved = apply(before, 'teacher.mail.send', payload).value;
  const letters = normalizeStudentLifeState(saved.studentLife).letters;
  assert.equal(letters.length, 4);
  assert.deepEqual(letters.find(letter => letter.id === originalLetter.id), originalLetter);
  for (const recipient of payload.recipients) {
    const copies = letters.filter(letter => letter.recipient === recipient);
    assert.equal(copies.length, 1);
    assert.equal(copies[0].content, payload.content);
    assert.equal(copies[0].senderLabel, payload.senderLabel);
    assert.equal(copies[0].readAt, null);
  }
  assert.deepEqual(saved.currencyBalances, before.currencyBalances);
  assert.deepEqual(saved.futureField, before.futureField);
  assert.deepEqual(apply(saved, 'teacher.mail.send', payload).value, saved);
  assert.throws(() => apply(before, 'teacher.mail.send', { ...payload, recipients: [] }));
});
test('teacher deletes only the selected letter and repeated deletion is safe', () => {
  const letters = Array.from({ length: 700 }, (_, index) => ({ id: `letter-${index}`, recipient: index % 2 + 1,
    senderLabel: '선생님', senderStudentNumber: null, title: '', content: '테스트', createdAt: context.createdAt, readAt: null }));
  const first = apply({ studentLife: { letters } }, 'teacher.mail.delete', { letterId: 'letter-1' }).value;
  assert.ok(first.studentLife && typeof first.studentLife === 'object');
  const life = Object.fromEntries(Object.entries(first.studentLife));
  assert.ok(Array.isArray(life.letters));
  assert.equal(life.letters.length, 699);
  assert.deepEqual(life.letters.map(letter => letter.id).sort(), letters.filter(letter => letter.id !== 'letter-1').map(letter => letter.id).sort());
  assert.deepEqual(apply(first, 'teacher.mail.delete', { letterId: 'letter-1' }).value, first);
  assert.throws(() => apply(first, 'teacher.mail.delete', { letterId: '' }));
});
test('1인1역 차감을 취소하거나 지급으로 바꾸면 보낸 차감 우편을 회수한다', () => {
  const otherLetter = { id: 'other-letter', recipient: 1, senderLabel: '선생님', senderStudentNumber: null, replyToId: null,
    title: '다른 편지', content: '남길 편지', createdAt: context.createdAt, readAt: null };
  const before = { classroomRoleMission: { anchorDateKey: '2026-09-07', anchorStartStudentNumber: 1 },
    currencyBalances: { '1': 100 }, studentLife: { letters: [otherLetter] } };
  const payload = { studentNumber: 1, dateKey: '2026-09-07' };
  const penalized = apply(before, 'teacher.role.result', { ...payload, nextResult: 'penalized' }, 'penalty').value;
  const roleLetterId = 'teacher-deduction-letter-classroom-role-2026-09-07-1';
  assert.ok(normalizeStudentLifeState(penalized.studentLife).letters.some(letter => letter.id === roleLetterId));
  for (const nextResult of [null, 'rewarded']) {
    const changed = apply(penalized, 'teacher.role.result', { ...payload, nextResult }, `change-${nextResult}`).value;
    assert.deepEqual(normalizeStudentLifeState(changed.studentLife).letters.map(letter => letter.id), ['other-letter']);
    assert.equal(normalizeCurrencyBalances(changed.currencyBalances)['1'], nextResult === null ? 100 : 120);
  }
});
test('latest-bid finalization uses the authoritative winner and amount despite stale teacher display', () => {
  const current = { auctionBids: { 'item-a': { bidder: 2, amount: 30 } }, currencyBalances: { '1': 100, '2': 100 } };
  assert.throws(() => apply(current, 'teacher.auction.finalize', {
    itemId: 'item-a', expectedBidder: 1, expectedAmount: 20,
  }), { code: 'AUCTION_BID_CHANGED' });
  const result = apply(current, 'teacher.auction.finalize', {
    itemId: 'item-a', useLatestBid: true, expectedBidder: 1, expectedAmount: 20,
  }).value;
  assert.equal(normalizeCurrencyBalances(result.currencyBalances)['1'], 100);
  assert.equal(normalizeCurrencyBalances(result.currencyBalances)['2'], 70);
  assert.deepEqual(normalizeAuctionAwards(result.auctionAwards, AUCTION_ITEM_IDS)['item-a'],
    { itemId: 'item-a', winner: 2, amount: 30, awardedAt: context.createdAt });
  const repeated = apply(result, 'teacher.auction.finalize', { itemId: 'item-a', useLatestBid: true }, 'second').value;
  assert.equal(normalizeCurrencyBalances(repeated.currencyBalances)['2'], 70);
  assert.throws(() => applyTeacherStorageCommand(result, 'teacher.auction.finalize',
    { itemId: 'item-a', useLatestBid: true }, { requestId: 'third', createdAt: '2026-09-08T07:01:00.000Z' }), /AUCTION_ALREADY_AWARDED/);
});
test('general settings cannot erase registered auction items even with a matching saved base', () => {
  const items = [...normalizeAuctionItems(null), { id: 'item-2-2', dayIndex: 1, name: '검증 물품', startPrice: 10, isConfigured: true }];
  const current = { auctionItems: items };
  assert.throws(() => apply(current, 'teacher.settings.patch', { changes: [
    { field: 'auctionItems', before: items, after: normalizeAuctionItems(null) },
  ] }), { code: 'TEACHER_SETTING_CONFLICT', status: 409 });
  assert.deepEqual(current.auctionItems, items);
  const reordered = [...items].reverse().map(item => item.id === 'item-2-2' ? { ...item, name: '새 검증 물품' } : item);
  assert.deepEqual(apply(current, 'teacher.settings.patch', { changes: [
    { field: 'auctionItems', before: items, after: reordered },
  ] }).value.auctionItems, reordered);
  const removed = apply(current, 'teacher.auction.remove', { itemId: 'item-2-2' }).value;
  assert.ok(Array.isArray(removed.auctionItems));
  assert.equal(removed.auctionItems.length, items.length - 1);
});

test('general settings cannot turn configured auction items back into invisible placeholders', () => {
  const items = normalizeAuctionItems(null).map(item => ({ ...item, isConfigured: true }));
  assert.throws(() => apply({ auctionItems: items }, 'teacher.settings.patch', { changes: [
    { field: 'auctionItems', before: items, after: normalizeAuctionItems(null) },
  ] }), { code: 'TEACHER_SETTING_CONFLICT', status: 409 });
});
test('general settings preserve legacy named auction items without configuration flags', () => {
  const items = normalizeAuctionItems(null).map(item => item.id === 'item-a' ? { ...item, name: '기존 등록 도서' } : item);
  assert.throws(() => apply({ auctionItems: items }, 'teacher.settings.patch', { changes: [
    { field: 'auctionItems', before: items, after: normalizeAuctionItems(null) },
  ] }), { code: 'TEACHER_SETTING_CONFLICT', status: 409 });
  const renamed = items.map(item => item.id === 'item-a' ? { ...item, name: '변경한 도서' } : item);
  assert.deepEqual(apply({ auctionItems: items }, 'teacher.settings.patch', { changes: [
    { field: 'auctionItems', before: items, after: renamed },
  ] }).value.auctionItems, renamed);
});
test('added auction item survives settings patch, storage projection and reload without a name edit', () => {
  const before = { auctionItems: normalizeAuctionItems(null), currencyBalances: { '17': 328 } };
  const items = before.auctionItems.map((item, index) => index === 3 ? { ...item, isConfigured: true } : item);
  const changes = createTeacherSettingsChanges(before, { ...before, auctionItems: items });
  assert.equal(changes.length, 1);
  const saved = apply(before, 'teacher.settings.patch', { changes }).value;
  const reloaded = assembleStorageState(splitStorageState(saved));
  assert.equal(normalizeAuctionItems(reloaded.auctionItems)[3].isConfigured, true);
  assert.deepEqual(reloaded.currencyBalances, before.currencyBalances);
  assert.deepEqual(normalizeAuctionItems(reloaded.auctionItems).filter(item => !item.isConfigured),
    before.auctionItems.filter(item => item.dayIndex !== 3));
});
test('teacher settings diff never includes student money or records and preserves concurrent earnings', () => {
  const before = { scheduleNotice: 'old', currencyBalances: { '17': 328 }, studentLife: { letters: [] },
    classDonation: { enabled: true, totalAmount: 5, history: [] }, classroomRoleMission: { enabled: true, results: {} } };
  const after = { ...before, scheduleNotice: 'new', currencyBalances: { '17': 0 }, studentLife: { letters: ['stale'] },
    classDonation: { enabled: false, totalAmount: 0, history: [] }, classroomRoleMission: { enabled: true, results: { stale: true } } };
  const changes = createTeacherSettingsChanges(before, after);
  assert.deepEqual(changes.map(change => change.field), ['scheduleNotice', 'classDonation.enabled']);
  const current = { ...before, currencyBalances: { '17': 334 }, studentLife: { letters: ['received'] } };
  const saved = apply(current, 'teacher.settings.patch', { changes }).value;
  assert.equal(saved.scheduleNotice, 'new');
  assert.deepEqual(saved.currencyBalances, current.currencyBalances);
  assert.deepEqual(saved.studentLife, current.studentLife);
});
test('same setting conflicts without overwriting it; protected fields are rejected', () => {
  assert.throws(() => apply({ scheduleNotice: 'remote' }, 'teacher.settings.patch', {
    changes: [{ field: 'scheduleNotice', before: 'old', after: 'mine' }],
  }), /TEACHER_SETTING_CONFLICT/);
  for (const field of ['currencyBalances', 'currencyHistory', 'studentLife', 'classroomRoleMission.results', 'classDonation.history']) {
    assert.throws(() => apply({}, 'teacher.settings.patch', { changes: [{ field, before: null, after: {} }] }), /INVALID_TEACHER_COMMAND/);
  }
});
test('manual delta uses latest wallet and stale absolute replacement is rejected', () => {
  const source = { currencyBalances: { '17': 334 } };
  const result = apply(source, 'teacher.currency.adjust', { studentNumbers: [17], amount: 6 });
  assert.equal(normalizeCurrencyBalances(result.value.currencyBalances)['17'], 340);
  assert.throws(() => apply(source, 'teacher.currency.set', { studentNumbers: [17], amount: 335, expectedBalance: 328 }), /CURRENCY_BALANCE_CHANGED/);
});
test('writing cancellation and reward append compensations without deleting or rebasing prior ledger', () => {
  const reward = apply({ currencyBalances: { '17': 100 } }, 'teacher.writing.reward', { studentNumber: 17, dateKey: '2026-09-08' });
  const original = normalizeCurrencyHistory(reward.value.currencyHistory)['17'][0];
  const cancelled = apply(reward.value, 'teacher.writing.cancel', { studentNumber: 17, dateKey: '2026-09-08' }, 'cancel');
  const entries = normalizeCurrencyHistory(cancelled.value.currencyHistory)['17'];
  assert.deepEqual(entries.find(entry => entry.id === original.id), original);
  assert.equal(entries.length, 2);
  assert.equal(hasDailyWritingReward(cancelled.value.currencyHistory, 17, '2026-09-08'), false);
  assert.equal(normalizeCurrencyBalances(cancelled.value.currencyBalances)['17'], 100);
  const again = apply(cancelled.value, 'teacher.writing.reward', { studentNumber: 17, dateKey: '2026-09-08' }, 'again');
  assert.equal(normalizeCurrencyBalances(again.value.currencyBalances)['17'], 125);
  assert.equal(normalizeCurrencyHistory(again.value.currencyHistory)['17'].length, 3);
});
test('weekly close is idempotent across different teacher requests for the same cycle', () => {
  const first = apply({ currencyBalances: { '17': 100 } }, 'teacher.auction.weekly-close', { cycleKey: '2026-09-07' });
  const second = apply(first.value, 'teacher.auction.weekly-close', { cycleKey: '2026-09-07' }, 'second-teacher');
  assert.deepEqual(second.value.currencyBalances, first.value.currencyBalances);
  assert.deepEqual(second.value.currencyHistory, first.value.currencyHistory);
});
test('sending a teacher letter preserves records outside presentation normalizer limits', () => {
  const letters = Array.from({ length: 700 }, (_, index) => ({ id: `old-${index}`, recipient: 1, senderLabel: '선생님',
    senderStudentNumber: null, title: '제목', content: '내용', createdAt: context.createdAt, readAt: null }));
  const saved = apply({ studentLife: { letters } }, 'teacher.mail.send', { recipients: [2], title: '새 편지', content: '내용' });
  assert.ok(saved.value.studentLife && typeof saved.value.studentLife === 'object');
  const life = Object.fromEntries(Object.entries(saved.value.studentLife));
  assert.ok(Array.isArray(life.letters));
  assert.equal(life.letters.length, 701);
});

test('교사 우편 저장은 7일이 지난 편지를 함께 삭제한다', () => {
  // Given
  const before = { studentLife: { letters: [
    { id: 'expired', recipient: 1, senderLabel: '선생님', senderStudentNumber: null, title: '', content: '지난 편지', createdAt: '2026-08-31T00:00:00.000Z', readAt: null },
    { id: 'recent', recipient: 1, senderLabel: '선생님', senderStudentNumber: null, title: '', content: '최근 편지', createdAt: '2026-09-07T00:00:00.000Z', readAt: null },
  ] } };

  // When
  const saved = apply(before, 'teacher.mail.send', { recipients: [2], title: '새 편지', content: '내용' }).value;

  // Then
  const life = saved.studentLife as { letters: readonly { id: string }[] };
  assert.deepEqual(life.letters.map((letter) => letter.id), ['recent', 'request-1-2']);
});
test('removing a awarded auction item refunds it with a compensating entry and preserves the auction archive', () => {
  const source = { auctionItems: [{ id: 'item-a', dayIndex: 0, name: '공책' }, { id: 'item-b', dayIndex: 1, name: '연필' }],
    currencyBalances: { '17': 90 }, currencyHistory: { '17': [{ id: 'original-award', studentNumber: 17, before: 100, after: 90,
      delta: -10, reason: 'auction_award', createdAt: context.createdAt }] },
    auctionBids: { 'item-a': { bidder: 17, amount: 10 } }, auctionAwards: { 'item-a': { itemId: 'item-a', winner: 17, amount: 10, awardedAt: context.createdAt } } };
  const saved = apply(source, 'teacher.auction.remove', { itemId: 'item-a' }).value;
  assert.equal(normalizeCurrencyBalances(saved.currencyBalances)['17'], 100);
  const entries = normalizeCurrencyHistory(saved.currencyHistory)['17'];
  assert.equal(entries.length, 2);
  assert.ok(entries.some(entry => entry.id === 'original-award' && entry.delta === -10));
  assert.ok(entries.some(entry => entry.delta === 10));
  assert.ok(Array.isArray(saved.auctionArchives));
  assert.equal(saved.auctionArchives.length, 1);
});

test('auction settings survive JSON object key reordering and legacy omitted defaults', () => {
  const raw = [{ name: '공책', dayIndex: 0, id: 'item-a' }];
  const base = { auctionItems: normalizeAuctionItems(raw) };
  const after = { auctionItems: base.auctionItems.map(item => item.id === 'item-a' ? { ...item, name: '새 공책' } : item) };
  const changes = createTeacherSettingsChanges(base, after);
  const stored = assembleStorageState(splitStorageState({ auctionItems: raw }));
  const saved = apply(stored, 'teacher.settings.patch', { changes }).value;
  assert.equal(normalizeAuctionItems(saved.auctionItems)[0].name, '새 공책');
  const reordered = JSON.parse(JSON.stringify(after, (_key, value) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).reverse()) : value));
  assert.deepEqual(createTeacherSettingsChanges(after, reordered), []);
  assert.deepEqual(apply(reordered, 'teacher.settings.patch', { changes }).value.auctionItems, after.auctionItems);
  const concurrent = { auctionItems: base.auctionItems.map(item => item.id === 'item-a' ? { ...item, name: '다른 기기 물품' } : item) };
  assert.throws(() => apply(concurrent, 'teacher.settings.patch', { changes }), /TEACHER_SETTING_CONFLICT/);
});

test('initial auction configuration can be created from an absent storage field', () => {
  const after = { auctionItems: normalizeAuctionItems([{ id: 'item-a', dayIndex: 0, name: '공책' }]) };
  const saved = apply({}, 'teacher.settings.patch', { changes: createTeacherSettingsChanges({}, after) });
  assert.deepEqual(saved.value.auctionItems, after.auctionItems);
});

test('teacher hydration with ordinary random draw history does not crash or invent changes', () => {
  const randomDraw = normalizeSavedRandomDrawState({ activeCaseId: 'fixture', cases: [{
    id: 'fixture', historyEntries: [{ id: 'draw-1', number: 3, kind: 'normal' }],
  }] });
  assert.equal(Object.hasOwn(randomDraw.cases[0].historyEntries[0], 'sourceEntryId'), true);
  assert.equal(randomDraw.cases[0].historyEntries[0].sourceEntryId, undefined);
  const hydrated = { randomDraw, scheduleNotice: 'before' };
  const persisted = JSON.parse(JSON.stringify(hydrated));
  assert.deepEqual(createTeacherSettingsChanges(persisted, hydrated), []);
  const changes = createTeacherSettingsChanges(persisted, { ...hydrated, scheduleNotice: 'after' });
  assert.deepEqual(changes, [{ field: 'scheduleNotice', before: 'before', after: 'after' }]);
  const saved = apply(persisted, 'teacher.settings.patch', { changes });
  assert.deepEqual(saved.value.randomDraw, persisted.randomDraw);
  assert.equal(saved.value.scheduleNotice, 'after');
});

test('removing an unawarded item releases its reservation without crediting money twice', async () => {
  const { AUCTION_ITEM_IDS, normalizeAuctionBids, getReservedAuctionBidAmount } = await import('../../src/lib/currency.js');
  const source = {
    auctionItems: [{ id: 'item-a', dayIndex: 0, name: '공책' }, { id: 'item-b', dayIndex: 1, name: '연필' }],
    currencyBalances: { '17': 100, '2': 75 },
    auctionBids: { 'item-a': { bidder: 17, amount: 30 }, 'item-b': { bidder: 17, amount: 20 } },
  };
  assert.equal(getReservedAuctionBidAmount(normalizeAuctionBids(source.auctionBids, AUCTION_ITEM_IDS), 17), 50);
  const saved = apply(source, 'teacher.auction.remove', { itemId: 'item-a' }).value;
  assert.equal(getReservedAuctionBidAmount(normalizeAuctionBids(saved.auctionBids, AUCTION_ITEM_IDS), 17), 20);
  assert.equal(normalizeCurrencyBalances(saved.currencyBalances)['17'], 100);
  assert.equal(normalizeCurrencyBalances(saved.currencyBalances)['2'], 75);
  assert.equal(normalizeCurrencyHistory(saved.currencyHistory)['17'].length, 0);
  assert.throws(() => apply(saved, 'teacher.auction.remove', { itemId: 'item-a' }), /AUCTION_ITEM_NOT_REMOVABLE/);
});

test('normalized teacher defaults use the original server value for conflict checks', () => {
  const persisted = { scheduleNotice: '기존', studentShopCatalog: { legacy: true }, currencyBalances: { '17': 334 } };
  const displayed = { ...persisted, studentShopCatalog: [], manualTimer: { totalTime: 300, isVisible: false } };
  assert.deepEqual(createTeacherSettingsChanges(displayed, displayed, persisted), []);
  const edited = { ...displayed, studentShopCatalog: [{ id: 'new-item' }], manualTimer: { totalTime: 600, isVisible: false } };
  assert.throws(() => apply(persisted, 'teacher.settings.patch', {
    changes: createTeacherSettingsChanges(displayed, edited),
  }), /TEACHER_SETTING_CONFLICT/);
  const changes = createTeacherSettingsChanges(displayed, edited, persisted);
  assert.deepEqual(changes.find(change => change.field === 'manualTimer')?.before, null);
  assert.deepEqual(changes.find(change => change.field === 'studentShopCatalog')?.before, persisted.studentShopCatalog);
  const saved = apply(persisted, 'teacher.settings.patch', { changes }).value;
  assert.deepEqual(saved.manualTimer, edited.manualTimer);
  assert.deepEqual(saved.studentShopCatalog, edited.studentShopCatalog);
  assert.deepEqual(saved.currencyBalances, persisted.currencyBalances);
  assert.throws(() => apply({ ...persisted, manualTimer: { totalTime: 900, isVisible: true } },
    'teacher.settings.patch', { changes }), /TEACHER_SETTING_CONFLICT/);
});

test('토너먼트를 처음 저장하고 결과를 이어 저장해도 다른 설정과 잔액은 그대로다', () => {
  const persisted = { scheduleNotice: '기존', currencyBalances: { '17': 334 } };
  const displayed = { ...persisted, tournament: null };
  assert.deepEqual(createTeacherSettingsChanges(displayed, displayed, persisted), []);
  const first = createTournament('오목 대회');
  const created = apply(persisted, 'teacher.settings.patch', {
    changes: createTeacherSettingsChanges(displayed, { ...displayed, tournament: first }, persisted),
  }).value;
  const restored = normalizeTournament(assembleStorageState(splitStorageState(created)).tournament);
  assert.deepEqual(restored, first);
  const match = first.seats.findIndex((seat, index) => index % 2 === 1 && seat !== 0);
  const played = setTournamentWinner(first, 16 + (match - 1) / 2, first.seats[match]);
  assert.equal(Object.keys(played.winners).length, 1);
  const saved = apply(created, 'teacher.settings.patch', {
    changes: createTeacherSettingsChanges(created, { ...created, tournament: played }),
  }).value;
  assert.deepEqual(saved.tournament, played);
  assert.equal(saved.scheduleNotice, '기존');
  assert.deepEqual(saved.currencyBalances, persisted.currencyBalances);
});

test('시작 번호 변경은 지난 평일 기준도 함께 저장해 이전 담당자에게만 지급한다', () => {
  const before = { classroomRoleMission: normalizeClassroomRoleMissionSettings({ anchorDateKey: '2026-12-21', anchorStartStudentNumber: 1 }),
    currencyBalances: { '4': 100, '14': 100 } };
  const edited = { ...before, classroomRoleMission: setClassroomRoleMissionStartForDate(before.classroomRoleMission, 15, '2026-12-25') };
  const saved = apply(before, 'teacher.settings.patch', { changes: createTeacherSettingsChanges(before, edited) }, 'start').value;
  const reward = (studentNumber: number) => normalizeCurrencyBalances(apply(saved, 'teacher.role.result',
    { studentNumber, dateKey: '2026-12-24', nextResult: 'rewarded' }, `reward-${studentNumber}`).value.currencyBalances)[String(studentNumber)];
  assert.equal(reward(4), 120);
  assert.equal(reward(14), 100);
});

test('교사 벌금 취소는 그 학생의 벌금만 돌려주고 차감 우편을 회수한다', async () => {
  const { storageCommandScope } = await import('../../src/server/storageCommandScope.js');
  const before = { currencyBalances: { '16': 400, '17': 200 }, currencyHistory: {}, studentEconomy: {}, studentLife: { letters: [] } };
  const penalized = apply(before, 'teacher.currency.deduct', { studentNumbers: [16, 17], tier: 1, teacherReason: '사유' }, 'teacher-wrong').value;
  assert.equal(normalizeCurrencyBalances(penalized.currencyBalances)['16'], 300);
  const payload = { studentNumber: 16, penaltyRequestId: 'teacher-wrong' };
  const cancelled = apply(penalized, 'teacher.penalty.cancel', payload, 'cancel-1');
  assert.deepEqual(cancelled.result, { cancelled: true });
  const balances = normalizeCurrencyBalances(cancelled.value.currencyBalances);
  assert.equal(balances['16'], 400);
  assert.equal(balances['17'], 150);
  const letters = normalizeStudentLifeState(cancelled.value.studentLife).letters;
  assert.equal(letters.filter(letter => letter.recipient === 16).length, 0);
  assert.equal(letters.filter(letter => letter.recipient === 17).length, 1);
  assert.equal(normalizeCurrencyHistory(cancelled.value.currencyHistory)['17']?.length, 1);
  const again = apply(cancelled.value, 'teacher.penalty.cancel', payload, 'cancel-2');
  assert.deepEqual(again.result, { cancelled: false });
  assert.equal(normalizeCurrencyBalances(again.value.currencyBalances)['16'], 400);
  assert.throws(() => apply(before, 'teacher.penalty.cancel', payload), /TEACHER_PENALTY_NOT_FOUND/);
  assert.throws(() => apply(penalized, 'teacher.penalty.cancel', { ...payload, amount: 5 }), /INVALID_TEACHER_COMMAND/);
  assert.throws(() => apply(penalized, 'teacher.penalty.cancel', { ...payload, penaltyRequestId: 'role-2026-12-14-x' }), /INVALID_TEACHER_COMMAND/);
  const scope = JSON.stringify(storageCommandScope('teacher.penalty.cancel', payload, { role: 'teacher', expiresAt: 0 }));
  assert.ok(scope.includes('studentEconomy') && scope.includes('letters'));
  assert.ok(!scope.includes('auctionBids'));
});
