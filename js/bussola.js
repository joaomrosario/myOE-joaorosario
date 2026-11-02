/*
 * Bússola orçamental — O meu orçamento de Estado
 * -----------------------------------------------------
 * Representação simplificada da ORIENTAÇÃO das escolhas. Não é um teste científico,
 * não classifica a personalidade política e não recomenda voto.
 * Metodologia completa em docs/METODOLOGIA.md (secção 5).
 *
 * Eixo X: −1 maior prioridade relativa às famílias … +1 maior prioridade relativa às empresas
 * Eixo Y: −1 maior contenção da despesa … +1 maior despesa e intervenção pública
 *
 * Para cada medida ativa i e cada eixo a:
 *   c_i,a  codificação da direção (−1 … +1), definida no catálogo e justificada; null = não se aplica
 *   w_i    intensidade normalizada em [0, 1] = |valor − base| / |limite − base| (interruptor = 1)
 *   posição_a = Σ w_i·c_i,a / (Σ w_i + K),  só com medidas em que c_i,a ≠ null;  K = 1
 * O termo K puxa a posição para o centro quando há poucas escolhas (evita extremos com uma só medida).
 * Os montantes em euros NÃO entram: a bússola mede orientação, não dimensão orçamental.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFBussola = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var K_PADRAO = 1;

  function base(m) { return m.controlo.tipo === 'interruptor' ? 0 : m.controlo.base; }

  function direcao(m, v) {
    if (m.controlo.tipo === 'interruptor') return v ? 'mais' : null;
    if (v > base(m)) return 'mais';
    if (v < base(m)) return 'menos';
    return null;
  }

  function intensidade(m, v) {
    if (m.controlo.tipo === 'interruptor') return v ? 1 : 0;
    var c = m.controlo, d = v - c.base;
    if (d === 0) return 0;
    var lim = d > 0 ? c.max - c.base : c.base - c.min;
    return lim > 0 ? Math.min(1, Math.abs(d) / lim) : 0;
  }

  function nivelConsistencia(W, A) {
    if (W < 1.5 || A < 0.5) return 'baixa';
    if (W >= 3 && A >= 0.8) return 'elevada';
    return 'média';
  }

  /*
   * posicao(catalogo, valores, opcoes)
   *   opcoes.K          constante de regularização (por omissão 1)
   *   opcoes.ignoradas  { id: true } medidas excluídas por incompatibilidade (do motor)
   */
  function posicao(catalogo, valores, opcoes) {
    opcoes = opcoes || {};
    var K = opcoes.K !== undefined ? opcoes.K : K_PADRAO;
    var ignoradas = opcoes.ignoradas || {};
    var eixos = { x: { num: 0, W: 0, abs: 0, contrib: [] }, y: { num: 0, W: 0, abs: 0, contrib: [] } };
    var n = 0;

    catalogo.forEach(function (m) {
      if (ignoradas[m.id]) return;
      var v = valores[m.id] !== undefined ? valores[m.id] : base(m);
      var dir = direcao(m, v);
      if (!dir || !m.bussola) return;
      var cod = m.bussola[dir];
      if (!cod) return;
      var w = intensidade(m, v);
      if (w <= 0) return;
      n++;
      ['x', 'y'].forEach(function (a) {
        if (cod[a] === null || cod[a] === undefined) return;
        var e = eixos[a];
        e.num += w * cod[a];
        e.W += w;
        e.abs += w * Math.abs(cod[a]);
        e.contrib.push({ id: m.id, nome: m.nome, w: w, codigo: cod[a], bruto: w * cod[a] });
      });
    });

    var res = { n: n, K: K };
    ['x', 'y'].forEach(function (a) {
      var e = eixos[a];
      var den = e.W + K;
      var pos = den > 0 ? e.num / den : 0;
      var A = e.abs > 0 ? Math.abs(e.num) / e.abs : 0;
      e.contrib.forEach(function (c) { c.contributo = c.bruto / den; });
      e.contrib.sort(function (p, q) { return Math.abs(q.contributo) - Math.abs(p.contributo); });
      res[a] = pos;
      res['eixo' + a.toUpperCase()] = { W: e.W, A: A, nivel: nivelConsistencia(e.W, A), contributos: e.contrib };
    });
    return res;
  }

  function forca(v) {
    var a = Math.abs(v);
    if (a < 0.15) return null;
    if (a < 0.4) return 'ligeira';
    if (a < 0.7) return 'moderada';
    return 'forte';
  }

  /* Descrição em linguagem simples, para a alternativa textual do gráfico */
  function descrever(pos) {
    var fx = forca(pos.x), fy = forca(pos.y);
    var tx = !fx ? 'equilibradas entre famílias e empresas'
      : (pos.x < 0 ? 'com ' + fx + ' prioridade relativa às famílias' : 'com ' + fx + ' prioridade relativa às empresas');
    var ty = !fy ? 'sem orientação clara sobre o nível de despesa pública'
      : (pos.y > 0 ? 'com ' + fy + ' orientação para mais despesa e intervenção pública' : 'com ' + fy + ' orientação para a contenção da despesa');
    return { x: tx, y: ty, frase: 'As tuas escolhas surgem ' + tx + ' e ' + ty + '.' };
  }

  return { posicao: posicao, descrever: descrever, intensidade: intensidade, direcao: direcao, K_PADRAO: K_PADRAO };
}));
