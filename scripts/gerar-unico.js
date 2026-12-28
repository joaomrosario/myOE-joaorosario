/*
 * Gera uma versão da aplicação num único ficheiro HTML (dist/o-meu-orcamento-de-estado.html),
 * com o CSS, os dados, o código e a documentação embutidos. Útil para enviar por e-mail,
 * alojar numa página simples ou abrir sem a estrutura de pastas.
 *   node scripts/gerar-unico.js
 * A versão em várias pastas (index.html + css/ + data/ + js/) continua a ser a fonte de edição.
 */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* garante documentação atualizada */
require('./gerar-docs.js');

let html = ler('index.html');

/* CSS embutido; os tipos de letra (url relativo a css/) passam a data: URI */
const embutirFontes = (css, f) => css.replace(/url\("([^"]+\.woff2)"\)/g, (_, u) => {
  const b = fs.readFileSync(path.join(RAIZ, path.dirname(f), u)).toString('base64');
  return `url("data:font/woff2;base64,${b}")`;
});
/* Ícone embutido */
html = html.replace('href="favicon.svg"', () => `href="data:image/svg+xml;base64,${fs.readFileSync(path.join(RAIZ, 'favicon.svg')).toString('base64')}"`);
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${embutirFontes(ler(f), f)}\n</style>`);

/* A infografia é uma página à parte: no ficheiro único, as ligações apontam para o site */
html = html.replace(/href="infografia\/"/g, 'href="https://myoe.joaorosario.pt/infografia/" target="_blank" rel="noopener"');

/* Scripts embutidos, pela mesma ordem; "</script" dentro do código é neutralizado */
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) =>
  `<script>/* ${f} */\n${ler(f).replace(/<\/script/gi, '<\\/script')}\n</script>`);

const restantes = html.match(/<(script|link)[^>]+(src|href)="(?!https?:|mailto:|#)[^"]+\.(js|css)"/g);
if (restantes) throw new Error('Ficheiros por embutir: ' + restantes.join(', '));

fs.mkdirSync(path.join(RAIZ, 'dist'), { recursive: true });
const destino = path.join(RAIZ, 'dist', 'o-meu-orcamento-de-estado.html');
fs.writeFileSync(destino, html);
console.log('Gerado ' + path.relative(RAIZ, destino) + ' (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB)');
