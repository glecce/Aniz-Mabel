import { readFileSync } from 'node:fs';
import { catalogFile, checkAsset, checkCatalog, checkCategory, loadJSON, siteAddress, siteRoot } from './catalogo.mjs';
import { getCountry, themes } from '../site/map/countries.js';

const routes = ['', 'writing/', 'music/', 'photos/', 'photos/sequences/', 'videos/', 'ai/', 'shop/', 'jobs/', 'contact/', 'map/', 'map/country/', 'map/country/archive/'];

try {
  for (const route of routes) {
    const html = readFileSync(new URL(route + 'index.html', siteRoot), 'utf8');
    if (!html.includes('<html lang="en">')) throw new Error(`Idioma incorreto em /${route}`);
    const canonical = new URL(route, siteAddress).href;
    if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
      throw new Error(`Endereço canônico ausente ou errado em /${route}`);
    }
  }
  const photos = loadJSON(catalogFile);
  checkCatalog(photos);

  const projects = loadJSON(new URL('visual/trabalhos.json', siteRoot));
  for (const section of ['video', 'colagem', 'pinturas-desenhos', 'jobs']) {
    if (!Array.isArray(projects[section])) throw new Error(`Falta a lista de ${section}.`);
    for (const project of projects[section]) {
      if (!project.title) throw new Error(`Falta o título de um projeto em ${section}.`);
      if (project.country && !getCountry(project.country)) throw new Error(`País inválido em ${project.title}.`);
      if (project.type !== undefined && !['image', 'video'].includes(project.type)) {
        throw new Error(`Use type image ou video em ${section}.`);
      }
      if (project.wall !== undefined && typeof project.wall !== 'boolean') {
        throw new Error(`${project.title}: wall precisa ser true ou false.`);
      }
      checkCategory(project.category, project.title);
      checkAsset(project.src);
      if (project.preview) checkAsset(project.preview);
      if (project.fallback) checkAsset(project.fallback);
      if (project.poster) checkAsset(project.poster);
    }
  }
  const creations = loadJSON(new URL('ai/creations.json', siteRoot));
  if (!Array.isArray(creations)) throw new Error('O catálogo de criações de IA precisa ser uma lista.');
  for (const creation of creations) {
    if (typeof creation.title !== 'string' || !creation.title.trim() || !['image', 'video'].includes(creation.type)) {
      throw new Error('Criações de IA precisam de título e tipo image ou video.');
    }
    checkAsset(creation.src);
    if (creation.poster) checkAsset(creation.poster);
  }

  const countryContent = loadJSON(new URL('map/content.json', siteRoot));
  for (const section of themes.slice(1)) {
    if (!Array.isArray(countryContent[section])) throw new Error(`Faltam os conteúdos por país de ${section}.`);
    for (const item of countryContent[section]) {
      if (!getCountry(item.country) || !item.title || !/^(\/(?![\/\\])|https:\/\/)/i.test(item.href)) {
        throw new Error(`Conteúdo de ${section}: informe um país válido, título e endereço público.`);
      }
    }
  }
  console.log(`Verificados: ${routes.length} endereços, ${photos.length} fotos.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
