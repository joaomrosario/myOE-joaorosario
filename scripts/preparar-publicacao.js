#!/usr/bin/env node
/*
 * Prepara a pasta publicar/ com só o que o site precisa (sem documentação de trabalho, scripts nem testes).
 * Comando de build do Cloudflare Pages:  node scripts/preparar-publicacao.js
 * Pasta de saída (build output directory): publicar
 * Não tem dependências: só usa módulos do Node.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = path.join(__dirname, '..');
const SAIDA = path.join(RAIZ, 'publicar');
const INCLUIR = ['index.html', 'css', 'js', 'data', 'fonts', 'favicon.svg', 'og-image.png', '_headers', 'robots.txt', 'infografia'];

function copiar(origem, destino) {
  const st = fs.statSync(origem);
  if (st.isDirectory()) {
    fs.mkdirSync(destino, { recursive: true });
    for (const f of fs.readdirSync(origem)) copiar(path.join(origem, f), path.join(destino, f));
  } else fs.copyFileSync(origem, destino);
}

fs.rmSync(SAIDA, { recursive: true, force: true });
fs.mkdirSync(SAIDA, { recursive: true });
for (const item of INCLUIR) {
  const o = path.join(RAIZ, item);
  if (!fs.existsSync(o)) { console.error('Em falta: ' + item); process.exit(1); }
  copiar(o, path.join(SAIDA, item));
}

/* Verificação: todos os ficheiros referidos em index.html existem */
const html = fs.readFileSync(path.join(SAIDA, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css|svg|png))"/g)].map(m => m[1]);
const falta = refs.filter(r => !fs.existsSync(path.join(SAIDA, r)));
if (falta.length) { console.error('Referências sem ficheiro: ' + falta.join(', ')); process.exit(1); }

/* Endereços com versão: cada .css e .js leva ?v=<resumo do conteúdo>. Quando um ficheiro muda, o endereço muda,
   e quem já visitou o site não junta a página nova a ficheiros antigos em cache. */
let versoes = 0;
for (const pagina of ['index.html', 'infografia/index.html']) {
  const p = path.join(SAIDA, pagina);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(<(?:script|link)\b[^>]*\b(?:src|href)=")([^"#:?]+\.(?:js|css))"/g, (_, antes, ref) => {
    const v = crypto.createHash('sha256').update(fs.readFileSync(path.join(path.dirname(p), ref))).digest('hex').slice(0, 10);
    versoes++;
    return `${antes}${ref}?v=${v}"`;
  }));
}

let n = 0, bytes = 0;
(function contar(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f), s = fs.statSync(p); if (s.isDirectory()) contar(p); else { n++; bytes += s.size; } } })(SAIDA);
console.log(`publicar/ pronta: ${n} ficheiros, ${(bytes / 1024).toFixed(0)} KB, ${refs.length} referências verificadas, ${versoes} com versão.`);
