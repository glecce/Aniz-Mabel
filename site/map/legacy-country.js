import { countryAddress, countryArchiveAddress, getCountry, getTheme } from './countries.js?v=20261210-7';

const params = new URLSearchParams(location.search);
const country = getCountry(params.get('country') ?? params.get('pais'));
const theme = getTheme(params.get('theme'));
const address = theme === 'all' ? countryAddress : countryArchiveAddress;
location.replace(country ? address(country, theme) : '/map/');
