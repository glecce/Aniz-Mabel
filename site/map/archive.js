async function readCatalog(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Country archive unavailable.');
  return response.json();
}

export async function loadArchive(includeVisual = true) {
  const [catalog, projects] = await Promise.all([
    readCatalog(new URL('content.json', import.meta.url)),
    includeVisual ? readCatalog('/visual/trabalhos.json') : {},
  ]);
  if (!includeVisual) return catalog;

  const visualProjects = Object.entries(projects).flatMap(([section, entries]) =>
    entries.filter(project => project.country).map(({ country, title, src, type, poster }) => {
      const isVideo = (type ?? (section === 'video' ? 'video' : 'image')) === 'video';
      return { country, title, href: src, preview: isVideo ? poster : src };
    }),
  );

  return { ...catalog, visual: [...catalog.visual, ...visualProjects] };
}
