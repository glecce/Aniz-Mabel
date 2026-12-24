import { mountCanvas } from '../visual/canvas.js?v=20261210-11';
import { renderGallery } from '../visual/galeria.js?v=20261210-15';
import { loadArchive } from './archive.js?v=20261210-11';
import { countryLabel, getCountry, getTheme, loadPhotos, themes } from './countries.js?v=20261210-11';

const params = new URLSearchParams(location.search);
const back = document.querySelector('.site-back');
const from = params.get('from');
if (from) back.search = new URLSearchParams({ from });

const country = getCountry(params.get('country'));
const theme = getTheme(params.get('theme'));
const title = document.querySelector('.country-title');
const canvas = document.querySelector('[data-country-gallery]');
const status = document.querySelector('.country-status');

function makeWorkTile({ href, title: workTitle, preview }) {
  const tile = document.createElement('a');
  tile.className = 'wall-photo country-work';
  tile.href = href;
  if (preview) {
    const cover = document.createElement('img');
    cover.src = preview;
    cover.alt = '';
    cover.draggable = false;
    cover.loading = 'lazy';
    tile.append(cover);
  }

  const caption = document.createElement('span');
  caption.className = 'canvas-caption';
  const label = document.createElement('span');
  label.className = 'canvas-caption-title';
  label.textContent = workTitle;
  caption.append(label);
  tile.append(caption);
  return tile;
}

async function renderPortfolio() {
  const selectedThemes = theme === 'all' ? themes.slice(1) : [theme];
  const includeVisual = selectedThemes.includes('visual');
  const [photosResult, archiveResult] = await Promise.allSettled([
    includeVisual ? loadPhotos() : [],
    loadArchive(includeVisual),
  ]);
  const isFromCountry = item => getCountry(item.country) === country;
  const photos = (photosResult.value ?? []).filter(isFromCountry);
  const works = selectedThemes.flatMap(key => (archiveResult.value?.[key] ?? []).filter(isFromCountry));

  renderGallery(photos);
  canvas.append(...works.map(makeWorkTile));
  if (photos.length || works.length) {
    const items = [...photos, ...works.map(work => ({ textOnly: !work.preview }))];
    mountCanvas(canvas, items, { portfolio: true });
  }
  if ([photosResult, archiveResult].some(result => result.status === 'rejected')) {
    status.textContent = 'Some work could not be loaded.';
  } else if (!photos.length && !works.length) {
    status.textContent = 'No work has been published for this country yet.';
  }
}

if (country) {
  title.replaceChildren(countryLabel(country));
  document.title = country.name + ' — Aniz Mabel';
  await renderPortfolio();
} else {
  location.replace(back.href);
}
