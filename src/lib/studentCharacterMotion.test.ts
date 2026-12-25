import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
const timerPage = readFileSync(new URL('../pages/TimerPage.tsx', import.meta.url), 'utf8');

test('캐릭터 경로는 과장되지 않은 원래 높낮이를 유지한다', () => {
  const pathDefinitions = timerPage.match(
    /const STUDENT_CHARACTER_WALK_PATHS = \[([\s\S]*?)\] as const;/,
  )?.[1] ?? '';
  const routes = [...pathDefinitions.matchAll(
    /startTop: '(\d+)vh',[\s\S]*?midTopA: '(\d+)vh',[\s\S]*?midTopB: '(\d+)vh',[\s\S]*?endTop: '(\d+)vh'/g,
  )].map((match) => match.slice(1).map(Number));

  assert.deepEqual(routes, [
    [82, 80, 78, 80],
    [80, 81, 83, 82],
    [81, 78, 80, 84],
    [78, 80, 82, 81],
    [83, 84, 81, 79],
  ]);
});

test('캐릭터의 반복 상하 움직임은 천천히 이어진다', () => {
  const pathDefinitions = timerPage.match(
    /const STUDENT_CHARACTER_WALK_PATHS = \[([\s\S]*?)\] as const;/,
  )?.[1] ?? '';
  const bobDurations = [...pathDefinitions.matchAll(/bobDuration: '(\d+)ms'/g)]
    .map((match) => Number(match[1]));

  assert.equal(bobDurations.length, 5);
  assert.ok(bobDurations.every((duration) => duration >= 1_600));
});

test('좁은 화면에서도 캐릭터별 경로의 위아래 이동 폭을 유지한다', () => {
  assert.match(timerPage, /'--student-character-route-start-top': path\.startTop/);
  assert.match(timerPage, /'--student-character-route-mid-top-a': path\.midTopA/);
  assert.match(timerPage, /'--student-character-route-mid-top-b': path\.midTopB/);
  assert.match(timerPage, /'--student-character-route-end-top': path\.endTop/);

  const narrowLayout = css.match(
    /@media \(max-width: 63\.999rem\) \{([\s\S]*?)\n\}/,
  )?.[1] ?? '';
  assert.match(narrowLayout, /--student-character-walk-start-top: calc\(var\(--student-character-route-start-top\) - 32vh \+ var\(--student-character-lane-offset\)\)/);
  assert.match(narrowLayout, /--student-character-walk-mid-top-a: calc\(var\(--student-character-route-mid-top-a\) - 32vh \+ var\(--student-character-lane-offset\)\)/);
  assert.match(narrowLayout, /--student-character-walk-mid-top-b: calc\(var\(--student-character-route-mid-top-b\) - 32vh \+ var\(--student-character-lane-offset\)\)/);
  assert.match(narrowLayout, /--student-character-walk-end-top: calc\(var\(--student-character-route-end-top\) - 32vh \+ var\(--student-character-lane-offset\)\)/);
});

test('동작 줄이기 PC에서도 캐릭터 걸음의 자연스러운 높낮이를 유지한다', () => {
  const reducedMotionPreferences = css.match(
    /\/\* PREFERENCES \*\/[\s\S]*?@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\s*\}\n\n@media \(prefers-reduced-transparency: reduce\)/,
  )?.[1] ?? '';

  assert.match(reducedMotionPreferences, /\.timer-main-shell \.student-character-showcase,[\s\S]*?\.timer-main-shell \.student-character-path \{[\s\S]*?animation-duration: var\(--student-character-walk-duration\) !important;/);
  assert.match(reducedMotionPreferences, /\.timer-main-shell \.student-character-frame \{[\s\S]*?animation: studentCharacterWalkBob var\(--student-character-bob-duration\) ease-in-out infinite !important;/);
  assert.match(reducedMotionPreferences, /\.timer-main-shell \.student-character-speech \{[\s\S]*?animation: none !important;/);
  assert.ok(
    reducedMotionPreferences.indexOf('.timer-main-shell .student-character-showcase')
      > reducedMotionPreferences.indexOf('animation-duration: 0.01ms !important'),
  );
});

test('캐릭터는 화면 안에서 페이드하지 않고 이동 완료 후 교체한다', () => {
  const across = css.match(/@keyframes studentCharacterWalkAcross \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.ok(across.includes('--student-character-walk-start'));
  assert.ok(across.includes('--student-character-walk-end'));
  assert.doesNotMatch(across, /opacity:|filter:/);
  assert.match(timerPage, /event\.target === event\.currentTarget && event\.animationName === 'studentCharacterWalkAcross'/);
  assert.doesNotMatch(timerPage, /animationDelaySeconds: -\(shiftedElapsedSeconds/);
});

test('말풍선과 특별 모션은 걷는 그림의 바닥을 기준으로 겹쳐 표시한다', () => {
  const artwork = timerPage.slice(timerPage.indexOf('className="student-character-artwork"'), timerPage.indexOf('export default function TimerPage'));
  assert.match(artwork, /src=\{getDisplayImageSrc\(character\.imageSrc\)\}[\s\S]*?student-character-base-image/);
  assert.match(artwork, /src=\{getDisplayImageSrc\(character\.speechImageSrc\)\}[\s\S]*?student-character-speech-image/);
  assert.match(artwork, /student-character-pose-layer[\s\S]*?<span className="student-character-special"/);
  assert.match(css, /\.student-character-image \{[^}]*object-position: center bottom/);
  assert.match(css, /\.student-character-pose-layer \{[^}]*position: absolute;[^}]*inset: 0/);
  assert.match(css, /\.student-character-speech-image,\s*\.student-character-special \{[^}]*bottom: 0;[^}]*width: max\(100cqw, 100cqh\);[^}]*aspect-ratio: 1/);
});

test('인사 높이는 이미지 크기가 아닌 같은 이동 경로로 판단한다', () => {
  const stage = readFileSync(new URL('../components/teacher/StudentCharacterStage.tsx', import.meta.url), 'utf8');
  assert.match(timerPage, /data-walk-lane=\{lane\}/);
  assert.match(stage, /shouldCharactersGreet\(/);
  assert.match(stage, /lane: a\.node\.dataset\.walkLane/);
  assert.match(stage, /lane: b\.node\.dataset\.walkLane/);
  assert.doesNotMatch(stage, /Math\.abs\(a\.box\.bottom - b\.box\.bottom\)/);

});

test('새 만남은 이전 인사나 뒤돌아보기 때문에 생략하지 않는다', () => {
  const stage = readFileSync(new URL('../components/teacher/StudentCharacterStage.tsx', import.meta.url), 'utf8');
  const meeting = stage.slice(stage.indexOf('for (let i = 0;'), stage.indexOf('positions.forEach'));
  assert.doesNotMatch(meeting, /greeted\.has|active\.has/);
  assert.match(meeting, /active\.get\(a\.node\)\?\.kind === 'greet'/);
  assert.match(meeting, /clear\(node\);/);
  assert.match(meeting, /encounters\.get\(a\.node\)\?\.has\(b\.node\)/);
});

test('뒤돌아보기는 원래 이미지 변환을 유지한 채 전체를 제자리에서 반전한다', () => {
  assert.match(css, /data-encounter="look"\]\[data-encounter-phase="act"\] \.student-character-gesture \{ transform: scaleX\(-1\); \}/);
  assert.doesNotMatch(timerPage, /--student-character-look-transform/);
  assert.match(css, /\.student-character-gesture \{[^}]*transform-origin: center bottom/);
});

test('토네이도는 빠르게 휘몰아치며 지나가고 같은 방향·마주 오는 캐릭터를 날려 보낸다', async () => {
  const { STUDENT_CHARACTERS, STUDENT_CHARACTER_WALK_SECONDS } = await import('./studentCharacters.js');
  const stage = readFileSync(new URL('../components/teacher/StudentCharacterStage.tsx', import.meta.url), 'utf8');
  const tornado = STUDENT_CHARACTERS.find(({ id }) => id === 'student-7-additional-2');
  assert.equal(tornado?.speech, '지나간다~');
  assert.equal(tornado?.walkStyle, 'tornado');
  assert.ok((tornado?.walkSeconds ?? STUDENT_CHARACTER_WALK_SECONDS) < STUDENT_CHARACTER_WALK_SECONDS);

  assert.match(timerPage, /data-walk-style=\{character\.walkStyle\}/);
  assert.match(timerPage, /event\.animationName === 'studentCharacterTornadoBlown'\) onWalkComplete\(\)/);
  assert.match(stage, /node\.dataset\.tornadoBlown = 'true'/);
  assert.match(stage, /Math\.abs\(pull\) > innerWidth \* \.35/);
  // 마주 오던 캐릭터도 날아가며, 날아가는 쪽은 토네이도가 가는 방향을 따른다.
  assert.doesNotMatch(stage, /node\.dataset\.direction !== tornado\.dataset\.direction/);
  assert.match(stage, /'--student-character-blow-direction', tornado\.dataset\.direction === 'left' \? '-1' : '1'/);
  // 보이는 중에도 hidden으로 알려 오는 화면이 있어 토네이도 판정은 hidden 검사보다 먼저 한다.
  assert.ok(stage.indexOf('sweepTornadoes();') < stage.indexOf('if (document.hidden) {'));
  assert.match(stage, /isTornado\(a\.node\) \|\| isTornado\(b\.node\)/);
  assert.match(css, /translate\(var\(--student-character-blow-pull-x, 0px\), -2rem\)/);
  assert.match(css, /@keyframes studentCharacterTornadoBlown \{[\s\S]*?-125vh/);
  assert.match(css, /\[data-tornado-blown\] \.student-character-scale \{[^}]*forwards/);

  const reducedTornado = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g)]
    .find((match) => match[1].includes('.student-character-tornado-dust'))?.[1] ?? '';
  assert.match(reducedTornado, /\.student-character-showcase\[data-tornado-blown\] \.student-character-scale \{\s*animation-duration: 2s !important;/,
    '동작 줄이기에서도 날려 보내기가 전역 0.01ms로 단축되지 않아야 한다');
});
