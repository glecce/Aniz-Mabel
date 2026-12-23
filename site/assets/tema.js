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
    button = document.querySelector('.theme-toggle');
    if (!button) return;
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
