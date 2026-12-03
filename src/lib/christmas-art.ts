import { treeHeight, treeMask, treeWidth } from '../data/christmas-tree';
import { poseHeight, poseMask, poseWidth } from '../data/christmas-pose';

const width = 540;
const height = 520;
const cycle = 15400;
const glyphs = 'YOGA+*01';
const colors = ['#b99367', '#d9bc8c', '#ffedcb'];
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

function maskPoints(mask: string, columns: number, rows: number, origin: Point, step: number) {
  const bits = atob(mask);
  const points: Point[] = [];
  for (let i = 0; i < columns * rows; i++) {
    if (!(bits.charCodeAt(i >> 3) & (1 << (i & 7)))) continue;
    points.push({ x: origin.x + (i % columns) * step, y: origin.y + Math.floor(i / columns) * step });
  }
  return points;
}

export function mountChristmasArt(scene: HTMLElement) {
  const canvas = scene.querySelector<HTMLCanvasElement>('.christmas-shape');
  const hero = scene.closest<HTMLElement>('.christmas-hero');
  const snow = hero?.querySelector<HTMLCanvasElement>('.christmas-snow');
  const sky = snow?.getContext('2d');
  const toggle = scene.querySelector<HTMLButtonElement>('.motion-toggle');
  const context = canvas?.getContext('2d');
  if (!canvas || !hero || !snow || !sky || !toggle || !context) return;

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

  const tree = maskPoints(treeMask, treeWidth, treeHeight, { x: 114, y: 12 }, 4.9);
  const yoga = maskPoints(poseMask, poseWidth, poseHeight, { x: 57, y: 55 }, 6.35);
  const particles = tree.map((point, index) => {
    const poseIndex = Math.floor(index * yoga.length / tree.length);
    return {
      tree: point,
      pose: yoga[poseIndex],
      extra: poseIndex === Math.floor((index - 1) * yoga.length / tree.length),
      glyph: Math.floor(random(index + 200) * glyphs.length),
      tone: random(index + 800),
      drift: random(index + 1300),
    };
  });
  const flakes = Array.from({ length: 150 }, (_, i) => ({
    x: random(i + 2900),
    y: random(i + 3100),
    speed: 10 + random(i + 3300) * 29,
    phase: random(i + 3500) * tau,
    radius: .55 + random(i + 3700) ** 3 * 2.25,
  }));
  const sparkles = [
    [.24, .26], [.76, .33], [.67, .18], [.29, .71], [.81, .64], [.14, .48], [.59, .78],
  ];
  let skyWidth = 0;
  let skyHeight = 0;

  function drawSky(elapsed: number) {
    if (!skyWidth || !skyHeight) return;
    sky.clearRect(0, 0, skyWidth, skyHeight);
    const seconds = elapsed / 1000;
    const count = skyWidth < 600 ? 78 : flakes.length;
    sky.fillStyle = '#eef3fc';

    for (let i = 0; i < count; i++) {
      const flake = flakes[i];
      const y = (flake.y * (skyHeight + 24) + seconds * flake.speed) % (skyHeight + 24) - 12;
      const x = flake.x * skyWidth + Math.sin(seconds * .7 + flake.phase) * (6 + flake.radius * 3);
      sky.globalAlpha = (.24 + flake.radius * .14) * smooth((y + 12) / 36);
      sky.beginPath();
      sky.arc(x, y, flake.radius, 0, tau);
      sky.fill();
    }

    sparkles.forEach(([left, top], index) => {
      const shimmer = (.5 + .5 * Math.sin(seconds * (1.1 + index * .13) + index * 2.4)) ** 5;
      const x = left * skyWidth;
      const y = top * skyHeight;
      const size = 3 + shimmer * 6;
      sky.globalAlpha = .16 + shimmer * .78;
      sky.fillStyle = index % 2 ? '#ffedcb' : '#f5fbff';
      sky.beginPath();
      sky.moveTo(x, y - size);
      sky.quadraticCurveTo(x + 1, y - 1, x + size * .65, y);
      sky.quadraticCurveTo(x + 1, y + 1, x, y + size);
      sky.quadraticCurveTo(x - 1, y + 1, x - size * .65, y);
      sky.quadraticCurveTo(x - 1, y - 1, x, y - size);
      sky.fill();
    });
    sky.globalAlpha = 1;
  }

  function draw(elapsed: number) {
    const time = elapsed % cycle / 1000;
    drawSky(elapsed);
    context.clearRect(0, 0, width, height);

    for (const particle of particles) {
      const { tree, pose, tone, drift } = particle;
      // Stagger neighboring paths from bottom to top, with no change of palette mid-flight.
      const delay = (1 - tree.y / height) * .52 + drift * .18;
      const mixing = smooth((time - 3.1 - delay) / 3.4)
        * (1 - smooth((time - 9.25 - delay) / 3.8));
      const arc = 4 * mixing * (1 - mixing);
      const x = tree.x + (pose.x - tree.x) * mixing;
      const y = tree.y + (pose.y - tree.y) * mixing;
      const shimmer = (.5 + .5 * Math.sin(elapsed / 840 + y / 34 + drift * tau)) ** 6;
      const opacity = particle.extra ? 1 - smooth((mixing - .56) / .44) : 1;
      if (opacity === 0) continue;

      context.globalAlpha = opacity * (.59 + tone * .26 + shimmer * .15);
      glyph(
        x + Math.sin((tree.y + pose.y) / 110 + drift * tau) * arc * (10 + drift * 18),
        y - arc * (9 + drift * 22),
        tone > .66 ? 2 : tone > .14 ? 1 : 0,
        particle.glyph,
        8.7 + mixing * 1.6,
      );
    }

    context.globalAlpha = 1;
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

  function fadeSnow() {
    const bounds = hero.getBoundingClientRect();
    snow.style.opacity = String(1 - smooth(-bounds.top / Math.max(1, bounds.height * .72)));
  }

  new ResizeObserver(() => {
    skyWidth = snow.clientWidth;
    skyHeight = snow.clientHeight;
    snow.width = Math.round(skyWidth * density);
    snow.height = Math.round(skyHeight * density);
    sky.setTransform(density, 0, 0, density, 0, 0);
    drawSky(elapsed);
    fadeSnow();
  }).observe(hero);
  window.addEventListener('scroll', fadeSnow, { passive: true });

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
