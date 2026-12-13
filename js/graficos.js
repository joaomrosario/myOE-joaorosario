/*
 * Gráficos — O meu orçamento de Estado
 * ------------------------------------
 * Construtores de HTML/SVG sem dependências. Todos os gráficos estão à escala; quando a escala
 * não começa em zero (só nos gráficos de pontos da dívida), o eixo é rotulado.
 * Recebem um objeto `F` com funções de formatação: F.M(n, comSinal), F.Pct(n, casas, comSinal), F.esc(s).
 */
(function (root) {
  'use strict';

  /* ---------- Mapa de composição (treemap "squarified") ---------- */
  function pior(linha, lado) {
    var s = 0, mx = 0, mn = Infinity;
    linha.forEach(function (r) { s += r.a; mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); });
    var s2 = s * s, l2 = lado * lado;
    return Math.max(l2 * mx / s2, s2 / (l2 * mn));
  }
  function squarify(itens, x, y, w, h) {
    var out = [], resto = itens.slice();
    while (resto.length) {
      var lado = Math.min(w, h), linha = [resto[0]], i = 1;
      while (i < resto.length && pior(linha.concat([resto[i]]), lado) <= pior(linha, lado)) { linha.push(resto[i]); i++; }
      var soma = linha.reduce(function (a, r) { return a + r.a; }, 0);
      if (w >= h) {
        var lw = soma / h, yy = y;
        linha.forEach(function (r) { var rh = r.a / lw; out.push({ it: r.it, x: x, y: yy, w: lw, h: rh }); yy += rh; });
        x += lw; w -= lw;
      } else {
        var lh = soma / w, xx = x;
        linha.forEach(function (r) { var rw = r.a / lh; out.push({ it: r.it, x: xx, y: y, w: rw, h: lh }); xx += rw; });
        y += lh; h -= lh;
      }
      resto = resto.slice(linha.length);
    }
    return out;
  }
  /* itens: [{ id, nome, curto, v, classe }]; área total = 100 × 100 */
  function treemap(itens, F, opcoes) {
    opcoes = opcoes || {};
    var lista = itens.filter(function (i) { return i.v > 0; }).sort(function (a, b) { return b.v - a.v; });
    var total = lista.reduce(function (a, i) { return a + i.v; }, 0);
    var rects = squarify(lista.map(function (i) { return { it: i, a: i.v / total * 10000 }; }), 0, 0, 100, 100);
    return '<div class="tm" role="img" aria-label="' + F.esc(opcoes.rotulo || 'Composição') + '">' + rects.map(function (r, k) {
      var i = r.it, area = r.w * r.h, pct = i.v / total * 100;
      var rot = area > 260 ? '<b>' + F.esc(i.curto || i.nome) + '</b><span>' + F.M(i.v) + ' · ' + F.Pct(pct, 0) + '</span>'
        : area > 90 ? '<b>' + F.esc(i.curto || i.nome) + '</b>' : '';
      return '<div class="tm-b ' + (i.classe || ('tm-' + k)) + '" style="left:' + r.x.toFixed(3) + '%;top:' + r.y.toFixed(3) + '%;width:' + r.w.toFixed(3) + '%;height:' + r.h.toFixed(3) + '%" title="' + F.esc(i.nome) + ': ' + F.M(i.v) + ' (' + F.Pct(pct, 1) + ')">' + rot + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- Receitas e despesas: inicial vs. atual, à escala ---------- */
  function barrasRD(ref, r, F) {
    var max = Math.max(r.referencia.R, r.referencia.D, r.R, r.D);
    function pista(nome, comps, base, atual, classe) {
      var w0 = base / max * 100, w1 = atual / max * 100, wMin = Math.min(w0, w1);
      var segs = comps.map(function (c, i) {
        return '<span class="rd-s ' + classe + '-' + (i % 6) + '" style="width:' + (c.v / base * 100).toFixed(3) + '%" title="' + F.esc(c.nome) + ': ' + F.M(c.v) + '"></span>';
      }).join('');
      var delta = atual - base;
      var extra = delta > 0.5 ? '<span class="rd-mais" style="left:' + w0.toFixed(3) + '%;width:' + (w1 - w0).toFixed(3) + '%"></span>'
        : delta < -0.5 ? '<span class="rd-menos" style="left:' + w1.toFixed(3) + '%;width:' + (w0 - w1).toFixed(3) + '%"></span>' : '';
      return '<div class="rd-linha"><div class="rd-cab"><span>' + nome + '</span><span class="num">' + F.M(atual) +
        (Math.abs(delta) > 0.5 ? ' <small class="' + (classe === 'rec' ? (delta > 0 ? 'pos' : 'neg') : (delta > 0 ? 'neg' : 'pos')) + '">(' + F.M(delta, true) + ')</small>' : '') + '</span></div>' +
        '<div class="rd-pista"><span class="rd-base" style="width:' + wMin.toFixed(3) + '%"><span class="rd-comp" style="width:' + (w0 / wMin * 100).toFixed(3) + '%">' + segs + '</span></span>' + extra +
        '<span class="rd-marca" style="left:' + w0.toFixed(3) + '%" title="Proposta: ' + F.M(base) + '"></span></div></div>';
    }
    return '<div class="rd">' +
      pista('Receitas', ref.receita.componentes, r.referencia.R, r.R, 'rec') +
      pista('Despesas', ref.despesa.componentes, r.referencia.D, r.D, 'desp') +
      '<p class="rd-nota">Barras à escala (a mesma para as duas). O traço vertical marca a proposta; a parte tracejada é o que as tuas medidas acrescentam (▲) ou retiram (▼). Com 143 mil M€ de cada lado, mudanças de mil milhões são estreitas: vê as variações ao lado.</p></div>';
  }

  /* ---------- Barras divergentes (variações, saldos) ---------- */
  function divergentes(linhas, F, opcoes) {
    opcoes = opcoes || {};
    var max = opcoes.max || Math.max.apply(null, [opcoes.minimo || 500].concat(linhas.map(function (l) { return Math.abs(l.v); })));
    return '<div class="dv">' + linhas.map(function (l) {
      var w = Math.min(50, Math.abs(l.v) / max * 50), left = l.v >= 0 ? 50 : 50 - w;
      var cor = l.cor || (l.inverter ? (l.v > 0 ? 'var(--neg)' : 'var(--pos)') : (l.v >= 0 ? 'var(--pos)' : 'var(--neg)'));
      return '<div class="dv-l' + (l.destaque ? ' dv-dest' : '') + '"><span class="dv-r">' + F.esc(l.rotulo) + '</span><span class="dv-t"><span class="dv-b" style="left:' + left.toFixed(3) + '%;width:' + w.toFixed(3) + '%;background:' + cor + '"></span>' +
        (l.ghost !== undefined ? '<span class="dv-g" style="left:' + (50 + Math.max(-50, Math.min(50, l.ghost / max * 50))).toFixed(3) + '%" title="Proposta: ' + (l.fmt || F.M)(l.ghost, true) + '"></span>' : '') +
        '</span><span class="dv-v num">' + (l.fmt || F.M)(l.v, true) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- Evolução: dívida e saldo (anos oficiais + o teu 2027) ---------- */
  function linhaSVG(serie, tu, opcoes, F) {
    var W = 300, H = 170, P = { l: 40, r: 14, t: 16, b: 26 };
    var anos = serie.map(function (s) { return s.ano; });
    var vals = serie.map(function (s) { return s.v; }).concat([tu]);
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    var pad = (mx - mn) * 0.2 || 1; mn = opcoes.min !== undefined ? Math.min(opcoes.min, mn - pad) : mn - pad; mx = mx + pad;
    var sx = function (a) { return P.l + (a - anos[0]) / (anos[anos.length - 1] - anos[0]) * (W - P.l - P.r); };
    var sy = function (v) { return P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b); };
    var ticks = [], passo = opcoes.passo || Math.max(0.5, Math.round((mx - mn) / 4 * 2) / 2);
    for (var t = Math.ceil(mn / passo) * passo; t <= mx; t += passo) ticks.push(t);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + F.esc(opcoes.rotulo) + '"><title>' + F.esc(opcoes.rotulo) + '</title>';
    ticks.forEach(function (t) { s += '<line class="ev-g" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + sy(t) + '" y2="' + sy(t) + '"/><text class="ev-t" x="' + (P.l - 6) + '" y="' + (sy(t) + 3.5) + '" text-anchor="end">' + F.Pct(t, opcoes.casas || 0) + '</text>'; });
    if (opcoes.zero && mn < 0 && mx > 0) s += '<line class="ev-z" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + sy(0) + '" y2="' + sy(0) + '"/>';
    anos.forEach(function (a) { s += '<text class="ev-t" x="' + sx(a) + '" y="' + (H - 8) + '" text-anchor="middle">' + a + '</text>'; });
    var d = serie.map(function (p, i) { return (i ? 'L' : 'M') + sx(p.ano).toFixed(1) + ' ' + sy(p.v).toFixed(1); }).join(' ');
    s += '<path class="ev-l" d="' + d + '"/>';
    serie.forEach(function (p) { s += '<circle class="ev-p" cx="' + sx(p.ano) + '" cy="' + sy(p.v) + '" r="3.5"/>'; });
    var ult = serie[serie.length - 1];
    s += '<line class="ev-tu-l" x1="' + sx(serie[serie.length - 2].ano) + '" y1="' + sy(serie[serie.length - 2].v) + '" x2="' + sx(ult.ano) + '" y2="' + sy(tu) + '"/>';
    s += '<circle class="ev-tu" cx="' + sx(ult.ano) + '" cy="' + sy(tu) + '" r="6"/><text class="ev-tu-t" x="' + (sx(ult.ano) - 9) + '" y="' + (sy(tu) + (tu >= ult.v ? -9 : 15)) + '" text-anchor="end">Tu ' + F.Pct(tu, 1) + '</text>';
    return s + '</svg>';
  }
  function evolucao(ref, r, F) {
    var h = ref.historico;
    return '<div class="ev">' +
      '<figure><figcaption>Dívida pública (% do PIB)</figcaption>' + linhaSVG(h.dividaPct, r.dividaPct, { rotulo: 'Dívida de 2024 a 2027 e o teu 2027', casas: 0, passo: 2 }, F) + '</figure>' +
      '<figure><figcaption>Saldo orçamental (% do PIB)</figcaption>' + linhaSVG(h.saldoPct, r.Spct, { rotulo: 'Saldo de 2025 a 2027 e o teu 2027', casas: 1, zero: true, passo: 0.5 }, F) + '</figure>' +
      '</div><p class="peq mut">Linha cheia: valores oficiais (2024–2025 observados, 2026 estimativa, 2027 proposta; Quadros 3.1 e 3.6 do Relatório). Ponto escuro: o teu 2027. Não há projeção para além de 2027: exigiria pressupostos plurianuais de crescimento, juros e inflação.</p>';
  }

  /* ---------- Bússola com vários pontos e rótulos sem sobreposição ---------- */
  function bussola(pontos, F, opcoes) {
    opcoes = opcoes || {};
    var T = 380, P = 52, L = T - 2 * P, id = opcoes.id || 'bs';
    var sx = function (x) { return P + (x + 1) / 2 * L; }, sy = function (y) { return P + (1 - (y + 1) / 2) * L; };
    var s = '<svg viewBox="0 0 ' + T + ' ' + T + '" role="img" aria-labelledby="' + id + '-t ' + id + '-d" id="' + id + '">' +
      '<title id="' + id + '-t">Bússola orçamental</title><desc id="' + id + '-d">' + F.esc(opcoes.desc || '') + '</desc>' +
      '<rect class="bs-fundo" x="' + P + '" y="' + P + '" width="' + L + '" height="' + L + '" rx="4"/>';
    [-0.5, 0.5].forEach(function (g) { s += '<line class="bs-grade" x1="' + sx(g) + '" y1="' + P + '" x2="' + sx(g) + '" y2="' + (P + L) + '"/><line class="bs-grade" x1="' + P + '" y1="' + sy(g) + '" x2="' + (P + L) + '" y2="' + sy(g) + '"/>'; });
    s += '<line class="bs-eixo" x1="' + sx(0) + '" y1="' + P + '" x2="' + sx(0) + '" y2="' + (P + L) + '"/><line class="bs-eixo" x1="' + P + '" y1="' + sy(0) + '" x2="' + (P + L) + '" y2="' + sy(0) + '"/>';
    s += '<text class="bs-txt" x="' + P + '" y="' + (P + L + 18) + '">← Famílias</text><text class="bs-txt" x="' + (P + L) + '" y="' + (P + L + 18) + '" text-anchor="end">Empresas →</text>';
    s += '<text class="bs-txt" x="' + (T / 2) + '" y="' + (P - 26) + '" text-anchor="middle">↑ Mais despesa e intervenção pública</text><text class="bs-txt" x="' + (T / 2) + '" y="' + (P + L + 38) + '" text-anchor="middle">↓ Contenção da despesa</text>';
    /* quadrantes: nomes derivados dos dois eixos (não alteram a posição dos pontos) */
    var Q = opcoes.semQuadrantes ? [] : [['Mais despesa · famílias', P + 6, P + 14, 'start'], ['Mais despesa · empresas', P + L - 6, P + 14, 'end'], ['Contenção · famílias', P + 6, P + L - 7, 'start'], ['Contenção · empresas', P + L - 6, P + L - 7, 'end']];
    Q.forEach(function (q) { s += '<text class="bs-quad" x="' + q[1] + '" y="' + q[2] + '" text-anchor="' + q[3] + '">' + q[0] + '</text>'; });
    s += '<path class="bs-ref" d="M ' + sx(0) + ' ' + (sy(0) - 6) + ' L ' + (sx(0) + 6) + ' ' + sy(0) + ' L ' + sx(0) + ' ' + (sy(0) + 6) + ' L ' + (sx(0) - 6) + ' ' + sy(0) + ' Z"><title>Proposta do Governo</title></path>';
    /* rótulos: colocação gulosa para evitar sobreposições */
    var caixas = [{ x: sx(0) - 8, y: sy(0) - 8, w: 16, h: 16 }];
    Q.forEach(function (q) { var w = q[0].length * 5.2; caixas.push({ x: q[3] === 'start' ? q[1] : q[1] - w, y: q[2] - 10, w: w, h: 13 }); });
    function livre(b) { return caixas.every(function (c) { return b.x + b.w < c.x || c.x + c.w < b.x || b.y + b.h < c.y || c.y + c.h < b.y; }); }
    var ordem = pontos.slice().sort(function (a, b) { return (a.tipo === 'tu' ? -1 : 0) - (b.tipo === 'tu' ? -1 : 0); });
    var camadas = { fundo: '', topo: '' };
    ordem.forEach(function (p) {
      var x = sx(p.x), y = sy(p.y), r = p.tipo === 'tu' ? 9 : p.tipo === 'sel' ? 9 : 6;
      caixas.push({ x: x - r, y: y - r, w: 2 * r, h: 2 * r });
    });
    ordem.forEach(function (p) {
      var x = sx(p.x), y = sy(p.y), r = p.tipo === 'tu' || p.tipo === 'sel' ? 9 : 6;
      var txt = p.rotulo || '', w = txt.length * (p.tipo === 'tu' ? 7.4 : 6.2) + 4, h = 12, pos = null;
      var cand = [[r + 3, -h / 2], [-(r + 3) - w, -h / 2], [-w / 2, -r - 3 - h], [-w / 2, r + 3], [r + 2, -r - h], [r + 2, r], [-(r + 2) - w, -r - h], [-(r + 2) - w, r], [r + 3, -h / 2 - 14], [r + 3, -h / 2 + 14]];
      for (var k = 0; k < cand.length; k++) {
        var b = { x: x + cand[k][0], y: y + cand[k][1], w: w, h: h };
        if (b.x >= 2 && b.x + b.w <= T - 2 && b.y >= 2 && b.y + b.h <= T - 2 && livre(b)) { pos = b; break; }
      }
      if (!pos) pos = { x: Math.min(T - w - 2, x + r + 3), y: y - h / 2, w: w, h: h };
      caixas.push(pos);
      var cls = p.tipo === 'tu' ? 'bs-tu' : p.tipo === 'sel' ? 'bs-sel' : p.tipo === 'a' ? 'bs-a' : p.tipo === 'b' ? 'bs-b' : p.tipo === 'ex' ? 'bs-ex' : 'bs-pt';
      var g = '<g class="bs-g" ' + (p.idPonto ? 'id="' + p.idPonto + '" ' : '') + 'style="transform:translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)"><circle class="' + cls + '" cx="0" cy="0" r="' + r + '"><title>' + F.esc(p.titulo || p.rotulo || '') + ' (' + p.x.toFixed(2) + '; ' + p.y.toFixed(2) + ')</title></circle>' +
        (txt ? '<text class="' + cls + '-t" x="' + (pos.x - x + 2).toFixed(1) + '" y="' + (pos.y - y + 10).toFixed(1) + '">' + F.esc(txt) + '</text>' : '') + '</g>';
      if (p.tipo === 'tu' || p.tipo === 'sel') camadas.topo += g; else camadas.fundo += g;
    });
    return s + camadas.fundo + camadas.topo + '</svg>';
  }
  /* Move um ponto sem redesenhar (permite a transição suave) */
  function moverPonto(idPonto, x, y) {
    var g = document.getElementById(idPonto);
    if (!g) return false;
    var T = 380, P = 52, L = T - 2 * P;
    g.style.transform = 'translate(' + (P + (x + 1) / 2 * L).toFixed(2) + 'px,' + (P + (1 - (y + 1) / 2) * L).toFixed(2) + 'px)';
    return true;
  }

  /* ---------- Números animados ---------- */
  var reduzir = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animarNumero(el, para, formatar, duracao) {
    if (!el) return;
    var de = el._valor !== undefined ? el._valor : para;
    el._valor = para;
    if (reduzir || de === para || typeof requestAnimationFrame !== 'function') { el.innerHTML = formatar(para); return; }
    var t0 = null, d = duracao || 450;
    if (el._raf) cancelAnimationFrame(el._raf);
    function passo(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      el.innerHTML = formatar(de + (para - de) * e);
      if (k < 1) el._raf = requestAnimationFrame(passo); else el._raf = null;
    }
    el._raf = requestAnimationFrame(passo);
    var cx = el.closest ? el.closest('.kpi') : null;
    if (cx) { cx.classList.remove('kpi-mudou'); void cx.offsetWidth; cx.classList.add('kpi-mudou'); }
  }


  /* ---------- Waffle: 100 quadrados, um por cada euro em 100 ---------- */
  /* itens: [{ nome, curto, v }]. As maiores (até opcoes.max, 5) têm cor própria; as restantes juntam-se em "Outras". */
  function waffle(itens, F, opcoes) {
    opcoes = opcoes || {};
    var max = opcoes.max || 5;
    var ord = itens.slice().sort(function (a, b) { return b.v - a.v; });
    /* opcoes.manter: ids que ficam com cor própria (por ex. os juros, mesmo sendo pequenos) */
    var fica = opcoes.manter ? ord.filter(function (c) { return opcoes.manter.indexOf(c.id) >= 0; }) : ord.slice(0, max);
    var cats = fica.map(function (c) { return { nome: c.nome, curto: c.curto || c.nome, v: c.v }; });
    var resto = ord.filter(function (c) { return fica.indexOf(c) < 0; });
    if (resto.length) { var lista = resto.map(function (c) { return (c.curto || c.nome).toLowerCase(); }).join(', '); cats.push({ nome: 'Outras: ' + lista, lista: lista, curto: 'Outras', v: resto.reduce(function (a, c) { return a + c.v; }, 0), outras: true }); }
    var total = cats.reduce(function (a, c) { return a + c.v; }, 0);
    /* maior resto: as partes inteiras somam exatamente 100 */
    cats.forEach(function (c) { var x = c.v / total * 100; c.n = Math.floor(x); c.r = x - c.n; });
    var falta = 100 - cats.reduce(function (a, c) { return a + c.n; }, 0);
    cats.slice().sort(function (a, b) { return b.r - a.r; }).slice(0, falta).forEach(function (c) { c.n++; });
    var quad = '';
    cats.forEach(function (c, i) {
      var cl = c.outras ? 'wf-o' : 'wf-' + i, t = F.esc(c.curto) + ': ' + c.n + ' € em cada 100 € (' + F.M(c.v) + ')';
      for (var k = 0; k < c.n; k++) quad += '<span class="wf-q ' + cl + '" title="' + t + '"></span>';
    });
    var leg = cats.map(function (c, i) {
      return '<li><i class="' + (c.outras ? 'wf-o' : 'wf-' + i) + '"></i><span class="wf-nome" title="' + F.esc(c.nome) + '">' + F.esc(c.curto) + '</span><b class="num">' + c.n + '&nbsp;€</b><span class="mut"><span class="num">' + F.M(c.v) + '</span>' + (c.lista ? ' · ' + F.esc(c.lista) : '') + '</span></li>';
    }).join('');
    return '<div class="wf"><div class="wf-grelha" role="img" aria-label="' + F.esc(opcoes.rotulo || 'Composição em 100 quadrados') + ': ' +
      cats.map(function (c) { return F.esc(c.curto) + ' ' + c.n; }).join(', ') + '">' + quad + '</div><ul class="wf-leg">' + leg + '</ul></div>';
  }

  /* ---------- Colunas simples (SVG) com rótulos de valor ---------- */
  function colunas(serie, F, opcoes) {
    var W = 150, H = 150, P = { l: 6, r: 6, t: 20, b: 22 };
    var mn = opcoes.min, mx = opcoes.max;
    var sy = function (v) { return P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b); };
    var bw = (W - P.l - P.r) / serie.length;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + F.esc(opcoes.rotulo) + ': ' + serie.map(function (p) { return p.ano + ' ' + F.Pct(p.v, 1); }).join(', ') + '"><title>' + F.esc(opcoes.rotulo) + '</title>';
    s += '<line class="ev-z" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + sy(0) + '" y2="' + sy(0) + '"/>';
    serie.forEach(function (p, i) {
      var x = P.l + i * bw + bw * 0.18, w = bw * 0.64, y0 = sy(0), y1 = sy(p.v);
      var y = Math.min(y0, y1), h = Math.max(1.5, Math.abs(y1 - y0));
      var prev = p.ano >= (opcoes.anoPrevisao || 9999);
      s += '<rect class="col ' + (prev ? 'col-prev' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + p.ano + ': ' + F.Pct(p.v, 1) + ' do PIB' + (prev ? ' (estimativa ou previsão)' : '') + '</title></rect>';
      var ty = p.v >= 0 ? y - 5 : y + h + 11;
      s += '<text class="col-v" x="' + (x + w / 2).toFixed(1) + '" y="' + ty.toFixed(1) + '" text-anchor="middle">' + F.Pct(p.v, 1) + '</text>';
      s += '<text class="ev-t" x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + p.ano + '</text>';
    });
    return s + '</svg>';
  }
  function colunasPar(saldo, divida, F) {
    return '<div class="colpar">' +
      '<figure><figcaption>Saldo num ano<span>% do PIB</span></figcaption>' + colunas(saldo, F, { min: -1, max: 1, anoPrevisao: 2026, rotulo: 'Saldo orçamental em % do PIB' }) + '</figure>' +
      '<figure><figcaption>Dívida acumulada<span>% do PIB</span></figcaption>' + colunas(divida, F, { min: 0, max: 100, anoPrevisao: 2026, rotulo: 'Dívida pública em % do PIB' }) + '</figure>' +
      '</div><p class="leg-mini"><span><i class="col-i"></i>observado</span><span><i class="col-i col-prev"></i>estimativa (2026) e proposta (2027)</span></p>';
  }

  /* ---------- Cascata: do ponto de partida ao de chegada ---------- */
  /* passos: [{ rotulo, v, total }]; os "total" são níveis, os outros são variações. */
  function cascata(passos, F, opcoes) {
    var W = 340, H = 210, P = { l: 34, r: 8, t: 18, b: 40 };
    var nivel = 0, barras = [];
    passos.forEach(function (p) {
      if (p.total) { barras.push({ p: p, a: opcoes.min, b: p.v }); nivel = p.v; }
      else { barras.push({ p: p, a: nivel, b: nivel + p.v }); nivel += p.v; }
    });
    var vals = barras.reduce(function (a, b) { return a.concat([b.a, b.b]); }, []);
    var mn = opcoes.min, mx = Math.ceil(Math.max.apply(null, vals) / 2) * 2 + 1;
    var sy = function (v) { return P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b); };
    var bw = (W - P.l - P.r) / barras.length;
    var s = '<svg class="cascata" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + F.esc(opcoes.rotulo) + '"><title>' + F.esc(opcoes.rotulo) + '</title>';
    for (var t = mn; t <= mx; t += 4) s += '<line class="ev-g" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + sy(t) + '" y2="' + sy(t) + '"/><text class="ev-t" x="' + (P.l - 5) + '" y="' + (sy(t) + 3.5) + '" text-anchor="end">' + t + '%</text>';
    barras.forEach(function (b, i) {
      var x = P.l + i * bw + bw * 0.16, w = bw * 0.68;
      var y = sy(Math.max(b.a, b.b)), h = Math.max(1.5, Math.abs(sy(b.a) - sy(b.b)));
      var cl = b.p.total ? 'cs-tot' : (b.p.v < 0 ? 'cs-desce' : 'cs-sobe');
      var txt = b.p.total ? F.Pct(b.p.v, 1) : (b.p.v > 0 ? '+' : '−') + String(Math.abs(b.p.v)).replace('.', ',');
      s += '<rect class="' + cl + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + F.esc(b.p.rotulo) + ': ' + txt + (b.p.total ? ' do PIB' : ' p.p.') + '</title></rect>';
      if (i < barras.length - 1) {
        var yl = sy(b.p.total ? b.b : b.b);
        s += '<line class="cs-liga" x1="' + (x + w).toFixed(1) + '" x2="' + (x + bw).toFixed(1) + '" y1="' + yl.toFixed(1) + '" y2="' + yl.toFixed(1) + '"/>';
      }
      s += '<text class="col-v" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle">' + txt + '</text>';
      var pal = b.p.rotulo.split(' '), l1 = pal.slice(0, Math.ceil(pal.length / 2)).join(' '), l2 = pal.slice(Math.ceil(pal.length / 2)).join(' ');
      s += '<text class="ev-t" x="' + (x + w / 2).toFixed(1) + '" y="' + (H - P.b + 14) + '" text-anchor="middle">' + F.esc(l1) + (l2 ? '<tspan x="' + (x + w / 2).toFixed(1) + '" dy="11">' + F.esc(l2) + '</tspan>' : '') + '</text>';
    });
    s += '<path class="cs-quebra" d="M' + (P.l - 4) + ' ' + (sy(mn) - 3) + ' l8 -4 M' + (P.l - 4) + ' ' + (sy(mn) + 1) + ' l8 -4"/>';
    return s + '</svg><p class="leg-mini"><span><i class="cs-i cs-tot"></i>nível da dívida</span><span><i class="cs-i cs-desce"></i>reduz a dívida</span><span><i class="cs-i cs-sobe"></i>aumenta a dívida</span></p>';
  }

  /* ---------- Cascata do saldo em M€ (atravessa o zero) ----------
     passos: [{ rotulo, v, total }]; total = nível absoluto, senão variação. */
  function cascataSaldo(passos, F, opcoes) {
    opcoes = opcoes || {};
    var W = 420, H = 230, P = { l: 52, r: 10, t: 22, b: 44 };
    var nivel = 0, barras = [];
    passos.forEach(function (p) {
      if (p.total) { barras.push({ p: p, a: 0, b: p.v }); nivel = p.v; }
      else { barras.push({ p: p, a: nivel, b: nivel + p.v }); nivel += p.v; }
    });
    var vals = barras.reduce(function (a, b) { return a.concat([b.a, b.b]); }, [0]);
    var passo = opcoes.passo || 250;
    var mn = Math.floor(Math.min.apply(null, vals) / passo) * passo, mx = Math.ceil(Math.max.apply(null, vals) / passo) * passo;
    if (mx === mn) mx = mn + passo;
    var sy = function (v) { return P.t + (1 - (v - mn) / (mx - mn)) * (H - P.t - P.b); };
    var bw = (W - P.l - P.r) / barras.length;
    var fmt = function (v, sinal) { return (sinal && v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
    var s = '<svg class="cascata cs-saldo" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + F.esc(opcoes.rotulo || '') + '"><title>' + F.esc(opcoes.rotulo || '') + '</title>';
    for (var t = mn; t <= mx + 1e-9; t += passo) s += '<line class="ev-g' + (t === 0 ? ' cs-zero' : '') + '" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + sy(t).toFixed(1) + '" y2="' + sy(t).toFixed(1) + '"/><text class="ev-t" x="' + (P.l - 6) + '" y="' + (sy(t) + 3.5).toFixed(1) + '" text-anchor="end">' + fmt(t, true) + '</text>';
    barras.forEach(function (b, i) {
      var x = P.l + i * bw + bw * 0.18, w = bw * 0.64;
      var y = sy(Math.max(b.a, b.b)), h = Math.max(1.5, Math.abs(sy(b.a) - sy(b.b)));
      var cl = b.p.total ? (b.p.v < 0 ? 'cs-tot-neg' : 'cs-tot-pos') : (b.p.v < 0 ? 'cs-piora' : 'cs-melhora');
      var txt = fmt(b.p.v, true);
      s += '<rect class="' + cl + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + F.esc(b.p.rotulo) + ': ' + txt + ' M€</title></rect>';
      if (i < barras.length - 1) s += '<line class="cs-liga" x1="' + (x + w).toFixed(1) + '" x2="' + (x + bw).toFixed(1) + '" y1="' + sy(b.b).toFixed(1) + '" y2="' + sy(b.b).toFixed(1) + '"/>';
      var ytxt = b.b >= b.a ? y - 5 : y + h + 12;
      if (b.p.total && b.p.v < 0) ytxt = y + h + 12;
      s += '<text class="col-v" x="' + (x + w / 2).toFixed(1) + '" y="' + ytxt.toFixed(1) + '" text-anchor="middle">' + txt + '</text>';
      var pal = b.p.rotulo.split(' '), l1 = pal.slice(0, Math.ceil(pal.length / 2)).join(' '), l2 = pal.slice(Math.ceil(pal.length / 2)).join(' ');
      s += '<text class="ev-t" x="' + (x + w / 2).toFixed(1) + '" y="' + (H - P.b + 16) + '" text-anchor="middle">' + F.esc(l1) + (l2 ? '<tspan x="' + (x + w / 2).toFixed(1) + '" dy="11">' + F.esc(l2) + '</tspan>' : '') + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------- Barras horizontais a partir de zero ---------- */
  function barrasH(itens, F, opcoes) {
    var max = Math.max.apply(null, itens.map(function (i) { return i.v; })) * 1.04;
    return '<div class="bh" role="img" aria-label="' + F.esc(opcoes.rotulo) + ': ' + itens.map(function (i) { return F.esc(i.rotulo) + ' ' + F.M(i.v); }).join('; ') + '">' + itens.map(function (i) {
      return '<div class="bh-l"><span class="bh-r">' + F.esc(i.rotulo) + '</span><span class="bh-t"><span class="bh-b ' + (i.classe || '') + '" style="width:' + (i.v / max * 100).toFixed(2) + '%" title="' + F.esc(i.rotulo) + ': ' + F.M(i.v) + '"></span></span><span class="bh-v num">' + F.M(i.v) + (i.nota ? ' <small>(' + F.esc(i.nota) + ')</small>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- Barra empilhada com marca de referência ---------- */
  function pilha(segs, F, opcoes) {
    var max = Math.max(opcoes.total, opcoes.marca ? opcoes.marca.v : 0) * 1.12, acc = 0;
    var barra = segs.map(function (sg) {
      var w = sg.v / max * 100; acc += sg.v;
      return '<span class="pl-s ' + sg.classe + '" style="width:' + w.toFixed(2) + '%" title="' + F.esc(sg.rotulo) + ': ' + F.Pct(sg.v, 1) + '"><b>' + F.Pct(sg.v, 1) + '</b></span>';
    }).join('');
    var marca = opcoes.marca ? '<span class="pl-m" style="left:' + (opcoes.marca.v / max * 100).toFixed(2) + '%"><span>' + F.esc(opcoes.marca.rotulo) + '</span></span>' : '';
    return '<div class="pl" role="img" aria-label="' + F.esc(opcoes.rotulo) + ': ' + segs.map(function (sg) { return F.esc(sg.rotulo) + ' ' + F.Pct(sg.v, 1); }).join(' + ') + ' = ' + F.Pct(opcoes.total, 1) + '">' +
      '<div class="pl-cab"><span>' + F.esc(opcoes.rotulo) + '</span><b class="num">' + F.Pct(opcoes.total, 1) + '</b></div>' +
      '<div class="pl-pista">' + barra + marca + '</div>' +
      '<ul class="pl-leg">' + segs.map(function (sg) { return '<li><i class="' + sg.classe + '"></i>' + F.esc(sg.rotulo) + ' <b class="num">' + F.Pct(sg.v, 1) + '</b></li>'; }).join('') + '<li><i class="pl-mi"></i>' + (opcoes.marca ? F.esc(opcoes.marca.rotulo) : '') + '</li></ul></div>';
  }

  root.MFGraficos = { treemap: treemap, squarify: squarify, barrasRD: barrasRD, divergentes: divergentes, evolucao: evolucao, bussola: bussola, moverPonto: moverPonto, animarNumero: animarNumero, waffle: waffle, colunas: colunas, colunasPar: colunasPar, cascata: cascata, cascataSaldo: cascataSaldo, barrasH: barrasH, pilha: pilha };
})(this);
