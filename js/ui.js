// ui.js
// Renderização e eventos da interface
import { state, setState, persistState } from './state.js';
import { fetchMarkets } from './api.js';
import { renderSparkline } from './charts.js';

// Funções de renderização e manipulação de DOM

// Utilitário debounce
function debounce(fn, delay) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

export async function renderHeaderState() {
  const controls = document.getElementById('controls');
  controls.innerHTML = '';

  // Busca
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Buscar moeda ou símbolo...';
  search.value = state.search;
  search.setAttribute('aria-label', 'Buscar moeda ou símbolo');
  search.className = 'search-input';
  search.addEventListener('input', debounce(e => {
    setState({ search: e.target.value, page: 1 });
    window.dispatchEvent(new CustomEvent('statechange'));
  }, 300));
  controls.appendChild(search);

  // Filtros rápidos
  const filtros = [
    { key: 'alta_1h', label: 'Em alta (1h)' },
    { key: 'alta_24h', label: 'Em alta (24h)' },
    { key: 'alta_7d', label: 'Em alta (7d)' },
  ];
  filtros.forEach(f => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = f.label;
    btn.className = state.filters[f.key] ? 'active' : '';
    btn.setAttribute('aria-pressed', state.filters[f.key]);
    btn.addEventListener('click', () => {
      state.filters[f.key] = !state.filters[f.key];
      setState({ page: 1 });
      window.dispatchEvent(new CustomEvent('statechange'));
    });
    controls.appendChild(btn);
  });

  // Ordenação
  const sortSelect = document.createElement('select');
  sortSelect.setAttribute('aria-label', 'Ordenar por');
  [
    { v: 'market_cap_rank', t: 'Rank' },
    { v: 'current_price', t: 'Preço' },
    { v: 'price_change_percentage_1h_in_currency', t: 'Var% 1h' },
    { v: 'price_change_percentage_24h_in_currency', t: 'Var% 24h' },
    { v: 'price_change_percentage_7d_in_currency', t: 'Var% 7d' },
    { v: 'market_cap', t: 'Market Cap' },
    { v: 'total_volume', t: 'Volume' },
  ].forEach(opt => {
    const o = document.createElement('option');
    o.value = opt.v;
    o.textContent = opt.t;
    if (state.sortBy === opt.v) o.selected = true;
    sortSelect.appendChild(o);
  });
  sortSelect.addEventListener('change', e => {
    setState({ sortBy: e.target.value, page: 1 });
    window.dispatchEvent(new CustomEvent('statechange'));
  });
  controls.appendChild(sortSelect);

  // Direção da ordenação
  const sortDirBtn = document.createElement('button');
  sortDirBtn.type = 'button';
  sortDirBtn.textContent = state.sortDir === 'asc' ? '↑' : '↓';
  sortDirBtn.setAttribute('aria-label', 'Alternar direção da ordenação');
  sortDirBtn.addEventListener('click', () => {
    setState({ sortDir: state.sortDir === 'asc' ? 'desc' : 'asc' });
    window.dispatchEvent(new CustomEvent('statechange'));
  });
  controls.appendChild(sortDirBtn);

  // Switcher de moeda
  const currencyBtn = document.createElement('button');
  currencyBtn.type = 'button';
  currencyBtn.textContent = state.vsCurrency.toUpperCase();
  currencyBtn.setAttribute('aria-label', 'Alternar moeda (USD/BRL)');
  currencyBtn.addEventListener('click', () => {
    setState({ vsCurrency: state.vsCurrency === 'usd' ? 'brl' : 'usd', page: 1 });
    persistState();
    window.dispatchEvent(new CustomEvent('statechange'));
  });
  controls.appendChild(currencyBtn);

  // Botão de tema
  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.textContent = state.theme === 'light' ? '🌞' : '🌙';
  themeBtn.setAttribute('aria-label', 'Alternar tema claro/escuro');
  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    persistState();
    document.body.classList.toggle('light', state.theme === 'light');
    themeBtn.textContent = state.theme === 'light' ? '🌞' : '🌙';
  });
  controls.appendChild(themeBtn);

  // Indicador de atualização
  const update = document.getElementById('update-indicator');
  update.textContent = 'Atualizado às ' + new Date().toLocaleTimeString();
}


export function renderPagination(total, page, perPage) {
  const nav = document.getElementById('pagination');
  nav.innerHTML = '';
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) return;
  const info = document.createElement('span');
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);
  info.textContent = `Mostrando ${start}–${end} de ${total}`;
  nav.appendChild(info);
  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = i;
    btn.disabled = i === page;
    btn.addEventListener('click', () => {
      state.page = i;
      window.dispatchEvent(new CustomEvent('statechange'));
    });
    nav.appendChild(btn);
  }
}


export function renderTable(data) {
  const container = document.getElementById('crypto-table-container');
  container.innerHTML = '';
  if (!data || data.length === 0) return;

  // Cabeçalho
  const headerLabels = [
    'Rank', '', 'Nome', 'Preço', 'Var 1h', 'Var 24h', 'Var 7d', 'Market Cap', 'Volume 24h', 'Supply', '7d'
  ];
  const table = document.createElement('div');
  table.className = 'table';
  table.setAttribute('role', 'table');
  // Header
  const header = document.createElement('div');
  header.className = 'table-header';
  headerLabels.forEach(lab => {
    const d = document.createElement('div');
    d.textContent = lab;
    header.appendChild(d);
  });
  table.appendChild(header);

  // Filtros “Em alta”
  let filtered = data;
  if (state.filters.alta_1h) filtered = filtered.filter(c => c.price_change_percentage_1h_in_currency > 0);
  if (state.filters.alta_24h) filtered = filtered.filter(c => c.price_change_percentage_24h_in_currency > 0);
  if (state.filters.alta_7d) filtered = filtered.filter(c => c.price_change_percentage_7d_in_currency > 0);

  // Busca
  if (state.search) {
    const s = state.search.toLowerCase();
    filtered = filtered.filter(c => c.name.toLowerCase().includes(s) || c.symbol.toLowerCase().includes(s));
  }

  // Ordenação
  filtered = filtered.slice().sort((a, b) => {
    let v1 = a[state.sortBy], v2 = b[state.sortBy];
    if (typeof v1 === 'string') v1 = v1.toLowerCase();
    if (typeof v2 === 'string') v2 = v2.toLowerCase();
    if (v1 === undefined) v1 = 0;
    if (v2 === undefined) v2 = 0;
    if (v1 < v2) return state.sortDir === 'asc' ? -1 : 1;
    if (v1 > v2) return state.sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  // Paginação
  const total = filtered.length;
  const start = (state.page - 1) * state.perPage;
  const end = start + state.perPage;
  const pageData = filtered.slice(start, end);

  // Linhas
  pageData.forEach(c => {
    const row = document.createElement('div');
    row.className = 'table-row';
    row.setAttribute('tabindex', '0');
    // Rank
    const rank = document.createElement('div');
    rank.textContent = c.market_cap_rank;
    row.appendChild(rank);
    // Logo
    const logo = document.createElement('div');
    const img = document.createElement('img');
    img.src = c.image;
    img.alt = c.symbol.toUpperCase();
    img.width = 28;
    img.height = 28;
    logo.appendChild(img);
    row.appendChild(logo);
    // Nome
    const name = document.createElement('div');
    name.innerHTML = `<strong>${c.name}</strong> <span>(${c.symbol.toUpperCase()})</span>`;
    row.appendChild(name);
    // Preço
    const price = document.createElement('div');
    price.textContent = formatPrice(c.current_price, state.vsCurrency);
    row.appendChild(price);
    // Variações
    ['price_change_percentage_1h_in_currency','price_change_percentage_24h_in_currency','price_change_percentage_7d_in_currency'].forEach((k, idx) => {
      const v = c[k];
      const d = document.createElement('div');
      d.className = v > 0 ? 'positive badge' : v < 0 ? 'negative badge' : 'neutral badge';
      d.textContent = v !== null && v !== undefined ? `${v.toFixed(2)}%` : '-';
      d.title = v !== null && v !== undefined ? `${v.toFixed(2)}% (${formatPrice((c.current_price * v / 100), state.vsCurrency, true)})` : '';
      row.appendChild(d);
    });
    // Market Cap
    const mcap = document.createElement('div');
    mcap.textContent = formatNumber(c.market_cap, state.vsCurrency);
    row.appendChild(mcap);
    // Volume
    const vol = document.createElement('div');
    vol.textContent = formatNumber(c.total_volume, state.vsCurrency);
    row.appendChild(vol);
    // Supply
    const supply = document.createElement('div');
    supply.textContent = formatNumber(c.circulating_supply);
    row.appendChild(supply);
    // Sparkline
    const spark = document.createElement('div');
    const canvas = document.createElement('canvas');
    canvas.width = 56;
    canvas.height = 24;
    canvas.className = 'sparkline';
    spark.appendChild(canvas);
    row.appendChild(spark);
    setTimeout(() => renderSparkline(canvas, c.sparkline_in_7d?.price || []), 0);
    table.appendChild(row);
  });

  container.appendChild(table);
  renderPagination(total, state.page, state.perPage);
}


export function showSpinner() {
  const container = document.getElementById('crypto-table-container');
  container.innerHTML = '<div class="spinner" aria-live="polite">Carregando...</div>';
}


export function showError(msg) {
  const container = document.getElementById('crypto-table-container');
  container.innerHTML = `<div class="error" aria-live="assertive">${msg}</div>`;
}


export function showEmptyState() {
  const container = document.getElementById('crypto-table-container');
  container.innerHTML = '<div class="empty" aria-live="polite">Nenhum resultado encontrado.<br>Use a busca ou filtros para refinar.</div>';
}

// Utilitários de formatação
function formatPrice(v, cur, abs) {
  if (v == null) return '-';
  const opts = { style: 'currency', currency: cur.toUpperCase(), maximumFractionDigits: 8 };
  return (abs ? Math.abs(v) : v).toLocaleString('pt-BR', opts);
}
function formatNumber(v, cur) {
  if (v == null) return '-';
  if (cur) return v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}
