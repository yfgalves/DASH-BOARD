// main.js
// Bootstrap da aplicação
import { state, setState, persistState } from './state.js';
import { fetchMarkets } from './api.js';
import { renderHeaderState, renderPagination, renderTable, showSpinner, showError, showEmptyState } from './ui.js';


let lastData = [];

async function bootstrap() {
  document.body.classList.toggle('light', state.theme === 'light');
  await renderHeaderState();
  await loadData();
  window.addEventListener('statechange', async () => {
    await renderHeaderState();
    await loadData();
  });
}

async function loadData() {
  showSpinner();
  try {
    const data = await fetchMarkets({
      vs: state.vsCurrency,
      page: 1, // sempre buscar todos para filtrar localmente
      perPage: 200
    });
    lastData = data;
    if (!data || data.length === 0) {
      showEmptyState();
      return;
    }
    renderTable(data);
  } catch (e) {
    showError(e.message.includes('429') ? 'Limite de taxa atingido, tentando novamente…' : e.message);
  }
}

window.addEventListener('DOMContentLoaded', bootstrap);
