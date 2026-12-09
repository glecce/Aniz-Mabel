const grid = document.querySelector('.creations-grid');
const status = document.querySelector('.creations-status');

function makeCreation({ title, type, src, alt, poster, description }) {
  const article = document.createElement('article');
  article.className = 'creation';
  const media = document.createElement(type === 'video' ? 'video' : 'img');
  if (type === 'video') {
    media.controls = true;
    media.playsInline = true;
    media.preload = 'none';
    media.setAttribute('aria-label', title);
    if (poster) media.poster = poster;
  } else {
    media.alt = alt || title;
    media.loading = 'lazy';
  }
  media.src = src;

  const heading = document.createElement('h2');
  heading.textContent = title;
  article.append(media, heading);
  if (description) {
    const details = document.createElement('p');
    details.textContent = description;
    article.append(details);
  }
  return article;
}

try {
  const response = await fetch(new URL('./creations.json', import.meta.url));
  if (!response.ok) throw new Error('Creations catalog unavailable.');
  const creations = await response.json();
  grid.replaceChildren(...creations.map(makeCreation));
  status.hidden = creations.length > 0;
} catch {
  status.textContent = 'Could not load the creations.';
}
