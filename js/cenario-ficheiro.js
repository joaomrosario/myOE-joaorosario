/*
 * Leitura de cenários guardados em ficheiro — O meu orçamento de Estado (MyOE2027)
 * -------------------------------------------------------------------------------
 * Lê os ficheiros JSON e CSV que a própria aplicação exporta e devolve as escolhas
 * (valores das medidas e pressupostos) validadas contra o catálogo atual.
 * Funções puras (navegador: MFCenarioFicheiro; Node: require).
 *
 * Regras:
 *  - Só entram medidas que existem no catálogo; as outras são listadas em `ignoradas`.
 *  - Os valores são ajustados aos limites e ao passo de cada controlo (Motor.limitar);
 *    os que mudaram ficam em `ajustadas`.
 *  - Valores iguais ao da proposta não contam como escolha.
 *  - Os resultados gravados no ficheiro (saldo, dívida…) NÃO são usados: tudo é recalculado
 *    com os dados atuais. O saldo gravado só serve para avisar se o cálculo mudou.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./motor.js'));
  else root.MFCenarioFicheiro = factory(root.MFMotor);
}(typeof self !== 'undefined' ? self : this, function (Motor) {
  'use strict';

  var CHAVES_PRESSUPOSTOS = ['pib', 'partida', 'risco', 'prudencia', 'jurosPb'];

  function numero(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    var s = String(v === undefined || v === null ? '' : v).trim().replace(/\s/g, '').replace(/−/g, '-');
    if (!s) return NaN;
    if (/^(sim|true|aplicada)$/i.test(s)) return 1;
    if (/^(nao|não|false)$/i.test(s)) return 0;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    return Number(s);
  }

  /* Divide uma linha CSV com separador ; ou , respeitando aspas */
  function celulasCSV(linha, sep) {
    var out = [], atual = '', aspas = false;
    for (var i = 0; i < linha.length; i++) {
      var c = linha.charAt(i);
      if (aspas) {
        if (c === '"' && linha.charAt(i + 1) === '"') { atual += '"'; i++; }
        else if (c === '"') aspas = false;
        else atual += c;
      } else if (c === '"') aspas = true;
      else if (c === sep) { out.push(atual); atual = ''; }
      else atual += c;
    }
    out.push(atual);
    return out;
  }

  function lerJSON(texto) {
    var o = JSON.parse(texto);
    if (!o || typeof o !== 'object') throw new Error('O ficheiro JSON não contém um objeto.');
    var brutos = {};
    if (Array.isArray(o.medidas)) o.medidas.forEach(function (m) { if (m && m.id !== undefined) brutos[m.id] = m.valor; });
    else if (o.valores && typeof o.valores === 'object') Object.keys(o.valores).forEach(function (k) { brutos[k] = o.valores[k]; });
    else throw new Error('O JSON não tem a lista "medidas" nem o objeto "valores" exportados pela aplicação.');
    return {
      brutos: brutos,
      pressupostos: o.pressupostos || {},
      saldoFicheiro: o.resultados && isFinite(Number(o.resultados.saldo)) ? Number(o.resultados.saldo) : null,
      ano: o.anoReferencia || null
    };
  }

  function lerCSV(texto) {
    var linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!linhas.length) throw new Error('O ficheiro CSV está vazio.');
    var sep = linhas[0].split(';').length >= linhas[0].split(',').length ? ';' : ',';
    var cab = celulasCSV(linhas[0], sep).map(function (c) { return c.trim().toLowerCase(); });
    var iSec = cab.indexOf('secao'), iId = cab.indexOf('id'), iVal = cab.indexOf('valor');
    if (iSec < 0 || iId < 0 || iVal < 0) throw new Error('O CSV não tem as colunas "secao", "id" e "valor" exportadas pela aplicação.');
    var brutos = {}, pressupostos = {}, saldo = null, ano = null;
    linhas.slice(1).forEach(function (l) {
      var c = celulasCSV(l, sep), sec = (c[iSec] || '').trim(), id = (c[iId] || '').trim();
      if (sec === 'medida') brutos[id] = c[iVal];
      else if (sec === 'pressuposto') pressupostos[id] = c[iVal];
      else if (sec === 'resultado' && id === 'saldo_MEUR') saldo = numero(c[iVal]);
      else if (sec === 'meta' && id === 'ano_referencia') ano = numero(c[2]);
    });
    if (pressupostos.prudencia !== undefined) pressupostos.prudencia = numero(pressupostos.prudencia) === 1;
    if (pressupostos.pib !== undefined) pressupostos.pib = numero(pressupostos.pib);
    if (pressupostos.jurosPb !== undefined) pressupostos.jurosPb = numero(pressupostos.jurosPb);
    return { brutos: brutos, pressupostos: pressupostos, saldoFicheiro: isFinite(saldo) ? saldo : null, ano: ano };
  }

  /*
   * lerCenario(texto, nomeFicheiro, catalogo, ref)
   * → { formato, nome, valores, pressupostos, aplicadas, ignoradas[], ajustadas[], saldoFicheiro, ano }
   */
  function lerCenario(texto, nomeFicheiro, catalogo, ref) {
    texto = String(texto || '');
    var nome = String(nomeFicheiro || 'cenário').replace(/\.[^.]+$/, '');
    var formato = /\.csv$/i.test(nomeFicheiro || '') ? 'csv' : /\.json$/i.test(nomeFicheiro || '') ? 'json'
      : (/^\s*[{[]/.test(texto.replace(/^﻿/, '')) ? 'json' : 'csv');
    var lido;
    try { lido = formato === 'json' ? lerJSON(texto.replace(/^﻿/, '')) : lerCSV(texto); }
    catch (e) { throw new Error(e instanceof SyntaxError ? 'O ficheiro não é um JSON válido.' : e.message); }
    var porId = {};
    catalogo.forEach(function (m) { porId[m.id] = m; });
    var valores = {}, ignoradas = [], ajustadas = [];
    Object.keys(lido.brutos).forEach(function (id) {
      var m = porId[id];
      if (!m) { ignoradas.push(id); return; }
      var v = numero(lido.brutos[id]);
      if (!isFinite(v)) { ignoradas.push(id); return; }
      var lim;
      if (m.controlo.tipo === 'interruptor') lim = v ? 1 : 0;
      else lim = Motor.limitar(m, v);
      if (lim !== v && m.controlo.tipo !== 'interruptor') ajustadas.push(id);
      if (lim !== Motor.valorBase(m)) valores[id] = lim;
    });
    var p = {};
    CHAVES_PRESSUPOSTOS.forEach(function (k) { if (lido.pressupostos[k] !== undefined) p[k] = lido.pressupostos[k]; });
    var pressupostos = Motor.normalizarPressupostos(ref, p);
    return {
      formato: formato, nome: nome, valores: valores, pressupostos: pressupostos,
      aplicadas: Object.keys(valores).length, ignoradas: ignoradas, ajustadas: ajustadas,
      saldoFicheiro: lido.saldoFicheiro, ano: lido.ano
    };
  }

  return { lerCenario: lerCenario, celulasCSV: celulasCSV, numero: numero };
}));
