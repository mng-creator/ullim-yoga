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
  const stars = hero?.querySelector<HTMLCanvasElement>('.christmas-stars');
  const sky = stars?.getContext('2d');
  const toggle = scene.querySelector<HTMLButtonElement>('.motion-toggle');
  const context = canvas?.getContext('2d');
  if (!canvas || !hero || !stars || !sky || !toggle || !context) return;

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
  const starGlyphs = ['+', '*', '.', '·', ':'];
  const sparkles = Array.from({ length: 112 }, (_, i) => ({
    x: .035 + .93 * random(i + 2900),
    y: .035 + .9 * random(i + 3100),
    speed: .45 + random(i + 3300) * 1.05,
    phase: random(i + 3500) * tau,
    glyph: starGlyphs[i % starGlyphs.length],
    size: i % 17 === 0 ? 19 : 7 + random(i + 3700) * 5,
  }));
  let skyWidth = 0;
  let skyHeight = 0;

  function drawSky(elapsed: number) {
    if (!skyWidth || !skyHeight) return;
    sky.clearRect(0, 0, skyWidth, skyHeight);
    const seconds = elapsed / 1000;
    const count = skyWidth < 600 ? 59 : sparkles.length;
    sky.textAlign = 'center';
    sky.textBaseline = 'middle';

    for (let i = 0; i < count; i++) {
      const star = sparkles[i];
      const shimmer = (.5 + .5 * Math.sin(seconds * star.speed + star.phase)) ** 5;
      const x = star.x * skyWidth;
      const y = star.y * skyHeight;
      sky.globalAlpha = .12 + shimmer * (star.size > 15 ? .81 : .57);
      sky.fillStyle = star.size > 15 ? '#ffedcb' : '#d9e7ea';
      sky.font = `${star.size}px monospace`;
      sky.fillText(star.glyph, x, y);
    }
    sky.globalAlpha = 1;
  }

  function draw(elapsed: number) {
    const time = elapsed % cycle / 1000;
    drawSky(elapsed);
    context.clearRect(0, 0, width, height);
    const sweep = (elapsed % 4200 / 4200);
    const lightY = height + 54 - sweep * (height + 108);
    const lightStrength = smooth(sweep / .11) * smooth((1 - sweep) / .11);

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

      const glow = lightStrength * Math.exp(-((y - lightY) ** 2) / 1800)
        * (.55 + .45 * Math.cos(x / 42 + y / 66));
      context.globalAlpha = opacity * Math.min(1, .56 + tone * .26 + shimmer * .14 + glow * .31);
      glyph(
        x + Math.sin((tree.y + pose.y) / 110 + drift * tau) * arc * (10 + drift * 18),
        y - arc * (9 + drift * 22),
        tone + glow * .62 > .66 ? 2 : tone + glow * .62 > .14 ? 1 : 0,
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

  function fadeStars() {
    const bounds = hero.getBoundingClientRect();
    stars.style.opacity = String(1 - smooth(-bounds.top / Math.max(1, bounds.height * .72)));
  }

  new ResizeObserver(() => {
    skyWidth = stars.clientWidth;
    skyHeight = stars.clientHeight;
    stars.width = Math.round(skyWidth * density);
    stars.height = Math.round(skyHeight * density);
    sky.setTransform(density, 0, 0, density, 0, 0);
    drawSky(elapsed);
    fadeStars();
  }).observe(hero);
  window.addEventListener('scroll', fadeStars, { passive: true });

  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? '모션 재생' : '모션 일시정지');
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
