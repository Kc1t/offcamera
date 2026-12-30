// Creates projects/NAME already wired to the engine of the chosen format.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const FORMATS = {
  explainer: { template: 'formats/explainer/template', film: 'scenes.js' },
  cartoon: { template: 'formats/cartoon/template', film: 'scenes.js' },
  'board-16x9': { template: 'formats/mural/template/board-16x9', film: 'film.js', vertical: false },
  'board-9x16': { template: 'formats/mural/template/board-9x16', film: 'film.js', vertical: true },
  map: { template: 'formats/mural/template/map', film: 'film.js' },
  iceberg: { template: 'examples/iceberg', film: 'film.js' },
};
const LANGUAGES = {
  en: { locale: 'en-US', narrator: 'narrator', detective: 'detective' },
  pt: { locale: 'pt-BR', narrator: 'narrador', detective: 'detetive' },
};

const { values, positionals: [name] } = parseArgs({ allowPositionals: true, options: {
  format: { type: 'string', default: 'explainer' }, lang: { type: 'string', default: 'en' },
} });
const format = FORMATS[values.format], language = LANGUAGES[values.lang];
if (!name || !/^[a-z0-9-]+$/.test(name) || !format || !language) {
  console.error('Usage: node new.mjs video-name --format ' + Object.keys(FORMATS).join('|') + ' --lang ' + Object.keys(LANGUAGES).join('|'));
  process.exit(1);
}
const { template, film, vertical } = format, isBoard = vertical !== undefined, dir = join(ROOT, 'projects', name);
if (existsSync(dir)) { console.error('Already exists: ' + relative(process.cwd(), dir) + '. Pick another name.'); process.exit(1); }
mkdirSync(join(dir, 'assets'), { recursive: true });
let html = readFileSync(join(ROOT, template, 'index.html'), 'utf8').replace(/<html lang="[^"]*">/, '<html lang="' + language.locale + '">');
if (template.startsWith('formats/mural')) html = html.replaceAll('"../../', '"../../formats/mural/')
  .replace(/<script>window\.WORDS=[\s\S]*?<\/script>/, '<script src="words.js"></script>\n<script src="envelope.js"></script>\n<script src="directions.js"></script>');
writeFileSync(join(dir, 'index.html'), html.replace(/<title>.*<\/title>/, '<title>' + name + '</title>'));
const source = isBoard ? 'formats/mural/template/board-base.js' : join(template, film);
writeFileSync(join(dir, film), readFileSync(join(ROOT, source), 'utf8')
  .replace('VERTICAL = false', 'VERTICAL = ' + vertical).replace(/locale: '[^']*'/, "locale: '" + language.locale + "'"));
writeFileSync(join(dir, 'script.txt'), '');
writeFileSync(join(dir, 'sources.md'), '# Sources\n\n| Claim | Source | Checked on |\n| --- | --- | --- |\n');
const p = 'projects/' + name, voice = isBoard ? language.detective : language.narrator;
console.log('Project created in ' + p + '\n\nOrder:\n1. Write ' + p + '/script.txt and ' + p + '/sources.md'
  + '\n2. node voice/mcp.mjs plan ' + p + '/script.txt --voices ' + voice + ' --speed 1.15'
  + '\n   Show the script, voice, length and price. After the ok, narrate as in step 4 of SKILL.md.\n3. '
  + (film === 'film.js' ? 'After narrating: node voice/envelope.mjs ' + p + '/voiceover.mp3 && node voice/directions.cjs ' + p + '\n   ' : '')
  + (template.startsWith('formats/cartoon') ? 'No photos: this format draws everything. Read formats/cartoon/guide.md' : 'Photos: node photos.mjs search "search term" --project ' + p)
  + '\n4. Build ' + p + '/' + film + '\n5. node stills.mjs ' + p + '/index.html'
  + '\n6. Preview: node serve.mjs ' + p + ' --open. Export the MP4 only after the approval.');
