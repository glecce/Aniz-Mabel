import { loadArchive } from '../map/archive.js';
import { countryAddress, getCountry, loadPhotos, themes } from '../map/countries.js';

const list = document.querySelector('.archive-entries');
const status = document.querySelector('.archive-status');
const [photos, catalog] = await Promise.allSettled([loadPhotos(), loadArchive()]);
const entries = [...(photos.value ?? []), ...themes.slice(1).flatMap(theme => catalog.value?.[theme] ?? [])];
const countries = new Map();

for (const entry of entries) {
  const country = getCountry(entry.country);
  if (country) countries.set(country.code, country);
}

for (const country of [...countries.values()].sort((first, second) => first.name.localeCompare(second.name, 'en'))) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = countryAddress(country);
  link.textContent = country.name;
  item.append(link);
  list.append(item);
}

if (!countries.size) {
  status.hidden = false;
  status.textContent = photos.status === 'rejected' || catalog.status === 'rejected'
    ? 'Could not load the archive.'
    : 'No countries in the archive yet.';
}
