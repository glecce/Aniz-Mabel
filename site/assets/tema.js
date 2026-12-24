(() => {
  const root = document.documentElement;
  const key = 'anizmabel:night';
  let button;

  function apply(night) {
    root.toggleAttribute('data-night', night);
    button?.setAttribute('aria-pressed', String(night));
  }

  function restore() {
    try {
      apply(localStorage.getItem(key) === 'on');
    } catch {
      // The switch still works on this page if browser storage is blocked.
    }
  }

  // Set the palette before loading the page's styles.
  restore();
  document.addEventListener('DOMContentLoaded', () => {
    const back = document.querySelector('.site-top .site-back');
    const footer = document.querySelector('.front footer');
    if (!back && !footer) return;

    button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('aria-label', 'Dark mode');
    button.innerHTML = `
      <svg width="36" height="38" viewBox="0 0 36 38" fill="none" stroke="currentColor"
           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="1" y="1" width="34" height="36" rx="1.5" stroke-width="1.25"/>
        <circle cx="18" cy="5" r="1.15"/>
        <circle cx="18" cy="33" r="1.15"/>
        <path class="switch-rocker" d="M13.5 29V9h9l3 3-3 7v10zM13.5 9l3 3h9M16.5 12l-3 7h9"/>
      </svg>`;
    if (back) back.after(button);
    else footer.append(button);

    button.setAttribute('aria-pressed', String(root.hasAttribute('data-night')));
    button.addEventListener('click', () => {
      const night = !root.hasAttribute('data-night');
      apply(night);
      try {
        localStorage.setItem(key, night ? 'on' : 'off');
      } catch {
        // Keep the selected palette even when it cannot be saved.
      }
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
})();
