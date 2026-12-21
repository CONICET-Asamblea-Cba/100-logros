(() => {
  'use strict';

  const grid = document.getElementById('listado-logros');
  const emptyState = document.getElementById('sin-resultados');
  const searchInput = document.getElementById('buscador');
  const countOutput = document.getElementById('resultados-count');
  const clearButton = document.getElementById('limpiar-filtros');
  const clearEmptyButton = document.getElementById('limpiar-vacio');
  const chips = Array.from(document.querySelectorAll('.filter-chip'));
  const cards = Array.from(document.querySelectorAll('.achievement'));
  const backToTop = document.getElementById('volver-arriba');

  if (!grid || !searchInput || !countOutput || !cards.length) return;

  const total = cards.length;
  const validFilters = new Set(chips.map((chip) => chip.dataset.filter));

  const normalize = (value) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  cards.forEach((card) => {
    const title = card.querySelector('.achievement-title')?.textContent || '';
    const desc = card.querySelector('.achievement-desc')?.textContent || '';
    const category = card.dataset.categoryLabel || '';
    const number = card.dataset.number || '';
    card.dataset.search = normalize(`${number} ${title} ${desc} ${category}`);
  });

  const params = new URLSearchParams(window.location.search);
  const requestedFilter = params.get('area');
  const state = {
    filter: requestedFilter && validFilters.has(requestedFilter) ? requestedFilter : 'all',
    query: params.get('q') || '',
  };

  searchInput.value = state.query;

  const syncURL = () => {
    if (window.location.protocol === 'file:') return;
    try {
      const url = new URL(window.location.href);
      if (state.query.trim()) url.searchParams.set('q', state.query.trim());
      else url.searchParams.delete('q');
      if (state.filter !== 'all') url.searchParams.set('area', state.filter);
      else url.searchParams.delete('area');
      window.history.replaceState(null, '', url);
    } catch (_) {
      /* no-op: URL sync is a progressive enhancement */
    }
  };

  const applyFilters = () => {
    const tokens = normalize(state.query).split(' ').filter(Boolean);
    let visible = 0;

    cards.forEach((card) => {
      const matchesCategory = state.filter === 'all' || card.dataset.category === state.filter;
      const haystack = card.dataset.search || '';
      const matchesQuery = tokens.every((token) => haystack.includes(token));
      const show = matchesCategory && matchesQuery;
      card.hidden = !show;
      if (show) visible += 1;
    });

    chips.forEach((chip) => {
      const active = chip.dataset.filter === state.filter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });

    const hasFilters = state.filter !== 'all' || tokens.length > 0;
    if (clearButton) clearButton.hidden = !hasFilters;

    countOutput.textContent = `Mostrando ${visible} de ${total} logros`;

    if (emptyState) emptyState.hidden = visible !== 0;
    grid.hidden = visible === 0;

    syncURL();
  };

  const clearFilters = () => {
    state.filter = 'all';
    state.query = '';
    searchInput.value = '';
    applyFilters();
    searchInput.focus();
  };

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.filter = chip.dataset.filter || 'all';
      applyFilters();
    });
  });

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    applyFilters();
  });

  if (clearButton) clearButton.addEventListener('click', clearFilters);
  if (clearEmptyButton) clearEmptyButton.addEventListener('click', clearFilters);

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const isTyping =
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }

    if (event.key === 'Escape' && target === searchInput && searchInput.value) {
      searchInput.value = '';
      state.query = '';
      applyFilters();
    }
  });

  if (backToTop) {
    const toggleBackToTop = () => {
      backToTop.classList.toggle('is-visible', window.scrollY > 560);
    };
    toggleBackToTop();
    window.addEventListener('scroll', toggleBackToTop, { passive: true });
  }

  applyFilters();
})();
