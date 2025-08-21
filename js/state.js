// state.js
// Estado global e helpers

export const state = {
  vsCurrency: localStorage.getItem('vsCurrency') || 'usd',
  search: '',
  filters: {
    alta_1h: false,
    alta_24h: false,
    alta_7d: false,
    faixaPreco: [null, null],
    faixaMcap: [null, null],
  },
  sortBy: 'market_cap_rank',
  sortDir: 'asc',
  page: 1,
  perPage: Number(localStorage.getItem('perPage')) || 25,
  theme: localStorage.getItem('theme') || 'dark',
};

export function setState(partial) {
  Object.assign(state, partial);
}

export function persistState() {
  localStorage.setItem('vsCurrency', state.vsCurrency);
  localStorage.setItem('perPage', state.perPage);
  localStorage.setItem('theme', state.theme);
}
