import { renameSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { catalogFile, checkAsset, loadJSON, publicMedia, siteRoot } from './catalogo.mjs';

const file = new URL('visual/parede.json', siteRoot);
const usage = `npm run parede -- lista
npm run parede -- foto DSC07284 [--moldura walnut]
npm run parede -- filme id-do-filme "Título" --video videos/filme.mp4 --capa videos/filme.webp
npm run parede -- tirar DSC07284
Molduras: black, oak, walnut, bronze. Vídeos e capas aceitam chaves do R2 ou URLs HTTPS públicas.`;
try {
  const { positionals, values } = parseArgs({
    options: { moldura: { type: 'string' }, video: { type: 'string' }, capa: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    allowPositionals: true,
  });
  const [action, id, title, ...extra] = positionals;
  const wall = loadJSON(file);
  const knownPhotos = loadJSON(catalogFile);
  if (values.help || !action) console.log(usage);
  else if (action === 'lista' && !id) {
    console.table(wall.map(work => {
      const photo = knownPhotos.find(item => item.id === work.photo);
      return { id: work.photo || work.id, tipo: work.photo ? 'foto' : 'filme', titulo: photo?.title || work.title, moldura: work.frame || 'auto' };
    }));
  } else {
    if (!id || !/^[\w-]+$/.test(id) || extra.length) throw new Error(usage);
    if (values.moldura && !['black', 'oak', 'walnut', 'bronze'].includes(values.moldura)) throw new Error(usage);
    const index = wall.findIndex(work => (work.photo || work.id) === id);
    if (action === 'tirar' && !title) {
      if (index === -1) throw new Error('Essa obra não está na parede.');
      wall.splice(index, 1);
    } else {
      if (index !== -1) throw new Error('Essa obra já está na parede.');
      let entry;
      if (action === 'foto' && !title) {
        if (!knownPhotos.some(photo => photo.id === id)) throw new Error('Foto não encontrada. Cadastre-a primeiro com npm run foto.');
        entry = { photo: id };
      } else if (action === 'filme' && title?.trim() && values.video && values.capa) {
        const normalize = value => value.startsWith('/assets/') ? (checkAsset(value), value) : publicMedia(value);
        entry = { id, type: 'video', title: title.trim(), src: normalize(values.video), poster: normalize(values.capa) };
      } else throw new Error(usage);
      if (values.moldura) entry.frame = values.moldura;
      wall.unshift(entry);
    }
    const temp = new URL(file.href + `.${process.pid}.tmp`);
    writeFileSync(temp, JSON.stringify(wall, null, 2) + '\n');
    renameSync(temp, file);
    console.log(`Parede atualizada: ${id}. Confira com npm run check antes de publicar.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
