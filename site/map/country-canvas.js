import { mountCanvas } from '../visual/canvas.js?v=20261210-7';
import { countries, countryArchiveAddress, countryLabel, getCountry, getTheme } from './countries.js?v=20261210-7';

const params = new URLSearchParams(location.search);
const selected = getCountry(params.get('country'));
const theme = getTheme(params.get('theme'));

if (selected && theme !== 'all') {
  location.replace(countryArchiveAddress(selected, theme));
} else {
  const canvas = document.querySelector('.country-labels');
  const sorted = [...countries].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const tiles = sorted.map(country => {
    const link = document.createElement('a');
    link.className = 'country-tile';
    link.href = countryArchiveAddress(country);
    if (selected === country) link.setAttribute('aria-current', 'location');
    link.append(countryLabel(country));
    return link;
  });
  canvas.replaceChildren(...tiles);
  mountCanvas(canvas, sorted, { labels: true, initialIndex: sorted.indexOf(selected) });
}
