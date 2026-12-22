const handle = document.querySelector('.site-top .site-handle');
const trigger = document.createElement('button');
trigger.type = 'button';
trigger.textContent = handle.textContent;
handle.replaceChildren(trigger);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let clicks = 0;
let lastClick = -Infinity;
document.addEventListener('click', event => {
  if (event.target !== trigger || reducedMotion.matches) {
    clicks = 0;
    return;
  }
  if (event.timeStamp - lastClick > 500) clicks = 0;
  lastClick = event.timeStamp;
  if (++clicks < 3) return;
  clicks = 0;
  dropLetters();
});

// Measure the rendered text without splitting links or changing line breaks.
function collectLetters(ctx, width, height) {
  const letters = [];
  const sources = new Set();
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('script, style, dialog, [hidden], [aria-hidden="true"]')) continue;
    const box = el.getBoundingClientRect();
    if (box.width <= 1 || box.height <= 1 || box.right <= 0 || box.left >= width ||
        box.bottom <= 0 || box.top >= height) continue;
    const style = getComputedStyle(el);
    if (style.visibility !== 'visible') continue;
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const color = style.color;
    ctx.font = font;
    for (const { 0: ch, index } of node.data.matchAll(/\S/gu)) {
      range.setStart(node, index);
      range.setEnd(node, index + ch.length);
      const rect = range.getBoundingClientRect();
      if (!rect.width || rect.right <= 0 || rect.left >= width || rect.bottom <= 0 || rect.top >= height) continue;
      const text = style.textTransform === 'lowercase' ? ch.toLowerCase() : ch;
      const metrics = ctx.measureText(text);
      const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
      const offsetX = (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight) / 2;
      const offsetY = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
      const x = rect.left + rect.width / 2 - offsetX;
      const y = rect.top + rect.height / 2 - offsetY;
      const radius = Math.max(2, Math.max(inkHeight, metrics.width) * .52);
      letters.push({
        text, font, color, x, y, offsetX, offsetY, radius, angle: 0,
        delay: .32 * y / height + Math.random() * .14,
        vx: (Math.random() - .5) * Math.min(440, width * .58),
        vy: -Math.random() * 85,
        spin: (Math.random() - .5) * 10,
      });
      sources.add(el);
    }
  }
  return { letters, sources };
}

// Approximate each glyph by a small disc. Sorting by x keeps collision tests local.
function step(letters, time, dt, width, height, maxRadius) {
  for (const p of letters) {
    if (time < p.delay) continue;
    p.vy += height * 2.5 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;
    if (p.x < p.radius || p.x > width - p.radius) {
      p.x = Math.max(p.radius, Math.min(width - p.radius, p.x));
      p.vx *= -.55;
    }
    if (p.y > height - p.radius) {
      p.y = height - p.radius;
      p.vy *= -.32;
      p.vx *= .8;
      p.spin *= .72;
    }
  }
  letters.sort((a, b) => a.x - b.x);
  for (let i = 0; i < letters.length; i++) {
    const a = letters[i];
    if (time < a.delay) continue;
    for (let j = i + 1; j < letters.length; j++) {
      const b = letters[j];
      const dx = b.x - a.x;
      if (dx > a.radius + maxRadius) break;
      const dy = b.y - a.y;
      const size = a.radius + b.radius;
      if (time < b.delay || dx * dx + dy * dy >= size * size) continue;
      const distance = Math.hypot(dx, dy);
      const nx = distance ? dx / distance : 1;
      const ny = distance ? dy / distance : 0;
      const shift = (size - distance) / 2;
      a.x -= nx * shift;
      a.y -= ny * shift;
      b.x += nx * shift;
      b.y += ny * shift;
      const impulse = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * .6;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      a.spin *= .94;
      b.spin *= .94;
    }
  }
}

function dropLetters() {
  const width = document.documentElement.clientWidth;
  const height = innerHeight;
  const scale = Math.min(devicePixelRatio, 2);
  const canvas = document.createElement('canvas');
  canvas.className = 'falling-letters';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { letters, sources } = collectLetters(ctx, width, height);
  if (!letters.length) return;
  const maxRadius = Math.max(...letters.map(p => p.radius));
  // The collision solver sorts the bodies. Keep the recording in the original glyph order.
  const bodies = letters.slice();
  const frames = [];
  const rate = 120;
  const lastTick = Math.round(1.8 * rate);
  const controller = new AbortController();
  const { signal } = controller;
  let frame;
  let reversing = false;

  function restore() {
    controller.abort();
    cancelAnimationFrame(frame);
    canvas.remove();
    for (const el of sources) el.classList.remove('falling-source');
  }

  function draw(positions) {
    ctx.clearRect(0, 0, width, height);
    let i = 0;
    for (const p of letters) {
      ctx.save();
      ctx.translate(positions[i], positions[i + 1]);
      ctx.rotate(positions[i + 2]);
      i += 3;
      ctx.font = p.font;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.offsetX, p.offsetY);
      ctx.restore();
    }
  }

  function fall(now) {
    const tick = Math.min(lastTick, Math.round((now - start) * rate / 1000));
    while (frames.length <= tick) {
      if (frames.length) step(bodies, (frames.length - 1) / rate, 1 / rate, width, height - 3, maxRadius);
      const positions = new Float32Array(letters.length * 3);
      let i = 0;
      for (const p of letters) {
        positions[i++] = p.x;
        positions[i++] = p.y;
        positions[i++] = p.angle;
      }
      frames.push(positions);
    }
    draw(frames.at(-1));
    if (tick < lastTick) frame = requestAnimationFrame(fall);
  }

  function rewind(event) {
    event.preventDefault();
    event.stopPropagation();
    if (reversing) return;
    reversing = true;
    cancelAnimationFrame(frame);
    const from = frames.length - 1;
    const started = performance.now();
    function replay(now) {
      const tick = from - Math.max(0, Math.round((now - started) * rate / 1000));
      if (tick <= 0) return restore();
      draw(frames[tick]);
      frame = requestAnimationFrame(replay);
    }
    frame = requestAnimationFrame(replay);
  }

  window.addEventListener('click', rewind, { capture: true, signal });
  window.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') rewind(event);
    else restore();
  }, { capture: true, signal });
  for (const event of ['scroll', 'resize', 'pagehide']) {
    window.addEventListener(event, restore, { passive: true, signal });
  }
  reducedMotion.addEventListener('change', restore, { signal });
  for (const el of sources) el.classList.add('falling-source');
  document.body.append(canvas);
  const start = performance.now();
  fall(start);
}
