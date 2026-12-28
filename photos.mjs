// Finds openly licensed photos on Wikimedia Commons and Openverse, no key needed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { findBrowser } from './browser.mjs';

const HEADERS = { 'User-Agent': 'video-skill/1.0' };
const WIDTH = 1920, MIN_WIDTH = 1000, HOW_MANY = 8;
const FREE_LICENSE = /^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?([ -]\d|$))/i;

export const isFreeLicense = name => FREE_LICENSE.test(name.trim());
const stripHtml = html => String(html ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));

async function fetchRetry(url, tries = 3) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
    if (r.ok) return r;
    if (i === tries || ![429, 500, 502, 503].includes(r.status)) throw new Error('HTTP ' + r.status + ' at ' + new URL(url).host);
    await wait(Math.min(20, Number(r.headers.get('retry-after')) || 3 * i) * 1000);
  }
}

async function commons(term) {
  const q = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: term + ' filetype:bitmap', gsrnamespace: 6, gsrlimit: 20,
    prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: WIDTH });
  for (let i = 1; i <= 4; i++) {
    const j = await (await fetchRetry('https://commons.wikimedia.org/w/api.php?' + q)).json();
    if (j.error) { await wait(1500 * i); continue; }
    return Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index).map(({ title, imageinfo: [f] }) => ({
      title: title.replace(/^File:|\.\w+$/g, ''), author: stripHtml(f.extmetadata?.Artist?.value) || 'unknown author',
      license: stripHtml(f.extmetadata?.LicenseShortName?.value), width: f.width, height: f.height,
      page: f.descriptionurl, file: f.thumburl || f.url, thumb: f.thumburl?.replace('/' + WIDTH + 'px-', '/500px-') || f.url, origin: 'Wikimedia Commons',
    }));
  }
  throw new Error('Wikimedia Commons is busy');
}

async function openverse(term) {
  const q = new URLSearchParams({ q: term, license: 'by,by-sa,cc0,pdm', page_size: 20, size: 'large' });
  const j = await (await fetchRetry('https://api.openverse.org/v1/images/?' + q)).json();
  return j.results.map(f => ({
    title: f.title || 'untitled', author: f.creator || 'unknown author',
    license: f.license === 'pdm' ? 'Public domain' : f.license === 'cc0' ? 'CC0' : 'CC ' + f.license.toUpperCase() + ' ' + f.license_version,
    width: f.width, height: f.height, page: f.foreign_landing_url, file: f.url, thumb: f.thumbnail || f.url, origin: f.source,
  }));
}

const extension = type => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[type?.split(';')[0]];

async function save(url, outDir) {
  const r = await fetchRetry(url), ext = extension(r.headers.get('content-type'));
  if (!ext) throw new Error('That file is not a photo.');
  writeFileSync(outDir + '.' + ext, Buffer.from(await r.arrayBuffer()));
  return outDir + '.' + ext;
}

// One image with every numbered option, to pick at a glance.
async function buildSheet(photos, outDir) {
  const browser = await chromium.launch({ executablePath: findBrowser() });
  try {
    const p = await browser.newPage({ viewport: { width: 1640, height: 200 } });
    await p.setContent('<style>body{margin:0;background:#151619;color:#fff;font:600 24px sans-serif;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;gap:10px;padding:10px}img{width:100%;height:270px;object-fit:contain;background:#000;display:block}</style>'
      + photos.map(f => '<div><img src="data:image/' + (f.local.endsWith('png') ? 'png' : f.local.endsWith('webp') ? 'webp' : 'jpeg') + ';base64,' + readFileSync(f.local).toString('base64') + '">' + f.number + '</div>').join(''));
    await p.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
    await p.screenshot({ path: outDir, fullPage: true, type: 'jpeg', quality: 88 });
  } finally { await browser.close(); }
}

const readSearch = dir => { const f = join(dir, 'search', 'search.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; };

async function searchPhotos(term, dir) {
  if (!term) throw new Error('Say what to look for.');
  const sources = await Promise.allSettled([commons(term), openverse(term)]);
  for (const f of sources) if (f.status === 'rejected') console.warn('Warning: ' + f.reason.message);
  if (sources.every(f => f.status === 'rejected')) throw new Error('Both photo sites are busy. Wait a minute and search again.');
  const older = readSearch(dir), seen = new Set(older.map(x => x.page));
  const isNew = x => { const key = x.title.toLowerCase().replace(/[^a-z]/g, '').slice(0, 24) || x.page; return !seen.has(x.page) && !seen.has(key) && seen.add(key) && seen.add(x.page); };
  const lists = sources.map(f => f.status === 'fulfilled' ? f.value.filter(x => isFreeLicense(x.license) && x.width >= MIN_WIDTH && isNew(x)) : []);
  const found = Array.from({ length: 20 }, (_, i) => lists.map(l => l[i])).flat().filter(Boolean);
  if (!found.length) throw new Error('No new openly licensed photo for "' + term + '".' + (sources.some(f => f.status === 'rejected') ? ' One of the sites failed: wait a minute and try again.' : ' Try English and fewer words.'));
  const outDir = join(dir, 'search'), fresh = [];
  let skipped = 0;
  mkdirSync(outDir, { recursive: true });
  for (const photo of found) {
    if (fresh.length === HOW_MANY) break;
    const number = older.length + fresh.length + 1;
    try { fresh.push({ number, ...photo, local: await save(photo.thumb, join(outDir, String(number))) }); }
    catch { skipped++; }
  }
  if (!fresh.length) throw new Error('The photos did not download. Wait a minute and search again.');
  writeFileSync(join(outDir, 'search.json'), JSON.stringify([...older, ...fresh], null, 2) + '\n');
  fresh.forEach(f => console.log(f.number + '. ' + f.title + '\n   ' + f.license + ', ' + f.author + ', ' + f.width + ' × ' + f.height));
  if (skipped) console.log('(' + skipped + ' did not open and were replaced)');
  const sheet = join(outDir, 'sheet-' + fresh[0].number + '-to-' + fresh.at(-1).number + '.jpg');
  await buildSheet(fresh, sheet);
  console.log('\nOpen ' + sheet + ', pick by what the photo shows, then run:\nnode photos.mjs use NUMBER name --project ' + dir);
}

async function usePhoto(number, name, dir) {
  const photo = readSearch(dir).find(f => f.number === Number(number));
  if (!photo) throw new Error('There is no photo ' + number + '. Search first.');
  if (!/^[a-z0-9-]+$/.test(name ?? '')) throw new Error('Use a simple name, like plane-trail.');
  mkdirSync(join(dir, 'assets'), { recursive: true });
  const saved = await save(photo.file, join(dir, 'assets', name)), file = 'assets/' + name + saved.slice(saved.lastIndexOf('.'));
  const registry = join(dir, 'credits.json');
  const credits = existsSync(registry) ? JSON.parse(readFileSync(registry, 'utf8')) : {};
  const { license } = photo;
  const credit = photo.author.length <= 40 ? photo.author + ' / ' + license : license === 'Public domain' || license === 'CC0' ? license + ', ' + photo.origin : photo.author.slice(0, 40).replace(/[\s,;]+\S*$/, '') + ' / ' + license;
  credits[file] = { credit, title: photo.title, page: photo.page, origin: photo.origin };
  writeFileSync(registry, JSON.stringify(credits, null, 2) + '\n');
  console.log(file + '\nOn-screen credit: ' + credit + '\nRatio: ' + (photo.width / photo.height).toFixed(2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values, positionals: [action, ...rest] } = parseArgs({ allowPositionals: true, options: { project: { type: 'string' } } });
    if (!values.project || !['search', 'use'].includes(action)) throw new Error('Usage: node photos.mjs search "search term" --project folder\n       node photos.mjs use 2 photo-name --project folder');
    if (action === 'search') await searchPhotos(rest.join(' '), values.project); else await usePhoto(rest[0], rest[1], values.project);
  } catch (error) { console.error('Error: ' + error.message); process.exitCode = 1; }
}
