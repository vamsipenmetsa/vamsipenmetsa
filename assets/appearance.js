(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.add('nav-ready');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  let mode = read('theme'), accent = read('accentColor');
  let panel;
  function paint() {
    if (!['light','dark','system'].includes(mode)) mode = 'system';
    if (!['default','blue','amber','violet'].includes(accent)) accent = 'default';
    root.dataset.theme = mode === 'system' ? (system.matches ? 'dark' : 'light') : mode;
    root.dataset.accent = accent;
    if (!panel) return;
    panel.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode || b.dataset.tone === accent));
    });
  }
  paint();
  system.addEventListener('change', paint);
  addEventListener('storage', e => {
    if (e.key === 'theme' || e.key === 'accentColor' || !e.key) {
      mode = read('theme'); accent = read('accentColor'); paint();
    }
  });
  addEventListener('DOMContentLoaded', () => {
    const menu = document.querySelector('.vp-appearance');
    const nav = menu.closest('nav');
    const links = nav.querySelector('.vp-pages, .routesNav');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'site-menu';
    toggle.textContent = 'Menu';
    links.id = 'site-links';
    toggle.setAttribute('aria-controls', links.id);
    links.before(toggle);
    nav.classList.add('compact-nav');
    function showLinks(open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('links-open', open);
      if (open) menu.open = false;
    }
    showLinks(false);
    toggle.onclick = () => showLinks(!nav.classList.contains('links-open'));
    links.addEventListener('click', () => showLinks(false));
    for (const type of ['pointerdown', 'focusin']) {
      document.addEventListener(type, e => {
        if (!links.contains(e.target) && !toggle.contains(e.target)) showLinks(false);
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('links-open')) {
        showLinks(false);
        toggle.focus();
      }
    });
    matchMedia('(max-width: 760px)').addEventListener('change', () => showLinks(false));
    const opener = menu.querySelector('summary');
    panel = menu.querySelector('.vp-options');
    paint();
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.mode) { mode = button.dataset.mode; write('theme', mode); }
      if (button.dataset.tone) { accent = button.dataset.tone; write('accentColor', accent); }
      paint();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; opener.focus(); }
    });
    for (const type of ['pointerdown','focusin']) {
      document.addEventListener(type, e => { if (!menu.contains(e.target)) menu.open = false; });
    }
  });
})();
