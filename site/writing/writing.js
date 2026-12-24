const library = document.querySelector('.library');
const shelf = document.querySelector('.shelf');
const reader = document.querySelector('.reader');
const status = document.querySelector('.library-status');
const sort = document.querySelector('.sort');
const back = document.querySelector('.site-back');
const home = document.querySelector('.substack-link').href;
const libraryTitle = document.title;
const dates = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC',
});
let posts = [];
let previousLink;
let restoreFocus = false;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function setDate(time, date) {
  time.dateTime = date.toISOString().slice(0, 10);
  time.textContent = dates.format(date).replaceAll(' ', '/');
  time.lang = 'en';
}

// Parse in an inert template. Never insert Substack's HTML into the live page.
function fragment(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

function parseFeed(xml) {
  const feed = new DOMParser().parseFromString(xml, 'application/xml');
  const results = new Map();
  for (const item of feed.querySelectorAll('channel > item')) {
    const field = tag => item.getElementsByTagName(tag)[0]?.textContent.trim() || '';
    const url = field('link');
    const title = field('title');
    const date = new Date(field('pubDate'));
    if (!title || !url.startsWith(home + 'p/') || !Number.isFinite(date.getTime())) continue;
    const slug = new URL(url).pathname.split('/')[2];
    if (!slug || !/^[\w-]+$/.test(slug)) continue;
    const preview = fragment(field('description')).textContent.trim().replace(/^_(.+)_$/, '$1');
    const body = field('content:encoded');
    const cover = item.querySelector('enclosure[type^="image/"]')?.getAttribute('url');
    results.set(slug, { slug, url, title, preview, date, body, cover });
  }
  return [...results.values()].sort((a, b) => b.date - a.date);
}

const allowed = new Set(['p', 'br', 'em', 'strong', 'i', 'b', 'code', 'pre', 's', 'h2', 'h3', 'h4',
  'blockquote', 'figure', 'figcaption', 'ol', 'ul', 'li', 'hr', 'a', 'img']);

function articleBody(html) {
  const source = fragment(html);
  source.querySelectorAll('script, style, form, button, iframe, svg, .subscription-widget-wrap-editor, .button-wrapper, .cta-caption').forEach(el => el.remove());
  function copy(parent, target) {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        target.append(node.data);
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const tag = node.localName;
      if (!allowed.has(tag) || (tag === 'a' && node.querySelector('img'))) {
        copy(node, target);
        continue;
      }
      const el = document.createElement(tag);
      if (tag === 'img') {
        const src = node.getAttribute('src') || '';
        if (!src.startsWith('https://substackcdn.com/')) continue;
        el.alt = node.getAttribute('alt') || '';
        el.loading = 'lazy';
        el.referrerPolicy = 'no-referrer';
        el.src = src;
        const width = Number(node.getAttribute('width'));
        const height = Number(node.getAttribute('height'));
        if (width > 0 && height > 0) {
          el.width = Math.round(width);
          el.height = Math.round(height);
        }
      }
      if (tag === 'a' && node.getAttribute('href')?.startsWith('https://')) el.href = node.getAttribute('href');
      copy(node, el);
      target.append(el);
    }
  }
  const body = document.createDocumentFragment();
  copy(source, body);
  return body;
}

function renderLibrary() {
  shelf.replaceChildren(...posts.map(post => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = post.body ? '#' + post.slug : post.url;
    if (post.cover?.startsWith('https://substackcdn.com/')) {
      const thumbnail = document.createElement('img');
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.referrerPolicy = 'no-referrer';
      thumbnail.addEventListener('error', () => thumbnail.remove());
      thumbnail.src = post.cover;
      link.append(thumbnail);
    }
    const time = document.createElement('time');
    setDate(time, post.date);
    link.lang = 'pt';
    link.append(time, element('h2', post.title));
    if (post.preview) link.append(element('p', post.preview));
    item.append(link);
    return item;
  }));
}

// Restore the focus ring only for keyboard or assistive activation.
document.addEventListener('click', event => {
  if (event.target.closest('.shelf a, .site-back, .return-link')) {
    restoreFocus = event.detail === 0;
  }
});

function showPage() {
  const post = posts.find(p => p.body && '#' + p.slug === location.hash);
  library.hidden = Boolean(post);
  reader.hidden = !post;
  back.href = post ? '#' : '/';
  back.setAttribute('aria-label', post ? 'Back to Writing' : 'Back to home');
  document.title = post ? post.title + ' — Aniz Mabel' : libraryTitle;
  if (!post) {
    reader.querySelector('.prose').replaceChildren();
    if (restoreFocus) previousLink?.focus({ preventScroll: true });
    previousLink?.scrollIntoView({ block: 'nearest' });
    previousLink = null;
    return;
  }
  previousLink = [...shelf.querySelectorAll('a')].find(link => link.hash === location.hash);
  setDate(reader.querySelector('time'), post.date);
  const title = reader.querySelector('h1');
  title.textContent = post.title;
  reader.querySelector('.subtitle').textContent = post.preview;
  reader.querySelector('.prose').replaceChildren(articleBody(post.body));
  reader.querySelector('.original').href = post.url;
  scrollTo(0, 0);
  title.focus({ preventScroll: true });
}

sort.addEventListener('click', () => {
  const oldest = sort.classList.toggle('oldest');
  sort.querySelector('span').textContent = oldest ? 'Oldest first' : 'Newest first';
  posts.reverse();
  renderLibrary();
});

status.textContent = 'Loading texts…';
try {
  const response = await fetch('/writing/feed.xml');
  if (!response.ok) throw new Error('Feed unavailable');
  posts = parseFeed(await response.text());
  if (!posts.length) throw new Error('No posts');
  status.hidden = true;
  sort.hidden = posts.length < 2;
  renderLibrary();
  window.addEventListener('hashchange', showPage);
  showPage();
} catch {
  status.textContent = 'The library is unavailable. Read the texts on Substack below.';
}
