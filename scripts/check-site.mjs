import { existsSync, readFileSync } from 'node:fs';
import { catalogFile, checkAsset, checkCatalog, loadJSON, siteAddress, siteRoot } from './catalogo.mjs';
import { getCountry, themes } from '../site/map/countries.js';

const routes = ['', 'writing/', 'music/', 'visual/', 'map/'];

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

  const selection = loadJSON(new URL('visual/parede.json', siteRoot));
  if (!Array.isArray(selection)) throw new Error('A parede deve conter uma lista de obras.');
  const photoIds = new Set(photos.map(photo => photo.id));
  const shown = new Set();
  for (const work of selection) {
    if (!work || typeof work !== 'object') throw new Error('Obra inválida na parede.');
    if (work.frame && !['black', 'oak', 'walnut', 'bronze'].includes(work.frame)) {
      throw new Error('Moldura da parede: use black, oak, walnut ou bronze.');
    }
    const id = Object.hasOwn(work, 'photo') ? work.photo : work.id;
    if (typeof id !== 'string' || !/^[\w-]+$/.test(id) || shown.has(id)) {
      throw new Error('Use um ID válido e único para cada obra da parede.');
    }
    shown.add(id);
    if (Object.hasOwn(work, 'photo')) {
      if (!photoIds.has(id)) throw new Error(`Foto não encontrada na parede: ${id}.`);
    } else {
      if (work.type !== 'video' || typeof work.title !== 'string' || !work.title.trim()) {
        throw new Error(`Preencha type: video e title em ${id}.`);
      }
      checkAsset(work.src);
      checkAsset(work.poster);
      if (work.captions) checkAsset(work.captions);
      if (work.country && !getCountry(work.country)) throw new Error(`País inválido em ${work.title}.`);
      if (work.width !== undefined || work.height !== undefined) {
        if (![work.width, work.height].every(value => Number.isInteger(value) && value > 0)) {
          throw new Error(`Informe largura e altura positivas juntas para ${id}.`);
        }
      }
    }
  }

  const redirects = new Set(readFileSync(new URL('_redirects', siteRoot), 'utf8').trim().split(/\r?\n/));
  for (const section of ['videos', 'jobs', 'collage', 'paint']) {
    const route = `visual/${section}`;
    if (existsSync(new URL(route + '/index.html', siteRoot))) throw new Error(`Remova a página antiga /${route}.`);
    for (const suffix of ['', '/']) {
      if (!redirects.has(`/${route}${suffix} /visual/ 302`)) throw new Error(`Falta redirecionar /${route}${suffix}.`);
    }
  }

  const projects = loadJSON(new URL('visual/trabalhos.json', siteRoot));
  for (const section of ['video', 'colagem', 'pinturas-desenhos', 'jobs']) {
    if (!Array.isArray(projects[section])) throw new Error(`Falta a lista de ${section}.`);
    for (const project of projects[section]) {
      if (!project.title) throw new Error(`Falta o título de um projeto em ${section}.`);
      if (project.country && !getCountry(project.country)) throw new Error(`País inválido em ${project.title}.`);
      if (project.type !== undefined && !['image', 'video'].includes(project.type)) {
        throw new Error(`Use type image ou video em ${section}.`);
      }
      checkAsset(project.src);
      if (project.poster) checkAsset(project.poster);
    }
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
  console.log(`Verificados: ${routes.length} endereços, ${photos.length} fotos no catálogo, ${selection.length} obras na parede.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
