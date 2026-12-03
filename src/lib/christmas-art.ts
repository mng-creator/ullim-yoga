import { poseHeight, poseMask, poseWidth } from '../data/christmas-pose';

const width = 540;
const height = 520;
const cycle = 15400;
const glyphs = 'YOGA+*01';
const colors = ['#507a66', '#76a68b', '#a9c9a2', '#b76e68', '#e8b46b', '#ffedbd'];
const tau = 2 * Math.PI;

type Point = { x: number; y: number };

function random(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function yogaPoints() {
  const bits = atob(poseMask);
  const points: Point[] = [];
  for (let i = 0; i < poseWidth * poseHeight; i++) {
    if (!(bits.charCodeAt(i >> 3) & (1 << (i & 7)))) continue;
    points.push({ x: 57 + (i % poseWidth) * 6.35, y: 55 + Math.floor(i / poseWidth) * 6.35 });
  }
  return points;
}

function treePoints() {
  const points: Point[] = [];
  for (let y = 0; y <= 66; y++) {
    const level = y / 66;
    const branch = Math.sin(Math.PI * ((level * 7) % 1) / 2);
    const spread = 30 + level * 178 + branch * (12 + level * 25);
    for (let x = -36; x <= 36; x++) {
      if (y < 60 && Math.abs(x * 6) > spread * (.28 + .72 * level ** .65)) continue;
      if (y >= 60 && Math.abs(x) > 4) continue;
      points.push({ x: 270 + x * 6, y: 38 + y * 6.75 });
    }
  }
  return points;
}

export function mountChristmasArt(scene: HTMLElement) {
  const canvas = scene.querySelector('canvas');
  const toggle = scene.querySelector<HTMLButtonElement>('.motion-toggle');
  const context = canvas?.getContext('2d');
  if (!canvas || !toggle || !context) return;

  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * density;
  canvas.height = height * density;
  context.scale(density, density);

  // Rasterize glyphs once. Animation draws small sprites instead of laying out text every frame.
  const spriteSize = 12;
  const atlas = document.createElement('canvas');
  atlas.width = glyphs.length * spriteSize * density;
  atlas.height = colors.length * spriteSize * density;
  const ink = atlas.getContext('2d');
  if (!ink) return;
  ink.scale(density, density);
  ink.font = '8.5px monospace';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  colors.forEach((color, row) => {
    ink.fillStyle = color;
    [...glyphs].forEach((glyph, column) => {
      ink.fillText(glyph, (column + .5) * spriteSize, (row + .5) * spriteSize);
    });
  });

  function glyph(x: number, y: number, color: number, shape: number, size = spriteSize) {
    context.drawImage(
      atlas, shape * spriteSize * density, color * spriteSize * density,
      spriteSize * density, spriteSize * density, x - size / 2, y - size / 2, size, size,
    );
  }

  const tree = treePoints();
  const particles = yogaPoints().map((pose, index, list) => ({
    pose,
    tree: tree[Math.floor(index * tree.length / list.length)],
    glyph: Math.floor(random(index + 200) * glyphs.length),
    tone: random(index + 800),
    drift: random(index + 1300),
  }));
  const dust = Array.from({ length: 175 }, (_, i) => ({
    x: 16 + random(i + 2900) * 508,
    y: random(i + 3100) * 480,
    lift: 7 + random(i + 3300) * 16,
    phase: random(i + 3500) * tau,
    size: random(i + 3700) > .92 ? 2.25 : 1.1,
  }));

  function draw(elapsed: number) {
    const time = elapsed % cycle / 1000;
    const mixing = smooth((time - 4) / 2.5) * (1 - smooth((time - 10.5) / 2.5));
    const transform = Math.sin(Math.PI * mixing);
    context.clearRect(0, 0, width, height);

    for (const light of dust) {
      const y = 20 + ((light.y - time * light.lift + 480) % 480);
      context.globalAlpha = .14 + .19 * (.5 + .5 * Math.sin(elapsed / 760 + light.phase));
      context.fillStyle = light.size > 2 ? '#ffe7b2' : '#a6c0b7';
      context.fillRect(light.x + Math.sin(elapsed / 2000 + light.phase) * 5, y, light.size, light.size);
    }

    for (const particle of particles) {
      const { tree, pose, tone, drift } = particle;
      const x = tree.x + (pose.x - tree.x) * mixing;
      const y = tree.y + (pose.y - tree.y) * mixing;
      const phase = ((time * .42 + y / 145 + x / 285) % 1);
      const lit = phase < .12;
      const color = lit ? (tone < .22 ? 5 : 4)
        : tone > .97 && mixing < .4 ? 3
        : mixing > .45 ? (tone > .58 ? 5 : 2)
        : tone > .84 ? 2 : tone > .31 ? 1 : 0;
      context.globalAlpha = lit ? .98 : .62 + tone * .32;
      glyph(
        x + Math.sin(y / 55 + time * 1.4) * transform * (10 + drift * 16),
        y - transform * drift * 24,
        color,
        particle.glyph,
      );
    }

    // The gold ribbon winds upwards around both silhouettes.
    for (let i = 0; i < 175; i++) {
      const rise = (i / 175 + elapsed / 6250) % 1;
      const angle = rise * 4.15 * tau - elapsed / 950;
      const depth = Math.cos(angle);
      const radius = 226 * (1 - rise) + 18 + 114 * mixing * rise;
      const x = 270 + Math.sin(angle) * radius;
      const y = 470 - rise * 432 + depth * 12;
      context.globalAlpha = (depth > 0 ? .8 : .22) * Math.sin(rise * Math.PI) + .06;
      glyph(x, y, i % 5 === 0 ? 5 : 4, i % glyphs.length, depth > 0 ? 13 : 9);
    }

    context.globalAlpha = 1;
    if (mixing < .23) {
      context.globalAlpha = 1 - mixing / .23;
      glyph(270, 32, 5, 5, 32);
      context.globalAlpha = 1;
    }
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let visible = false;
  let paused = false;
  let elapsed = 0;
  let frame = 0;
  let previous = 0;

  function advance(now: number) {
    if (previous) elapsed += now - previous;
    previous = now;
    draw(elapsed);
    frame = requestAnimationFrame(advance);
  }

  function sync() {
    const active = root.hasAttribute('data-christmas');
    toggle.hidden = motion.matches || !active;
    if (active && visible && !document.hidden && !motion.matches && !paused) {
      if (!frame) frame = requestAnimationFrame(advance);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? '모션 재생' : '모션 일시정지';
    sync();
  });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(root, { attributeFilter: ['data-christmas'] });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scene);

  draw(0);
  sync();
}
