import { treeHeight, treeMask, treeWidth } from '../data/christmas-tree';
import { garmentMask, hatTrimMask, poseHeight, poseMask, poseWidth } from '../data/christmas-pose';

const width = 540;
const height = 520;
const cycle = 15400;
const glyphs = 'YOGA+*01';
const treeColors = [[53, 121, 80], [94, 167, 114], [165, 219, 155]];
const poseColors = [[158, 48, 60], [223, 86, 93], [255, 161, 146]];
const colorSteps = 12;
const colors = Array.from({ length: colorSteps + 1 }, (_, step) =>
  treeColors.map((rgb, tone) => {
    const channels = rgb.map((value, channel) =>
      Math.round(value + (poseColors[tone][channel] - value) * step / colorSteps));
    return `rgb(${channels.join(',')})`;
  }),
).flat();
const trimColor = colors.push('#fff0d8') - 1;
const tau = 2 * Math.PI;

type Point = { x: number; y: number; cell: number };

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
    points.push({ x: origin.x + (i % columns) * step, y: origin.y + Math.floor(i / columns) * step, cell: i });
  }
  return points;
}

export function mountChristmasArt(scene: HTMLElement) {
  const canvas = scene.querySelector<HTMLCanvasElement>('.christmas-shape');
  const hero = scene.closest<HTMLElement>('.christmas-hero');
  const stars = hero?.querySelector<HTMLCanvasElement>('.christmas-snow');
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
  const garments = atob(garmentMask);
  const hatTrim = atob(hatTrimMask);
  const count = Math.max(tree.length, yoga.length);
  const particles = Array.from({ length: count }, (_, index) => {
    const treeIndex = Math.floor(index * tree.length / count);
    const poseIndex = Math.floor(index * yoga.length / count);
    const pose = yoga[poseIndex];
    const maskByte = pose.cell >> 3;
    const maskBit = 1 << (pose.cell & 7);
    return {
      tree: tree[treeIndex],
      pose,
      garment: Boolean(garments.charCodeAt(maskByte) & maskBit),
      trim: Boolean(hatTrim.charCodeAt(maskByte) & maskBit),
      treeExtra: treeIndex === Math.floor((index - 1) * tree.length / count),
      poseExtra: poseIndex === Math.floor((index - 1) * yoga.length / count),
      glyph: Math.floor(random(index + 200) * glyphs.length),
      tone: random(index + 800),
      drift: random(index + 1300),
    };
  });
  const snowflakes = Array.from({ length: 285 }, (_, index) => ({
    x: random(index + 2900),
    y: random(index + 3100),
    speed: 12 + random(index + 3300) * 23,
    phase: random(index + 3500) * tau,
    glyph: index % 3 === 0 ? '+' : '*',
    size: 5 + random(index + 3700) * 6,
  }));
  let skyWidth = 0;
  let skyHeight = 0;
  let shapeOffsetX = 0;
  let shapeOffsetY = 0;
  let shapeScaleX = 1;
  let shapeScaleY = 1;
  const bandHeight = 8;
  const leftEdge = new Float32Array(Math.ceil(height / bandHeight));
  const rightEdge = new Float32Array(leftEdge.length);

  function distanceFromShape(x: number, y: number) {
    const band = Math.floor((y - shapeOffsetY) / shapeScaleY / bandHeight);
    let left = Infinity;
    let right = -Infinity;
    for (let row = Math.max(0, band - 2); row <= Math.min(leftEdge.length - 1, band + 2); row++) {
      left = Math.min(left, leftEdge[row]);
      right = Math.max(right, rightEdge[row]);
    }
    return Math.max(shapeOffsetX + left * shapeScaleX - x, x - shapeOffsetX - right * shapeScaleX);
  }

  function drawSky(elapsed: number) {
    if (!skyWidth || !skyHeight) return;
    sky.clearRect(0, 0, skyWidth, skyHeight);
    const seconds = elapsed / 1000;
    const count = skyWidth < 600 ? 150 : snowflakes.length;
    sky.textAlign = 'center';
    sky.textBaseline = 'middle';
    sky.fillStyle = '#eef3f8';

    for (let index = 0; index < count; index++) {
      const flake = snowflakes[index];
      const x = flake.x * skyWidth + Math.sin(seconds * .6 + flake.phase) * 11;
      const y = (flake.y * (skyHeight + 24) + seconds * flake.speed) % (skyHeight + 24) - 12;
      const distance = distanceFromShape(x, y);
      if (distance < 6) continue;
      sky.globalAlpha = (.22 + flake.size * .025) * smooth((distance - 6) / 16);
      sky.font = `${flake.size}px monospace`;
      sky.fillText(flake.glyph, x, y);
    }
    sky.globalAlpha = 1;
  }

  function draw(elapsed: number) {
    const time = elapsed % cycle / 1000;
    leftEdge.fill(Infinity);
    rightEdge.fill(-Infinity);
    context.clearRect(0, 0, width, height);
    const sweep = (elapsed % 4200 / 4200);
    const lightY = height + 54 - sweep * (height + 108);
    const lightStrength = smooth(sweep / .11) * smooth((1 - sweep) / .11);

    for (const particle of particles) {
      const { tree, pose, tone, drift } = particle;
      // Stagger neighboring paths from bottom to top, blending both palettes in flight.
      const delay = (1 - tree.y / height) * .52 + drift * .18;
      const mixing = smooth((time - 3.1 - delay) / 3.4)
        * (1 - smooth((time - 9.25 - delay) / 3.8));
      const arc = 4 * mixing * (1 - mixing);
      const x = tree.x + (pose.x - tree.x) * mixing;
      const y = tree.y + (pose.y - tree.y) * mixing;
      const shimmer = (.5 + .5 * Math.sin(elapsed / 840 + y / 34 + drift * tau)) ** 6;
      const opacity = (particle.treeExtra ? smooth(mixing / .44) : 1)
        * (particle.poseExtra ? 1 - smooth((mixing - .56) / .44) : 1);
      if (opacity === 0) continue;

      const glow = lightStrength * Math.exp(-((y - lightY) ** 2) / 1800)
        * (.55 + .45 * Math.cos(x / 42 + y / 66));
      const fabric = particle.garment ? mixing : 0;
      const alpha = opacity * Math.min(1, .56 + tone * .26 + shimmer * .14 + glow * .31 + fabric * .12);
      const glyphX = x + Math.sin((tree.y + pose.y) / 110 + drift * tau) * arc * (10 + drift * 18);
      const glyphY = y - arc * (9 + drift * 22);
      const band = Math.floor(glyphY / bandHeight);
      if (band >= 0 && band < leftEdge.length) {
        leftEdge[band] = Math.min(leftEdge[band], glyphX - 5);
        rightEdge[band] = Math.max(rightEdge[band], glyphX + 5);
      }

      const trim = particle.trim ? smooth((mixing - .6) / .4) : 0;
      const color = Math.round(mixing * colorSteps) * 3
        + (tone + glow * .62 > .66 ? 2 : tone + glow * .62 > .14 ? 1 : 0);
      const size = 8.7 + mixing * 1.6 + fabric * 1.25;
      if (trim < 1) {
        context.globalAlpha = alpha * (1 - trim);
        glyph(glyphX, glyphY, color, particle.glyph, size);
      }
      if (trim > 0) {
        context.globalAlpha = alpha * trim;
        glyph(glyphX, glyphY, trimColor, particle.glyph, size);
      }
    }

    context.globalAlpha = 1;
    drawSky(elapsed);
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

  function updateScroll() {
    const bounds = hero.getBoundingClientRect();
    stars.style.opacity = String(1 - smooth(-bounds.top / Math.max(1, bounds.height * .72)));
  }

  new ResizeObserver(() => {
    skyWidth = stars.clientWidth;
    skyHeight = stars.clientHeight;
    const frame = canvas.getBoundingClientRect();
    const bounds = hero.getBoundingClientRect();
    shapeOffsetX = frame.left - bounds.left;
    shapeOffsetY = frame.top - bounds.top;
    shapeScaleX = frame.width / width;
    shapeScaleY = frame.height / height;
    stars.width = Math.round(skyWidth * density);
    stars.height = Math.round(skyHeight * density);
    sky.setTransform(density, 0, 0, density, 0, 0);
    draw(elapsed);
    updateScroll();
  }).observe(hero);
  window.addEventListener('scroll', updateScroll, { passive: true });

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
