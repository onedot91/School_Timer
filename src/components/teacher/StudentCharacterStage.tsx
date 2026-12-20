import { DOUGH_EATER_ID, DOUGH_ID, canStartDoughChase, getDoughChasePlan, getDoughEncounter, shouldCharactersGreet } from '../../lib/studentCharacterEncounter';
import { useEffect, useRef, type ReactNode } from 'react';
import specialMotions from './studentCharacterSpecialMotions.json';
import { SpecialMotionSchedule } from './studentCharacterSpecialMotion';

const WALK_ANIMATIONS = ['studentCharacterWalkAcross', 'studentCharacterWalkDepth', 'studentCharacterWalkPath'];
type SpecialMotion = { src: string; scale: number; dx: number; dy: number };
const motions: Record<string, SpecialMotion> = specialMotions;

export default function StudentCharacterStage({
  children,
  specialSchedule,
  specialMotionsEnabled = true,
}: {
  children: ReactNode;
  specialSchedule?: SpecialMotionSchedule;
  specialMotionsEnabled?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const fallbackSchedule = useRef<SpecialMotionSchedule | null>(null);
  if (!fallbackSchedule.current) fallbackSchedule.current = new SpecialMotionSchedule();
  const schedule = specialSchedule ?? fallbackSchedule.current;
  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const previousCenters = new WeakMap<HTMLElement, number>();
    const encounters = new WeakMap<HTMLElement, WeakSet<HTMLElement>>();
    type Action = { start: number; kind: 'look' | 'greet' | 'eat' | 'special' | 'chase' | 'prey' | 'return'; duration?: number; partner?: HTMLElement };
    const active = new Map<HTMLElement, Action>();
    const isChaseKind = (kind: Action['kind'] | undefined) => kind === 'chase' || kind === 'prey' || kind === 'return';
    const specialChoices = new WeakMap<HTMLElement, { motion: SpecialMotion; ready: boolean; generation: number } | null>();
    const isTornado = (node: HTMLElement) => node.dataset.walkStyle === 'tornado';
    const isBlown = (node: HTMLElement) => node.dataset.tornadoBlown === 'true';
    const getImageBox = (node: HTMLElement) => (node.querySelector('.student-character-base-image') ?? node).getBoundingClientRect();
    // 토네이도 바람이 닿는 거리 안에 캐릭터가 들어오면 토네이도 쪽으로 빨려 들어가 토네이도가 가는 쪽으로 날아간다.
    // 같은 방향으로 가던 캐릭터도, 마주 오던 캐릭터도 겹칠 때까지 기다리지 않는다.
    const sweepTornadoes = () => {
      const nodes = Array.from(root.querySelectorAll<HTMLElement>('.student-character-showcase')).filter(node => !isBlown(node) && !node.dataset.eaten && active.get(node)?.kind !== 'eat' && !isChaseKind(active.get(node)?.kind));
      const isOnScreen = (box: DOMRect) => box.left + box.width / 2 > 0 && box.left + box.width / 2 < innerWidth;
      nodes.filter(node => isTornado(node) && active.get(node)?.kind !== 'special').forEach(tornado => {
        const tornadoBox = getImageBox(tornado);
        if (!isOnScreen(tornadoBox)) return;
        const tornadoCenter = tornadoBox.left + tornadoBox.width / 2;
        nodes.forEach(node => {
          if (node === tornado || isTornado(node) || isBlown(node)) return;
          const box = getImageBox(node);
          const pull = tornadoCenter - (box.left + box.width / 2);
          if (!isOnScreen(box) || Math.abs(pull) > innerWidth * .35) return;
          clear(node);
          delete node.dataset.spacingWait;
          node.style.setProperty('--student-character-blow-pull-x', `${Math.round(pull)}px`);
          node.style.setProperty('--student-character-blow-direction', tornado.dataset.direction === 'left' ? '-1' : '1');
          node.dataset.tornadoBlown = 'true';
        });
      });
    };
    const clear = (node: HTMLElement) => {
      delete node.dataset.encounter;
      delete node.dataset.encounterPhase;
      delete node.dataset.greetingSpeaker;
      delete node.dataset.lookFlip;
      delete node.dataset.specialMotion;
      active.delete(node);
    };
    // 쫓아가기 위치를 걷던 경로로 되돌린다(화면이 가려지거나 무대가 정리될 때).
    const reset = (node: HTMLElement) => {
      clear(node);
      delete node.dataset.chasing;
      delete node.dataset.chaseOffset;
      delete node.dataset.doughTarget;
      for (const name of ['x', 'y', 'x-duration', 'y-duration']) node.style.removeProperty(`--student-character-chase-${name}`);
    };
    // 걷기 애니메이션 시점을 지금 보이는 가로 위치로 옮겨, 쫓아간 자리에서 바로 이어 걷게 한다.
    const continueWalkFromHere = (node: HTMLElement): boolean => {
      if (typeof node.getAnimations !== 'function') return false;
      const walks = node.getAnimations({ subtree: true }).filter((animation): animation is CSSAnimation =>
        animation instanceof CSSAnimation && WALK_ANIMATIONS.includes(animation.animationName));
      const across = walks.find(animation => animation.animationName === 'studentCharacterWalkAcross');
      const duration = Number(across?.effect?.getComputedTiming().duration);
      if (!across || !Number.isFinite(duration) || duration <= 0) return false;
      const visibleLeft = node.getBoundingClientRect().left;
      node.style.setProperty('--student-character-chase-x-duration', '0ms');
      node.style.setProperty('--student-character-chase-x', '0px');
      const seek = (progress: number) => walks.forEach(animation => {
        animation.currentTime = Number(animation.effect?.getComputedTiming().delay ?? 0) + progress * duration;
      });
      const rightward = node.dataset.direction !== 'left';
      let low = 0, high = 1;
      for (let step = 0; step < 24; step += 1) {
        const middle = (low + high) / 2;
        seek(middle);
        if ((node.getBoundingClientRect().left < visibleLeft) === rightward) low = middle;
        else high = middle;
      }
      seek((low + high) / 2);
      return true;
    };
    const startMeal = (eater: HTMLElement, dough: HTMLElement, now: number) => {
      const eaterBox = getImageBox(eater);
      const doughBox = getImageBox(dough);
      clear(eater);
      clear(dough);
      delete eater.dataset.spacingWait;
      delete dough.dataset.spacingWait;
      delete dough.dataset.doughTarget;
      dough.style.setProperty('--student-character-eat-direction', eaterBox.left < doughBox.left ? '-1' : '1');
      dough.dataset.eaten = 'true';
      eater.dataset.encounter = 'eat';
      eater.dataset.encounterPhase = 'act';
      eater.dataset.grown = 'true';
      active.set(eater, { start: now, kind: 'eat' });
    };
    // 다 먹은 노란 자캐는 먹은 자리(높이 포함)에서 그대로 앞으로 걷는다.
    // 걷기 시점을 옮길 수 없는 브라우저에서만 가로 위치를 천천히 제 길로 맞춘 뒤 걷는다.
    const startReturn = (eater: HTMLElement, now: number) => {
      if (continueWalkFromHere(eater)) {
        clear(eater);
        delete eater.dataset.chasing;
        return;
      }
      const settle = 1400;
      eater.style.setProperty('--student-character-chase-x-duration', `${settle}ms`);
      eater.style.setProperty('--student-character-chase-x', '0px');
      active.set(eater, { start: now, kind: 'return', duration: settle });
    };
    // 모서리 빼꼼이 나오면 가장 가까이 걷던 캐릭터가 멈춰서 그쪽을 보며 "뭐지?" 한다.
    const onPeek = (event: Event) => {
      const detail = (event as CustomEvent<{ x: number; y: number }>).detail;
      // 걷기·빼꼼처럼 동작 줄이기 설정에서도 반응한다.
      if (!detail || document.hidden) return;
      const now = performance.now();
      let nearest: { node: HTMLElement; distance: number; center: number } | null = null;
      root.querySelectorAll<HTMLElement>('.student-character-showcase').forEach(node => {
        // 토네이도는 멈추지 않고, 날아가는 캐릭터는 돌아볼 틈이 없다.
        if (active.has(node) || isTornado(node) || isBlown(node) || node.dataset.eaten) return;
        const box = getImageBox(node);
        if (box.right <= 0 || box.left >= innerWidth) return;
        const center = box.left + box.width / 2;
        const distance = Math.abs(center - detail.x);
        if (distance > innerWidth * .75) return;
        if (!nearest || distance < nearest.distance) nearest = { node, distance, center };
      });
      if (!nearest) return;
      const { node, center } = nearest as { node: HTMLElement; distance: number; center: number };
      const peekIsBehind = node.dataset.direction === 'left' ? detail.x > center : detail.x < center;
      node.dataset.lookFlip = peekIsBehind ? 'true' : 'false';
      node.dataset.encounter = 'look';
      node.dataset.encounterPhase = 'pause';
      active.set(node, { start: now, kind: 'look' });
    };
    root.addEventListener('studentcharacterpeek', onPeek);
    const timer = window.setInterval(() => {
      const now = performance.now();
      // 일부 화면(앱 안 미리보기 등)은 보이는 중에도 hidden으로 알려 오므로 토네이도는 항상 판정한다.
      sweepTornadoes();
      if (document.hidden) {
        active.forEach((action, node) => {
          // 다 먹어 가던 노란 자캐는 제 줄로 순간이동하지 않고 먹은 자리에서 이어 걷게 마무리한다.
          if (action.kind === 'eat' && node.isConnected && node.dataset.chasing) { clear(node); startReturn(node, now); }
          else if (action.kind === 'return') { clear(node); delete node.dataset.chasing; }
          else reset(node);
        });
        return;
      }
      const nodes = Array.from(root.querySelectorAll<HTMLElement>('.student-character-showcase')).filter(node => !isBlown(node) && !node.dataset.eaten);
      active.forEach((action, node) => {
        const age = now - action.start;
        if (isChaseKind(action.kind)) {
          if (!node.isConnected) reset(node);
          else if (action.kind === 'prey') {
            // 쫓아오던 노란 자캐가 사라지면 반죽이는 다시 걷는다.
            if (!action.partner?.isConnected || active.get(action.partner)?.kind !== 'chase') reset(node);
          } else if (age >= (action.duration ?? 0)) {
            if (action.kind === 'return') { clear(node); delete node.dataset.chasing; }
            else if (action.partner?.isConnected && !isBlown(action.partner) && !action.partner.dataset.eaten) startMeal(node, action.partner, now);
            else {
              if (action.partner) reset(action.partner);
              startReturn(node, now);
            }
          }
          return;
        }
        // "뭐지?"는 빼꼼이 다 나와 있는 동안 읽을 수 있게 약 2.6초 보여 준다.
        if (!node.isConnected || age >= (action.kind === 'special' ? 1200 : action.kind === 'look' ? 3200 : action.kind === 'eat' ? 2500 : 2200)) {
          if (action.kind === 'eat' && node.isConnected && node.dataset.chasing) {
            clear(node);
            startReturn(node, now);
          } else reset(node);
        }
        else if (action.kind === 'special') {
          const frame = Math.min(7, Math.floor(age / 150));
          const sprite = node.querySelector<HTMLElement>('.student-character-special');
          if (sprite) sprite.style.backgroundPosition = `${(frame % 4) * 100 / 3}% ${Math.floor(frame / 4) * 100}%`;
        }
        else {
          const phase = action.kind === 'eat'
            ? (age < 1200 ? 'act' : 'settle')
            : age < 250 ? 'pause' : age < (action.kind === 'look' ? 2850 : 1800) ? 'act' : 'settle';
          if (node.dataset.encounterPhase !== phase) node.dataset.encounterPhase = phase;
        }
      });
      const positions = nodes.map(node => ({ node, box: getImageBox(node) }));
      const waiting = new Set<HTMLElement>();
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const a = positions[i], b = positions[j];
          const direction = a.node.dataset.direction;
          if (direction !== b.node.dataset.direction || (direction !== 'left' && direction !== 'right')) continue;
          if ([a, b].some(({ box }) => box.right <= 0 || box.left >= innerWidth)) continue;
          const delta = (a.box.left + a.box.right - b.box.left - b.box.right) / 2;
          const follower = (direction === 'right' ? delta < 0 : delta > 0) ? a.node : b.node;
          const gap = (a.box.width + b.box.width) / 2 + 24;
          // 토네이도는 간격을 두고 기다리지 않는다(같은 방향 캐릭터는 sweepTornadoes가 날려 보낸다).
          if (isTornado(a.node) || isTornado(b.node)) continue;
          if (Math.abs(delta) < gap + (follower.dataset.spacingWait ? 24 : 0)) waiting.add(follower);
        }
      }
      nodes.forEach(node => {
        if (waiting.has(node) && !isBlown(node)) node.dataset.spacingWait = 'true';
        else delete node.dataset.spacingWait;
      });
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const a = positions[i], b = positions[j];
          if (active.get(a.node)?.kind === 'special' || active.get(b.node)?.kind === 'special') continue;
          if (active.get(a.node)?.kind === 'greet' || active.get(b.node)?.kind === 'greet') continue;
          if (active.get(a.node)?.kind === 'eat' || active.get(b.node)?.kind === 'eat') continue;
          if (isChaseKind(active.get(a.node)?.kind) || isChaseKind(active.get(b.node)?.kind)) continue;
          if (isTornado(a.node) || isTornado(b.node) || isBlown(a.node) || isBlown(b.node)) continue;
          const meal = getDoughEncounter(a.node.dataset.characterId, b.node.dataset.characterId);
          if (!shouldCharactersGreet(
            { lane: a.node.dataset.walkLane, direction: a.node.dataset.direction, left: a.box.left, right: a.box.right, previousCenter: previousCenters.get(a.node) },
            { lane: b.node.dataset.walkLane, direction: b.node.dataset.direction, left: b.box.left, right: b.box.right, previousCenter: previousCenters.get(b.node) },
            innerWidth,
            meal ? .32 : .6,
          )) continue;
          if (encounters.get(a.node)?.has(b.node)) continue;
          const partners = encounters.get(a.node) ?? new WeakSet<HTMLElement>();
          partners.add(b.node);
          encounters.set(a.node, partners);
          const reversePartners = encounters.get(b.node) ?? new WeakSet<HTMLElement>();
          reversePartners.add(a.node);
          encounters.set(b.node, reversePartners);
          if (meal) {
            const eater = a.node.dataset.characterId === meal.eater ? a : b;
            startMeal(eater.node, (eater === a ? b : a).node, now);
            continue;
          }
          for (const { node } of [a, b]) {
            clear(node);
            node.dataset.greetingSpeaker = 'true';
            node.dataset.encounter = 'greet';
            node.dataset.encounterPhase = 'pause';
            active.set(node, { start: now, kind: 'greet' });
          }
        }
      }
      const eater = positions.find(({ node }) => node.dataset.characterId === DOUGH_EATER_ID);
      const dough = positions.find(({ node }) => node.dataset.characterId === DOUGH_ID);
      if (
        eater && dough
        && [eater, dough].every(({ node }) => { const kind = active.get(node)?.kind; return (kind === undefined || kind === 'look') && !isBlown(node) && !node.dataset.eaten; })
        && !eater.node.dataset.grown
        && !encounters.get(eater.node)?.has(dough.node)
        && canStartDoughChase(eater.box, dough.box, innerWidth)
      ) {
        const plan = getDoughChasePlan(eater.box, dough.box);
        encounters.set(eater.node, (encounters.get(eater.node) ?? new WeakSet<HTMLElement>()).add(dough.node));
        encounters.set(dough.node, (encounters.get(dough.node) ?? new WeakSet<HTMLElement>()).add(eater.node));
        for (const { node } of [eater, dough]) {
          clear(node);
          delete node.dataset.spacingWait;
        }
        dough.node.dataset.doughTarget = 'true';
        active.set(dough.node, { start: now, kind: 'prey', partner: eater.node });
        eater.node.style.setProperty('--student-character-chase-x-duration', `${plan.durationMs}ms`);
        eater.node.style.setProperty('--student-character-chase-y-duration', `${plan.durationMs}ms`);
        eater.node.style.setProperty('--student-character-chase-x', `${plan.dx}px`);
        eater.node.style.setProperty('--student-character-chase-y', `${plan.dy}px`);
        eater.node.dataset.chasing = 'true';
        eater.node.dataset.chaseOffset = 'true';
        active.set(eater.node, { start: now, kind: 'chase', duration: plan.durationMs, partner: dough.node });
      }
      if (specialMotionsEnabled) nodes.forEach(node => {
        if (!specialChoices.has(node)) {
          const box = getImageBox(node);
          if (box.right <= 0 || box.left >= innerWidth) return;
          const motion = motions[node.dataset.specialImageName ?? ''];
          const selected = schedule.recordAppearance();
          if (!motion || !selected) {
            specialChoices.set(node, null);
          } else {
            const choice = { motion, ready: false, generation: schedule.generation };
            specialChoices.set(node, choice);
            const image = new Image();
            image.onload = () => { choice.ready = true; };
            image.src = motion.src;
          }
        }
        const choice = specialChoices.get(node);
        if (!choice?.ready || choice.generation !== schedule.generation || active.get(node) !== undefined || node.dataset.spacingWait || isBlown(node) || node.dataset.eaten) return;
        const box = getImageBox(node);
        const center = (box.left + box.right) / 2;
        if (center < innerWidth * .35 || center > innerWidth * .65) return;
        const sprite = node.querySelector<HTMLElement>('.student-character-special');
        if (!sprite) return;
        sprite.style.backgroundImage = `url("${choice.motion.src}")`;
        sprite.style.backgroundPosition = '0% 0%';
        sprite.style.setProperty('--special-scale', String(choice.motion.scale));
        sprite.style.setProperty('--special-x', `${choice.motion.dx}%`);
        sprite.style.setProperty('--special-y', `${choice.motion.dy}%`);
        node.dataset.specialMotion = 'true';
        specialChoices.set(node, null);
        active.set(node, { start: now, kind: 'special' });
        schedule.complete();
      });
      // "뭐지?" 돌아보기는 모서리 빼꼼이 나올 때만 한다(onPeek). 혼자 걷다 갑자기 돌아보지 않는다.
      positions.forEach(({ node, box }) => {
        previousCenters.set(node, box.left + box.width / 2);
      });
    }, 100);
    return () => {
      window.clearInterval(timer);
      root.removeEventListener('studentcharacterpeek', onPeek);
      active.forEach((_, node) => reset(node));
      root.querySelectorAll<HTMLElement>('[data-spacing-wait]').forEach(node => delete node.dataset.spacingWait);
    };
  }, [schedule, specialMotionsEnabled]);
  return <div ref={stage} className="student-character-stage pointer-events-none absolute inset-0 overflow-hidden">{children}</div>;
}
