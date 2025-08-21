// api.js
// Funções para buscar dados da CoinGecko, com cache e backoff

const API_BASE = 'https://api.coingecko.com/api/v3';
const CACHE_TTL = 90 * 1000; // 90 segundos

function cacheKey(params) {
  return 'cg_' + btoa(JSON.stringify(params));
}

async function fetchWithBackoff(url, options = {}, maxAttempts = 5) {
  let attempt = 0;
  let delay = 1000;
  while (attempt < maxAttempts) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeout);
      if (res.status === 429 || res.status >= 500) {
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
        attempt++;
        continue;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Timeout');
      if (attempt === maxAttempts - 1) throw e;
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
      attempt++;
    }
  }
}

export async function fetchMarkets({ vs = 'usd', page = 1, perPage = 50, priceChange = '1h,24h,7d' }) {
  const params = { vs, page, perPage, priceChange };
  const key = cacheKey(params);
  const cached = localStorage.getItem(key);
  if (cached) {
    const { data, ts } = JSON.parse(cached);
    if (Date.now() - ts < CACHE_TTL) return data;
  }
  const url = `${API_BASE}/coins/markets?vs_currency=${vs}&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=${priceChange}`;
  const data = await fetchWithBackoff(url);
  localStorage.setItem(key, JSON.stringify({ data, ts: Date.now() }));
  return data;
}

export async function fetchCoin(id) {
  const key = 'cg_coin_' + id;
  const cached = localStorage.getItem(key);
  if (cached) {
    const { data, ts } = JSON.parse(cached);
    if (Date.now() - ts < CACHE_TTL) return data;
  }
  const url = `${API_BASE}/coins/${id}?localization=false&tickers=false&market_data=true&sparkline=true`;
  const data = await fetchWithBackoff(url);
  localStorage.setItem(key, JSON.stringify({ data, ts: Date.now() }));
  return data;
}
