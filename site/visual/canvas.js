function wrap(value, period) {
  return ((value % period) + period) % period;
}

const arrowDirection = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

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

export function mountCanvas(surface, photos, { centered = false, portfolio = false } = {}) {
  const tiles = Array.from(surface.children);
  const isVideoGallery = surface.hasAttribute('data-video-gallery');
  const isSequencesGallery = surface.hasAttribute('data-sequences');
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
    offsetX = wrap(offsetX + dx, periodX);
    offsetY = wrap(offsetY + dy, periodY);
    if (!pending) pending = requestAnimationFrame(paint);
  }

  function layout() {
    width = surface.clientWidth;
    height = surface.clientHeight;
    if (centered) {
      const tileWidth = Math.min(width * .94, height * 1.05, 770);
      tiles[0].style.width = `${tileWidth}px`;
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
    const compactWidth = isVideoGallery || isSequencesGallery ? .46 : .60;
    const widthShare = compact ? compactWidth : (isVideoGallery ? .255 : .30);
    const heightShare = isVideoGallery ? (compact ? .25 : .31) : (compact ? .33 : .36);
    const cellWidth = Math.max(compact ? 126 : 170, width * widthShare);
    const photoAreaHeight = Math.max(127, height * heightShare, cellWidth * .66);

    photos.forEach((photo, index) => {
      if (photo.intrinsicSize) {
        positions[index] = { imageHeight: 0 };
        return;
      }
      const ratio = photo.width && photo.height ? photo.width / photo.height : defaultRatio;
      const variedScale = [.85, .64, .91, .68, .73, .82, .62][index % 7];
      const scale = !isVideoGallery && compact ? Math.max(variedScale, .74) : variedScale;
      const baseWidth = Math.min(cellWidth, photoAreaHeight * ratio) * scale;
      const photoWidth = !isVideoGallery && ratio < 1 ? Math.min(cellWidth * .92, baseWidth * 1.32) : baseWidth;
      const imageWidth = photo.textOnly ? Math.min(300, cellWidth) : photoWidth;
      const imageHeight = photo.textOnly ? 0 : imageWidth / ratio;
      tiles[index].style.width = `${imageWidth}px`;
      tiles[index].style.setProperty('--canvas-image-height', `${imageHeight}px`);
      positions[index] = { width: imageWidth, imageHeight };
    });

    positions.forEach((position, index) => {
      position.width ??= tiles[index].offsetWidth;
      position.height = Math.max(position.imageHeight, tiles[index].offsetHeight);
    });

    const previousPeriodX = periodX;
    const previousPeriodY = periodY;
    let startX = width * .025;
    const headerHeight = isSequencesGallery ? document.querySelector('.canvas-header').offsetHeight : 0;
    let startY = isSequencesGallery ? headerHeight : -height * .08;
    if (!isVideoGallery) {
      const gap = Math.round(Math.min(16, Math.max(8, cellWidth * .04)));
      const bounds = packTiles(positions, columns, gap);
      if (portfolio) {
        startX = Math.max(startX, (width - bounds.width + gap) / 2);
        startY = Math.max(gap, (height - bounds.height + gap) / 2);
      }
      marginX = Math.max(...positions.map(position => position.width));
      marginY = Math.max(...positions.map(position => position.height));
      periodX = Math.max(bounds.width, width + marginX);
      periodY = Math.max(bounds.height + headerHeight, height + marginY);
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
    offsetX = previousPeriodX ? offsetX * periodX / previousPeriodX : startX;
    offsetY = previousPeriodY ? offsetY * periodY / previousPeriodY : startY;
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
