// Calls the AEM Edge Function deployed on the publish CDN of program 233852 / environment 2376453
const EDGE_BASE = 'https://publish-p233852-e2376453.adobeaemcloud.com';

/**
 * Reads "key | value" rows from the block
 * @param {Element} block The block element
 * @returns {Object} lower-cased keys mapped to their text values
 */
function readConfig(block) {
  const config = {};
  [...block.children].forEach((row) => {
    const [key, value] = row.children;
    if (key && value) config[key.textContent.trim().toLowerCase()] = value.textContent.trim();
  });
  return config;
}

// "Source | browser": no edge function. The browser looks up its own location and then
// asks the weather service directly, so every request goes to those services' servers.
const GEO_URL = 'https://get.geojs.io/v1/ip/geo.json';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?current=temperature_2m';

async function fetchJson(url) {
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${new URL(url).host}`);
  return resp.json();
}

/**
 * Gets the visitor's weather from the browser, without the edge function
 * @returns {Promise<{text: string, meta: string}>}
 */
async function loadWeatherInBrowser() {
  const t0 = performance.now();
  const geo = await fetchJson(GEO_URL);
  const t1 = performance.now();
  const data = await fetchJson(`${WEATHER_URL}&latitude=${encodeURIComponent(geo.latitude)}&longitude=${encodeURIComponent(geo.longitude)}`);
  const t2 = performance.now();
  return {
    text: `It seems you are based in ${geo.city || 'an unknown city'} (Weather data by Open-Meteo.com) where the local temperature is ${data.current.temperature_2m}°C`,
    meta: `fetched by your browser, no edge function · location ${Math.round(t1 - t0)} ms + weather ${Math.round(t2 - t1)} ms = ${Math.round(t2 - t0)} ms`,
  };
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const config = readConfig(block);
  const endpoint = config.endpoint || '/hello-world';
  const inBrowser = (config.source || '').toLowerCase() === 'browser';
  if (inBrowser) block.classList.add('browser');

  block.textContent = '';

  const heading = document.createElement('h3');
  heading.textContent = config.title || 'Live from the edge';

  const output = document.createElement('p');
  output.className = 'edge-demo-output';
  output.setAttribute('aria-live', 'polite');

  const meta = document.createElement('p');
  meta.className = 'edge-demo-meta';

  const refresh = document.createElement('button');
  refresh.type = 'button';
  refresh.className = 'button primary';
  refresh.textContent = 'Refresh';

  async function load() {
    block.classList.remove('error');
    output.textContent = 'Loading…';
    meta.textContent = '';
    const started = performance.now();
    try {
      if (inBrowser) {
        const result = await loadWeatherInBrowser();
        output.textContent = result.text;
        meta.textContent = result.meta;
      } else {
        const resp = await fetch(new URL(endpoint, EDGE_BASE), { cache: 'no-store' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        output.textContent = await resp.text();
        meta.textContent = `${endpoint} · answered by the edge function in ${Math.round(performance.now() - started)} ms`;
      }
    } catch (e) {
      block.classList.add('error');
      output.textContent = inBrowser ? 'Could not get the weather from the browser.' : 'Could not reach the edge function.';
      meta.textContent = e.message;
    }
  }

  refresh.addEventListener('click', load);
  block.append(heading, output, meta, refresh);
  load();
}
