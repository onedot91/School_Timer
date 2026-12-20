import { useEffect, useId, useRef } from 'react';
import { ChristmasTrees, ChristmasLights } from './ChristmasDecor';
import '../../teacherWinter.css';

type Flake = {
  x: number;
  y: number;
  depth: number;
  radius: number;
  fallSpeed: number;
  sway: number;
  phase: number;
  phaseSpeed: number;
  rotation: number;
  rotationSpeed: number;
};

const BASE_AREA = 1280 * 650;
const BASE_FLAKE_COUNT = 80;
const MAX_FLAKE_COUNT = 140;
const MIN_RADIUS = 1.4;
const MAX_RADIUS = 9;
const BASE_FALL_SPEED = 22;
const CRYSTAL_DEPTH = 0.58;
const FRAME_INTERVAL_MS = 1000 / 30;

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

const createFlake = (width: number, height: number, spreadVertically: boolean): Flake => {
  const depth = Math.random();
  return {
    x: randomBetween(0, width),
    y: spreadVertically ? randomBetween(-height * 0.1, height) : randomBetween(-40, -10),
    depth,
    radius: MIN_RADIUS + depth * (MAX_RADIUS - MIN_RADIUS),
    fallSpeed: BASE_FALL_SPEED * (0.35 + depth * 0.9),
    sway: randomBetween(8, 26) * 0.35,
    phase: randomBetween(0, Math.PI * 2),
    phaseSpeed: randomBetween(0.3, 0.9),
    rotation: randomBetween(0, Math.PI),
    rotationSpeed: randomBetween(-0.4, 0.4),
  };
};

const drawCrystal = (context: CanvasRenderingContext2D, flake: Flake, x: number) => {
  context.save();
  context.translate(x, flake.y);
  context.rotate(flake.rotation);
  context.strokeStyle = `rgba(255, 255, 255, ${0.78 + flake.depth * 0.22})`;
  context.lineWidth = Math.max(0.8, flake.radius * 0.14);
  context.lineCap = 'round';
  for (let arm = 0; arm < 6; arm += 1) {
    context.rotate(Math.PI / 3);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -flake.radius);
    context.moveTo(0, -flake.radius * 0.55);
    context.lineTo(flake.radius * 0.24, -flake.radius * 0.78);
    context.moveTo(0, -flake.radius * 0.55);
    context.lineTo(-flake.radius * 0.24, -flake.radius * 0.78);
    context.stroke();
  }
  context.restore();
};

const drawSoftFlake = (context: CanvasRenderingContext2D, flake: Flake, x: number) => {
  const alpha = 0.65 + flake.depth * 0.3;
  const gradient = context.createRadialGradient(x, flake.y, 0, x, flake.y, flake.radius);
  gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
  gradient.addColorStop(0.55, `rgba(255, 255, 255, ${alpha * 0.85})`);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, flake.y, flake.radius, 0, Math.PI * 2);
  context.fill();
};

function WinterSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let animationFrame = 0;
    let lastTime = performance.now();
    let lastDrawTime = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = Math.min(MAX_FLAKE_COUNT, Math.round(BASE_FLAKE_COUNT * ((width * height) / BASE_AREA)));
      flakes = Array.from({ length: Math.max(0, count) }, () => createFlake(width, height, true));
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        const x = flake.x + Math.sin(flake.phase) * flake.sway;
        if (flake.depth > CRYSTAL_DEPTH) drawCrystal(context, flake, x);
        else drawSoftFlake(context, flake, x);
      }
    };

    const step = (now: number) => {
      animationFrame = window.requestAnimationFrame(step);
      if (now - lastDrawTime < FRAME_INTERVAL_MS) return;
      const elapsed = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      lastDrawTime = now;
      for (const flake of flakes) {
        flake.y += flake.fallSpeed * elapsed;
        flake.phase += flake.phaseSpeed * elapsed;
        flake.rotation += flake.rotationSpeed * elapsed;
        if (flake.y - flake.radius > height) Object.assign(flake, createFlake(width, height, false));
      }
      draw();
    };

    const start = () => {
      window.cancelAnimationFrame(animationFrame);
      draw();
      if (motionQuery.matches) return;
      lastTime = performance.now();
      animationFrame = window.requestAnimationFrame(step);
    };

    resize();
    start();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      draw();
    });
    resizeObserver.observe(canvas);
    motionQuery.addEventListener('change', start);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={canvasRef} className="winter-snowfall" />;
}

const FAR_TREES: ReadonlyArray<readonly [number, number]> = [
  [40, 166], [64, 162], [88, 168], [610, 150], [634, 146], [1030, 150], [1054, 146], [1078, 152], [1180, 150], [1204, 146],
];

function Cottage({ x, y, windows }: { x: number; y: number; windows: 1 | 2 }) {
  const width = windows === 2 ? 28 : 22;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y={windows === 2 ? -15 : -13} width={width} height={windows === 2 ? 17 : 14} className="winter-cottage-wall" />
      <path d={windows === 2 ? 'M-4 -15 L14 -29 L32 -15Z' : 'M-3 -13 L11 -24 L25 -13Z'} className="winter-cottage-roof" />
      {windows === 2 ? (
        <>
          <rect x="5" y="-10" width="6" height="6" className="winter-cottage-window" />
          <rect x="17" y="-10" width="6" height="6" className="winter-cottage-window" />
        </>
      ) : (
        <rect x="8" y="-9" width="6" height="6" className="winter-cottage-window" />
      )}
    </g>
  );
}

export function TeacherWinterScenery({ christmas = false }: { christmas?: boolean }) {
  return (
    <div aria-hidden="true" className="winter-scenery">
      <div className="winter-sun-haze" />
      <div className="winter-sun" />
      <svg viewBox="0 0 1280 300" preserveAspectRatio="xMidYMax slice" className="winter-landscape">
        <path
          className="winter-mountain-far"
          d="M0 130 L70 98 L130 116 L200 72 L280 110 L340 90 L410 116 L490 76 L560 104 L640 82 L720 108 L800 70 L880 100 L960 80 L1040 106 L1120 74 L1200 98 L1280 84 L1280 300 L0 300Z"
        />
        <path
          className="winter-mountain-snow"
          d="M200 72 L222 84 L212 86 L200 80 L188 88Z M490 76 L514 89 L500 89 L490 84 L478 90Z M800 70 L826 84 L812 84 L800 78 L786 86Z M1120 74 L1144 87 L1130 87 L1120 81 L1108 88Z"
        />
        <path
          className="winter-hill"
          d="M0 176 C90 152 170 162 260 148 C360 132 450 162 540 154 C640 145 720 136 820 150 C920 164 1010 140 1100 146 C1180 151 1230 144 1280 150 L1280 300 L0 300Z"
        />
        <g className="winter-tree">
          {FAR_TREES.map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y} L${x + 8} ${y - 24} L${x + 16} ${y}Z`} />
          ))}
        </g>
        <Cottage x={540} y={152} windows={2} />
        <Cottage x={160} y={166} windows={1} />
        <Cottage x={1140} y={150} windows={1} />
        <path
          className="winter-snowfield"
          d="M0 222 C140 200 260 216 390 210 C530 204 650 194 790 206 C930 218 1060 200 1280 210 L1280 300 L0 300Z"
        />
        <path
          className="winter-snowfield-line"
          d="M0 238 C160 228 300 236 440 232 C580 228 720 224 860 230 C1000 236 1140 228 1280 232"
        />
        {christmas && <ChristmasTrees />}
      </svg>
      {christmas && <ChristmasLights />}
      <WinterSnowfall />
    </div>
  );
}

const EARMUFF_PUFF_ANGLES = Array.from({ length: 12 }, (_, index) => (index / 12) * Math.PI * 2);

export function TeacherWinterEarmuffs() {
  const gradientId = `winter-fluff-${useId().replace(/:/g, '')}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className="winter-earmuffs-overlay">
      <defs>
        <radialGradient id={gradientId} cx=".4" cy=".35" r=".7">
          <stop offset="0" stopColor="#fffaf3" />
          <stop offset=".7" stopColor="#efe3d3" />
          <stop offset="1" stopColor="#dccbb5" />
        </radialGradient>
      </defs>
      <path className="winter-earmuffs-band" d="M8 92 C2 20 46 -14 100 -14 C154 -14 198 20 192 92" />
      <path
        className="winter-earmuffs-band-shine"
        d="M8 92 C2 20 46 -14 100 -14 C154 -14 198 20 192 92"
        transform="translate(0 -1.6)"
      />
      <g className="winter-earmuffs-pads">
        {[-2, 202].map((x) => (
          <g key={x} transform={`translate(${x} 100)`}>
            {EARMUFF_PUFF_ANGLES.map((angle) => (
              <circle key={angle} cx={Math.cos(angle) * 13} cy={Math.sin(angle) * 15} r="9" fill={`url(#${gradientId})`} />
            ))}
            <ellipse rx="15" ry="17" fill={`url(#${gradientId})`} />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function TeacherWinterDateFlake() {
  return (
    <svg aria-hidden="true" viewBox="-12 -12 24 24" className="winter-date-flake">
      {[0, 60, 120].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <line x1="-10" y1="0" x2="10" y2="0" />
          <path d="M6 -2.4 L8 0 L6 2.4 M-6 -2.4 L-8 0 L-6 2.4" />
        </g>
      ))}
    </svg>
  );
}
