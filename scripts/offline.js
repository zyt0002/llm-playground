import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
let html = readFileSync('dist/index.html', 'utf8')
const script = html.match(/<script [^>]*src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/)
const asset = (m) => readFileSync('dist/' + m[1], 'utf8')
const embed = (mime, file) => 'data:' + mime + ';base64,' + readFileSync('dist/' + file, 'base64')
const css = asset(style).replace(
  /url\(["']?(?:\.\/)?(KaTeX_[^"')]+\.woff2)["']?\)/g,
  (_, font) => 'url(' + embed('font/woff2', 'assets/' + font) + ')',
)
const figures = Object.fromEntries(
  readdirSync('dist/figures').map((file) => [file, embed('image/png', 'figures/' + file)]),
)
const js = 'globalThis.inlineFigures=' + JSON.stringify(figures) + ';\n' + asset(script)
html = html
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace(script[0], () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replaceAll('./mark.svg', embed('image/svg+xml', 'mark.svg'))
if (/url\([^)]*\.woff/.test(css)) throw new Error('Unembedded fonts')
writeFileSync(
  'LLM-Playground.html',
  html + '\n<!--\n' + readFileSync('dist/THIRD-PARTY.txt', 'utf8').replaceAll('---', '===') + '\n-->',
)
