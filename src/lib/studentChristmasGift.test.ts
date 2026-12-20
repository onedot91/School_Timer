import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  CHRISTMAS_GOMA_SKINS, STUDENT_CHARACTER_SKINS, applyStudentEconomyAction,
  getStudentCharacterPrizes, normalizeStudentEconomyState,
} from './studentEconomy.js';

test('크리스마스 6종은 기존 스킨과 구분되며 일반 뽑기에는 나오지 않는다', async () => {
  assert.deepEqual(CHRISTMAS_GOMA_SKINS.map(skin => skin.name),
    ['산타 고마', '루돌프 고마', '눈사람 고마', '트리 고마', '쿠키 고마', '호두까기 병정 고마']);
  for (const key of ['name', 'id', 'imageSrc'] as const) {
    assert.equal(new Set(STUDENT_CHARACTER_SKINS.map(skin => skin[key])).size, STUDENT_CHARACTER_SKINS.length);
  }
  for (const skin of CHRISTMAS_GOMA_SKINS) {
    const image = await readFile(new URL('../../public' + skin.imageSrc, import.meta.url));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
    assert.equal(image[20] & 16, 16);
    for (const day of ['2026-12-20', '2026-12-21', '2026-12-26']) {
      assert.ok(!getStudentCharacterPrizes(day).some(prize => prize.imageSrc === String(skin.imageSrc)));
    }
  }
});

test('할로윈 수령자도 잔액 없이 고를 수 있으며 다른 스킨으로 바꾸어도 다시 지급되지 않는다', () => {
  for (const { id } of CHRISTMAS_GOMA_SKINS) {
    const args = {
      todayDateKey: '2026-12-21', wallet: 0, availableWallet: 0, requestId: 'christmas-first',
      action: { type: 'claim_christmas_character', characterId: id },
    } as const;
    const { state, wallet } = applyStudentEconomyAction({
      ...args, state: { halloweenCharacterClaimed: true, ownedCharacterIds: ['character-128'] },
    });
    assert.equal(wallet, 0);
    assert.equal(state.activeCharacterId, id);
    assert.equal(state.halloweenCharacterClaimed, true);
    const reloaded = normalizeStudentEconomyState(JSON.parse(JSON.stringify({ ...state, activeCharacterId: null })));
    assert.equal(reloaded.christmas2026Claimed, true);
    assert.deepEqual(reloaded.ownedCharacterIds, ['character-128', id]);
    assert.throws(() => applyStudentEconomyAction({ ...args, state: reloaded, requestId: 'christmas-second' }), /CHRISTMAS_EVENT_CLAIMED/);
  }
});
