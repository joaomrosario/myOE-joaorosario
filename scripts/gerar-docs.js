/*
 * Gera as páginas de documentação do site (data/documentacao.js) a partir dos textos em docs/.
 *   node scripts/gerar-docs.js
 * Primeiro regenera docs/FONTES.md a partir de data/ (scripts/gerar-fontes.js), para que a página
 * "Fontes" nunca divirja dos valores usados nos cálculos. Depois converte cada texto para HTML com
 * um conversor mínimo (títulos, parágrafos, listas, tabelas, código, citações, ligações), sem dependências.
 */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const DOCS = path.join(RAIZ, 'docs');

require('./gerar-fontes.js');

const PAGINAS = [
  { id: 'instrucoes', ficheiro: 'INSTRUCOES.md', titulo: 'Como usar', resumo: 'O que é a aplicação, as sete etapas, como guardar e partilhar, privacidade e limitações.' },
  { id: 'metodologia', ficheiro: 'METODOLOGIA.md', titulo: 'Metodologia', resumo: 'Como se calculam receitas, despesas, saldo e dívida; regras contra a dupla contagem; a bússola orçamental; os pacotes partidários; os relatórios; e as limitações.' },
  { id: 'fontes', ficheiro: 'FONTES.md', titulo: 'Fontes', resumo: 'De onde vem cada número: natureza, validação, fonte e método. Página gerada automaticamente a partir dos dados da aplicação.' }
];
/* docs/AUDITORIA.md continua no projeto como registo de trabalho, mas não é publicado como página do site. */
const NOMES = { 'METODOLOGIA.md': 'metodologia', 'FONTES.md': 'fontes', 'INSTRUCOES.md': 'instrucoes', 'README.md': 'instrucoes' };
const TITULOS = { metodologia: 'Metodologia', fontes: 'Fontes', instrucoes: 'Como usar' };

/* ---------- Conversor ---------- */
const escHTML = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function slug(t) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '') || 'sec';
}
function inline(txt) {
  const codigos = [];
  let s = txt.replace(/`([^`]+)`/g, (_, c) => { codigos.push(c); return '\u0000' + (codigos.length - 1) + '\u0000'; });
  s = escHTML(s);
  s = s.replace(/&lt;(https?:\/\/[^\s&]+(?:&amp;[^\s&]+)*)&gt;/g, (_, u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const doc = NOMES[u.replace(/#.*$/, '')];
    if (doc) return `<a href="#doc-${doc}" data-doc="${doc}">${t}</a>`;
    if (u.charAt(0) === '#') return `<a href="${u}">${t}</a>`;
    return `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  });
  /* referências a outros documentos: "METODOLOGIA.md §8" → ligação para a página */
  s = s.replace(/\b(METODOLOGIA|FONTES|INSTRUCOES|README)\.md\b/g, (m) => {
    const id = NOMES[m];
    return `<a href="#doc-${id}" data-doc="${id}">página ${TITULOS[id]}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(>"])\*([^*\s][^*]*?)\*(?=[\s).,;:!?<]|$)/g, '$1<em>$2</em>');
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escHTML(codigos[Number(i)])}</code>`);
  return s;
}
function celulas(linha) {
  let l = linha.trim();
  if (l.startsWith('|')) l = l.slice(1);
  if (l.endsWith('|')) l = l.slice(0, -1);
  const out = []; let atual = '', emCodigo = false;
  for (const ch of l) {
    if (ch === '`') emCodigo = !emCodigo;
    if (ch === '|' && !emCodigo) { out.push(atual.trim()); atual = ''; } else atual += ch;
  }
  out.push(atual.trim());
  return out;
}
function converter(md) {
  const linhas = md.replace(/\r\n/g, '\n').split('\n');
  const html = [], indice = [], ids = {};
  let i = 0;
  const reLista = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
  const idUnico = t => { let b = slug(t), k = b, n = 2; while (ids[k]) k = b + '-' + (n++); ids[k] = 1; return k; };
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = /^```(\w*)/.exec(l))) {
      const buf = []; i++;
      while (i < linhas.length && !/^```/.test(linhas[i])) buf.push(linhas[i++]);
      i++;
      html.push(`<pre><code>${escHTML(buf.join('\n'))}</code></pre>`);
      continue;
    }
    if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) {
      const nivel = m[1].length, txt = m[2].trim();
      i++;
      if (nivel === 1) continue; /* o título da página vem dos metadados */
      const id = idUnico(txt);
      html.push(`<h${nivel} id="${id}">${inline(txt)}</h${nivel}>`);
      if (nivel === 2) indice.push({ id, texto: txt.replace(/[*`]/g, '') });
      continue;
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(l)) { html.push('<hr>'); i++; continue; }
    if (/^\s*\|/.test(l) && i + 1 < linhas.length && /^\s*\|?\s*:?-{2,}/.test(linhas[i + 1])) {
      const cab = celulas(l), al = celulas(linhas[i + 1]).map(c => /-:\s*$/.test(c) ? ' class="dir"' : '');
      i += 2;
      const corpo = [];
      while (i < linhas.length && /^\s*\|/.test(linhas[i])) corpo.push(celulas(linhas[i++]));
      html.push('<div class="tabela-env"><table><thead><tr>' + cab.map((c, k) => `<th${al[k] || ''}>${inline(c)}</th>`).join('') + '</tr></thead><tbody>' +
        corpo.map(r => '<tr>' + r.map((c, k) => `<td${al[k] || ''}>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>');
      continue;
    }
    if (/^>\s?/.test(l)) {
      const buf = [];
      while (i < linhas.length && /^>\s?/.test(linhas[i])) buf.push(linhas[i++].replace(/^>\s?/, ''));
      html.push(`<blockquote>${converter(buf.join('\n')).html}</blockquote>`);
      continue;
    }
    if (reLista.test(l)) {
      /* recolhe o bloco de lista (itens e linhas de continuação indentadas) */
      const itens = [];
      while (i < linhas.length) {
        const li = linhas[i];
        const mm = reLista.exec(li);
        if (mm) { itens.push({ ind: mm[1].length, ord: /\d/.test(mm[2]), txt: mm[3] }); i++; continue; }
        if (li.trim() && /^\s{2,}/.test(li) && itens.length) { itens[itens.length - 1].txt += ' ' + li.trim(); i++; continue; }
        break;
      }
      let out = '', pilha = [];
      itens.forEach((it, k) => {
        while (pilha.length && it.ind < pilha[pilha.length - 1].ind) { out += '</li></' + pilha.pop().tag + '>'; }
        const topo = pilha[pilha.length - 1];
        if (!topo || it.ind > topo.ind) { const tag = it.ord ? 'ol' : 'ul'; pilha.push({ ind: it.ind, tag }); out += '<' + tag + '><li>'; }
        else out += '</li><li>';
        out += inline(it.txt);
      });
      while (pilha.length) out += '</li></' + pilha.pop().tag + '>';
      html.push(out);
      continue;
    }
    const buf = [];
    while (i < linhas.length && linhas[i].trim() && !/^(#{1,4}\s|```|\s*\||>|\s*(---|\*\*\*)\s*$)/.test(linhas[i]) && !reLista.test(linhas[i])) buf.push(linhas[i++].trim());
    html.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return { html: html.join('\n'), indice };
}

const saida = PAGINAS.map(p => {
  const md = fs.readFileSync(path.join(DOCS, p.ficheiro), 'utf8');
  const r = converter(md);
  return { id: p.id, titulo: p.titulo, resumo: p.resumo, indice: r.indice, html: r.html };
});
const js = `/* Gerado por scripts/gerar-docs.js em ${new Date().toISOString().slice(0, 10)} a partir de docs/. Não editar à mão. */\n` +
  `(function (root) { root.MF_DOCS = ${JSON.stringify(saida)}; }(typeof self !== 'undefined' ? self : this));\n`;
fs.writeFileSync(path.join(RAIZ, 'data', 'documentacao.js'), js);
console.log('data/documentacao.js gerado: ' + saida.map(p => p.titulo + ' (' + p.indice.length + ' secções)').join(', '));
module.exports = { converter };
