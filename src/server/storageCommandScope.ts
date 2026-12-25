import { isMailStudentNumber } from '../lib/studentIdentity.js';
import { TEACHER_SETTING_FIELDS } from '../lib/teacherStorageCommand.js';
import { isStorageRecord, storageResourceKey } from '../lib/storageV2Codec.js';
import type { DeviceSession } from './deviceSession.js';
import { parseStorageScope, StorageScopeError, type StorageResourceSelector, type StorageScope } from './storageScope.js';

const allStudents = Array.from({ length: 23 }, (_, index) => index + 1);
const auction = ['auctionItems', 'auctionBids', 'auctionAwards', 'auctionBidHistory'];
const settings = [...TEACHER_SETTING_FIELDS, 'classroomRoleMission.enabled', 'classroomRoleMission.anchorDateKey',
  'classroomRoleMission.anchorStartStudentNumber', 'classroomRoleMission.previousAnchorDateKey',
  'classroomRoleMission.previousAnchorStartStudentNumber', 'classDonation.enabled', 'classDonation.itemName', 'classDonation.targetAmount'];
const validStudents = (input: unknown): number[] => Array.isArray(input) ? [...new Set(input.filter((value): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 23))] : [];
const validMailStudents = (input: unknown): number[] => Array.isArray(input)
  ? [...new Set(input.filter(isMailStudentNumber))] : [];

export const auctionFinalizationScope = (itemId: unknown, winner?: number): StorageScope => {
  if (typeof itemId !== 'string' || !itemId || itemId.length > 100
    || (winner !== undefined && !allStudents.includes(winner))) throw new StorageScopeError();
  const bidPath = storageResourceKey('auctionBids', itemId);
  const awardPath = storageResourceKey('auctionAwards', itemId);
  return parseStorageScope({
    resources: [{ path: bidPath }, { path: '/auctionAwards' }],
    wallets: winner === undefined ? [] : [winner],
    history: winner === undefined ? [] : [winner],
    writeResources: winner === undefined ? [] : [{ path: awardPath }],
    writeWallets: winner === undefined ? [] : [winner],
    revisionKeys: [bidPath, awardPath],
  });
};

/** Server-selected dependencies; neither resource paths nor owner scopes come from the request. */
export const storageCommandScope = (action: string, payload: unknown, session: DeviceSession, legacyReceipt = false): StorageScope => {
  const input = isStorageRecord(payload) ? payload : {};
  const resources: StorageResourceSelector[] = [], writes: StorageResourceSelector[] = [];
  const wallets = new Set<number>(), writeWallets = new Set<number>(), history = new Set<number>();
  const revisions = new Set<string>();
  const add = (selection: StorageResourceSelector, writable = true, collection = false) => {
    resources.push(selection); if (writable) writes.push(selection);
    if (collection) revisions.add(selection.students ? `scope:${selection.path.slice(1).split('/')[0]}:${selection.students[0]}` : `collection:${selection.path}`);
  };
  const field = (name: string, writable = true, collection = true) => {
    const path = storageResourceKey(...name.split('.'));
    add({ path }, writable);
    if (name.includes('.')) resources.push({ path: storageResourceKey(name.split('.')[0]) });
    if (collection) revisions.add(name.includes('.') ? path : `scope:${name}:all`);
  };
  const money = (students: readonly number[], writable = true) => students.forEach(number => {
    wallets.add(number);
    if (writable) { history.add(number); writeWallets.add(number); }
    else revisions.add(`wallet:${number}`);
    if (writable) {
      resources.push({ path: storageResourceKey('studentEconomy', String(number)) });
      resources.push({ path: '/studentLife/letters', mail: { actor: number, direction: 'recipient' } });
    }
  });
  const mail = (actor: number, direction: 'participant' | 'recipient' = 'recipient') => add({ path: '/studentLife/letters', mail: { actor, direction } });
  const own = session.role === 'student' ? session.studentNumber : null;
  const target = legacyReceipt ? allStudents : validStudents(input.studentNumbers ?? [input.studentNumber]);
  if (own !== null) {
    if (!action.startsWith('student.')) throw new StorageScopeError();
    if (action === 'student.letter.send' || action === 'student.letter.read') mail(own, 'participant');
    else if (action === 'student.failure.create') {
      add({ path: '/studentLife/failureStories', students: [own] });
      money([own]);
    } else if (action === 'student.failure.stamp') {
      const path = !legacyReceipt && typeof input.storyId === 'string'
        ? storageResourceKey('studentLife', 'failureStories', `@${input.storyId}`) : '/studentLife/failureStories';
      add({ path }, true, true);
      revisions.add(`collection:${path}/stamps`);
    } else if (['student.pet.name', 'student.pet.select', 'student.pet.move', 'student.pet.feed'].includes(action)) {
      add({ path: '/studentPets', students: [own] }, true, true);
      if (action === 'student.pet.feed') { money([own]); // The timetable decides whether lunch bids are hidden in the response.
      [...auction.slice(0, 3), 'weeklySchedule', 'scheduleClockOffsetSeconds'].forEach(name => field(name, false)); }
    } else if (action === 'student.emotion.save') { add({ path: '/studentEmotionHistory', students: [own] }, true, true); money([own]); }
    else if (['student.sudoku.save', 'student.sudoku.complete', 'student.baseball.save', 'student.baseball.complete'].includes(action)) {
      add({ path: action.includes('.sudoku.') ? '/studentSudoku' : '/studentNumberBaseball', students: [own] }, true, true); money([own]);
    } else if (action === 'student.circle.submit') {
      add({ path: '/studentCircleDrawing', students: [own] }, true, true); money([own]);
    } else if (action === 'student.auction.bid') {
      auction.forEach(name => field(name, name === 'auctionBids' || name === 'auctionBidHistory')); money([own], false);
      // The timetable decides whether bids are sealed for lunch; it is read, never written.
      ['weeklySchedule', 'scheduleClockOffsetSeconds'].forEach(name => field(name, false));
    } else throw new StorageScopeError();
  } else {
    if (!action.startsWith('teacher.')) throw new StorageScopeError();
    if (action === 'teacher.settings.patch') {
      const fields = legacyReceipt ? settings : Array.isArray(input.changes) ? input.changes.flatMap(change =>
        isStorageRecord(change) && typeof change.field === 'string' && settings.includes(change.field) ? [change.field] : []) : [];
      fields.forEach(name => field(name));
    } else if (['teacher.currency.adjust', 'teacher.currency.set', 'teacher.currency.reset'].includes(action)) {
      money(action.endsWith('.reset') ? allStudents : target);
      if (action === 'teacher.currency.adjust' && typeof input.amount === 'number' && input.amount !== 0) {
        target.forEach(number => {
          add({ path: storageResourceKey('studentEconomy', String(number)) });
          if (typeof input.amount === 'number' && input.amount < 0) mail(number);
        });
      }
    } else if (action === 'teacher.currency.deduct') {
      money(target); add({ path: '/studentEconomy', students: target.length ? target : allStudents }); target.forEach(number => mail(number));
      // 벌금 뒤 감당 못 하는 입찰은 취소되므로 경매 입찰을 읽고 쓴다.
      auction.forEach(name => field(name));
    } else if (action === 'teacher.penalty.cancel') {
      // 환급, 차감 대기 삭제, 차감 편지 회수를 한 학생 범위에서만 한다.
      money(target); add({ path: '/studentEconomy', students: target }); target.forEach(number => mail(number));
    } else if (action === 'teacher.role.result') {
      field('classroomRoleMission'); money(target); target.forEach(number => mail(number));
      // 벌금 대기와 입찰 취소를 쓰므로 학생 경제 상태와 경매 항목도 읽고 쓴다.
      add({ path: '/studentEconomy', students: target.length ? target : allStudents });
      auction.forEach(name => field(name));
    } else if (action === 'teacher.auction.finalize' || action === 'teacher.auction.remove') {
      auction.forEach(name => field(name));
      // An auction can refund the persisted winner, not an owner supplied by the browser.
      money(allStudents);
      if (action.endsWith('.remove')) field('auctionArchives');
    } else if (action === 'teacher.auction.weekly-close') {
      [...auction, 'auctionArchives', 'studentEconomy', 'studentStockMarket', 'teacherWeeklySettlements'].forEach(name => field(name));
      // The cycle only appends ledger rows, and SQL checks each append against the locked wallet. Reading every
      // student's full ledger (about 10 MB in production) exceeded the database timeout, so read only the containers.
      money(allStudents);
      history.clear();
      resources.push({ path: '/currencyHistory' });
    } else if (action === 'teacher.mail.send') {
      (legacyReceipt ? allStudents : validMailStudents(input.recipients)).forEach(number => mail(number));
    } else if (action === 'teacher.mail.delete') add({ path: '/studentLife/letters' });
    else if (action === 'teacher.mail.read') mail(0);
    else if (action === 'teacher.writing.publish') { field('dailyWriting'); allStudents.forEach(number => mail(number)); }
    else if (action === 'teacher.writing.reward' || action === 'teacher.writing.cancel') { field('dailyWriting'); money(target); }
    else if (action === 'teacher.donation.reset') { field('classDonation'); field('classDonationArchives'); }
    else throw new StorageScopeError();
  }
  return parseStorageScope({ resources, wallets: [...wallets], history: [...history], writeResources: writes,
    writeWallets: [...writeWallets], revisionKeys: [...revisions] });
};

export const completeFailureStoryReadScope = (scope: StorageScope, resourceKeys: readonly string[]): StorageScope => {
  const root = '/studentLife/failureStories';
  if (scope.resources.some(selection => selection.path === root && !selection.students)) return scope;
  const known = new Set(scope.resources.filter(selection => !selection.students).map(selection => selection.path));
  const paths = [...new Set(resourceKeys.flatMap(key => /^\/studentLife\/failureStories\/[^/]+/.exec(key)?.[0] ?? []))]
    .filter(path => !known.has(path));
  if (!paths.length) return scope;
  const additions = scope.resources.length + paths.length <= 128 ? paths.map(path => ({ path })) : [{ path: root }];
  return parseStorageScope({ ...scope, resources: [...scope.resources, ...additions] });
};

export const studentEditRevisionKeys = (action: string, studentNumber: number): readonly string[] => {
  const category = ['student.sudoku.save', 'student.sudoku.complete'].includes(action) ? 'studentSudoku'
    : action === 'student.emotion.save' ? 'studentEmotionHistory'
    : ['student.pet.name', 'student.pet.select', 'student.pet.move'].includes(action) ? 'studentPets' : null;
  return category ? [`scope:${category}:${studentNumber}`] : [];
};
