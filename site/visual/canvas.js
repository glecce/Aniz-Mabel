function wrap(value, period) {
  return ((value % period) + period) % period;
}

const arrowDirection = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

// Subtract a placed photo from the available rectangles and discard contained fragments.
function remainingSpaces(spaces, x, y, right, bottom) {
  const free = [];
  for (const space of spaces) {
    if (space.x >= right || space.y >= bottom || space.right <= x || space.bottom <= y) {
      free.push(space);
      continue;
    }
    if (space.x < x) free.push({ ...space, right: x });
    if (space.y < y) free.push({ ...space, bottom: y });
    if (space.right > right) free.push({ ...space, x: right });
    if (space.bottom > bottom) free.push({ ...space, y: bottom });
  }
  return free.filter(s => !free.some(t => s !== t && s.x >= t.x && s.y >= t.y &&
    s.right <= t.right && s.bottom <= t.bottom));
}

function packPhotos(positions, gap, viewportWidth, viewportHeight) {
  const widest = Math.max(...positions.map(tile => tile.width));
  const tallest = Math.max(...positions.map(tile => tile.height));
  const minWidth = viewportWidth + widest;
  const minHeight = viewportHeight + tallest;
  let best;

  // Try different wrap widths and keep the tightest layout, including captions.
  for (let i = 0; i <= 12; i++) {
    const limit = minWidth + i * widest / 8;
    let spaces = [{ x: 0, y: 0, right: limit, bottom: Infinity }];
    let width = minWidth;
    let height = minHeight;
    const points = [];
    for (const tile of positions) {
      const w = tile.width + gap;
      const h = tile.height + gap;
      let slot;
      let bestScore = Infinity;
      for (const space of spaces) {
        if (space.right - space.x < w || space.bottom - space.y < h) continue;
        const score = space.y + space.x * .45;
        if (score < bestScore) {
          slot = space;
          bestScore = score;
        }
      }
      const { x, y } = slot;
      points.push({ x, y });
      width = Math.max(width, x + w);
      height = Math.max(height, y + h);
      spaces = remainingSpaces(spaces, x, y, x + w, y + h);
    }
    if (!best || width * height < best.width * best.height) best = { points, width, height };
  }
  positions.forEach((tile, index) => Object.assign(tile, best.points[index]));
  return best;
}

function packTiles(positions, columns, gap) {
  const count = Math.min(columns, positions.length);
  const widths = Array(count).fill(0);
  const heights = widths.map((_, column) => (column % 3) * gap);

  positions.forEach((position, index) => {
    const column = index % count;
    widths[column] = Math.max(widths[column], position.width);
    position.y = heights[column];
    heights[column] += position.height + gap;
  });

  let width = 0;
  const starts = widths.map(columnWidth => {
    const start = width;
    width += columnWidth + gap;
    return start;
  });
  positions.forEach((position, index) => {
    const column = index % count;
    position.x = starts[column] + (widths[column] - position.width) / 2;
  });
  return { width, height: Math.max(...heights) };
}

// Keep the reading order intact. Only the positions on the canvas are shuffled.
function sequenceOrder(tiles) {
  const order = tiles.flatMap((tile, index) => tile.matches('.wall-photo') ? [index] : []);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function packSequence(positions, order, gap) {
  const [center] = positions;
  center.x = -center.width / 2;
  center.y = -center.height / 2;

  // Grow out from the text, testing the space beside each placed photograph.
  const placed = [center];
  for (const index of order) {
    const tile = positions[index];
    const { width, height } = tile;
    let best = Infinity;
    function consider(x, y) {
      const distance = Math.hypot((x + width / 2) / 1.4, y + height / 2);
      if (distance >= best) return;
      if (placed.some(p => x < p.x + p.width + gap && x + width + gap > p.x &&
                           y < p.y + p.height + gap && y + height + gap > p.y)) return;
      best = distance;
      tile.x = x;
      tile.y = y;
    }
    for (const p of placed) {
      const x = p.x + (p.width - width) / 2;
      const y = p.y + (p.height - height) / 2;
      consider(p.x - width - gap, y);
      consider(p.x + p.width + gap, y);
      consider(x, p.y - height - gap);
      consider(x, p.y + p.height + gap);
      // Fill the four sides of the introduction before expanding outwards.
      if (p === center && best < Infinity) break;
    }
    placed.push(tile);
  }
  const left = Math.min(...placed.map(p => p.x));
  const right = Math.max(...placed.map(p => p.x + p.width));
  return {
    width: right - left + gap,
    height: Math.max(...placed.map(p => p.y + p.height)) - Math.min(...placed.map(p => p.y)) + gap,
  };
}

export function mountCanvas(surface, photos, { centered = false, portfolio = false } = {}) {
  const tiles = Array.from(surface.children);
  const isPhotoGallery = !portfolio && surface.hasAttribute('data-photo-gallery');
  const isVideoGallery = surface.hasAttribute('data-video-gallery');
  const sequence = surface.querySelector('.sequence-intro') ? sequenceOrder(tiles) : null;
  const defaultRatio = isVideoGallery ? 16 / 9 : 4 / 3;
  const positions = [];
  let offsetX = 0;
  let offsetY = 0;
  let width = 0;
  let height = 0;
  let periodX = 0;
  let periodY = 0;
  let marginX = 0;
  let marginY = 0;
  let moved = false;
  let pending = 0;
  let pointer = null;
  let suppressClick = false;

  function paint() {
    pending = 0;
    for (const [index, position] of positions.entries()) {
      const horizontalMargin = centered ? position.width : marginX;
      const verticalMargin = centered ? position.height : marginY;
      position.left = wrap(position.x + offsetX + horizontalMargin, periodX) - horizontalMargin;
      position.top = wrap(position.y + offsetY + verticalMargin, periodY) - verticalMargin;
      tiles[index].style.transform = `translate(${position.left}px, ${position.top}px)`;
    }
  }

  function move(dx, dy) {
    moved = true;
    offsetX = wrap(offsetX + dx, periodX);
    offsetY = wrap(offsetY + dy, periodY);
    if (!pending) pending = requestAnimationFrame(paint);
  }

  function layout() {
    width = surface.clientWidth;
    height = surface.clientHeight;
    if (width < 32 || !height) return;
    if (centered) {
      const tileWidth = tiles[0].offsetWidth;
      const tileHeight = tiles[0].offsetHeight;
      const previousPeriodX = periodX;
      const previousPeriodY = periodY;
      periodX = width + tileWidth;
      periodY = height + tileHeight;
      offsetX = previousPeriodX ? offsetX * periodX / previousPeriodX : 0;
      offsetY = previousPeriodY ? offsetY * periodY / previousPeriodY : 0;
      positions[0] = {
        x: (width - tileWidth) / 2,
        y: Math.max(0, (height - tileHeight) / 2),
        width: tileWidth,
        height: tileHeight,
      };
      if (pending) cancelAnimationFrame(pending);
      paint();
      return;
    }
    const compact = width < 600;
    const columns = portfolio
      ? Math.min(photos.length, compact ? 2 : 3)
      : Math.max(compact ? 4 : 6, Math.ceil(Math.sqrt(photos.length)));
    const compactWidth = isVideoGallery || sequence ? .46 : .60;
    const widthShare = compact ? compactWidth : (isVideoGallery ? .255 : .30);
    const heightShare = isVideoGallery ? (compact ? .25 : .31) : (compact ? .33 : .36);
    const cellWidth = Math.max(compact ? 126 : 170, width * widthShare);
    const photoAreaHeight = Math.max(127, height * heightShare, cellWidth * .66);
    const gap = isPhotoGallery
      ? Math.round(Math.max(8, Math.min(14, width * .009)))
      : Math.round(Math.min(16, Math.max(8, cellWidth * .04)));
    // Equal image area gives portrait and landscape photographs the same visual weight.
    const photoSize = compact ? (width - 4 * gap) / 2 : Math.sqrt(width * height / 9.5);
    const introWidth = sequence ? tiles[0].offsetWidth : 0;

    photos.forEach((photo, index) => {
      if (photo.intrinsicSize) {
        positions[index] = { imageHeight: 0 };
        return;
      }
      const ratio = photo.width && photo.height ? photo.width / photo.height : defaultRatio;
      let imageWidth;
      if (isPhotoGallery) {
        imageWidth = photoSize * Math.sqrt(ratio);
      } else {
        const variedScale = [.85, .64, .91, .68, .73, .82, .62][index % 7];
        const scale = !isVideoGallery && compact ? Math.max(variedScale, .74) : variedScale;
        const baseWidth = Math.min(cellWidth, photoAreaHeight * ratio) * scale;
        const photoWidth = !isVideoGallery && ratio < 1 ? Math.min(cellWidth * .92, baseWidth * 1.32) : baseWidth;
        imageWidth = photo.textOnly ? Math.min(300, cellWidth) : photoWidth;
        if (sequence) imageWidth = Math.min(introWidth, Math.round(imageWidth));
      }
      const imageHeight = photo.textOnly ? 0 : imageWidth / ratio;
      tiles[index].style.width = `${imageWidth}px`;
      tiles[index].style.setProperty('--canvas-image-height', `${imageHeight}px`);
      positions[index] = { width: imageWidth, imageHeight };
    });

    positions.forEach((position, index) => {
      position.width ??= tiles[index].offsetWidth;
      position.height = Math.max(Math.ceil(position.imageHeight), tiles[index].offsetHeight);
    });

    const previousPeriodX = periodX;
    const previousPeriodY = periodY;
    let startX = width * .025;
    let startY = -height * .08;
    if (!isVideoGallery) {
      const bounds = sequence
        ? packSequence(positions, sequence, gap)
        : isPhotoGallery
          ? packPhotos(positions, gap, width, height)
          : packTiles(positions, columns, gap);
      if (isPhotoGallery) startX = startY = gap;
      if (sequence) {
        const centerY = (height + document.querySelector('.canvas-header').offsetHeight) / 2;
        for (const position of positions) {
          position.x += width / 2;
          position.y += centerY;
        }
        startX = startY = 0;
      }
      if (portfolio) {
        startX = Math.max(startX, (width - bounds.width + gap) / 2);
        startY = Math.max(gap, (height - bounds.height + gap) / 2);
      }
      marginX = Math.max(...positions.map(position => position.width));
      marginY = Math.max(...positions.map(position => position.height));
      periodX = Math.max(bounds.width, width + marginX);
      periodY = Math.max(bounds.height, height + marginY);
    } else {
      const rows = Math.max(6, Math.ceil(photos.length / columns));
      const rowHeights = Array(rows).fill(photoAreaHeight);
      positions.forEach((position, index) => {
        const row = Math.floor(index / columns);
        rowHeights[row] = Math.max(rowHeights[row], position.height + (compact ? 22 : 28));
      });
      let totalHeight = 0;
      const rowTops = rowHeights.map(rowHeight => {
        const top = totalHeight;
        totalHeight += rowHeight;
        return top;
      });
      marginX = marginY = Math.max(cellWidth, ...rowHeights);
      periodX = Math.max(columns * cellWidth, width + marginX * 2);
      periodY = Math.max(totalHeight, height + marginY * 2);

      const verticalOffsets = [.58, .08, .36, .86];
      positions.forEach((position, index) => {
        const col = index % columns;
        const row = Math.floor(index / columns);
        position.x = col * cellWidth + (cellWidth - position.width) * [.14, .6, .32, .82][(row + col) % 4];
        position.y = rowTops[row] + (rowHeights[row] - position.height) * verticalOffsets[(row * 2 + col) % verticalOffsets.length];
      });
    }
    offsetX = moved && previousPeriodX ? offsetX * periodX / previousPeriodX : startX;
    offsetY = moved && previousPeriodY ? offsetY * periodY / previousPeriodY : startY;
    if (pending) cancelAnimationFrame(pending);
    paint();
  }

  surface.addEventListener('wheel', event => {
    event.preventDefault();
    const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    move(-event.deltaX * multiplier, -event.deltaY * multiplier);
  }, { passive: false });

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    suppressClick = false;
    // Keep events on the starting element so taps still activate the photo or link.
    event.target.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.dragging && Math.hypot(dx, dy) < 5) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      suppressClick = true;
      surface.setAttribute('data-dragging', '');
    }
    move(dx, dy);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  function endDrag(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer = null;
    surface.removeAttribute('data-dragging');
  }
  surface.addEventListener('pointerup', endDrag);
  surface.addEventListener('pointercancel', endDrag);
  surface.addEventListener('lostpointercapture', endDrag);
  surface.addEventListener('click', event => {
    if (!suppressClick || (!event.detail && !event.pointerType)) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  surface.addEventListener('keydown', event => {
    const direction = arrowDirection[event.key];
    if (!direction) return;
    event.preventDefault();
    move(direction[0] * width * .18, direction[1] * height * .18);
  });

  tiles.forEach((tile, index) => tile.addEventListener('focusin', event => {
    if (pointer || !event.target.matches(':focus-visible')) return;
    const position = positions[index];
    if (centered) {
      const viewport = surface.getBoundingClientRect();
      const focused = event.target.getBoundingClientRect();
      const left = focused.left - viewport.left;
      const top = focused.top - viewport.top;
      if (left < 0 || top < 0 || left + focused.width > width || top + focused.height > height) {
        move((width - focused.width) / 2 - left, (height - focused.height) / 2 - top);
      }
      return;
    }
    const { left, top } = position;
    if (left >= 0 && top >= 0 && left + position.width <= width && top + position.height <= height) return;
    move((width - position.width) / 2 - left, (height - position.height) / 2 - top);
  }));

  layout();
  new ResizeObserver(() => {
    if (width !== surface.clientWidth || height !== surface.clientHeight) layout();
  }).observe(surface);
  document.fonts?.ready.then(layout);
}
