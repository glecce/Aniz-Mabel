import { mountCanvas } from '../visual/canvas.js?v=20261209-32';

const gallery = document.querySelector('.music-gallery');
mountCanvas(gallery, [{}], { centered: true });

const enable = document.querySelector('.music-preview-enable');
const status = document.querySelector('.music-preview-status');
const player = new Audio();
player.preload = 'none';
player.volume = .45;
let activeTrack = null;
let blockedTrack = null;
let request = 0;

function stopPreview() {
  request++;
  activeTrack?.removeAttribute('data-preview-playing');
  activeTrack = null;
  status.textContent = '';
  player.pause();
  player.removeAttribute('src');
  player.load();
}

async function playPreview(track) {
  if (activeTrack === track) return;
  stopPreview();
  const version = request;
  activeTrack = track;
  blockedTrack = null;
  enable.hidden = true;
  player.src = track.dataset.preview;
  try {
    await player.play();
    if (version !== request) return;
    track.setAttribute('data-preview-playing', '');
    const title = track.dataset.previewTitle || track.querySelector('.canvas-caption-title').textContent;
    status.textContent = `Now playing: ${title}`;
  } catch (error) {
    if (version !== request) return;
    stopPreview();
    if (error.name === 'NotAllowedError') {
      blockedTrack = track;
      enable.hidden = false;
    } else {
      status.textContent = 'Preview unavailable.';
    }
  }
}

for (const track of gallery.querySelectorAll('[data-preview]')) {
  const endPreview = () => { if (activeTrack === track) stopPreview(); };
  track.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !gallery.hasAttribute('data-dragging')) playPreview(track);
  });
  track.addEventListener('pointerleave', endPreview);
  track.addEventListener('focus', () => {
    if (track.matches(':focus-visible')) playPreview(track);
  });
  track.addEventListener('blur', endPreview);
}

gallery.addEventListener('pointerdown', () => {
  if (activeTrack) stopPreview();
});
enable.addEventListener('click', () => {
  if (blockedTrack) playPreview(blockedTrack);
});
player.addEventListener('ended', stopPreview);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview();
});

const platformDialog = document.querySelector('.music-platforms');
const platformTitle = document.querySelector('#music-platform-title');
const platformLinks = document.querySelector('.music-platform-links');
const services = {
  artist: [
    ['Apple Music', 'https://music.apple.com/artist/banana-cookie/1765607432'],
    ['YouTube', 'https://www.youtube.com/channel/UCQgEEgqKbaVNDq6ii3sdREg'],
    ['Deezer', 'https://www.deezer.com/artist/280020551'],
    ['TIDAL', 'https://tidal.com/browse/artist/50149016'],
  ],
  feel: [
    ['Apple Music', 'https://music.apple.com/album/do-you-still-feel/1777273694?i=1777273698'],
    ['YouTube Music', 'https://music.youtube.com/watch?v=olVv_MXGsvY'],
    ['Amazon Music', 'https://music.amazon.in/albums/B0DLLD9QYB'],
    ['TIDAL', 'https://tidal.com/browse/track/396946091'],
  ],
  bad: [
    ['Apple Music', 'https://music.apple.com/album/bad-bitches/1765897283?i=1765897285'],
    ['YouTube Music', 'https://music.youtube.com/watch?v=4Ji7oTzPFl8'],
    ['Amazon Music', 'https://music.amazon.in/albums/B0DFTY6HVR'],
    ['Deezer', 'https://www.deezer.com/track/2973836641'],
    ['TIDAL', 'https://tidal.com/browse/track/384562156'],
  ],
  lecce: [
    ['Apple Music', 'https://music.apple.com/artist/lecce/1563538225'],
  ],
  canario: [],
  golfinho: [
    ['Apple Music', 'https://music.apple.com/album/golfinho-no-telhado/1565198580?i=1565198584'],
  ],
  ribs: [
    ['Apple Music', 'https://music.apple.com/album/bom-dia-sr-ribs-feat-vilem/1578317075'],
  ],
  bugiganga: [
    ['Apple Music', 'https://music.apple.com/album/bugiganga/1565198580'],
    ['TIDAL', 'https://tidal.com/browse/album/182255195'],
  ],
};

gallery.addEventListener('click', event => {
  const tile = event.target.closest('[data-platforms]');
  if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  stopPreview();
  blockedTrack = null;
  enable.hidden = true;
  platformTitle.textContent = tile.querySelector('.canvas-caption-title').textContent;
  const links = [['Spotify', tile.href], ...services[tile.dataset.platforms]];
  platformLinks.replaceChildren(...links.map(([name, href]) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = href;
    link.textContent = name;
    row.append(link);
    return row;
  }));
  platformDialog.showModal();
});
