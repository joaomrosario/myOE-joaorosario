/*
 * Aplicação — O meu orçamento de Estado
 * --------------------------------------------
 * Componentes (por esta ordem no ficheiro):
 *   1. Utilidades e formatação        6. Etapa 2 — o meu orçamento
 *   2. Estado e persistência           7. Etapa 3 — perfil orçamental e bússola
 *   3. Navegação                       8. Etapa 4 — comparador, revelar, exportar
 *   4. Etapa 1 — compreender           8b. Início, etapas 5 (partidos) e 6 (combinar)
 *   5. Etapa 1, parte 2 — escolhas     9. Relatórios, impressão e exportação; 10. Arranque
 * Os dados vêm de data/*.js; os cálculos de js/motor.js e js/bussola.js.
 */
(function () {
  'use strict';

  const REF = window.MF_REFERENCIA;
  const MED = window.MF_MEDIDAS;
  const CONT = window.MF_CONTEUDOS;
  const FONTES = window.MF_FONTES;
  /* Orçamento aprovado em votação final global: dados e referência derivada (data/aprovado-2027.js) */
  const AP = window.MF_APROVADO;
  const REF_AP = AP.referencia(REF);
  const NOME_AP = 'Orçamento aprovado (24 nov. 2026)';
  const Motor = window.MFMotor;
  const Bussola = window.MFBussola;
  const Partidos = window.MFPartidos;
  const CenarioFicheiro = window.MFCenarioFicheiro;
  const G = window.MFGraficos;
  const CAT = MED.medidas;
  const POR_ID = {};
  CAT.forEach(m => { POR_ID[m.id] = m; });
  const CHAVE = 'mf-por-um-dia-v1';
  const EM_MOLDURA = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  /* =========================================================
   * 1. Utilidades e formatação
   * ========================================================= */
  const $ = id => document.getElementById(id);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NB = ' ';

  function agrupar(n, casas) {
    const s = Math.abs(n).toFixed(casas);
    const partes = s.split('.');
    return partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (partes[1] ? ',' + partes[1] : '');
  }
  function limparZeros(s) { return s.indexOf(',') >= 0 ? s.replace(/0+$/, '').replace(/,$/, '') : s; }
  function sinal(n) { return n > 0 ? '+' : n < 0 ? '−' : ''; }
  /* Montante em M€. comSinal: mostra + nos positivos. */
  function fM(n, comSinal, casas) {
    casas = casas || 0;
    const r = Number(Number(n).toFixed(casas));
    if (r === 0) return '0' + NB + 'M€';
    return (comSinal ? sinal(r) : (r < 0 ? '−' : '')) + agrupar(r, casas) + NB + 'M€';
  }
  function fPct(n, casas, comSinal) {
    casas = casas === undefined ? 1 : casas;
    const r = Number(Number(n).toFixed(casas));
    return (comSinal ? sinal(r) : (r < 0 ? '−' : '')) + agrupar(r, casas) + '%';
  }
  function fPP(n, casas) {
    casas = casas === undefined ? 1 : casas;
    const r = Number(Number(n).toFixed(casas));
    return (r === 0 ? '0' : sinal(r) + agrupar(r, casas)) + NB + 'p.p.';
  }
  function casasDe(passo) { const s = String(passo); return s.indexOf('.') >= 0 ? s.split('.')[1].length : 0; }

  /* Valor de um controlo com a sua unidade */
  function fValor(m, v) {
    const c = m.controlo;
    if (c.tipo === 'interruptor') return v ? 'Aplicada' : 'Não aplicada';
    const casas = casasDe(c.passo);
    const abs = limparZeros(agrupar(v, casas));
    const s = v > 0 ? '+' : v < 0 ? '−' : '';
    switch (c.unidade) {
      case 'p.p.': return (v === 0 ? '0' : s + abs) + NB + 'p.p.';
      case '%': return c.base !== 0 ? abs + '%' : (v === 0 ? '0%' : s + abs + '%');
      case '% de redução': return abs + '%';
      case 'cêntimos/litro': return (v === 0 ? '0' : s + abs) + NB + 'cênt./l';
      case 'M€': return c.base !== 0 ? abs + NB + 'M€' : (v === 0 ? '0' + NB + 'M€' : s + abs + NB + 'M€');
      default: return abs + ' ' + c.unidade;
    }
  }
  const F = { M: (n, s) => fM(n, s), Pct: (n, c, s) => fPct(n, c, s), esc: s => esc(s) };
  function cls(n, inverter) { if (n === 0 || Math.abs(n) < 0.005) return ''; const p = inverter ? n < 0 : n > 0; return p ? 'pos' : 'neg'; }

  const NAT_TXT = {
    oficial: 'Publicado por uma entidade pública (inclui as previsões da proposta)',
    estimado: 'Estimativa ou projeção de uma entidade identificada (custos de medidas, CFP, sensibilidades)',
    calculado: 'Derivado pelo simulador a partir de valores publicados, com método explícito',
    ilustrativo: 'Sem base oficial: serve só para simular'
  };
  function etqNat(nat) { return `<span class="etq etq-${esc(nat)}" title="${esc(NAT_TXT[nat] || '')}">${esc(nat)}</span>`; }
  function etqVal(val) {
    if (val === 'pendente') return '<span class="etq-val" title="Por validar na fonte oficial">⚑ pendente</span>';
    if (val === 'secundario') return '<span class="etq-val" title="Valor oficial lido em imprensa ou consultora que cita o documento">◌ fonte secundária</span>';
    return '';
  }
  function linkFonte(id) {
    const f = FONTES[id];
    if (!f) return '';
    return f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener" title="${esc(f.titulo)}">${esc(f.entidade)}</a>` : `<span title="${esc(f.titulo)}">${esc(f.entidade)}</span>`;
  }
  function prov(o) {
    if (!o) return '';
    const fontes = (o.fonte || []).map(linkFonte).filter(Boolean).join(' · ');
    return `<span class="prov">${o.nat ? etqNat(o.nat) : ''}${etqVal(o.val)}${fontes ? '<span>' + fontes + '</span>' : ''}</span>`;
  }

  let tAviso;
  function avisar(msg) {
    const el = $('e3Toast');
    if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { el.hidden = true; }, 7000);
  }

  /* =========================================================
   * 2. Estado e persistência
   * ========================================================= */
  function pressupostosIniciais() { return { pib: REF.pib.v, partida: 'oficial', risco: 'nenhum', prudencia: false, jurosPb: 0 }; }
  function estadoInicial() {
    return {
      versao: 1, estrutura: 2, etapa: 0, visitadas: [0],
      e2: { preset: 'cut', poupanca: 1000, receita: 0, divida: 0 },
      valores: {}, pressupostos: pressupostosIniciais(),
      sensib: { m: 0, s: 0.5 },
      guardados: [],
      e5: { a: 'referencia', b: 'atual', revelar: false },
      e7: { sel: {} },
      ultima: 0,
      filtro: 'todas'
    };
  }
  /* Só aceita medidas conhecidas, com valores dentro dos limites (protege contra estado antigo ou corrompido) */
  function limparValores(v) {
    const out = {};
    Object.keys(v || {}).forEach(id => {
      const m = POR_ID[id];
      if (!m) return;
      const x = Motor.limitar(m, v[id]);
      if (x !== Motor.valorBase(m)) out[id] = x;
    });
    return out;
  }
  /* Cada abertura começa do zero: as escolhas, os filtros e a confirmação sobre os partidos
     não passam de uma visita para a seguinte. Durante a visita ficam em memória.
     Dados gravados por versões anteriores (que guardavam o estado) são apagados ao abrir. */
  try { localStorage.removeItem(CHAVE); } catch (e) { /* armazenamento indisponível */ }
  let E = estadoInicial();
  function guardar() { /* sem persistência entre visitas */ }
  function guardarJa() { /* idem */ }

  /* Cálculo do cenário atual */
  let R = null;
  function recalcular() { R = Motor.calcular(REF, CAT, E.valores, E.pressupostos); return R; }
  function bussolaDe(valores) {
    const inc = Motor.resolverIncompatibilidades(CAT, valores);
    return Bussola.posicao(CAT, valores, { ignoradas: inc.ignoradas });
  }
  function valorAtual(m) { return E.valores[m.id] !== undefined ? E.valores[m.id] : Motor.valorBase(m); }

  /* =========================================================
   * 3. Navegação
   * ========================================================= */
  const RENDER = {};
  const TITULO = 'O meu orçamento de Estado';
  let docAberto = false;
  let analiseAberta = false;
  let cenarioPedido7 = null; /* cenário a abrir na etapa 7 (pedido pela análise) */
  function vistaAtual() { return docAberto ? 'doc' : analiseAberta ? 'analise' : E.etapa; }
  /* Avisa outros módulos (Etapa 7) de cada mudança de vista, sem lhes dar acesso ao estado */
  function avisarMudanca(de, para) { try { document.dispatchEvent(new CustomEvent('mf:etapa', { detail: { de: de, para: para } })); } catch (e) { /* sem CustomEvent */ } }
  /* Capa (porta de entrada): ecrã inteiro, sem barra de etapas nem rodapé */
  function capaVisivel() { const c = $('capa'); return !!c && !c.hidden; }
  function mostrarCapa(foco) {
    const c = $('capa'); if (!c) return;
    c.hidden = false; document.body.classList.add('em-capa');
    document.title = TITULO;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sem histórico */ }
    window.scrollTo(0, 0);
    if (foco) $('capaAnalise').focus({ preventScroll: true });
  }
  function esconderCapa() {
    if (!capaVisivel()) return;
    $('capa').hidden = true; document.body.classList.remove('em-capa');
  }
  function irPara(n, opcoes) {
    opcoes = opcoes || {};
    esconderCapa();
    n = Math.min(7, Math.max(0, Number(n) || 0));
    const anterior = vistaAtual();
    docAberto = false; analiseAberta = false;
    document.body.classList.remove('em-analise');
    E.etapa = n;
    if (document.title !== TITULO) document.title = TITULO;
    if (n >= 1) E.ultima = n;
    if (E.visitadas.indexOf(n) < 0) E.visitadas.push(n);
    document.querySelectorAll('section.etapa').forEach(s => {
      const ativa = Number(s.dataset.etapa) === n;
      s.hidden = !ativa;
      if (ativa) { s.classList.remove('entrar'); void s.offsetWidth; s.classList.add('entrar'); }
    });
    document.querySelectorAll('#navEtapas button').forEach(b => {
      const k = Number(b.dataset.etapa);
      if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('visitada', E.visitadas.indexOf(k) >= 0);
      b.title = k >= 1 && k !== n && E.visitadas.indexOf(k) >= 0 ? 'Etapa já visitada' : '';
    });
    /* Progresso e etapa atual (no telemóvel, os nomes das etapas não cabem na barra) */
    if ($('navProg')) $('navProg').style.width = (n / 7 * 100).toFixed(2) + '%';
    if ($('navAtual')) $('navAtual').textContent = n === 0 ? 'Início · 7 etapas, navegação livre' : `Etapa ${n} de 7 · ${NOMES_ETAPA[n]}`;
    /* Em ecrãs estreitos a barra desliza: mantém a etapa atual à vista */
    const lista = $('navEtapas'), atual = lista && lista.querySelector('[aria-current="step"]');
    if (atual && lista.scrollWidth > lista.clientWidth) {
      const rl = lista.getBoundingClientRect(), ra = atual.getBoundingClientRect();
      const alvo = lista.scrollLeft + (ra.left - rl.left) - (rl.width - ra.width) / 2;
      lista.scrollLeft = Math.max(0, alvo);
    }
    $('kpis').hidden = n < 2 || n > 5;
    $('fxIr').hidden = n !== 2;
    if (RENDER[n]) RENDER[n]();
    atualizarFaixa();
    const alvo = n === 0 ? '#inicio' : '#etapa' + n;
    if (location.hash !== alvo) { try { history.replaceState(null, '', alvo); } catch (e) { /* sem histórico */ } }
    if (!opcoes.semScroll) window.scrollTo(0, 0);
    if (opcoes.foco) { const h = $('t' + n); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    guardar();
    if (anterior !== n) avisarMudanca(anterior, n);
  }
  /* Painel de indicadores: anima os números quando mudam */
  let tVivo;
  function atualizarFaixa() {
    if (!R) return;
    const ref = R.referencia;
    const k = (id, v, fmt, delta) => { const el = $(id); G.animarNumero(el.querySelector('.kpi-v'), v, fmt); el.querySelector('.kpi-d').innerHTML = delta; };
    const d = (x, inv, f) => Math.abs(x) < 0.5 ? '<span class="mut">= proposta</span>' : `<span class="${cls(x, inv)}">${f(x)}</span>`;
    k('kpiR', R.R, v => fM(v), d(R.dR, false, x => fM(x, true)));
    k('kpiD', R.D, v => fM(v), d(R.D - ref.D, true, x => fM(x, true)));
    k('kpiS', R.S, v => `<span class="${v < -0.5 ? 'neg' : 'pos'}">${fM(v, true)}</span>`, `${fPct(R.Spct, 2, true)} do PIB`);
    k('kpiDiv', R.dividaPct, v => fPct(v, 1) + '<small> PIB</small>', d(R.dividaPct - ref.dividaPct, true, x => fPP(x, 2)).replace('= proposta', '= proposta'));
    clearTimeout(tVivo);
    tVivo = setTimeout(() => { $('kpiVivo').textContent = `Saldo ${fM(R.S, true)}, ${fPct(R.Spct, 2, true)} do PIB. Dívida ${fPct(R.dividaPct, 1)} do PIB.`; }, 800);
  }

  /* =========================================================
   * 4. Etapa 1 — Compreender o orçamento
   * ========================================================= */
  function comp(lista, id) { return lista.filter(c => c.id === id)[0]; }
  function resolverRef(caminho) {
    if (caminho === 'saldo') return { v: REF.saldo.v, u: 'M€', sinal: true };
    if (caminho === 'saldoPct') return { v: REF.saldoPct.v, u: '% PIB', sinal: true };
    const p = caminho.split('.');
    if ((p[0] === 'receita' || p[0] === 'despesa') && p[1] !== 'total') return comp(REF[p[0]].componentes, p[1]);
    let o = REF;
    p.forEach(k => { o = o ? o[k] : undefined; });
    return o;
  }
  function formatarRef(o) {
    if (!o) return '—';
    if (o.u === 'M€') return fM(o.v, !!o.sinal);
    if (String(o.u).indexOf('%') === 0) return fPct(o.v, 1, !!o.sinal);
    return o.v + ' ' + o.u;
  }

  function renderE1Estatico() {
    const rt = REF.receita.total, dt = REF.despesa.total;
    $('e1Numeros').innerHTML = [
      { rot: 'Receitas totais 2027', val: fM(rt.v), o: rt },
      { rot: 'Despesas totais 2027', val: fM(dt.v), o: dt },
      { rot: 'Saldo orçamental', val: fM(REF.saldo.v, true) + ' · ' + fPct(REF.saldoPct.v, 1, true) + ' PIB', o: REF.saldoPct },
      { rot: 'Dívida pública (fim de 2027)', val: fPct(REF.divida.pct2027.v, 1) + ' PIB', o: REF.divida.pct2027 }
    ].map(c => `<div class="numero"><span class="rot">${esc(c.rot)}</span><span class="val">${c.val}</span>${prov(c.o)}</div>`).join('');

    /* Fluxo: de onde vem e para onde vai, à mesma escala */
    const max = Math.max(rt.v, dt.v);
    function barra(lista, total, classe) {
      return `<div class="fluxo-barra ${classe}" style="width:${(total / max * 100).toFixed(2)}%">` +
        lista.map(c => `<span style="flex:${c.v} 1 0" title="${esc(c.nome)}: ${fM(c.v)}">${c.v / total > 0.12 ? esc(c.curto || c.nome) : ''}</span>`).join('') + '</div>';
    }
    function legenda(lista) { return '<div class="fluxo-legenda">' + lista.map(c => `<div><span>${esc(c.nome)}</span><span class="num">${fM(c.v)}</span></div>`).join('') + '</div>'; }
    $('e1Fluxo').innerHTML = `
      <div class="fluxo-linha"><div class="fluxo-cab"><span>De onde vem o dinheiro</span><span class="num">${fM(rt.v)}</span></div>${barra(REF.receita.componentes, rt.v, 'rec')}${legenda(REF.receita.componentes)}</div>
      <div class="fluxo-linha"><div class="fluxo-cab"><span>Para onde vai</span><span class="num">${fM(dt.v)}</span></div>${barra(REF.despesa.componentes, dt.v, 'desp')}${legenda(REF.despesa.componentes)}</div>
      <figcaption id="e1FluxoLeg">Administrações Públicas, 2027, sem PRR. As duas barras estão à mesma escala; a diferença entre elas é o saldo (${fM(REF.saldo.v, true)}). Quadro 3.1 do Relatório do OE 2027. ${prov({ nat: 'oficial', val: 'verificado', fonte: ['F_REL'] })}</figcaption>`;

    $('e1Conceitos').innerHTML = CONT.conceitos.map(c => {
      const ex = esc(c.exemplo).replace(/\{([\w.]+)\}/g, (_, k) => '<b class="num">' + formatarRef(resolverRef(k)) + '</b>');
      return `<article class="conceito"><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p><p class="ex"><span class="mut">No OE 2027:</span> ${ex}</p></article>`;
    }).join('');

    const ex = REF.execucao, cfp = REF.cfp;
    $('e1Oticas').innerHTML = `
      <h3>Previsão, orçamento aprovado e execução</h3>
      <p><strong>Os números de 2027 são previsões de uma proposta.</strong> ${esc(REF.estado)} ${prov({ fonte: REF.estadoFonte })}</p>
      <p><strong>Execução</strong> é o que realmente aconteceu. De janeiro a julho de 2026, as Administrações Públicas tiveram um saldo de <b class="num">${fM(ex.saldo.v, true, 1)}</b>, com a receita a crescer ${fPct(ex.receitaVar.v)} e a despesa ${fPct(ex.despesaVar.v)}. ${prov(ex.saldo)}</p>
      <p><strong>Óticas contabilísticas.</strong> A execução mensal está em <em>contabilidade pública</em> (entradas e saídas de caixa). O saldo usado nas regras europeias está em <em>contas nacionais</em> (regista quando a obrigação nasce). Os dois não se comparam diretamente. Este simulador usa os totais em contas nacionais. ${esc(REF.oticaNota)}</p>
      <p><strong>Uma segunda opinião.</strong> O Conselho das Finanças Públicas, entidade independente, projeta um saldo de <b class="num">${fPct(cfp.saldo2027.v, 1, true)}</b> do PIB em 2027 (o Governo prevê ${fPct(REF.saldoPct.v, 1, true)}). ${prov(cfp.saldo2027)}</p>`;
  }

  /* Gráficos da etapa 1: ilustram os conceitos com os números da proposta (sem perguntas) */
  function renderE1Graficos() {
    const comps = REF.despesa.componentes, compsR = REF.receita.componentes;
    const h = REF.historico, dec = REF.divida.decomposicao2027, J = REF.juros;
    const fbcf = comp(comps, 'fbcf');
    const pib26 = h.pib2026, pib27 = REF.pib.v;
    const nominal = (pib27 / pib26 - 1) * 100;
    const precos = ((1 + nominal / 100) / (1 + REF.macro.pibReal.v / 100) - 1) * 100;
    const j100 = J.sensibilidade.filter(x => x.pb === 100)[0];
    const cartao = (titulo, ilustra, corpo, nota) => `<figure class="cartao graf">
      <figcaption><h3>${titulo}</h3><span class="graf-ilustra">Ilustra: ${ilustra}</span></figcaption>
      ${corpo}<p class="peq mut graf-nota">${nota}</p></figure>`;
    $('e1Graficos').innerHTML = [
      cartao('Em cada 100 € que o Estado gasta', 'despesa corrente, prestações sociais, investimento, juros',
        G.waffle(comps, F, { rotulo: 'Composição da despesa em 100 quadrados', manter: ['prestDinheiro', 'pessoal', 'ci', 'fbcf', 'juros'] }),
        `Cada quadrado vale 1 € em cada 100 € de despesa (≈ ${fM(REF.despesa.total.v / 100)}). Partes calculadas a partir do Quadro 3.1 do Relatório. ${prov({ nat: 'calculado', val: 'verificado', fonte: ['F_REL'] })}`),
      cartao('Em cada 100 € que o Estado recebe', 'receitas, impostos diretos e indiretos, contribuições sociais',
        G.waffle(compsR, F, { rotulo: 'Composição da receita em 100 quadrados', manter: ['indiretos', 'contrib', 'diretos', 'vendas'] }),
        `Cada quadrado vale 1 € em cada 100 € de receita (≈ ${fM(REF.receita.total.v / 100)}). Quadro 3.1 do Relatório. ${prov({ nat: 'calculado', val: 'verificado', fonte: ['F_REL'] })}`),
      cartao('O saldo é de um ano; a dívida acumula', 'saldo orçamental, défice e excedente, dívida pública',
        G.colunasPar(h.saldoPct, h.dividaPct, F),
        `Mesma unidade (% do PIB), escalas diferentes: o saldo de um ano é pequeno face à dívida acumulada ao longo de décadas. 2024–2025 observados, 2026 estimativa, 2027 proposta. Quadros 3.1 e 3.6. ${prov(h)}`),
      cartao('Porque desce a dívida em 2027', 'dívida pública, juros, crescimento económico',
        G.cascata([
          { rotulo: 'Fim de 2026', v: REF.divida.pct2026.v, total: true },
          { rotulo: 'Saldo primário', v: dec.saldoPrimario },
          { rotulo: 'Juros', v: dec.juros },
          { rotulo: 'PIB maior', v: dec.pib },
          { rotulo: 'Outros ajustes', v: dec.ajustamento },
          { rotulo: 'Fim de 2027', v: REF.divida.pct2027.v, total: true }
        ], F, { min: 80, rotulo: 'Variação do rácio da dívida de 2026 para 2027' }),
        `Contributos em pontos percentuais do PIB (Quadro 3.6). O excedente primário e o PIB maior (que "dilui" a dívida) fazem-na descer; os juros fazem-na subir; "outros ajustes" é o ajustamento défice-dívida (diferenças entre o défice e a variação da dívida, por exemplo operações com ativos financeiros). Os contributos somam ${fPP(dec.saldoPrimario + dec.juros + dec.pib + dec.ajustamento, 1)}; a diferença para ${fPP(REF.divida.pct2027.v - REF.divida.pct2026.v, 1)} vem de arredondamentos. O eixo começa em 80%. ${prov(dec)}`),
      cartao('Quanto custam os juros', 'juros da dívida, investimento público',
        G.barrasH([
          { rotulo: 'Juros 2026', v: J.v2026.v, classe: 'bj-26' },
          { rotulo: 'Juros 2027', v: J.v2027.v, classe: 'bj-27' },
          { rotulo: 'Juros 2027 se as taxas subirem 1 p.p.', v: J.v2027.v + j100.v, classe: 'bj-sens', nota: '+' + fM(j100.v) },
          { rotulo: 'Investimento público 2027', v: fbcf.v, classe: 'bj-inv' }
        ], F, { rotulo: 'Juros comparados com o investimento público' }),
        `Juros e investimento: Quadro 3.1 (oficial). Subida de 1 p.p. (100 pb) nas taxas: tabela de sensibilidade do Relatório, Quadro 6.7 (estimado). ${prov(J.v2027)}`),
      cartao('Crescimento real e efeito dos preços', 'crescimento económico, inflação',
        G.pilha([
          { rotulo: 'Crescimento real', v: REF.macro.pibReal.v, classe: 'pl-a' },
          { rotulo: 'Efeito dos preços', v: precos, classe: 'pl-b' }
        ], F, { total: nominal, marca: { v: REF.macro.inflacao.v, rotulo: 'Inflação (IHPC) ' + fPct(REF.macro.inflacao.v, 1) }, rotulo: 'Crescimento nominal do PIB em 2027' }),
        `O PIB em euros cresce ${fPct(nominal, 1)} (${fM(pib26)} → ${fM(pib27)}, calculado). ${fPct(REF.macro.pibReal.v, 1)} é crescimento real (oficial); o resto é o efeito dos preços (deflator do PIB, calculado), próximo da inflação prevista. É este crescimento em euros que reduz o rácio da dívida. ${prov(REF.macro.pibReal)}`)
    ].join('');
  }
  RENDER[1] = function () { renderE1Graficos(); atualizarE2(); };

  /* =========================================================
   * 5. Etapa 2 — As escolhas têm consequências
   * ========================================================= */
  const D2 = CONT.desafio;
  function renderE2Estatico() {
    $('e2Desafio').innerHTML = `
      <div class="cartao"><span class="mut">Medida proposta</span><span class="metric">+${agrupar(D2.custo, 0)}${NB}M€</span><p>Reforçar o financiamento anual do Serviço Nacional de Saúde.</p></div>
      <div class="cartao"><span class="mut">Custo ilustrativo ${etqNat('ilustrativo')}</span><span class="metric">1 mil M€</span><p>Um custo adicional por ano, assumindo que a medida é permanente. ${esc(D2.aviso)}</p></div>
      <div class="cartao"><span class="mut">A tua decisão</span><span class="metric">Como pagar?</span><p>Escolhe uma forma de financiar a medida, ou aceita um défice maior.</p></div>`;
    $('e2Presets').insertAdjacentHTML('beforeend', Object.keys(D2.presets).map(k => {
      const p = D2.presets[k];
      return `<label class="opcao"><input type="radio" name="e2preset" value="${k}"><span><strong>${esc(p.nome)}</strong><small>${esc(p.descricao)}</small></span></label>`;
    }).join(''));
    const fontes = [['poupanca', 'Poupanças noutras despesas', 'rp-poupanca'], ['receita', 'Receitas adicionais', 'rp-receita'], ['divida', 'Dívida adicional', 'rp-divida']];
    $('e2Sliders').innerHTML = fontes.map(([k, t]) => `
      <div class="controlo-linha">
        <div class="controlo-cab"><label for="e2_${k}">${t}</label><output id="e2_${k}_o" for="e2_${k}"></output></div>
        <input type="range" id="e2_${k}" min="0" max="${D2.custo}" step="50">
      </div>`).join('') + `<div class="legenda-mini">${fontes.map(f => `<span><i class="${f[2]}"></i>${f[1]}</span>`).join('')}<span><i class="rp-falta" style="border:1px solid var(--line)"></i>Por decidir</span></div>`;
    fontes.forEach(([k]) => {
      $('e2_' + k).addEventListener('input', ev => {
        const rep = Motor.repartirDesafio(D2.custo, E.e2, k, Number(ev.target.value));
        Object.assign(E.e2, rep);
        E.e2.preset = presetCorrespondente();
        atualizarE2(); guardar();
      });
    });
    $('e2Presets').addEventListener('change', ev => {
      if (ev.target.name !== 'e2preset') return;
      const p = D2.presets[ev.target.value];
      Object.assign(E.e2, { preset: ev.target.value, poupanca: p.poupanca, receita: p.receita, divida: p.divida });
      atualizarE2(); guardar();
    });
    $('e2Outra').addEventListener('click', () => {
      Object.assign(E.e2, { preset: 'cut', poupanca: 1000, receita: 0, divida: 0 });
      atualizarE2(); guardar();
      const alvo = $('e2Presets'); alvo.scrollIntoView({ block: 'start' }); const r = alvo.querySelector('input'); if (r) r.focus();
    });
    $('e2Levar').addEventListener('click', () => {
      E.valores.sns = 1000;
      recalcular(); guardarJa();
      irPara(2, { foco: true });
      avisar('Aplicámos +1 000 M€ ao SNS no teu orçamento. Decide agora como o financiar com as outras medidas.');
      const c = document.querySelector('[data-medida="sns"]'); if (c) c.scrollIntoView({ block: 'center' });
    });
  }
  function presetCorrespondente() {
    const k = Object.keys(D2.presets).filter(k => { const p = D2.presets[k]; return p.poupanca === E.e2.poupanca && p.receita === E.e2.receita && p.divida === E.e2.divida; })[0];
    return k || 'custom';
  }
  function atualizarE2() {
    const r = Motor.resultadoDesafio(D2.custo, E.e2);
    document.querySelectorAll('input[name="e2preset"]').forEach(i => { i.checked = i.value === E.e2.preset; });
    ['poupanca', 'receita', 'divida'].forEach(k => { $('e2_' + k).value = E.e2[k]; $('e2_' + k + '_o').textContent = fM(E.e2[k]); $('e2_' + k).setAttribute('aria-valuetext', fM(E.e2[k])); });
    const pc = v => (v / D2.custo * 100).toFixed(2) + '%';
    $('e2Barra').innerHTML = `<span class="rp-poupanca" style="width:${pc(r.poupanca)}"></span><span class="rp-receita" style="width:${pc(r.receita)}"></span><span class="rp-divida" style="width:${pc(r.divida)}"></span><span class="rp-falta" style="width:${pc(r.porDecidir)}"></span>`;
    $('e2Barra').setAttribute('aria-label', `Repartição dos ${D2.custo} M€: poupanças ${r.poupanca}, receitas ${r.receita}, dívida ${r.divida}, por decidir ${r.porDecidir}.`);
    $('e2Resultado').innerHTML = `
      <div class="cartao"><span class="mut">Montante financiado</span><span class="metric">${fM(r.financiado)}</span><p class="peq">de ${fM(D2.custo)}: ${fM(r.cobertoSemDivida)} sem dívida e ${fM(r.divida)} com dívida.</p></div>
      <div class="cartao"><span class="mut">Por financiar</span><span class="metric ${r.porDecidir ? 'warn' : ''}">${fM(r.porDecidir)}</span><p class="peq">${r.porDecidir ? 'Se não decidires, a despesa é paga na mesma: com mais défice.' : 'Toda a despesa tem fonte de financiamento.'}</p></div>
      <div class="cartao"><span class="mut">Impacto no saldo anual</span><span class="metric ${cls(r.impactoSaldo)}">${fM(r.impactoSaldo, true)}</span><p class="peq">${r.impactoSaldo === 0 ? 'Efeito direto neutro neste exemplo.' : 'O saldo piora no cálculo direto.'}</p></div>
      <div class="cartao"><span class="mut">Dívida: efeito potencial</span><span class="metric ${r.necessidadeFinanciamento ? 'neg' : ''}">${r.necessidadeFinanciamento ? '+' + fM(r.necessidadeFinanciamento) : 'Sem aumento direto'}</span><p class="peq">Se houver financiamento por dívida, as necessidades de financiamento aumentam.</p></div>`;
    const blocos = ['poupanca', 'receita', 'divida'].filter(k => r[k] > 0).map(k => {
      const f = D2.fontes[k];
      return `<div class="cartao"><h3>${esc(f.nome)} · <span class="num">${fM(r[k])}</span></h3><dl>
        <dt>Vantagens</dt><dd>${esc(f.vantagens)}</dd><dt>Desvantagens</dt><dd>${esc(f.desvantagens)}</dd>
        <dt>Beneficiários potenciais</dt><dd>${esc(f.beneficiarios)}</dd><dt>Riscos e incertezas</dt><dd>${esc(f.riscos)}</dd></dl></div>`;
    });
    if (r.porDecidir > 0) blocos.push(`<div class="cartao"><h3>Por decidir · <span class="num">${fM(r.porDecidir)}</span></h3><p class="peq">Este montante não tem fonte escolhida. Na prática, é coberto com dívida e conta como défice.</p></div>`);
    $('e2Fontes').innerHTML = blocos.join('');
    const k = E.e2.preset === 'custom' ? 'mix' : E.e2.preset;
    $('e2Licao').innerHTML = `<strong>O que significa a tua escolha?</strong> ${esc(D2.licoes[k])}`;
    renderE2Caminhos();
  }
  /* Quatro caminhos: os três puros e a combinação do utilizador, à mesma escala */
  function renderE2Caminhos() {
    const subtitulo = r => ['SNS +' + agrupar(D2.custo, 0)]
      .concat(r.poupanca ? ['outras despesas −' + agrupar(r.poupanca, 0)] : [])
      .concat(r.receita ? ['receita +' + agrupar(r.receita, 0)] : [])
      .concat(r.divida ? ['dívida +' + agrupar(r.divida, 0)] : [])
      .concat(r.porDecidir ? ['por decidir ' + agrupar(r.porDecidir, 0)] : []).join(' · ') + ' (M€)';
    const lista = ['cut', 'tax', 'debt'].map(k => ({ k, nome: D2.presets[k].nome, rep: D2.presets[k] }));
    lista.push({ k: 'tu', nome: 'A tua combinação', rep: E.e2 });
    $('e2Caminhos').innerHTML = lista.map(c => {
      const r = Motor.resultadoDesafio(D2.custo, c.rep);
      const linhas = [
        { rotulo: 'Receita', v: r.receita },
        { rotulo: 'Despesa', v: D2.custo - r.poupanca, inverter: true },
        { rotulo: 'Saldo', v: r.impactoSaldo },
        { rotulo: 'Dívida', v: r.necessidadeFinanciamento, inverter: true }
      ];
      return `<div class="cartao caminho${c.k === 'tu' ? ' caminho-tu' : ''}${c.k === E.e2.preset ? ' caminho-atual' : ''}">
        <h3>${esc(c.nome)}</h3><p class="peq mut caminho-sub">${esc(subtitulo(r))}</p>${G.divergentes(linhas, F, { max: D2.custo })}</div>`;
    }).join('') + `<p class="peq mut caminhos-nota">Efeito direto num ano, em M€, com o custo ilustrativo de 1 000 M€. Verde melhora as contas; vermelho piora-as. Pagar com poupanças ou com receita deixa o saldo igual; pagar com dívida piora o saldo e aumenta a dívida no mesmo montante. ${etqNat('ilustrativo')}</p>`;
  }

  /* =========================================================
   * 6. Etapa 3 — Constrói o teu orçamento
   * ========================================================= */
  const TIPO_TXT = { receita: 'receita', despesa: 'despesa', poupanca: 'poupança', financiamento: 'financiamento' };
  const DUR_TXT = { permanente: 'permanente', temporaria: 'temporária', pontual: 'pontual' };
  const INC_TXT = { baixa: 'baixa', media: 'média', alta: 'alta' };

  function htmlControlo(m) {
    const c = m.controlo;
    if (c.tipo === 'interruptor') {
      return `<label class="interruptor" for="m_${m.id}"><input type="checkbox" id="m_${m.id}" data-mid="${m.id}"><span>Aplicar esta medida <span class="mut num">(${fM(m.efeito.montante, true)} ${m.tipo === 'receita' ? 'de receita' : m.tipo === 'financiamento' ? 'de encaixe' : 'de despesa'})</span></span></label>`;
    }
    return `<div class="ctrl"><input type="range" id="m_${m.id}" data-mid="${m.id}" min="${c.min}" max="${c.max}" step="${c.passo}" aria-label="${esc(m.nome)}"><output id="o_${m.id}" for="m_${m.id}"></output></div>
      <div class="ctrl-ext"><span>${fValor(m, c.min)}</span><span>proposta: ${fValor(m, c.base)}</span><span>${fValor(m, c.max)}</span></div>`;
  }
  function htmlFicha(m) {
    const fontes = (m.fonte || []).map(linkFonte).filter(Boolean).join(' · ') || 'sem fonte (valor do simulador)';
    const bj = m.bussola ? esc(m.bussola.justificacao || '') : '';
    let unidadeEf;
    if (m.controlo.tipo === 'interruptor') unidadeEf = fM(m.efeito.montante, true) + ' por ano';
    else unidadeEf = fM(m.efeito.porUnidade, true, casasDe(m.efeito.porUnidade)) + ' por ' + (m.controlo.unidade === '% de redução' ? 'ponto percentual de redução' : m.controlo.unidade === 'M€' ? 'M€' : m.controlo.unidade === 'cêntimos/litro' ? 'cêntimo por litro' : m.controlo.unidade === '%' ? 'ponto percentual' : m.controlo.unidade);
    return `<details class="ficha"><summary>Ficha da medida</summary><dl>
      <dt>Montante</dt><dd>${unidadeEf} · 2027, ano completo · ${etqNat(m.natureza)} ${etqVal(m.validacao)}</dd>
      <dt>Método</dt><dd>${esc(m.metodo)}</dd>
      <dt>Fonte</dt><dd>${fontes}</dd>
      <dt>Duração</dt><dd>${esc(DUR_TXT[m.duracao])}${m.duracao === 'permanente' ? ': o efeito repete-se nos anos seguintes' : m.duracao === 'pontual' ? ': não se repete' : ': pode não se manter'}</dd>
      <dt>Incerteza</dt><dd>${esc(INC_TXT[m.incerteza])}</dd>
      <dt>Beneficiários</dt><dd>${esc(m.beneficiarios)}</dd>
      <dt>Potencialmente prejudicados</dt><dd>${esc(m.prejudicados)}</dd>
      <dt>Efeitos indiretos</dt><dd>${esc(m.indiretos)} <span class="mut">(não entram no cálculo)</span></dd>
      <dt>Pressupostos</dt><dd>${esc(m.pressupostos)}</dd>
      <dt>Na bússola</dt><dd>${bj}</dd>
    </dl></details>`;
  }
  function htmlMedida(m) {
    return `<article class="medida" data-medida="${m.id}" id="med_${m.id}">
      <div class="medida-cab">
        <div><h4>${esc(m.nome)}</h4>
          <div class="medida-etq"><span class="etq-tipo tipo-${m.tipo}">${TIPO_TXT[m.tipo]}</span>${etqNat(m.natureza)}${etqVal(m.validacao)}<span class="etq-val" style="color:var(--muted)">${esc(DUR_TXT[m.duracao])}</span></div>
        </div>
        <div class="medida-ef" id="ef_${m.id}"></div>
      </div>
      <p class="desc">${esc(m.descricao)}</p>
      ${m.naReferencia ? `<p class="naref"><b>Já incluído na proposta:</b> ${esc(m.naReferencia)}</p>` : ''}
      ${htmlControlo(m)}
      <div id="av_${m.id}"></div>
      ${htmlFicha(m)}
    </article>`;
  }
  function htmlInfoCategoria(id) {
    if (id === 'divida') {
      const j = REF.juros, f = REF.financiamento;
      return `<div class="info-ref"><b>Juros:</b> <span class="num">${fM(j.v2027.v)}</span> em 2027 (${fPct(j.pct2027.v)} do PIB, mais 23,2% do que em 2026). Não se decidem no orçamento: dependem da dívida e das taxas de mercado. Nos pressupostos podes simular uma subida das taxas com a sensibilidade oficial. ${esc(j.cfp.texto)} ${prov(j.v2027)}<br>
        <b>Financiamento do Estado:</b> necessidades líquidas de <span class="num">${fM(f.necessidadesLiquidas.v)}</span> e brutas de <span class="num">${fM(f.necessidadesBrutas.v)}</span>, cobertas com emissões de dívida de ${fM(f.emissoes.v)}. ${prov(f.necessidadesLiquidas)}<br>
        As medidas do tipo <span class="etq-tipo tipo-financiamento">financiamento</span> reduzem a dívida sem mexer no saldo: não são receita.</div>`;
    }
    if (id === 'funcionamento') return `<div class="info-ref">Despesas com pessoal: <span class="num">${fM(comp(REF.despesa.componentes, 'pessoal').v)}</span>; consumo intermédio: <span class="num">${fM(comp(REF.despesa.componentes, 'ci').v)}</span>. ${prov({ nat: 'oficial', val: 'verificado', fonte: ['F_REL'] })}</div>`;
    return '';
  }

  function construirE3() {
    /* Filtros */
    $('e3Filtros').innerHTML = `<button type="button" data-filtro="todas">Todas</button>` +
      MED.categorias.map(c => `<button type="button" data-filtro="${c.id}">${esc(c.nome)}<span class="cont" id="fc_${c.id}"></span></button>`).join('') +
      `<button type="button" data-filtro="ativas">Só as ativas<span class="cont" id="fc_ativas"></span></button>`;
    $('e3Filtros').addEventListener('click', ev => {
      const b = ev.target.closest('[data-filtro]'); if (!b) return;
      E.filtro = b.dataset.filtro; aplicarFiltro(); guardar();
    });
    $('e3LimparFiltros').addEventListener('click', () => {
      E.filtro = 'todas'; aplicarFiltro();
      const t = $('e3Catalogo'); if (t && t.getBoundingClientRect().top < 0) $('e3FiltrosCaixa').scrollIntoView({ block: 'nearest' });
    });
    /* Catálogo */
    $('e3Catalogo').innerHTML = MED.categorias.map(c => {
      const ms = CAT.filter(m => m.categoria === c.id);
      return `<section class="categoria" data-cat="${c.id}" aria-labelledby="cat_${c.id}">
        <div class="categoria-cab"><h3 id="cat_${c.id}">${esc(c.nome)}</h3><span class="num" id="cs_${c.id}"></span></div>
        ${htmlInfoCategoria(c.id)}
        ${ms.map(htmlMedida).join('')}
      </section>`;
    }).join('');
    $('e3Catalogo').addEventListener('input', aoMudarMedida);
    $('e3Catalogo').addEventListener('change', aoMudarMedida);
    /* Exemplos */
    $('e3Exemplo').insertAdjacentHTML('beforeend', CONT.cenarios.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join(''));
    $('e3Exemplo').addEventListener('change', ev => {
      const c = CONT.cenarios.filter(x => x.id === ev.target.value)[0];
      ev.target.value = '';
      if (!c) return;
      E.valores = limparValores(c.valores);
      sincronizarControlos(); atualizarE3(); guardar();
      avisar(`Carregado: ${c.nome}. ${c.descricao} Valores ilustrativos; podes ajustar.`);
    });
    $('e3Repor').addEventListener('click', () => {
      E.valores = {}; E.pressupostos = pressupostosIniciais();
      sincronizarControlos(); sincronizarPressupostos(); atualizarE3(); guardar();
      avisar('Repusemos a proposta do Governo: nenhuma medida ativa e pressupostos oficiais.');
    });
    $('e3Guardar').addEventListener('click', () => guardarCenario());
    /* Pressupostos */
    $('pPartida').innerHTML = Object.keys(Motor.PARTIDAS).map(k => `<option value="${k}">${esc(Motor.PARTIDAS[k].nome)}</option>`).join('');
    $('pRisco').innerHTML = REF.sensibilidade.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('');
    $('pPibNota').innerHTML = `Valor oficial: ${fM(REF.pib.v)} (Quadro 3.1). Mudá-lo altera os rácios, não os montantes.`;
    $('pJuros').addEventListener('change', ev => { E.pressupostos.jurosPb = Number(ev.target.value); atualizarE3(); guardar(); });
    $('pPib').addEventListener('change', ev => {
      const v = Number(ev.target.value);
      if (!isFinite(v) || v < 250000 || v > 450000) { avisar('O PIB tem de estar entre 250 000 e 450 000 M€. Mantivemos o valor anterior.'); ev.target.value = E.pressupostos.pib; return; }
      E.pressupostos.pib = v; atualizarE3(); guardar();
    });
    $('pPartida').addEventListener('change', ev => { E.pressupostos.partida = ev.target.value; atualizarE3(); guardar(); });
    $('pRisco').addEventListener('change', ev => { E.pressupostos.risco = ev.target.value; atualizarE3(); guardar(); });
    $('pPrudencia').addEventListener('change', ev => { E.pressupostos.prudencia = ev.target.checked; atualizarE3(); guardar(); });
  }

  function aoMudarMedida(ev) {
    const el = ev.target;
    const id = el.dataset && el.dataset.mid;
    if (!id) return;
    const m = POR_ID[id];
    const v = m.controlo.tipo === 'interruptor' ? (el.checked ? 1 : 0) : Motor.limitar(m, Number(el.value));
    if (v === Motor.valorBase(m)) delete E.valores[id]; else E.valores[id] = v;
    /* Incompatibilidades: impedir que duas medidas com a mesma base fiquem ativas, com aviso */
    if (v !== Motor.valorBase(m)) {
      (m.incompativel || []).forEach(o => {
        if (E.valores[o] !== undefined) {
          delete E.valores[o];
          sincronizarControlo(POR_ID[o]);
          avisar(`Desativámos "${POR_ID[o].nome}": não pode coexistir com "${m.nome}", porque as duas mexem no IVA do mesmo cabaz e o custo seria contado duas vezes.`);
        }
      });
    }
    atualizarE3(); guardar();
  }
  function sincronizarControlo(m) {
    const el = $('m_' + m.id); if (!el) return;
    const v = valorAtual(m);
    if (m.controlo.tipo === 'interruptor') el.checked = !!v; else el.value = v;
  }
  function sincronizarControlos() { CAT.forEach(sincronizarControlo); }
  function sincronizarPressupostos() {
    $('pPib').value = E.pressupostos.pib; $('pPartida').value = E.pressupostos.partida;
    $('pRisco').value = E.pressupostos.risco; $('pPrudencia').checked = !!E.pressupostos.prudencia;
    $('pJuros').value = String(E.pressupostos.jurosPb || 0);
  }
  function aplicarFiltro() {
    const f = E.filtro || 'todas';
    document.querySelectorAll('#e3Filtros [data-filtro]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === f ? 'true' : 'false'));
    const nomeF = f === 'todas' ? 'todas as categorias' : f === 'ativas' ? 'só as medidas ativas' : ((MED.categorias.filter(c => c.id === f)[0] || {}).nome || f);
    $('e3FiltrosEstado').textContent = nomeF;
    $('e3FiltrosCaixa').classList.toggle('com-filtro', f !== 'todas');
    $('e3LimparFiltros').disabled = f === 'todas';
    document.querySelectorAll('#e3Catalogo .categoria').forEach(s => {
      const cat = s.dataset.cat;
      let mostrarCat = f === 'todas' || f === cat || f === 'ativas';
      let algum = false;
      s.querySelectorAll('.medida').forEach(a => {
        const ativa = E.valores[a.dataset.medida] !== undefined;
        const ver = f !== 'ativas' || ativa;
        a.hidden = !ver; if (ver) algum = true;
      });
      if (f === 'ativas' && !algum) mostrarCat = false;
      s.hidden = !mostrarCat;
      const info = s.querySelector('.info-ref'); if (info) info.hidden = f === 'ativas';
    });
  }

  function atualizarE3() {
    recalcular();
    const linhas = {}; R.linhas.forEach(l => { linhas[l.id] = l; });
    const somaCat = {}, nCat = {};
    CAT.forEach(m => {
      const l = linhas[m.id];
      const art = document.querySelector(`[data-medida="${m.id}"]`);
      if (!art) return;
      const v = valorAtual(m);
      const o = $('o_' + m.id);
      if (o) { o.textContent = fValor(m, v); $('m_' + m.id).setAttribute('aria-valuetext', fValor(m, v)); }
      art.classList.toggle('ativa', !!l && !l.ignorada);
      art.classList.toggle('ignorada', !!l && l.ignorada);
      const ef = $('ef_' + m.id);
      if (!l) ef.innerHTML = '<span class="mut">sem alteração</span><small>face à proposta</small>';
      else if (l.ignorada) ef.innerHTML = '<span class="warn">não contada</span><small>incompatível</small>';
      else if (m.tipo === 'financiamento') ef.innerHTML = `<span class="pos">dívida ${fM(-l.dF, true)}</span><small>saldo inalterado</small>`;
      else ef.innerHTML = `<span class="${cls(l.dS)}">${fM(l.dS, true)}</span><small>no saldo${l.fator !== 1 ? ' (com prudência)' : ''}</small>`;
      if (l && !l.ignorada) {
        somaCat[m.categoria] = (somaCat[m.categoria] || 0) + l.dS;
        nCat[m.categoria] = (nCat[m.categoria] || 0) + 1;
      }
      /* Avisos de interação nesta medida */
      /* incompatibilidade: mostrar na medida que não foi contada; interação: mostrar nas duas */
      const av = R.avisos.filter(a => a.ids.indexOf(m.id) >= 0 && (a.tipo !== 'incompativel' || a.ids[1] === m.id));
      $('av_' + m.id).innerHTML = av.map(a => `<p class="aviso-med">⚠ ${esc(a.texto)}</p>`).join('');
    });
    MED.categorias.forEach(c => {
      const n = nCat[c.id] || 0;
      $('fc_' + c.id).textContent = n ? ' ' + n : '';
      $('cs_' + c.id).innerHTML = n ? `<span class="${cls(somaCat[c.id])}">${fM(somaCat[c.id], true)}</span> no saldo` : '<span class="mut">como na proposta</span>';
    });
    $('fc_ativas').textContent = R.nAtivas ? ' ' + R.nAtivas : '';
    aplicarFiltro();
    const P = E.pressupostos;
    $('e3PressResumo').textContent = `· PIB ${agrupar(P.pib, 0)} M€ · ${P.partida === 'oficial' ? 'partida oficial' : 'partida ilustrativa'} · ${P.risco === 'nenhum' ? 'sem choque' : 'com choque de risco'}${P.jurosPb ? ' · juros +' + P.jurosPb + ' pb' : ''}${P.prudencia ? ' · com prudência' : ''}`;
    const risco = REF.sensibilidade.filter(s => s.id === P.risco)[0];
    $('pRiscoNota').innerHTML = (P.risco === 'nenhum' ? 'Escolhe um choque para ver o efeito estimado pelo Ministério das Finanças. ' : `Efeito: saldo ${fPP(risco.saldoPP)}, dívida ${fPP(risco.dividaPP)}${risco.pibPP ? ', crescimento ' + fPP(risco.pibPP) : ''}. ${risco.nota ? esc(risco.nota) + ' ' : ''}`) + prov(REF.sensibilidadeMeta);
    renderPainel();
    atualizarFaixa();
  }

  function renderPainel() {
    const r = R, ref = r.referencia;
    const linha = (rot, val, delta, extra) => `<div class="${extra || ''}"><dt>${rot}</dt><dd>${val}</dd>${delta ? `<span class="delta">${delta}</span>` : ''}</div>`;
    let h = '';
    h += linha('Receitas totais', fM(r.R), r.dR ? `<span class="${cls(r.dR)}">${fM(r.dR, true)}</span> face à proposta` : 'igual à proposta');
    h += linha('Despesas totais', fM(r.D), r.dD ? `<span class="${cls(r.dD, true)}">${fM(r.dD, true)}</span> face à proposta` : 'igual à proposta');
    if (r.ajustePartida) h += linha('Ajustamento do ponto de partida ' + etqNat('ilustrativo'), fM(r.ajustePartida, true), esc(r.partidaNome), 'ajuste');
    if (r.dSrisco) h += linha('Choque de risco (Ministério das Finanças)', fM(r.dSrisco, true), esc(r.risco.nome), 'ajuste');
    if (r.dJuros) h += linha('Juros: subida de ' + r.pressupostos.jurosPb + ' pb (incluída na despesa)', fM(-r.dJuros, true), 'sensibilidade oficial, Quadro 6.7', 'ajuste');
    const rotSaldo = r.S > 0.5 ? 'Excedente' : r.S < -0.5 ? 'Défice' : 'Equilíbrio';
    h += linha('Saldo orçamental · ' + rotSaldo, `<span class="${r.S < 0 ? 'neg' : 'pos'}">${fM(r.S, true)}</span>`, `${fPct(r.Spct, 2, true)} do PIB · ${r.dS ? `<span class="${cls(r.dS)}">${fM(r.dS, true)}</span> face à proposta` : 'igual à proposta'}`, 'total');
    h += linha('Dívida pública (fim de 2027)', fPct(r.dividaPct, 1) + ' PIB', `${fM(r.dividaM)} · ${Math.abs(r.dividaPct - ref.dividaPct) < 0.005 ? 'igual à proposta' : `<span class="${cls(r.dividaPct - ref.dividaPct, true)}">${fPP(r.dividaPct - ref.dividaPct, 2)}</span> face à proposta`}`);
    h += linha('Financiamento adicional por dívida', `<span class="${cls(r.necessidadeAdicional, true)}">${fM(r.necessidadeAdicional, true)}</span>`, `necessidades líquidas ${fM(r.emissao)} (proposta: ${fM(ref.emissao)})`);
    if (r.dF) h += linha('Encaixes sem dívida', fM(r.dF, true), 'privatizações ou depósitos: reduzem a dívida, não melhoram o saldo');
    if (r.despesaLiquida) {
      const dl = r.despesaLiquida;
      h += linha('Regra europeia da despesa líquida', `<span class="${dl.excede ? 'neg' : 'pos'}">${fPct(dl.desvio, 2)} PIB</span>`, `desvio acumulado (limiar ${fPct(dl.limiar, 1)}) · ${dl.excede ? 'acima do limiar' : 'margem de ' + fM(dl.margem)} · simplificado`);
    }
    $('e3Contas').innerHTML = h;
    $('e3Graf').innerHTML = G.barrasRD(REF, r, F) + G.divergentes([
      { rotulo: 'Receitas', v: r.dR },
      { rotulo: 'Despesas', v: r.D - ref.D, inverter: true },
      { rotulo: 'Saldo', v: r.S - ref.S }
    ], F);

    /* Régua do saldo, de −4% a +2% do PIB */
    const min = -4, max = 2, pos = v => Math.max(0, Math.min(100, (v - min) / (max - min) * 100));
    const marcas = [
      { c: 'gov', v: ref.Spct, t: 'Proposta' }, { c: 'cfp', v: REF.cfp.saldo2027.v, t: 'CFP' }, { c: 'tu', v: r.Spct, t: 'Tu' }
    ];
    $('e3Regua').innerHTML = `<div class="regua-trilho" role="img" aria-label="Saldo de ${fPct(r.Spct, 2, true)} do PIB. Proposta ${fPct(ref.Spct, 1, true)}, CFP ${fPct(REF.cfp.saldo2027.v, 1, true)}, limite do Tratado −3%.">
        <div class="regua-zonas"><span class="z-exc" style="width:${pos(-3)}%"></span><span class="z-def" style="width:${pos(0) - pos(-3)}%"></span><span class="z-sup" style="width:${100 - pos(0)}%"></span></div>
        ${marcas.map(m => `<span class="regua-marca ${m.c}" style="left:${pos(m.v)}%" title="${m.t}: ${fPct(m.v, 2, true)}"></span>`).join('')}
        ${[-4, -3, -2, -1, 0, 1, 2].map(t => `<span class="regua-tick" style="left:${pos(t)}%">${t > 0 ? '+' : t < 0 ? '−' : ''}${Math.abs(t)}%</span>`).join('')}
      </div>
      <div class="regua-leg"><span><i style="background:var(--ink)"></i>Tu</span><span><i style="background:var(--accent)"></i>Proposta</span><span><i style="background:var(--fin)"></i>CFP (independente)</span><span><i style="background:var(--neg)"></i>Abaixo de −3%: valor de referência do Tratado</span></div>`;

    /* Efeitos das medidas, à mesma escala (preservado do HTML da etapa 3) */
    const esc_ = Math.max(500, Math.abs(r.dR), Math.abs(r.dD), Math.abs(r.dSmedidas));
    const barra = (rot, v, cor) => {
      const w = Math.abs(v) / esc_ * 50, left = v >= 0 ? 50 : 50 - w;
      return `<div class="ef-linha"><span>${rot}</span><span class="ef-trilho"><span class="ef-barra" style="left:${left}%;width:${w}%;background:${cor}"></span></span><span class="ef-val">${fM(v, true)}</span></div>`;
    };
    $('e3Efeitos').innerHTML = `<p class="peq mut">Efeito das medidas (receita adicional melhora o saldo; despesa adicional piora-o):</p>` +
      barra('Receitas', r.dR, 'var(--rec)') + barra('Despesas', r.dD, 'var(--desp)') + barra('Saldo', r.dSmedidas, r.dSmedidas < 0 ? 'var(--neg)' : 'var(--pos)');

    /* Estado e explicação (preservado do HTML da etapa 3) */
    const est = $('e3Estado');
    if (r.Spct < -3) { est.className = 'estado mau'; est.textContent = `Neste cenário há um défice de ${fPct(-r.Spct, 1)} do PIB, acima do valor de referência de 3% do Tratado.`; }
    else if (r.S < -0.5) { est.className = 'estado mau'; est.textContent = 'Neste cenário, há défice orçamental.'; }
    else if (r.S > 0.5) { est.className = 'estado bom'; est.textContent = 'Neste cenário, há excedente orçamental.'; }
    else { est.className = 'estado bom'; est.textContent = 'Neste cenário, o orçamento fica equilibrado.'; }

    let msg = r.nAtivas ? `Selecionaste ${r.nAtivas} medida${r.nAtivas > 1 ? 's' : ''}. ` : 'Ainda não selecionaste medidas: estás a ver a proposta do Governo. ';
    if (r.dSmedidas > 0.5) msg += `O efeito direto das medidas melhora o saldo em ${fM(r.dSmedidas)}. `;
    else if (r.dSmedidas < -0.5) msg += `O efeito direto das medidas piora o saldo em ${fM(-r.dSmedidas)}. `;
    else if (r.nAtivas) msg += 'O efeito líquido direto das medidas no saldo é praticamente zero. ';
    if (r.dF) msg += `Os encaixes sem dívida (${fM(r.dF)}) baixam a dívida mas não entram no saldo. `;
    if (r.necessidadeAdicional > 0.5) msg += `O Estado teria de pedir emprestados mais ${fM(r.necessidadeAdicional)} do que na proposta. `;
    else if (r.necessidadeAdicional < -0.5) msg += `O Estado precisaria de menos ${fM(-r.necessidadeAdicional)} de dívida nova. `;
    if (r.porDuracao.permanente < -0.5) msg += `Destes efeitos, ${fM(-r.porDuracao.permanente)} de custo são permanentes e repetem-se em 2028. `;
    if (r.nAtivas && r.quotaIlustrativa > 0) msg += `${fPct(r.quotaIlustrativa * 100, 0)} do efeito vem de valores ilustrativos.`;
    $('e3Explicacao').textContent = msg;
    $('e3Avisos').innerHTML = R.avisos.map(a => `<p class="aviso-med">⚠ ${esc(a.texto)}</p>`).join('');
  }
  RENDER[2] = function () { sincronizarControlos(); sincronizarPressupostos(); atualizarE3(); };

  function guardarCenario() {
    recalcular();
    const agora = new Date();
    const n = E.guardados.length + 1;
    const nome = `Cenário ${n} · ${String(agora.getDate()).padStart(2, '0')}/${String(agora.getMonth() + 1).padStart(2, '0')} ${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
    const id = 'g' + agora.getTime();
    E.guardados.push({ id: id, nome: nome, data: agora.toISOString(), valores: Object.assign({}, E.valores), pressupostos: Object.assign({}, E.pressupostos) });
    if (E.guardados.length > 12) E.guardados.shift();
    guardarJa();
    avisar(`Guardado como "${nome}". Compara-o com outros no Comparador.`);
    if (E.etapa === 3) { const b = $('e4Guardar'); b.textContent = 'Guardado ✓'; setTimeout(() => { b.textContent = 'Guardar cenário'; }, 2500); }
  }

  /* =========================================================
   * 7. Etapa 4 — Descobre o teu perfil orçamental
   * ========================================================= */
  /* Bússola: usa o construtor comum (rótulos sem sobreposição) */
  function svgBussola(pontos, opcoes) { return G.bussola(pontos, F, opcoes); }

  function verificacoes(r) {
    const out = [];
    const ref = r.referencia;
    if (r.Spct < -3) out.push(['falha', `Défice de ${fPct(-r.Spct, 1)} do PIB, acima do valor de referência de 3% do Tratado: pode levar à abertura de um procedimento por défice excessivo.`]);
    else if (r.S < -0.5) out.push(['atencao', `Défice de ${fPct(-r.Spct, 2)} do PIB: dentro do valor de referência do Tratado, mas interrompe a série de excedentes prevista na proposta.`]);
    else out.push(['ok', 'Saldo equilibrado ou excedentário.']);
    if (r.dividaPct >= REF.divida.pct2026.v) out.push(['falha', `A dívida deixa de descer: ${fPct(r.dividaPct, 1)} do PIB, contra ${fPct(REF.divida.pct2026.v, 1)} em 2026.`]);
    else if (r.dividaPct > ref.dividaPct + 0.005) out.push(['atencao', `A dívida desce para ${fPct(r.dividaPct, 1)} do PIB, menos do que na proposta (${fPct(ref.dividaPct, 1)}).`]);
    else out.push(['ok', `A dívida desce para ${fPct(r.dividaPct, 1)} do PIB.`]);
    out.push(['info', `A dívida continua acima de ${REF.divida.referenciaTratado.v}% do PIB, o valor de referência do Tratado.`]);
    if (r.porDuracao.permanente < -0.5) out.push(['atencao', `${fM(-r.porDuracao.permanente)} de custo permanente repete-se em 2028 e nos anos seguintes.`]);
    if (r.porDuracao.permanente < -0.5 && (r.porDuracao.pontual + r.porDuracao.temporaria > 0.5 || r.dF > 0.5)) out.push(['atencao', 'Parte do equilíbrio depende de receitas pontuais ou temporárias, que não pagam os custos permanentes nos anos seguintes.']);
    if (r.nAtivas && r.quotaIlustrativa > 0.5) out.push(['atencao', `${fPct(r.quotaIlustrativa * 100, 0)} do efeito das tuas medidas vem de valores ilustrativos: o resultado é indicativo.`]);
    r.avisos.forEach(a => out.push(['info', a.texto]));
    if (r.despesaLiquida) {
      const dl = r.despesaLiquida;
      if (dl.excede) out.push(['falha', `Regra europeia da despesa líquida: o desvio acumulado passa para ${fPct(dl.desvio, 2)} do PIB, acima do limiar de ${fPct(dl.limiar, 1)}. Neste caso, a Comissão Europeia pode preparar um relatório ao abrigo do artigo 126.º, n.º 3, do Tratado, salvo se as contas estiverem próximas do equilíbrio (cálculo simplificado, método do Quadro 3.4).`]);
      else out.push([dl.margem < 200 ? 'atencao' : 'ok', `Regra europeia da despesa líquida: desvio acumulado de ${fPct(dl.desvio, 2)} do PIB, abaixo do limiar de ${fPct(dl.limiar, 1)}, com margem de ${fM(dl.margem)} (cálculo simplificado).`]);
      out.push(['info', 'Na mesma regra, o CFP projeta para a proposta um desvio de 2,0% do PIB em 2027, muito acima do valor do Ministério (0,5%), por usar pressupostos metodológicos diferentes.']);
    }
    if (r.Spct < -REF.despesaLiquida.cfpDefice.v) out.push(['atencao', `Défice acima de 0,5% do PIB: o CFP sublinha a importância de não ultrapassar este valor, para que o desvio na despesa líquida não leve a um relatório da Comissão.`]);
    if (r.risco.id !== 'nenhum') out.push(['info', `Inclui o choque "${r.risco.nome}", com os efeitos estimados pelo Ministério das Finanças.`]);
    if (r.pressupostos.prudencia) out.push(['info', 'Desconto de prudência ativo: receitas extra e poupanças incertas contam só em parte.']);
    if (r.dJuros) out.push(['info', `Inclui uma subida das taxas de juro de ${r.pressupostos.jurosPb} pontos base: +${fM(r.dJuros)} de juros (sensibilidade oficial).`]);
    out.push(['info', 'Segunda opinião: o CFP projeta um défice de 0,1% do PIB em 2027 com as políticas da proposta e considera que os juros podem estar sobrestimados.']);
    return out;
  }

  function renderE4() {
    recalcular();
    const r = R, ref = r.referencia;
    const dist = r.S < -0.5 ? `Faltam ${fM(-r.S)} para o equilíbrio` : r.S > 0.5 ? `Margem de ${fM(r.S)} acima do equilíbrio` : 'Em equilíbrio';
    $('e4Resumo').innerHTML = [
      { rot: 'Saldo final', val: `<span class="${r.S < 0 ? 'neg' : 'pos'}">${fM(r.S, true)}</span>`, sub: `${fPct(r.Spct, 2, true)} do PIB · proposta: ${fPct(ref.Spct, 2, true)} (oficial, arredondado: ${fPct(REF.saldoPct.v, 1, true)})` },
      { rot: 'Variação das receitas', val: `<span class="${cls(r.dR)}">${fM(r.dR, true)}</span>`, sub: `receitas totais ${fM(r.R)}` },
      { rot: 'Variação das despesas', val: `<span class="${cls(r.dD, true)}">${fM(r.dD, true)}</span>`, sub: `despesas totais ${fM(r.D)}` },
      { rot: 'Distância ao equilíbrio', val: dist, sub: r.ajustePartida || r.dSrisco ? 'inclui ajustamentos dos pressupostos' : 'saldo = receitas − despesas' },
      { rot: 'Dívida pública', val: fPct(r.dividaPct, 1) + ' PIB', sub: `proposta ${fPct(ref.dividaPct, 1)} · 2026: ${fPct(REF.divida.pct2026.v, 1)}` },
      { rot: 'Financiamento adicional por dívida', val: `<span class="${cls(r.necessidadeAdicional, true)}">${fM(r.necessidadeAdicional, true)}</span>`, sub: `necessidades líquidas de financiamento: ${fM(r.emissao)}` }
    ].map(c => `<div class="numero"><span class="rot">${c.rot}</span><span class="val num">${c.val}</span><span class="peq mut">${c.sub}</span></div>`).join('');

    /* Inicial vs. atual e gráficos */
    $('e4Inicial').innerHTML = G.divergentes([
      { rotulo: 'Variação das receitas', v: r.dR },
      { rotulo: 'Variação das despesas', v: r.D - ref.D, inverter: true },
      { rotulo: 'Saldo', v: r.S, ghost: ref.S, cor: r.S < 0 ? 'var(--neg)' : 'var(--pos)', destaque: true },
      { rotulo: 'Financiamento por dívida', v: r.necessidadeAdicional, inverter: true }
    ], F) + `<div class="dots" role="img" aria-label="Dívida: proposta ${fPct(ref.dividaPct, 1)}, tu ${fPct(r.dividaPct, 1)}">
        <span class="dots-r">Dívida (% PIB)</span>
        <span class="dots-t"><span class="dots-ax" style="left:0">82%</span><span class="dots-ax" style="left:100%">90%</span>
          <span class="dots-p gov" style="left:${Math.max(0, Math.min(100, (ref.dividaPct - 82) / 8 * 100))}%" title="Proposta ${fPct(ref.dividaPct, 1)}"></span>
          <span class="dots-p tu" style="left:${Math.max(0, Math.min(100, (r.dividaPct - 82) / 8 * 100))}%" title="Tu ${fPct(r.dividaPct, 1)}"></span></span>
        <span class="dots-v num">${fPct(ref.dividaPct, 1)} → <b>${fPct(r.dividaPct, 1)}</b></span></div>
      <p class="peq mut">Na linha da dívida, o eixo vai de 82% a 90% do PIB (pontos, não barras). Losango claro: proposta; ponto escuro: tu.</p>`;
    $('e4RD').innerHTML = G.barrasRD(REF, r, F);
    $('e4Evol').innerHTML = G.evolucao(REF, r, F);
    const comps = REF.despesa.componentes.map((c, i) => ({ id: c.id, nome: c.nome, curto: c.curto, v: c.v, classe: 'tm-' + i }));
    if (r.D - ref.D > 0.5) comps.push({ id: 'extra', nome: 'Despesa acrescentada pelas tuas medidas', curto: 'As tuas medidas', v: r.D - ref.D, classe: 'tm-extra' });
    $('e4Comp').innerHTML = G.treemap(comps, F, { rotulo: 'Composição da despesa de 2027' }) +
      (r.D - ref.D < -0.5 ? `<p class="peq">As tuas medidas reduzem a despesa em ${fM(ref.D - r.D)} (${fPct((ref.D - r.D) / ref.D * 100, 1)} do total).</p>` : '');
    const porArea = {};
    r.linhas.filter(l => !l.ignorada && l.tipo !== 'financiamento').forEach(l => { porArea[l.categoria] = (porArea[l.categoria] || 0) + l.dS; });
    const areas = MED.categorias.filter(c => porArea[c.id] !== undefined && Math.abs(porArea[c.id]) > 0.5).map(c => ({ rotulo: c.nome, v: porArea[c.id] }));
    $('e4Areas').innerHTML = areas.length ? G.divergentes(areas, F) + '<p class="peq mut">Positivo: melhora o saldo (mais receita ou menos despesa). Negativo: piora.</p>'
      : '<p class="peq mut">Ainda não alteraste nenhuma área. <button type="button" class="btn sec-btn peq-btn" data-ir="2">Ir para O meu orçamento</button></p>';

    const top = r.linhas.filter(l => !l.ignorada).slice().sort((a, b) => (Math.abs(b.dS) + Math.abs(b.dF)) - (Math.abs(a.dS) + Math.abs(a.dF))).slice(0, 8);
    $('e4Medidas').innerHTML = `<thead><tr><th>Medida</th><th>Tipo</th><th class="n">Escolha</th><th class="n">Efeito no saldo</th><th class="n">Efeito na dívida</th><th>Natureza</th><th>Duração</th></tr></thead><tbody>` +
      (top.length ? top.map(l => {
        const m = POR_ID[l.id];
        const dDiv = -l.dS - l.dF; /* variação da dívida causada pela medida */
        return `<tr><td>${esc(m.nome)}</td><td><span class="etq-tipo tipo-${m.tipo}">${TIPO_TXT[m.tipo]}</span></td><td class="n">${fValor(m, l.valor)}</td><td class="n ${cls(l.dS)}">${fM(l.dS, true)}</td><td class="n ${cls(dDiv, true)}">${fM(dDiv, true)}</td><td>${etqNat(m.natureza)}</td><td>${DUR_TXT[m.duracao]}</td></tr>`;
      }).join('')
        : `<tr><td colspan="7">Ainda não escolheste medidas. <button type="button" class="btn sec-btn peq-btn" data-ir="2">Ir para O meu orçamento</button></td></tr>`) + '</tbody>';

    /* Bússola */
    const b = bussolaDe(E.valores);
    const d = Bussola.descrever(b);
    const pontos = CONT.cenarios.map((c, i) => { const p = bussolaDe(c.valores); return { x: p.x, y: p.y, tipo: 'ex', rotulo: 'ABCDEFGH'[i] }; });
    pontos.push({ x: b.x, y: b.y, tipo: 'tu', rotulo: 'Tu' });
    $('e4Bussola').innerHTML = svgBussola(pontos, { id: 'bs4', desc: d.frase + ` Posição: x ${b.x.toFixed(2)}, y ${b.y.toFixed(2)}.` }) +
      `<figcaption>O losango é a proposta sem alterações (ponto técnico de referência, não um ponto neutro). As letras A–E são os <a href="#etapa4" data-ir="4">cenários exemplificativos</a> ilustrativos.</figcaption>`;
    const contrib = (eixo, nome) => {
      const lst = eixo.contributos.slice(0, 3);
      if (!lst.length) return `<p class="peq mut">${nome}: nenhuma escolha conta para este eixo.</p>`;
      return `<p class="peq"><strong>${nome}</strong> <span class="pill ${eixo.nivel}">consistência ${eixo.nivel}</span></p><ul class="contrib">${lst.map(c => `<li>${esc(c.nome)}: <span class="num">${c.contributo > 0 ? '+' : '−'}${Math.abs(c.contributo).toFixed(2)}</span></li>`).join('')}</ul>`;
    };
    $('e4BussolaTexto').innerHTML = `
      <p class="frase">${esc(d.frase)}</p>
      <p class="peq mut">Coordenadas: horizontal <span class="num">${b.x >= 0 ? '+' : '−'}${Math.abs(b.x).toFixed(2)}</span> (−1 famílias, +1 empresas); vertical <span class="num">${b.y >= 0 ? '+' : '−'}${Math.abs(b.y).toFixed(2)}</span> (−1 contenção, +1 mais despesa).</p>
      ${contrib(b.eixoX, 'Famílias ↔ empresas')}${contrib(b.eixoY, 'Contenção ↔ mais despesa')}
      <details><summary class="peq"><strong>Como é calculada e que limites tem</strong></summary>
        <div class="peq" style="display:grid;gap:6px;margin-top:6px">
        <p>Cada medida tem um código de direção por eixo (−1 a +1), com justificação na ficha. O peso de cada escolha é o quanto te afastaste da proposta, relativamente à amplitude do controlo (0 a 1). Os euros não entram: a bússola mede orientação, não dimensão. A posição é a média ponderada, com uma "escolha neutra" adicional que evita extremos com poucas medidas.</p>
        <p>A consistência indica quantas escolhas contam e se apontam no mesmo sentido. Com poucas medidas ou medidas que se anulam, a posição é pouco informativa.</p>
        <p><strong>Não é</strong> um teste científico, não mede a tua ideologia, não te compara com partidos e não é uma recomendação de voto. O eixo vertical não mede o saldo: uma descida de impostos sem compensação piora o saldo, mas não aparece como "mais despesa". Depende das medidas disponíveis no catálogo. Metodologia completa na <a href="#doc-metodologia" data-doc="metodologia">página Metodologia</a>.</p>
        </div></details>`;

    /* Destinatários */
    $('e4Grupos').innerHTML = barrasGrupos([r.grupos]);
    /* Sustentabilidade indicativa */
    const pd = r.porDuracao;
    $('e4Sustent').innerHTML = `
      <dl class="contas">
        <div><dt>Efeitos permanentes no saldo</dt><dd class="${cls(pd.permanente)}">${fM(pd.permanente, true)}</dd><span class="delta">repetem-se em 2028 e seguintes</span></div>
        <div><dt>Efeitos temporários</dt><dd class="${cls(pd.temporaria)}">${fM(pd.temporaria, true)}</dd><span class="delta">podem não se manter</span></div>
        <div><dt>Efeitos pontuais</dt><dd class="${cls(pd.pontual)}">${fM(pd.pontual, true)}</dd><span class="delta">só em 2027</span></div>
        <div><dt>Encaixes sem dívida</dt><dd>${fM(r.dF, true)}</dd><span class="delta">privatizações e depósitos (pontuais)</span></div>
        <div><dt>Dívida face a 2026</dt><dd class="${cls(r.dividaVarPP, true)}">${fPP(r.dividaVarPP, 1)}</dd><span class="delta">de ${fPct(REF.divida.pct2026.v, 1)} para ${fPct(r.dividaPct, 1)} do PIB</span></div>
      </dl>
      <p class="peq mut">Indicativo: mostra a composição dos efeitos num ano. Uma avaliação da sustentabilidade exigiria projeções plurianuais de crescimento, juros e envelhecimento, que este simulador não faz.</p>`;
    $('e4Riscos').innerHTML = verificacoes(r).map(([c, t]) => `<li><span class="marca-v ${c}">${{ ok: 'OK', atencao: 'Atenção', falha: 'Falha', info: 'Nota' }[c]}</span><span>${esc(t)}</span></li>`).join('');
    renderSensib();
    renderParecer();
  }
  function barrasGrupos(lista, rotulos) {
    const ks = Object.keys(MED.grupos);
    let max = 500;
    lista.forEach(g => ks.forEach(k => { max = Math.max(max, Math.abs(g[k] || 0)); }));
    return ks.map(k => {
      const linhas = lista.map((g, i) => {
        const v = g[k] || 0, w = Math.abs(v) / max * 50, left = v >= 0 ? 50 : 50 - w;
        const cor = rotulos ? (i === 0 ? 'var(--rec)' : 'var(--desp)') : (v >= 0 ? 'var(--pos)' : 'var(--neg)');
        return `<div class="trilho" title="${rotulos ? esc(rotulos[i]) + ': ' : ''}${fM(v, true)}"><span class="b" style="left:${left}%;width:${w}%;background:${cor}"></span></div>`;
      }).join('');
      const vals = lista.map((g, i) => `<span class="num ${cls(g[k] || 0)}">${rotulos ? rotulos[i] + ' ' : ''}${fM(g[k] || 0, true)}</span>`).join(' · ');
      return `<div class="barra-g"><div class="cab"><span>${esc(MED.grupos[k])}</span><span>${vals}</span></div>${linhas}</div>`;
    }).join('') + `<p class="peq mut">Positivo: o grupo recebe (menos impostos ou mais despesa dirigida a ele). Negativo: o grupo paga ou perde. Financiamento (privatizações, depósitos) não é atribuído a grupos.</p>`;
  }
  /* Exercício de sensibilidade: os controlos são criados uma vez (para não interromper o arrastar);
     só o texto do resultado é atualizado. */
  function renderSensib() {
    const box = $('e4Sensib');
    if (!$('sm')) {
      box.innerHTML = `
        <div class="grelha2">
          <div class="controlo-linha"><div class="controlo-cab"><label for="sm">Multiplicador escolhido por ti</label><output id="smO" for="sm"></output></div><input type="range" id="sm" min="0" max="1.5" step="0.1"><span class="peq mut">Quanto o PIB muda por cada euro de estímulo líquido. 0 = sem reação.</span></div>
          <div class="controlo-linha"><div class="controlo-cab"><label for="ss">Reação do saldo ao PIB</label><output id="ssO" for="ss"></output></div><input type="range" id="ss" min="0" max="1" step="0.05"><span class="peq mut">Parte da variação do PIB que regressa ao saldo (impostos e subsídios).</span></div>
        </div>
        <p id="sensRes" aria-live="polite"></p>
        <p class="peq mut">Os valores dos parâmetros são teus, não estimativas. Para choques externos com efeitos estimados pelo Ministério das Finanças, usa o "cenário de risco" nos pressupostos de O meu orçamento.</p>`;
      $('sm').addEventListener('input', ev => { E.sensib.m = Number(ev.target.value); atualizarSensib(); guardar(); });
      $('ss').addEventListener('input', ev => { E.sensib.s = Number(ev.target.value); atualizarSensib(); guardar(); });
    }
    $('sm').value = E.sensib.m; $('ss').value = E.sensib.s;
    atualizarSensib();
  }
  function atualizarSensib() {
    const s = E.sensib, r = R;
    const estimulo = -r.dSmedidas; /* positivo = medidas expansionistas */
    const dPib = s.m * estimulo / r.pressupostos.pib * 100;
    const dSaldo = s.s * s.m * estimulo;
    $('smO').textContent = String(s.m).replace('.', ',');
    $('ssO').textContent = String(s.s).replace('.', ',');
    $('sensRes').innerHTML = `Estímulo líquido das tuas medidas: <b class="num">${fM(estimulo, true)}</b>. Com estes parâmetros, o PIB variaria cerca de <b class="num">${fPP(dPib, 2)}</b> e o saldo <b class="num">${fM(dSaldo, true)}</b>.`;
  }
  function seloDe(r) {
    if (r.Spct < -3) return ['Défice excessivo', 'var(--neg)'];
    if (r.S < -0.5) return ['Contas em défice', 'var(--warn)'];
    if (r.dividaPct >= REF.divida.pct2026.v) return ['Dívida estagnada', 'var(--warn)'];
    return ['Contas equilibradas', 'var(--pos)'];
  }
  function renderParecer() {
    const r = R, [selo, cor] = seloDe(r);
    const g = Object.keys(r.grupos).filter(k => Math.abs(r.grupos[k]) > 0.5);
    const ganham = g.filter(k => r.grupos[k] > 0).sort((a, b) => r.grupos[b] - r.grupos[a]).map(k => MED.grupos[k].toLowerCase());
    const pagam = g.filter(k => r.grupos[k] < 0).sort((a, b) => r.grupos[a] - r.grupos[b]).map(k => MED.grupos[k].toLowerCase());
    $('e4Parecer').innerHTML = `<p class="sobre">Parecer do simulador</p><h2>O teu Orçamento 2027</h2>
      <span class="selo" style="color:${cor}">${selo}</span>
      <p>Fechas 2027 com um saldo de <b class="num">${fPct(r.Spct, 2, true)}</b> do PIB (${fM(r.S, true)}) e a dívida em <b class="num">${fPct(r.dividaPct, 1)}</b> do PIB, com ${r.nAtivas} medida${r.nAtivas === 1 ? '' : 's'} face à proposta.</p>
      ${ganham.length ? `<p>Recebem mais, face à proposta: ${esc(ganham.join(', '))}.</p>` : ''}
      ${pagam.length ? `<p>Pagam mais ou recebem menos: ${esc(pagam.join(', '))}.</p>` : ''}
      <p class="peq mut">Efeito direto num ano. Não é uma previsão nem uma recomendação.</p>`;
  }
  RENDER[3] = renderE4;

  /* =========================================================
   * 8. Etapa 4 — Comparador
   * ========================================================= */
  function opcoesCenarios() {
    const ops = [
      { id: 'referencia', nome: 'Proposta do Governo (referência)', valores: {}, pressupostos: pressupostosIniciais(), grupo: 'principal' },
      { id: 'aprovado', nome: NOME_AP, valores: {}, pressupostos: pressupostosIniciais(), grupo: 'principal', ref: REF_AP },
      { id: 'atual', nome: 'O meu cenário atual', valores: E.valores, pressupostos: E.pressupostos, grupo: 'principal' }
    ];
    E.guardados.forEach(g => ops.push({ id: g.id, nome: g.nome, valores: g.valores, pressupostos: g.pressupostos, grupo: 'guardado' }));
    CONT.cenarios.forEach(c => ops.push({ id: c.id, nome: c.nome + ' (ilustrativo)', valores: c.valores, pressupostos: pressupostosIniciais(), grupo: 'ex' }));
    if (E.e5.revelar) {
      if (Object.keys(E.e7.sel).length) ops.push({ id: 'sel7', nome: 'A tua seleção em Combinar propostas', valores: E.e7.sel, pressupostos: pressupostosIniciais(), grupo: 'p' });
      MED.partidos.forEach(p => ops.push({ id: 'p:' + p, nome: p + ': propostas noticiadas (não validado)', valores: PACOTES[p].valores, pressupostos: pressupostosIniciais(), grupo: 'p' }));
    }
    return ops;
  }
  function renderE5() {
    recalcular();
    const ops = opcoesCenarios();
    if (!ops.some(o => o.id === E.e5.a)) E.e5.a = 'referencia';
    if (!ops.some(o => o.id === E.e5.b)) E.e5.b = 'atual';
    ['e5A', 'e5B'].forEach((sid, i) => {
      const sel = $(sid), atual = i === 0 ? E.e5.a : E.e5.b;
      sel.innerHTML = `<optgroup label="Principais">${ops.filter(o => o.grupo === 'principal').map(o => `<option value="${o.id}">${esc(o.nome)}</option>`).join('')}</optgroup>` +
        (E.guardados.length ? `<optgroup label="Guardados">${ops.filter(o => o.grupo === 'guardado').map(o => `<option value="${o.id}">${esc(o.nome)}</option>`).join('')}</optgroup>` : '') +
        `<optgroup label="Exemplos com prioridades diferentes">${ops.filter(o => o.grupo === 'ex').map(o => `<option value="${o.id}">${esc(o.nome)}</option>`).join('')}</optgroup>` +
        (E.e5.revelar ? `<optgroup label="Partidos (propostas noticiadas, não validadas)">${ops.filter(o => o.grupo === 'p').map(o => `<option value="${o.id}">${esc(o.nome)}</option>`).join('')}</optgroup>` : '');
      sel.value = atual;
    });
    renderComparacao(ops);
    renderGuardados();
    renderRevelar();
  }
  function renderComparacao(ops) {
    ops = ops || opcoesCenarios();
    const A = ops.filter(o => o.id === E.e5.a)[0], B = ops.filter(o => o.id === E.e5.b)[0];
    const rA = Motor.calcular(A.ref || REF, CAT, A.valores, A.pressupostos), rB = Motor.calcular(B.ref || REF, CAT, B.valores, B.pressupostos);
    const baseDif = o => o.ref ? REF.saldo.v - o.ref.saldo.v : 0;
    const linhas = [
      ['Receitas totais', rA.R, rB.R, v => fM(v), false],
      ['Despesas totais', rA.D, rB.D, v => fM(v), true],
      ['Saldo', rA.S, rB.S, v => fM(v, true), false],
      ['Saldo (% do PIB)', rA.Spct, rB.Spct, v => fPct(v, 2, true), false, v => fPP(v, 2)],
      ['Dívida (% do PIB)', rA.dividaPct, rB.dividaPct, v => fPct(v, 1), true, v => fPP(v, 2)],
      /* Para o Orçamento aprovado, a necessidade de financiamento conta-se face à proposta; a repartição permanente/temporária das alterações não é conhecida */
      ['Financiamento adicional por dívida', rA.necessidadeAdicional + baseDif(A), rB.necessidadeAdicional + baseDif(B), v => fM(v, true), true],
      ['Efeitos permanentes no saldo', A.ref ? null : rA.porDuracao.permanente, B.ref ? null : rB.porDuracao.permanente, v => v === null ? 'n.d.' : fM(v, true), false],
      ['Medidas ativas', rA.nAtivas, rB.nAtivas, v => String(v), null, v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v)],
      ['Parte do efeito com valores ilustrativos', rA.quotaIlustrativa * 100, rB.quotaIlustrativa * 100, v => fPct(v, 0), null, v => fPP(v, 0)]
    ];
    $('e5Tabela').innerHTML = `<thead><tr><th></th><th class="n">A · ${esc(A.nome)}</th><th class="n">B · ${esc(B.nome)}</th><th class="n">B − A</th></tr></thead><tbody>` +
      linhas.map(([rot, a, b, f, inv, fd]) => {
        if (a === null || b === null) return `<tr><td>${rot}</td><td class="n">${f(a)}</td><td class="n">${f(b)}</td><td class="n">n.d.</td></tr>`;
        const d = b - a;
        const fdif = fd || (v => fM(v, true));
        return `<tr><td>${rot}</td><td class="n">${f(a)}</td><td class="n">${f(b)}</td><td class="n ${inv === null ? '' : cls(d, inv)}">${Math.abs(d) < 0.005 ? '=' : fdif(d)}</td></tr>`;
      }).join('') + '</tbody>';
    /* Diferenças de medidas */
    const so = (x, y) => CAT.filter(m => x.valores[m.id] !== undefined && y.valores[m.id] === undefined);
    const dif = CAT.filter(m => A.valores[m.id] !== undefined && B.valores[m.id] !== undefined && A.valores[m.id] !== B.valores[m.id]);
    const lst = (arr, f) => arr.length ? `<ul class="dif">${arr.map(f).join('')}</ul>` : '<p class="peq mut">Nenhuma.</p>';
    $('e5Diferencas').innerHTML = `<p class="peq"><strong>Só em A</strong></p>${lst(so(A, B), m => `<li>${esc(m.nome)}: ${fValor(m, A.valores[m.id])}</li>`)}
      <p class="peq"><strong>Só em B</strong></p>${lst(so(B, A), m => `<li>${esc(m.nome)}: ${fValor(m, B.valores[m.id])}</li>`)}
      <p class="peq"><strong>Em ambos, com valores diferentes</strong></p>${lst(dif, m => `<li>${esc(m.nome)}: ${fValor(m, A.valores[m.id])} → ${fValor(m, B.valores[m.id])}</li>`)}
      ${JSON.stringify(A.pressupostos) !== JSON.stringify(B.pressupostos) ? '<p class="peq warn">Os pressupostos (PIB, partida, risco ou prudência) são diferentes entre A e B.</p>' : ''}
      ${A.ref || B.ref ? `<p class="peq nota-ap">${notaAprovado()}</p>` : ''}`;
    const bA = bussolaDe(A.valores), bB = bussolaDe(B.valores);
    $('e5Bussola').innerHTML = svgBussola([{ x: bA.x, y: bA.y, tipo: 'a', rotulo: 'A' }, { x: bB.x, y: bB.y, tipo: 'b', rotulo: 'B' }], { id: 'bs5', desc: `A: ${Bussola.descrever(bA).frase} B: ${Bussola.descrever(bB).frase}` }) +
      `<figcaption>A: x ${bA.x.toFixed(2)}, y ${bA.y.toFixed(2)} · B: x ${bB.x.toFixed(2)}, y ${bB.y.toFixed(2)}</figcaption>`;
    $('e5Grupos').innerHTML = barrasGrupos([rA.grupos, rB.grupos], ['A', 'B']);
  }
  function renderGuardados() {
    const el = $('e5Guardados');
    if (!E.guardados.length) { el.innerHTML = '<p class="mut peq">Ainda não guardaste cenários. Usa "Guardar cenário" em O meu orçamento ou no Perfil orçamental para comparares versões do teu orçamento. Os cenários duram até fechares a página.</p>'; return; }
    el.innerHTML = E.guardados.map(g => {
      const r = Motor.calcular(REF, CAT, g.valores, g.pressupostos);
      return `<div class="guardado" data-g="${g.id}">
        <label class="campo" style="flex:1 1 220px"><span class="vh">Nome do cenário</span><input type="text" value="${esc(g.nome)}" data-renomear="${g.id}" maxlength="60" style="border:1px solid var(--line);border-radius:6px;padding:6px 8px;background:var(--surface)"></label>
        <span class="peq num">${Object.keys(g.valores).length} medidas · saldo ${fM(r.S, true)} · dívida ${fPct(r.dividaPct, 1)}</span>
        <span class="acoes"><button type="button" class="btn sec-btn peq-btn" data-carregar="${g.id}">Carregar</button><button type="button" class="btn sec-btn peq-btn" data-comparar="${g.id}">Comparar como B</button><button type="button" class="btn perigo peq-btn" data-apagar="${g.id}">Apagar</button></span>
      </div>`;
    }).join('');
  }
  $('e5Guardados').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.carregar) {
      const g = E.guardados.filter(x => x.id === b.dataset.carregar)[0];
      E.valores = limparValores(g.valores); E.pressupostos = Object.assign(pressupostosIniciais(), g.pressupostos);
      guardarJa(); renderE5(); $('xMsg').textContent = `"${g.nome}" é agora o teu cenário atual.`;
    } else if (b.dataset.comparar) {
      E.e5.b = b.dataset.comparar; guardar(); renderE5(); $('e5B').focus();
    } else if (b.dataset.apagar) {
      if (b.dataset.confirmar !== '1') { b.dataset.confirmar = '1'; b.textContent = 'Confirmar'; setTimeout(() => { if (b.isConnected) { b.dataset.confirmar = ''; b.textContent = 'Apagar'; } }, 4000); return; }
      E.guardados = E.guardados.filter(x => x.id !== b.dataset.apagar);
      guardarJa(); renderE5();
    }
  });
  $('e5Guardados').addEventListener('change', ev => {
    const id = ev.target.dataset.renomear; if (!id) return;
    const g = E.guardados.filter(x => x.id === id)[0];
    g.nome = ev.target.value.trim() || g.nome; guardar(); renderE5();
  });
  $('e5A').addEventListener('change', ev => { E.e5.a = ev.target.value; guardar(); renderComparacao(); });
  $('e5B').addEventListener('change', ev => { E.e5.b = ev.target.value; guardar(); renderComparacao(); });

  function renderRevelar() {
    const meta = MED.origensMeta;
    let h = `<div class="aviso-forte"><strong>${meta.validada ? 'Base de dados validada' : 'Base de dados por validar'}</strong>
      <p>${esc(meta.motivo)} ${prov({ fonte: [meta.fonteCalendario] })}</p>
      <p>Uma correspondência quer dizer que um partido anunciou algo semelhante. Não quer dizer que a medida do simulador reproduz a sua proposta: o desenho e os montantes podem ser diferentes. Nenhum conjunto de medidas representa integralmente um partido, e esta informação não é uma recomendação de voto. PSD e CDS-PP formam o Governo: as suas escolhas são a própria proposta (o cenário de referência).</p></div>
      <label class="campo-check campo" style="margin-top:6px"><input type="checkbox" id="e5RevelarChk" ${E.e5.revelar ? 'checked' : ''}><span>Compreendo que estas correspondências vêm de propostas de alteração e anúncios noticiados, ainda não conferidos com os textos oficiais. Quero vê-las.</span></label>`;
    if (E.e5.revelar) {
      const ativas = CAT.filter(m => E.valores[m.id] !== undefined);
      h += `<h3>As medidas que escolheste</h3>`;
      h += ativas.length ? `<div class="origem-lista">${ativas.map(m => {
        const o = m.origem || [];
        return `<div class="origem-item"><h4>${esc(m.nome)} <span class="peq mut num">(${fValor(m, E.valores[m.id])})</span></h4>${o.length ? `<ul>${o.slice().sort((a, b) => a.partido.localeCompare(b.partido, 'pt')).map(x => `<li><strong>${esc(x.partido)}</strong>: ${esc(x.formulacao)} <span class="prov">${linkFonte(x.fonte)} · ${x.formal ? 'proposta de alteração (noticiada)' : 'anúncio, não proposta formal'}</span></li>`).join('')}</ul>` : '<p class="peq mut">Sem correspondência nas propostas e anúncios recolhidos.</p>'}</div>`;
      }).join('')}</div>` : '<p class="peq mut">Ainda não escolheste medidas em O meu orçamento.</p>';
      h += `<h3>Propostas e anúncios registados por partido</h3><p class="peq mut">Por ordem alfabética. ✓ indica que a medida correspondente está ativa no teu cenário. Não há pontuação nem ordenação por afinidade.</p><div class="partidos">` +
        MED.partidos.map(p => {
          const ms = CAT.filter(m => (m.origem || []).some(o => o.partido === p));
          return `<div class="partido"><h4>${esc(p)}</h4><ul>${ms.map(m => `<li><span aria-hidden="true">${E.valores[m.id] !== undefined ? '✓' : '·'}</span><span>${esc(m.nome)}${E.valores[m.id] !== undefined ? ' <span class="vh">(escolhida)</span>' : ''}</span></li>`).join('')}</ul></div>`;
        }).join('') + '</div>';
    }
    $('e5Revelar').innerHTML = h;
    if (E.e5.revelar) $('e5Revelar').insertAdjacentHTML('beforeend', '<div class="acoes-etapa sem-borda"><span></span><div class="acoes-dir"><button type="button" class="btn sec-btn" data-ir="5">Orçamento dos partidos</button><button type="button" class="btn prim" data-ir="6">Combinar propostas</button></div></div>');
    $('e5RevelarChk').addEventListener('change', ev => { E.e5.revelar = ev.target.checked; guardar(); renderE5(); const c = $('e5RevelarChk'); if (c) c.focus(); });
  }
  RENDER[4] = renderE5;

  /* =========================================================
   * 8b. Início, orçamento dos partidos (etapa 5) e combinar propostas (etapa 6)
   * ========================================================= */
  const PACOTES = Partidos.todos(CAT, MED.partidos);
  const NOMES_ETAPA = ['Início', 'Compreender', 'O meu orçamento', 'Perfil orçamental', 'Comparador', 'Orçamento dos partidos', 'Combinar propostas', 'O impacto na minha vida'];

  function renderInicio() {
    const rt = REF.receita.total.v, dt = REF.despesa.total.v;
    const tiles = [
      { id: 'iR', rot: 'Receitas', v: rt, f: v => fM(v), sub: 'impostos, contribuições e outras' },
      { id: 'iD', rot: 'Despesas', v: dt, f: v => fM(v), sub: 'pensões, salários, saúde, juros…' },
      { id: 'iS', rot: 'Saldo', v: REF.saldo.v, f: v => fM(v, true), sub: '+0,1% do PIB: excedente' },
      { id: 'iDiv', rot: 'Dívida pública', v: REF.divida.pct2027.v, f: v => fPct(v, 1), sub: 'do PIB no fim de 2027' }
    ];
    $('iniKpis').innerHTML = `<p class="ini-kpis-t">Proposta do Governo para 2027 ${etqNat('oficial')}</p>` + tiles.map(t => `<div class="ini-kpi"><span class="kpi-r">${t.rot}</span><b class="ini-kpi-v num" id="${t.id}"></b><span class="peq mut">${t.sub}</span></div>`).join('');
    tiles.forEach(t => { const el = $(t.id); el._valor = 0; G.animarNumero(el, t.v, t.f, 900); });
    const comps = REF.despesa.componentes.map((c, i) => ({ id: c.id, nome: c.nome, curto: c.curto, v: c.v, classe: 'tm-' + i }));
    $('iniMapa').innerHTML = G.treemap(comps, F, { rotulo: 'Composição da despesa das Administrações Públicas em 2027' });
    $('iniMapaFonte').innerHTML = 'Despesa de 2027 por natureza económica. ' + prov({ nat: 'oficial', val: 'verificado', fonte: ['F_REL'] });
    $('iniAprovado').innerHTML = `<svg class="ic ic-sm" aria-hidden="true"><use href="#i-landmark"/></svg><span>Orçamento aprovado a 24 nov.: receitas ${fM(T_AP.receita.aprovado)}, despesas ${fM(T_AP.despesa.aprovado)}, saldo <b class="neg">${fM(T_AP.saldo.aprovado, true)}</b> (${fPct(T_AP.saldoPct.aprovado, 1, true)} do PIB). <a href="#analise">Ver a análise</a></span>`;
    const c = $('iniContinuar');
    if (E.ultima >= 1) { c.hidden = false; c.textContent = `Continuar na etapa ${E.ultima} · ${NOMES_ETAPA[E.ultima]}`; } else c.hidden = true;
  }
  RENDER[0] = renderInicio;

  function htmlPorta(n) {
    const meta = MED.origensMeta;
    if (E.e5.revelar) {
      return `<div class="porta-curta"><span class="marca-v atencao">Simulação</span><span>Orçamentos construídos a partir das propostas de alteração entregues até 6 de novembro e de anúncios anteriores, tal como noticiados, com regras iguais para todos os partidos.</span>
        <details><summary>Regras e limitações</summary><p class="peq">${esc(meta.motivo)} Quando a proposta indica um valor, usa-se esse valor (se for temporária, o equivalente anual). Quando não indica, o simulador usa uma intensidade-padrão de ${Partidos.INTENSIDADE_PADRAO * 100}% da amplitude do controlo (descida nos impostos, aumento na despesa). Anúncios alternativos ("e/ou") e propostas que o simulador não consegue representar não entram no pacote. Um pacote não representa o programa completo de nenhum partido e esta comparação não é uma recomendação de voto.</p>
        <label class="campo-check campo"><input type="checkbox" id="porta${n}" checked><span>Mostrar os orçamentos dos partidos (desmarca para os ocultar).</span></label></details></div>`;
    }
    return `<div class="aviso-forte"><strong>Antes de ver os partidos</strong>
      <p>Os orçamentos dos partidos são construídos pelo simulador a partir das propostas de alteração e dos anúncios dos partidos, tal como foram noticiados. ${esc(meta.motivo)}</p>
      <p>Regras iguais para todos: entram só as propostas que têm medida no catálogo; quando a proposta indica um valor, usa-se esse valor (se for temporária, o equivalente anual); quando não indica, o simulador usa uma intensidade-padrão de ${Partidos.INTENSIDADE_PADRAO * 100}% da amplitude do controlo (descida nos impostos, aumento na despesa); anúncios alternativos ("e/ou") e propostas que o simulador não consegue representar não entram no pacote. Um pacote não representa o programa completo de nenhum partido e esta comparação não é uma recomendação de voto.</p></div>
      <label class="campo-check campo" style="margin-top:6px"><input type="checkbox" id="porta${n}" ${E.e5.revelar ? 'checked' : ''}><span>Compreendo que estes orçamentos são simulações a partir de propostas e anúncios noticiados, ainda não conferidos com os textos oficiais. Quero vê-los.</span></label>`;
  }

  function cenarioDe(id) {
    if (id === 'tu') return { id: 'tu', nome: 'O teu orçamento', valores: E.valores, pressupostos: E.pressupostos };
    if (id === 'gov') return { id: 'gov', nome: 'Proposta do Governo (PSD/CDS-PP)', valores: {}, pressupostos: pressupostosIniciais() };
    if (id === 'aprov') return { id: 'aprov', nome: 'Orçamento aprovado', valores: {}, pressupostos: pressupostosIniciais(), ref: REF_AP };
    return { id: id, nome: id, valores: PACOTES[id].valores, pressupostos: pressupostosIniciais(), partido: true };
  }

  function renderE6() {
    $('e6Porta').innerHTML = htmlPorta(6);
    $('e6Conteudo').hidden = !E.e5.revelar;
    if (!E.e5.revelar) return;
    recalcular();
    const linhas = ['tu', 'gov', 'aprov'].concat(MED.partidos).map(id => {
      const c = cenarioDe(id), r = Motor.calcular(c.ref || REF, CAT, c.valores, c.pressupostos), b = bussolaDe(c.valores);
      return { c: c, r: r, b: b };
    });
    $('e6Tabela').innerHTML = `<thead><tr><th>Orçamento</th><th class="n">Medidas</th><th class="n">Var. receitas</th><th class="n">Var. despesas</th><th class="n">Saldo</th><th class="n">Saldo % PIB</th><th class="n">Dívida % PIB</th><th class="n">Despesa líquida</th><th class="n">Parte ilustrativa</th><th></th></tr></thead><tbody>` +
      linhas.map(({ c, r }) => { const dR = c.ref ? r.R - REF.receita.total.v : r.dR, dD = c.ref ? r.D - REF.despesa.total.v : r.D - r.referencia.D; return `<tr class="${c.id === 'tu' ? 'linha-tu' : c.id === 'aprov' ? 'linha-ap' : ''}"><td class="so-nome"><strong>${c.id === 'gov' ? 'Proposta do Governo' : esc(c.nome)}</strong>${c.partido ? '<span class="nv">propostas noticiadas, não validado</span>' : c.id === 'gov' ? '<span class="nv">PSD/CDS-PP</span>' : c.id === 'aprov' ? '<span class="nv">votação final global, 24 nov. 2026</span>' : ''}</td>
        <td class="n">${c.ref ? '—' : r.nAtivas}</td><td class="n ${cls(dR)}">${fM(dR, true)}</td><td class="n ${cls(dD, true)}">${fM(dD, true)}</td>
        <td class="n ${r.S < 0 ? 'neg' : 'pos'}">${fM(r.S, true)}</td><td class="n">${fPct(r.Spct, 2, true)}</td><td class="n">${fPct(r.dividaPct, 1)}</td>
        <td class="n ${r.despesaLiquida.excede ? 'neg' : ''}">${fPct(r.despesaLiquida.desvio, 2)}${r.despesaLiquida.excede ? ' ▲' : ''}</td><td class="n">${fPct(r.quotaIlustrativa * 100, 0)}</td>
        <td>${c.partido ? `<button type="button" class="btn sec-btn peq-btn" data-detalhe="${esc(c.id)}" aria-label="Comparar ${esc(c.nome)} em detalhe com o teu orçamento">Detalhe</button>` : c.id === 'aprov' ? '<a class="peq" href="#analise">Análise</a>' : ''}</td></tr>`; }).join('') +
      `</tbody><tfoot><tr><td colspan="10" class="peq mut">Despesa líquida: desvio acumulado face à regra europeia, em % do PIB (limiar ${fPct(REF.despesaLiquida.limiar.v, 1)}; ▲ acima do limiar; cálculo simplificado). Parte ilustrativa: peso, no efeito total, das medidas cujo custo é ilustrativo. Orçamento aprovado: variações face à proposta segundo o quadro revisto do Governo; a dívida e a despesa líquida são calculadas pelo simulador.</td></tr></tfoot>`;
    $('e6Saldos').innerHTML = G.divergentes(linhas.map(({ c, r }) => ({ rotulo: c.id === 'gov' ? 'Proposta do Governo' : c.nome, v: r.S, ghost: REF.saldo.v, destaque: c.id === 'tu', cor: r.S < 0 ? 'var(--neg)' : 'var(--pos)' })), F);
    const pts = linhas.filter(l => l.c.id !== 'gov' && l.c.id !== 'aprov').map(({ c, b }) => ({ x: b.x, y: b.y, tipo: c.id === 'tu' ? 'tu' : 'pt', rotulo: c.id === 'tu' ? 'Tu' : c.nome, titulo: c.nome }));
    const desc = linhas.filter(l => l.c.id !== 'gov' && l.c.id !== 'aprov').map(({ c, b }) => `${c.id === 'tu' ? 'Tu' : c.nome}: x ${b.x.toFixed(2)}, y ${b.y.toFixed(2)}`).join('; ');
    $('e6Bussola').innerHTML = svgBussola(pts, { id: 'bs6', desc: 'Posições na bússola. ' + desc }) +
      `<figcaption>${esc(desc)}. O losango é a proposta do Governo. As posições dos partidos dependem das medidas registadas e da intensidade-padrão.</figcaption>`;
    /* Matriz medida a medida */
    const ids = CAT.filter(m => E.valores[m.id] !== undefined || MED.partidos.some(p => PACOTES[p].valores[m.id] !== undefined || PACOTES[p].excluidos.some(i => i.id === m.id)));
    const cab = ['Tu'].concat(MED.partidos);
    $('e6Matriz').innerHTML = `<thead><tr><th>Medida</th>${cab.map(h => `<th class="n">${esc(h)}</th>`).join('')}</tr></thead><tbody>` +
      ids.map(m => `<tr><td>${esc(m.nome)}</td>${cab.map((h, i) => {
        if (i === 0) return `<td class="n ${E.valores[m.id] !== undefined ? 'cel-tu' : 'mut'}">${E.valores[m.id] !== undefined ? fValor(m, E.valores[m.id]) : '—'}</td>`;
        const pk = PACOTES[h], v = pk.valores[m.id];
        const it = pk.itens.filter(x => x.id === m.id)[0];
        if (v !== undefined) return `<td class="n cel-p">${fValor(m, v)}${it && it.intensidadePadrao ? '<sup>*</sup>' : ''}</td>`;
        const ex = pk.excluidos.filter(x => x.id === m.id)[0];
        if (ex) return `<td class="n mut" title="${esc(ex.fora || 'Anunciada como alternativa')}; fora do pacote">${ex.fora ? 'fora' : 'alt.'}</td>`;
        return '<td class="n mut">—</td>';
      }).join('')}</tr>`).join('') + '</tbody>';
    const nm = MED.origensMeta.naoMapeadas || [];
    $('e6NaoMapeadas').innerHTML = nm.length ? `<summary>Propostas formais sem medida no simulador (${nm.length})</summary><p class="peq mut">Propostas de alteração com efeito orçamental relevante que o catálogo ainda não representa. Não entram nos pacotes.</p><ul>${nm.map(x => `<li><strong>${esc(x.partido)}</strong>: ${esc(x.texto)} ${linkFonte(x.fonte)}</li>`).join('')}</ul>` : '';
    $('e6NaoMapeadas').hidden = !nm.length;
  }
  RENDER[5] = renderE6;

  function avisarE7(msg) { const el = $('e7Toast'); el.textContent = msg; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 7000); }

  function renderE7() {
    $('e7Porta').innerHTML = htmlPorta(7);
    $('e7Conteudo').hidden = !E.e5.revelar;
    if (!E.e5.revelar) return;
    if (!$('e7Partidos').dataset.feito) {
      $('e7Partidos').innerHTML = MED.partidos.map(p => {
        const itens = Partidos.ofertas(CAT, p);
        return `<details class="e7-partido" open><summary><span class="e7-p-nome">${esc(p)}</span><span class="peq mut">${itens.length} medida${itens.length > 1 ? 's' : ''}${itens.filter(x => x.formal).length ? ` · ${itens.filter(x => x.formal).length} com proposta formal` : ''}</span></summary>
          <div class="e7-p-acoes"><button type="button" class="btn sec-btn peq-btn" data-todas="${esc(p)}">Selecionar o pacote</button><button type="button" class="btn sec-btn peq-btn" data-nenhuma="${esc(p)}">Retirar as do ${esc(p)}</button></div>
          <ul class="e7-itens">${itens.map(it => {
            const m = POR_ID[it.id], e = Motor.efeitoDireto(m, it.valor), dS = e.dR - e.dD;
            const outros = MED.partidos.filter(q => q !== p && (m.origem || []).some(o => o.partido === q));
            const chip = (it.formal ? '<span class="chip chip-formal">proposta de alteração</span>' : '<span class="chip chip-anuncio">anúncio</span>') +
              (it.fora ? `<span class="chip chip-alt" title="${esc(it.fora)}">fora do pacote</span>` : it.alternativa ? '<span class="chip chip-alt">alternativa: fora do pacote</span>' : it.intensidadePadrao ? `<span class="chip chip-pad">valor do simulador: ${fValor(m, it.valor)}</span>` : it.valorPartido ? `<span class="chip chip-ex">valor do partido: ${fValor(m, it.valor)}</span>` : it.exato ? '<span class="chip chip-ex">como proposto</span>' : '<span class="chip chip-pad">aproximação</span>');
            return `<li><label class="e7-item${it.fora ? ' e7-fora' : ''}"><input type="checkbox" data-e7="${m.id}" data-partido="${esc(p)}"${it.fora ? ' disabled title="O simulador não consegue representar esta proposta"' : ''}>
              <span class="e7-txt"><b>${esc(m.nome)}</b><span class="e7-form">"${esc(it.formulacao)}" ${linkFonte(it.fonte)}</span>${it.nota || it.fora ? `<span class="e7-nota peq mut">${esc(it.fora || it.nota)}</span>` : ''}
              <span class="e7-chips">${chip}${etqNat(m.natureza)}${outros.length ? `<span class="peq mut">também: ${esc(outros.join(', '))}</span>` : ''}</span></span>
              <span class="e7-ef num ${it.fora ? 'mut' : cls(dS)}">${it.fora ? '—' : fM(dS, true)}</span></label></li>`;
          }).join('')}</ul></details>`;
      }).join('');
      $('e7Partidos').dataset.feito = '1';
    }
    document.querySelectorAll('[data-e7]').forEach(c => { c.checked = E.e7.sel[c.dataset.e7] !== undefined; });
    atualizarE7(true);
  }
  function atualizarE7(redesenhar) {
    const sel = E.e7.sel, r = Motor.calcular(REF, CAT, sel, pressupostosIniciais()), b = bussolaDe(sel), ref = r.referencia;
    const n = Object.keys(sel).length;
    $('e7Conta').textContent = n ? `${n} medida${n > 1 ? 's' : ''} selecionada${n > 1 ? 's' : ''}` : 'Nenhuma medida selecionada';
    const linha = (rot, val, delta, extra) => `<div class="${extra || ''}"><dt>${rot}</dt><dd>${val}</dd>${delta ? `<span class="delta">${delta}</span>` : ''}</div>`;
    $('e7Contas').innerHTML =
      linha('Receitas', fM(r.R), r.dR ? `<span class="${cls(r.dR)}">${fM(r.dR, true)}</span> face à proposta` : 'igual à proposta') +
      linha('Despesas', fM(r.D), r.D - ref.D ? `<span class="${cls(r.D - ref.D, true)}">${fM(r.D - ref.D, true)}</span> face à proposta` : 'igual à proposta') +
      linha('Saldo', `<span class="${r.S < 0 ? 'neg' : 'pos'}">${fM(r.S, true)}</span>`, `${fPct(r.Spct, 2, true)} do PIB`, 'total') +
      linha('Dívida', fPct(r.dividaPct, 1) + ' PIB', fPP(r.dividaPct - ref.dividaPct, 2) + ' face à proposta') +
      linha('Despesa líquida (regra europeia)', `<span class="${r.despesaLiquida.excede ? 'neg' : 'pos'}">${fPct(r.despesaLiquida.desvio, 2)} PIB</span>`, `limiar ${fPct(r.despesaLiquida.limiar, 1)} · simplificado`);
    $('e7Graf').innerHTML = G.divergentes([{ rotulo: 'Receitas', v: r.dR }, { rotulo: 'Despesas', v: r.D - ref.D, inverter: true }, { rotulo: 'Saldo', v: r.S, ghost: ref.S, cor: r.S < 0 ? 'var(--neg)' : 'var(--pos)' }], F);
    if (redesenhar || !G.moverPonto('e7Ponto', b.x, b.y)) {
      const pts = MED.partidos.map(p => { const q = bussolaDe(PACOTES[p].valores); return { x: q.x, y: q.y, tipo: 'pt', rotulo: p }; });
      pts.push({ x: b.x, y: b.y, tipo: 'sel', rotulo: 'Seleção', idPonto: 'e7Ponto', titulo: 'A tua seleção' });
      $('e7Bussola').innerHTML = svgBussola(pts, { id: 'bs7', desc: `A tua seleção: x ${b.x.toFixed(2)}, y ${b.y.toFixed(2)}.` }) + `<figcaption id="e7BsLeg"></figcaption>`;
    }
    $('e7BsLeg').textContent = `A tua seleção: horizontal ${b.x.toFixed(2)}, vertical ${b.y.toFixed(2)}. ${Bussola.descrever(b).frase}`;
    const lista = CAT.filter(m => sel[m.id] !== undefined);
    $('e7Lista').innerHTML = lista.length ? `<ul class="e7-sel">${lista.map(m => { const ps = (m.origem || []).map(o => o.partido).filter((v, i, a) => a.indexOf(v) === i); return `<li><span>${esc(m.nome)} <span class="mut">(${esc(ps.join(', '))})</span></span><span class="num">${fValor(m, sel[m.id])}</span></li>`; }).join('')}</ul>` : '<p class="peq mut">Seleciona medidas nos partidos à esquerda (ou acima, no telemóvel).</p>';
    $('e7Juntar').disabled = !n; $('e7Substituir').disabled = !n;
  }
  RENDER[6] = renderE7;

  function construirE6E7() {
    document.addEventListener('change', ev => {
      const t = ev.target;
      if (t.id === 'porta6' || t.id === 'porta7') { E.e5.revelar = t.checked; guardar(); RENDER[E.etapa](); const c = $(t.id); if (c) c.focus(); }
      if (t.dataset && t.dataset.e7) {
        const m = POR_ID[t.dataset.e7];
        if (t.checked) {
          /* Valor do partido desta caixa (o mesmo do pacote e da etiqueta); só sem valor do partido se usa a intensidade-padrão */
          const pk = PACOTES[t.dataset.partido];
          let v = pk ? pk.valores[m.id] : undefined;
          if (v === undefined) { const it = Partidos.ofertas(CAT, t.dataset.partido).filter(x => x.id === m.id && !x.fora)[0]; v = it ? it.valor : Partidos.valorPadrao(m); }
          E.e7.sel[m.id] = v;
          (m.incompativel || []).forEach(o => { if (E.e7.sel[o] !== undefined) { delete E.e7.sel[o]; avisarE7(`Retirámos "${POR_ID[o].nome}": não pode coexistir com "${m.nome}" (mesma base de IVA).`); } });
        } else delete E.e7.sel[m.id];
        document.querySelectorAll('[data-e7]').forEach(c => { c.checked = E.e7.sel[c.dataset.e7] !== undefined; });
        atualizarE7(); guardar();
      }
    });
    document.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.detalhe) { E.e5.a = 'atual'; E.e5.b = 'p:' + b.dataset.detalhe; guardar(); irPara(4, { foco: true }); return; }
      if (b.dataset.todas) {
        const pk = PACOTES[b.dataset.todas];
        Object.keys(pk.valores).forEach(id => { E.e7.sel[id] = pk.valores[id]; (POR_ID[id].incompativel || []).forEach(o => { if (E.e7.sel[o] !== undefined && pk.valores[o] === undefined) delete E.e7.sel[o]; }); });
        document.querySelectorAll('[data-e7]').forEach(c => { c.checked = E.e7.sel[c.dataset.e7] !== undefined; });
        atualizarE7(); guardar(); avisarE7(`Pacote do ${b.dataset.todas} selecionado (${Object.keys(pk.valores).length} medidas).`); return;
      }
      if (b.dataset.nenhuma) {
        Partidos.ofertas(CAT, b.dataset.nenhuma).forEach(it => { delete E.e7.sel[it.id]; });
        document.querySelectorAll('[data-e7]').forEach(c => { c.checked = E.e7.sel[c.dataset.e7] !== undefined; });
        atualizarE7(); guardar(); return;
      }
    });
    $('e7Limpar').addEventListener('click', () => { E.e7.sel = {}; document.querySelectorAll('[data-e7]').forEach(c => { c.checked = false; }); atualizarE7(); guardar(); });
    $('e7Juntar').addEventListener('click', () => {
      Object.keys(E.e7.sel).forEach(id => {
        (POR_ID[id].incompativel || []).forEach(o => { delete E.valores[o]; });
        E.valores[id] = E.e7.sel[id];
      });
      recalcular(); guardarJa();
      avisarE7(`Juntámos ${Object.keys(E.e7.sel).length} medidas ao teu orçamento. Saldo agora: ${fM(R.S, true)}. Podes ajustá-las em O meu orçamento.`);
    });
    $('e7Substituir').addEventListener('click', ev => {
      const b = ev.currentTarget;
      if (b.dataset.confirmar !== '1') { b.dataset.confirmar = '1'; b.textContent = 'Confirmar: substituir o meu orçamento'; setTimeout(() => { if (b.isConnected) { b.dataset.confirmar = ''; b.textContent = 'Substituir o meu orçamento por esta seleção'; } }, 5000); return; }
      b.dataset.confirmar = ''; b.textContent = 'Substituir o meu orçamento por esta seleção';
      E.valores = limparValores(E.e7.sel); recalcular(); guardarJa();
      avisarE7(`O teu orçamento passou a ser esta seleção. Saldo: ${fM(R.S, true)}.`);
    });
  }

  /* =========================================================
   * 9. Impressão e exportação
   * ========================================================= */
  const LIMITACOES = [
    'Efeito direto num ano (2027); sem efeitos na economia nem juros sobre a dívida nova do próprio ano.',
    'Totais das Administrações Públicas em contas nacionais, sem PRR (Quadro 3.1 do Relatório do OE 2027); PIB nominal oficial.',
    'Exercício académico com informação pública; não é uma ferramenta oficial nem recomenda voto.',
    'Muitos custos de medidas são ilustrativos; os efeitos indiretos não estão quantificados.',
    'A bússola é uma representação simplificada da orientação das escolhas; não é um teste científico nem uma recomendação de voto.'
  ];
  function resumoObjeto() {
    recalcular();
    const b = bussolaDe(E.valores);
    return {
      aplicacao: 'O meu orçamento de Estado', versaoDados: 1,
      anoReferencia: REF.ano, documento: REF.documento, estadoDocumento: REF.estado, otica: REF.otica,
      dataExportacao: new Date().toISOString(),
      referencia: { receitas: R.referencia.R, despesas: R.referencia.D, saldo: R.referencia.S, dividaPctPIB: R.referencia.dividaPct, pibNominal: REF.pib.v, unidade: 'M€' },
      pressupostos: R.pressupostos,
      medidas: R.linhas.map(l => ({ id: l.id, nome: l.nome, tipo: l.tipo, valor: l.valor, valorProposta: l.base, unidade: l.unidade,
        variacaoReceita: l.dR, variacaoDespesa: l.dD, financiamentoSemDivida: l.dF, efeitoSaldo: l.dS, contada: !l.ignorada,
        natureza: l.natureza, validacao: l.validacao, duracao: l.duracao, fontes: POR_ID[l.id].fonte })),
      resultados: { receitas: R.R, despesas: R.D, saldo: R.S, saldoPctPIB: Number(R.Spct.toFixed(3)), dividaPctPIB: Number(R.dividaPct.toFixed(3)),
        dividaM: R.dividaM, financiamentoAdicionalDivida: R.necessidadeAdicional, emissaoLiquida: R.emissao,
        efeitosPorDuracao: R.porDuracao, destinatarios: R.grupos, quotaIlustrativa: Number(R.quotaIlustrativa.toFixed(3)),
        jurosAdicionais: R.dJuros, despesaLiquida: R.despesaLiquida ? { desvioAcumuladoPctPIB: Number(R.despesaLiquida.desvio.toFixed(3)), limiarPctPIB: R.despesaLiquida.limiar, acimaDoLimiar: R.despesaLiquida.excede, nota: 'Cálculo simplificado (método do Quadro 3.4 do Relatório)' } : null, unidade: 'M€' },
      bussola: { x: Number(b.x.toFixed(3)), y: Number(b.y.toFixed(3)), consistenciaX: b.eixoX.nivel, consistenciaY: b.eixoY.nivel, nota: 'Representação simplificada; ver a página Metodologia da aplicação' },
      avisos: R.avisos.map(a => a.texto),
      limitacoes: LIMITACOES
    };
  }
  function resumoTexto() {
    const o = resumoObjeto(), r = o.resultados;
    const ls = [
      `O meu orçamento de Estado · OE ${o.anoReferencia}`,
      `Referência: ${o.documento} (${o.estadoDocumento})`,
      '',
      `Saldo: ${fM(r.saldo, true)} (${fPct(r.saldoPctPIB, 2, true)} do PIB) · proposta ${fM(o.referencia.saldo, true)}`,
      `Receitas: ${fM(r.receitas)} (${fM(R.dR, true)}) · Despesas: ${fM(r.despesas)} (${fM(R.dD, true)})`,
      `Dívida: ${fPct(r.dividaPctPIB, 1)} do PIB (proposta ${fPct(o.referencia.dividaPctPIB, 1)}) · financiamento adicional por dívida ${fM(r.financiamentoAdicionalDivida, true)}`,
      `Bússola (simplificada): x ${o.bussola.x}, y ${o.bussola.y}`,
      '',
      'Medidas:'
    ];
    if (!o.medidas.length) ls.push('- Nenhuma (igual à proposta)');
    o.medidas.forEach(m => { const md = POR_ID[m.id]; ls.push(`- ${m.nome}: ${fValor(md, m.valor)} → saldo ${fM(m.efeitoSaldo, true)}${m.financiamentoSemDivida ? ', dívida ' + fM(-m.financiamentoSemDivida, true) : ''} [${m.natureza}]${m.contada ? '' : ' (não contada: incompatível)'}`); });
    ls.push('', `Pressupostos: PIB ${agrupar(o.pressupostos.pib, 0)} M€; partida ${o.pressupostos.partida}; risco ${o.pressupostos.risco}; prudência ${o.pressupostos.prudencia ? 'sim' : 'não'}.`, '', 'Limitações:');
    o.limitacoes.forEach(l => ls.push('- ' + l));
    return ls.join('\n');
  }
  function csvTexto() {
    const o = resumoObjeto();
    const q = v => { const s = String(v === undefined || v === null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const num = v => String(Math.round(v * 100) / 100).replace('.', ',');
    const ls = [['secao', 'id', 'nome', 'tipo', 'valor', 'valor_proposta', 'unidade', 'var_receita_MEUR', 'var_despesa_MEUR', 'financ_sem_divida_MEUR', 'efeito_saldo_MEUR', 'natureza', 'validacao', 'duracao', 'contada'].join(';')];
    o.medidas.forEach(m => ls.push(['medida', m.id, m.nome, m.tipo, num(m.valor), num(m.valorProposta), m.unidade, num(m.variacaoReceita), num(m.variacaoDespesa), num(m.financiamentoSemDivida), num(m.efeitoSaldo), m.natureza, m.validacao, m.duracao, m.contada ? 'sim' : 'nao'].map(q).join(';')));
    const r = o.resultados;
    [['receitas_MEUR', r.receitas], ['despesas_MEUR', r.despesas], ['saldo_MEUR', r.saldo], ['saldo_pct_PIB', r.saldoPctPIB], ['divida_pct_PIB', r.dividaPctPIB], ['financ_adicional_divida_MEUR', r.financiamentoAdicionalDivida], ['bussola_x', o.bussola.x], ['bussola_y', o.bussola.y]]
      .forEach(([k, v]) => ls.push(['resultado', k, '', '', num(v)].map(q).join(';')));
    Object.keys(o.pressupostos).forEach(k => ls.push(['pressuposto', k, '', '', typeof o.pressupostos[k] === 'number' ? num(o.pressupostos[k]) : String(o.pressupostos[k])].map(q).join(';')));
    ls.push(['meta', 'ano_referencia', String(o.anoReferencia)].map(q).join(';'));
    ls.push(['meta', 'otica', o.otica].map(q).join(';'));
    o.limitacoes.forEach((l, i) => ls.push(['limitacao', String(i + 1), l].map(q).join(';')));
    return '﻿' + ls.join('\r\n');
  }
  async function descarregar(nome, mime, texto, aviso) {
    const msg = t => { if (aviso) aviso(t); else $('xMsg').textContent = t; };
    if (EM_MOLDURA) {
      const res = await entregarFicheiro(nome, texto);
      if (res === 'guardado') { msg(`Ficheiro "${nome}" entregue.`); return; }
      if (res === 'recusado') return;
      mostrarTexto(texto); return;
    }
    try {
      const blob = new Blob([texto], { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = nome;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      msg(`Ficheiro "${nome}" gerado.`);
    } catch (e) { mostrarTexto(texto); }
  }
  function mostrarTexto(t) { const x = $('xTexto'); x.hidden = false; x.value = t; x.focus(); x.select(); }
  $('xJson').addEventListener('click', () => descarregar('orcamento-2027.json', 'application/json', JSON.stringify(resumoObjeto(), null, 2)));
  $('xCsv').addEventListener('click', () => descarregar('orcamento-2027.csv', 'text/csv;charset=utf-8', csvTexto()));

  /* ---------- O meu orçamento: guardar o cenário em ficheiro e carregá-lo de novo ---------- */
  const nomeFicheiroCenario = ext => `meu-cenario-OE2027-${new Date().toISOString().slice(0, 10)}.${ext}`;
  $('e3FichJson').addEventListener('click', () => descarregar(nomeFicheiroCenario('json'), 'application/json', JSON.stringify(resumoObjeto(), null, 2), avisar));
  $('e3FichCsv').addEventListener('click', () => descarregar(nomeFicheiroCenario('csv'), 'text/csv;charset=utf-8', csvTexto(), avisar));
  $('e3FichEntrada').addEventListener('change', ev => {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { avisar('O ficheiro é demasiado grande para ser um cenário desta aplicação (máximo 2 MB).'); return; }
    const leitor = new FileReader();
    leitor.onerror = () => avisar('Não foi possível ler o ficheiro.');
    leitor.onload = () => {
      let c;
      try { c = CenarioFicheiro.lerCenario(leitor.result, f.name, CAT, REF); }
      catch (e) { avisar(`Não foi possível carregar "${f.name}": ${e.message}`); return; }
      E.valores = c.valores;
      E.pressupostos = c.pressupostos;
      const agora = new Date();
      E.guardados.push({ id: 'f' + agora.getTime(), nome: `${c.nome} (ficheiro)`, data: agora.toISOString(), valores: Object.assign({}, c.valores), pressupostos: Object.assign({}, c.pressupostos) });
      if (E.guardados.length > 12) E.guardados.shift();
      sincronizarControlos(); sincronizarPressupostos(); recalcular();
      if (RENDER[E.etapa]) RENDER[E.etapa]();
      atualizarFaixa();
      const partes = [`Carregado "${f.name}": ${c.aplicadas} medida${c.aplicadas === 1 ? '' : 's'} aplicada${c.aplicadas === 1 ? '' : 's'}`];
      if (c.ignoradas.length) partes.push(`${c.ignoradas.length} ignorada${c.ignoradas.length === 1 ? '' : 's'} por não existir${c.ignoradas.length === 1 ? '' : 'em'} neste catálogo`);
      if (c.ajustadas.length) partes.push(`${c.ajustadas.length} ajustada${c.ajustadas.length === 1 ? '' : 's'} aos limites dos controlos`);
      let txt = partes.join('; ') + '. Também ficou disponível no Comparador.';
      if (c.saldoFicheiro !== null && Math.abs(c.saldoFicheiro - R.S) > 1) txt += ` O saldo recalculado (${fM(R.S, true)}) difere do gravado no ficheiro (${fM(c.saldoFicheiro, true)}): os dados ou o cálculo mudaram desde então.`;
      avisar(txt);
    };
    leitor.readAsText(f, 'utf-8');
  });
  $('xCopiar').addEventListener('click', () => {
    const t = resumoTexto();
    const falha = () => { mostrarTexto(t); $('xMsg').textContent = 'Texto selecionado: copia com Ctrl+C ou Cmd+C.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => { $('xMsg').textContent = 'Resumo copiado.'; }, falha);
    else falha();
  });

  /* ---------------------------------------------------------
   * Relatórios em PDF (etapas 3 a 6)
   * Estrutura inspirada nos relatórios orçamentais (capa, índice, capítulos numerados,
   * quadros e gráficos numerados com fonte), sem imitar a identidade de nenhuma entidade.
   * Localmente: janela de impressão do navegador ("Guardar como PDF").
   * Dentro do visualizador de artefactos: ficheiro HTML pronto a imprimir, entregue pela capacidade "downloads".
   * --------------------------------------------------------- */
  const URL_PUBLICA = 'https://myoe.joaorosario.pt/';
  function urlInicio() {
    if (EM_MOLDURA || !/^https?:$/.test(location.protocol)) return URL_PUBLICA;
    return location.href.split('#')[0] + '#inicio';
  }
  const TIPOS_REL = {
    perfil: { titulo: 'Relatório do perfil orçamental', curto: 'Perfil orçamental', etapa: 3, ficheiro: 'perfil-orcamental' },
    comparador: { titulo: 'Comparação de cenários orçamentais', curto: 'Comparador', etapa: 4, ficheiro: 'comparador' },
    partidos: { titulo: 'O meu orçamento e o orçamento dos partidos', curto: 'Orçamento dos partidos', etapa: 5, ficheiro: 'orcamento-dos-partidos' },
    combinar: { titulo: 'Orçamento com propostas combinadas', curto: 'Combinar propostas', etapa: 6, ficheiro: 'combinar-propostas' },
    impacto: { titulo: 'O impacto do Orçamento do Estado na minha vida', curto: 'O impacto na minha vida', etapa: 7, ficheiro: 'impacto-na-minha-vida', pessoal: true },
    completo: { titulo: 'Análise completa: o meu Orçamento do Estado e o impacto na minha vida', curto: 'Análise completa', etapa: 7, ficheiro: 'analise-completa', pessoal: true }
  };
  let nomeRelatorio = ''; /* lembrado só durante a visita */
  const FONTE_PADRAO = 'Relatório da Proposta de Orçamento do Estado para 2027 (Ministério das Finanças); cálculos MyOE2027.';
  function dataLonga() { return new Date().toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function criarNumeracao(base) {
    const n = { Quadro: {}, 'Gráfico': {} };
    const bloco = (tipo, cap, titulo, corpo, fonte, classe) => {
      cap += base || 0;
      n[tipo][cap] = (n[tipo][cap] || 0) + 1;
      return `<figure class="rel-fig ${classe}"><figcaption><b>${tipo} ${cap}.${n[tipo][cap]}</b> ${esc(titulo)}</figcaption><div class="rel-fig-c">${corpo}</div>${fonte ? `<p class="rel-fonte">Fonte: ${fonte}</p>` : ''}</figure>`;
    };
    return { q: (c, t, h, f) => bloco('Quadro', c, t, h, f, 'rel-quadro'), g: (c, t, h, f) => bloco('Gráfico', c, t, h, f, 'rel-graf') };
  }
  function capitulo(n, titulo, corpo, novaPagina, antes) {
    return `<section class="rel-cap${novaPagina ? ' rel-nova' : ''}">${antes || ''}<h2><span class="rel-cap-n">${n}</span>${esc(titulo)}</h2>${corpo}</section>`;
  }
  /* Copia um bloco já desenhado na página, sem botões nem campos (as caixas assinaladas ficam como ☑) */
  function clonar(id) {
    const el = $(id); if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('button, select, textarea, .so-local, .so-moldura, .rel-barra, .vh').forEach(x => x.remove());
    c.querySelectorAll('input').forEach(x => { const s = document.createElement('span'); s.textContent = x.type === 'checkbox' ? (x.checked ? '☑ ' : '☐ ') : (x.value || ''); x.replaceWith(s); });
    c.querySelectorAll('details').forEach(d => d.setAttribute('open', ''));
    c.querySelectorAll('[id]').forEach(x => { if (!(x instanceof SVGElement)) x.removeAttribute('id'); });
    c.querySelectorAll('[hidden]').forEach(x => x.remove());
    /* uma tabela tem de levar o seu <table>; sem ele, as linhas iriam parar à moldura do relatório */
    if (c.tagName === 'TABLE') { c.removeAttribute('id'); c.classList.add('rel-t'); return `<div class="rel-tabela">${c.outerHTML}</div>`; }
    return c.innerHTML;
  }
  function tabelaRel(cab, linhas, classes) {
    classes = classes || [];
    return `<table class="rel-t"><thead><tr>${cab.map((h, i) => `<th class="${classes[i] || ''}">${h}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr${l.classe ? ` class="${l.classe}"` : ''}>${(l.c || l).map((v, i) => `<td class="${classes[i] || ''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function capa(tipo, nome) {
    const T = TIPOS_REL[tipo];
    return `<section class="rel-capa">
      <div class="rel-capa-topo"><span class="rel-selo">OE<br>27</span><span class="rel-capa-app">MyOE2027</span><span class="rel-capa-tag">Exercício académico</span></div>
      <div class="rel-capa-faixa" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <p class="rel-capa-sobre">Orçamento do Estado para 2027</p>
      <h1>O meu Orçamento do Estado para 2027</h1>
      <p class="rel-capa-sub">${esc(T.titulo)}</p>
      <dl class="rel-capa-autor"><dt>Preparado por</dt><dd>${esc(nome)}</dd><dt>Data</dt><dd>${dataLonga()}</dd><dt>Documento de referência</dt><dd>${esc(REF.documento)}</dd></dl>
      <p class="rel-capa-aviso">Resulta de um exercício académico criado com a app <a href="${esc(urlInicio())}">MyOE2027</a>, a partir de informação pública. Não é um documento oficial e não está associado a nenhuma entidade pública nem partido.</p>
    </section>`;
  }
  function indice(caps, nota) {
    let k = 0;
    return `<section class="rel-indice"><h2>Índice</h2><ol>${caps.map(c => typeof c === 'object' ? `<li class="rel-ind-parte">${esc(c.parte)}</li>` : `<li><span>${++k}</span>${esc(c)}</li>`).join('')}</ol>
      <p class="rel-nota">${nota || 'Valores em milhões de euros (M€), salvo indicação em contrário.'} Os totais podem não coincidir com a soma das parcelas por arredondamento. Cada valor tem natureza indicada: oficial, estimado, calculado ou ilustrativo.</p></section>`;
  }
  function kpisRel(r) {
    const ref = r.referencia;
    return `<div class="rel-kpis">${[
      ['Receitas', fM(r.R), `${fM(r.dR, true)} face à proposta`, 'k-rec'],
      ['Despesas', fM(r.D), `${fM(r.D - ref.D, true)} face à proposta`, 'k-desp'],
      ['Saldo orçamental', fM(r.S, true), `${fPct(r.Spct, 2, true)} do PIB`, r.S < 0 ? 'k-neg' : 'k-pos'],
      ['Dívida pública', fPct(r.dividaPct, 1), `do PIB · proposta ${fPct(ref.dividaPct, 1)}`, 'k-div']
    ].map(k => `<div class="rel-kpi ${k[3]}"><span>${k[0]}</span><b>${k[1]}</b><small>${k[2]}</small></div>`).join('')}</div>`;
  }

  function relatorioPerfil(base) {
    recalcular();
    const r = R, ref = r.referencia, N = criarNumeracao(base);
    const b = bussolaDe(E.valores), d = Bussola.descrever(b), v = verificacoes(r);
    const linhas = r.linhas.filter(l => !l.ignorada);
    const dl = r.despesaLiquida;
    const jurosTot = REF.juros.v2027.v + (r.dJuros || 0);
    const catNome = id => (MED.categorias.filter(c => c.id === id)[0] || {}).nome || id;
    const caps = ['Sumário executivo', 'Contas das Administrações Públicas', 'Medidas de política orçamental', 'Riscos e regras orçamentais', 'Perfil orçamental e destinatários', 'Pressupostos, limitações e fontes'];

    const mensagens = [
      `O saldo orçamental de 2027 passa de ${fM(ref.S, true)} na proposta do Governo para ${fM(r.S, true)} (${fPct(r.Spct, 2, true)} do PIB).`,
      linhas.length ? `Foram alteradas ${linhas.length} medida${linhas.length > 1 ? 's' : ''}: as receitas variam ${fM(r.dR, true)} e as despesas ${fM(r.D - ref.D, true)}.` : 'Não foi alterada nenhuma medida: o orçamento coincide com a proposta.',
      `A dívida pública fica em ${fPct(r.dividaPct, 1)} do PIB no fim de 2027 (${fPct(REF.divida.pct2026.v, 1)} em 2026; ${fPct(ref.dividaPct, 1)} na proposta).`,
      dl ? `Regra europeia da despesa líquida (indicador simplificado): desvio acumulado de ${fPct(dl.desvio, 2)} do PIB, ${dl.excede ? 'acima' : 'abaixo'} do limiar de ${fPct(dl.limiar, 1)}.` : '',
      `Bússola orçamental: ${d.frase}`,
      r.quotaIlustrativa > 0.005 ? `${fPct(r.quotaIlustrativa * 100, 0)} do efeito das medidas assenta em custos ilustrativos, sem estimativa oficial.` : ''
    ].filter(Boolean);
    const c1 = kpisRel(r) + `<h3>Principais mensagens</h3><ul class="rel-msg">${mensagens.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` +
      N.g(1, 'Receitas, despesas, saldo e financiamento: variação face à proposta (M€)', G.divergentes([
        { rotulo: 'Variação das receitas', v: r.dR },
        { rotulo: 'Variação das despesas', v: r.D - ref.D, inverter: true },
        { rotulo: 'Saldo', v: r.S, ghost: ref.S, cor: r.S < 0 ? 'var(--neg)' : 'var(--pos)', destaque: true },
        { rotulo: 'Financiamento por dívida', v: r.necessidadeAdicional, inverter: true }
      ], F), 'cálculos MyOE2027 sobre a proposta do OE 2027. O traço vertical no saldo marca a proposta.');

    const pct = x => fPct(x / r.pressupostos.pib * 100, 1);
    const linhaAg = (nome, a, b2, inv) => ({ c: [nome, fM(a), fM(b2), `<span class="${cls(b2 - a, inv)}">${fM(b2 - a, true)}</span>`, pct(b2)] });
    const c2 = N.q(2, 'Principais agregados orçamentais das Administrações Públicas em 2027',
      tabelaRel(['', 'Proposta OE 2027', 'O meu orçamento', 'Diferença', '% do PIB'], [
        linhaAg('Receita total', ref.R, r.R),
        linhaAg('Despesa total', ref.D, r.D, true),
        { c: ['<b>Saldo orçamental</b>', `<b>${fM(ref.S, true)}</b>`, `<b>${fM(r.S, true)}</b>`, `<span class="${cls(r.S - ref.S)}">${fM(r.S - ref.S, true)}</span>`, `<b>${fPct(r.Spct, 2, true)}</b>`], classe: 'rel-destaque' },
        linhaAg('Juros', REF.juros.v2027.v, jurosTot, true),
        { c: ['Saldo primário (saldo + juros)', fM(ref.S + REF.juros.v2027.v, true), fM(r.S + jurosTot, true), fM(r.S + jurosTot - ref.S - REF.juros.v2027.v, true), fPct((r.S + jurosTot) / r.pressupostos.pib * 100, 1, true)] },
        { c: ['Necessidades líquidas de financiamento', fM(ref.emissao), fM(r.emissao), fM(r.emissao - ref.emissao, true), '—'] },
        { c: ['Dívida pública (% do PIB)', fPct(ref.dividaPct, 1), fPct(r.dividaPct, 1), fPP(r.dividaPct - ref.dividaPct, 2), '—'] }
      ], ['', 'n', 'n', 'n', 'n']), FONTE_PADRAO + ' Contas nacionais, sem PRR; saldo primário e diferenças calculados.') +
      N.g(2, 'Receitas e despesas: proposta e o meu orçamento', G.barrasRD(REF, r, F), FONTE_PADRAO) +
      N.g(2, 'Evolução da dívida pública e do saldo orçamental (% do PIB)', G.evolucao(REF, r, F), 'Relatório do OE 2027, Quadros 3.1 e 3.6 (2024–2025 observados, 2026 estimativa, 2027 proposta); ponto escuro: o meu orçamento.') +
      `<div class="rel-par">` +
      N.g(2, 'Em cada 100 € de despesa (proposta)', G.waffle(REF.despesa.componentes, F, { manter: ['prestDinheiro', 'pessoal', 'ci', 'fbcf', 'juros'] }), 'Quadro 3.1; partes calculadas.') +
      N.g(2, 'Em cada 100 € de receita (proposta)', G.waffle(REF.receita.componentes, F, { manter: ['indiretos', 'contrib', 'diretos', 'vendas'] }), 'Quadro 3.1; partes calculadas.') + `</div>`;

    const porArea = {};
    linhas.filter(l => l.tipo !== 'financiamento').forEach(l => { porArea[l.categoria] = (porArea[l.categoria] || 0) + l.dS; });
    const areas = MED.categorias.filter(c => porArea[c.id] !== undefined && Math.abs(porArea[c.id]) > 0.5).map(c => ({ rotulo: c.nome, v: porArea[c.id] }));
    const top = linhas.slice().sort((a, b2) => Math.abs(b2.dS) - Math.abs(a.dS)).slice(0, 10).filter(l => Math.abs(l.dS) > 0.5).map(l => ({ rotulo: l.nome, v: l.dS }));
    const c3 = (linhas.length ? N.q(3, 'Medidas de política orçamental face à proposta',
      tabelaRel(['Medida', 'Área', 'Escolha', 'Receita', 'Despesa', 'Efeito no saldo', 'Natureza'], linhas.map(l => [
        esc(l.nome), esc(catNome(l.categoria)), fValor(POR_ID[l.id], l.valor), fM(l.dR, true), fM(l.dD, true), `<span class="${cls(l.dS)}">${fM(l.dS, true)}</span>`, `<span class="etq etq-${l.natureza}">${l.natureza}</span>`
      ]).concat([{ c: ['<b>Total</b>', '', '', `<b>${fM(r.dR, true)}</b>`, `<b>${fM(r.D - ref.D, true)}</b>`, `<b>${fM(linhas.reduce((a, l) => a + l.dS, 0), true)}</b>`, ''], classe: 'rel-destaque' }]),
      ['', '', 'n', 'n', 'n', 'n', '']), 'catálogo de medidas MyOE2027; cada medida tem fonte e método na página Fontes da aplicação. Efeito direto num ano.')
      : '<p>Não foram alteradas medidas face à proposta do Governo.</p>') +
      (areas.length ? N.g(3, 'Efeito no saldo por área (M€)', G.divergentes(areas, F), 'cálculos MyOE2027. Positivo: melhora o saldo; negativo: piora.') : '') +
      (top.length > 1 ? N.g(3, 'As medidas com maior efeito no saldo (M€)', G.divergentes(top, F), 'cálculos MyOE2027.') : '');

    const ESTADO = { ok: 'Cumpre', atencao: 'Atenção', falha: 'Não cumpre', info: 'Nota' };
    const c4 = (dl ? N.q(4, 'Regra europeia da despesa líquida (indicador simplificado)', tabelaRel(['Indicador', 'Proposta', 'O meu orçamento'], [
        ['Crescimento da despesa líquida em 2027', fPct(REF.despesaLiquida.crescimento2027.v, 1), fPct(dl.crescimento, 2)],
        ['Crescimento recomendado pelo Conselho da UE', fPct(REF.despesaLiquida.recomendado2027.v, 1), fPct(REF.despesaLiquida.recomendado2027.v, 1)],
        ['Desvio acumulado (% do PIB)', fPct(REF.despesaLiquida.desvioAposDefesa.v, 1), `<b>${fPct(dl.desvio, 2)}</b>`],
        ['Limiar de desvio significativo (% do PIB)', fPct(dl.limiar, 1), fPct(dl.limiar, 1)],
        ['Margem até ao limiar', '—', `<span class="${dl.margem < 0 ? 'neg' : 'pos'}">${fM(dl.margem, true)}</span>`]
      ], ['', 'n', 'n']), 'Relatório do OE 2027 (Quadro 3.4); CFP, Relatório 08/2026; cálculo simplificado MyOE2027 (exclui medidas pontuais, defesa, combate à fraude e receitas não fiscais).') : '') +
      N.q(4, 'Verificações orçamentais', tabelaRel(['Situação', 'Descrição'], v.map(x => [`<span class="rel-estado e-${x[0]}">${ESTADO[x[0]] || x[0]}</span>`, esc(x[1])])), 'regras do Tratado e da UE aplicadas ao cálculo direto MyOE2027.') +
      N.q(4, 'Efeito no saldo por duração das medidas', tabelaRel(['Duração', 'Efeito no saldo de 2027', 'Repete-se em 2028?'], [
        ['Permanente', fM(r.porDuracao.permanente || 0, true), 'Sim'],
        ['Temporária', fM(r.porDuracao.temporaria || 0, true), 'Durante a vigência'],
        ['Pontual', fM(r.porDuracao.pontual || 0, true), 'Não']
      ], ['', 'n', '']), 'cálculos MyOE2027.') +
      `<p>Cenário de risco considerado: <b>${esc(R.risco.nome)}</b>. Subida das taxas de juro: <b>${r.pressupostos.jurosPb || 0} pb</b>${r.dJuros ? ` (+${fM(r.dJuros)} em juros)` : ''}. Ponto de partida: <b>${esc(R.partidaNome)}</b>.</p>`;

    const c5 = `<div class="rel-par">` +
      N.g(5, 'Bússola orçamental (representação simplificada)', svgBussola([{ x: b.x, y: b.y, tipo: 'tu', rotulo: 'Tu' }], { id: 'relbs', desc: d.frase }), 'método MyOE2027 (página Metodologia, §5). Não é um teste científico nem uma recomendação de voto.') +
      `<div class="rel-texto"><p class="rel-frase">${esc(d.frase)}</p><p>Coordenadas: horizontal ${b.x >= 0 ? '+' : '−'}${Math.abs(b.x).toFixed(2)} (−1 famílias, +1 empresas); vertical ${b.y >= 0 ? '+' : '−'}${Math.abs(b.y).toFixed(2)} (−1 contenção, +1 mais despesa). Consistência: ${b.eixoX.nivel} no eixo horizontal, ${b.eixoY.nivel} no vertical.</p></div></div>` +
      N.g(5, 'Destinatários diretos das medidas (M€)', barrasGrupos([r.grupos]), 'classificação simplificada MyOE2027; não é uma análise de incidência.');

    const c6 = `<h3>Pressupostos</h3><ul><li>PIB nominal: ${agrupar(r.pressupostos.pib, 0)} M€.</li><li>Ponto de partida: ${esc(R.partidaNome)}.</li><li>Cenário de risco: ${esc(R.risco.nome)}.</li><li>Prudência: ${r.pressupostos.prudencia ? 'ativa' : 'desligada'}.</li></ul>` +
      `<h3>Limitações</h3><ul>${LIMITACOES.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` +
      `<h3>Fontes</h3><ol class="rel-fontes">${Object.keys(FONTES).map(k => { const f = FONTES[k]; return `<li>${esc(f.entidade)}, ${f.url ? `<a href="${esc(f.url)}">${esc(f.titulo)}</a>` : esc(f.titulo)} (${esc(f.publicacao)}).</li>`; }).join('')}</ol>`;

    return { caps, cs: [c1, c2, c3, c4, c5, c6], nova: () => true };
  }

  function relatorioClonado(tipo, base) {
    const N = criarNumeracao(base);
    const notaPartidos = 'Orçamentos construídos a partir das propostas de alteração entregues até 6 de novembro de 2026 e de anúncios anteriores, tal como noticiados, ainda não conferidos com os textos da Assembleia da República. Quando a proposta indica um valor usa-se esse valor; caso contrário, nos controlos de intervalo usa-se uma intensidade-padrão de 25% da amplitude, igual para todos os partidos. A bússola mostra a direção das medidas, não a ideologia de um partido.';
    let caps, cs;
    if (tipo === 'comparador') {
      RENDER[4]();
      const nA = $('e5A').selectedOptions[0] ? $('e5A').selectedOptions[0].textContent : 'A', nB = $('e5B').selectedOptions[0] ? $('e5B').selectedOptions[0].textContent : 'B';
      caps = ['Cenários comparados', 'Medidas e orientação', 'Notas'];
      cs = [
        `<p>Cenário A: <b>${esc(nA)}</b>. Cenário B: <b>${esc(nB)}</b>.</p>` + N.q(1, 'Resultados dos dois cenários', clonar('e5Tabela'), FONTE_PADRAO),
        N.q(2, 'Medidas diferentes entre os cenários', clonar('e5Diferencas'), 'catálogo de medidas MyOE2027.') +
        `<div class="rel-par">` + N.g(2, 'Os dois cenários na bússola orçamental', clonar('e5Bussola'), 'método MyOE2027 (representação simplificada).') +
        N.g(2, 'Destinatários diretos (M€)', clonar('e5Grupos'), 'classificação simplificada MyOE2027.') + `</div>`,
        `<ul>${LIMITACOES.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
      ];
    } else if (tipo === 'partidos') {
      RENDER[5]();
      caps = ['Resultados lado a lado', 'Medida a medida', 'Como foram construídos estes orçamentos'];
      cs = [
        N.q(1, 'O meu orçamento, a proposta e o orçamento de cada partido', clonar('e6Tabela'), FONTE_PADRAO + ' Propostas de alteração e anúncios dos partidos (imprensa).') +
        `<div class="rel-par">` + N.g(1, 'Saldo orçamental de cada orçamento (M€)', clonar('e6Saldos'), 'cálculos MyOE2027.') +
        N.g(1, 'Todos os orçamentos na bússola orçamental', clonar('e6Bussola'), 'método MyOE2027 (representação simplificada).') + `</div>`,
        N.q(2, 'Valor de cada medida em cada orçamento', clonar('e6Matriz'), 'catálogo MyOE2027; * intensidade-padrão do simulador.'),
        `<p>${esc(notaPartidos)}</p><ul>${LIMITACOES.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
      ];
    } else {
      RENDER[6]();
      const sel = E.e7.sel, r7 = Motor.calcular(REF, CAT, sel, pressupostosIniciais()), ref = r7.referencia;
      const dePartido = id => MED.partidos.filter(p => (POR_ID[id].origem || []).some(o => o.partido === p)).join(', ');
      const ids = Object.keys(sel);
      caps = ['Medidas escolhidas', 'Resultado', 'Notas'];
      cs = [
        (ids.length ? N.q(1, 'Medidas escolhidas a partir das propostas dos partidos', tabelaRel(['Medida', 'Proposta por', 'Escolha', 'Efeito no saldo'],
          r7.linhas.map(l => [esc(l.nome), esc(dePartido(l.id)), fValor(POR_ID[l.id], l.valor), `<span class="${cls(l.dS)}">${fM(l.dS, true)}</span>`]), ['', '', 'n', 'n']),
          'propostas de alteração e anúncios dos partidos (imprensa, não validados); catálogo MyOE2027.') : '<p>Nenhuma medida selecionada: o resultado coincide com a proposta do Governo.</p>'),
        kpisRel(r7) + N.q(2, 'Contas do orçamento combinado', tabelaRel(['', 'Proposta OE 2027', 'Orçamento combinado', 'Diferença'], [
          ['Receita total', fM(ref.R), fM(r7.R), fM(r7.R - ref.R, true)],
          ['Despesa total', fM(ref.D), fM(r7.D), fM(r7.D - ref.D, true)],
          { c: ['<b>Saldo orçamental</b>', fM(ref.S, true), `<b>${fM(r7.S, true)}</b>`, `<span class="${cls(r7.S - ref.S)}">${fM(r7.S - ref.S, true)}</span>`], classe: 'rel-destaque' },
          ['Saldo (% do PIB)', fPct(ref.Spct, 2, true), fPct(r7.Spct, 2, true), fPP(r7.Spct - ref.Spct, 2)],
          ['Dívida pública (% do PIB)', fPct(ref.dividaPct, 1), fPct(r7.dividaPct, 1), fPP(r7.dividaPct - ref.dividaPct, 2)]
        ], ['', 'n', 'n', 'n']), FONTE_PADRAO) +
        N.g(2, 'Receitas e despesas: proposta e orçamento combinado', G.barrasRD(REF, r7, F), FONTE_PADRAO) +
        `<div class="rel-par">` + N.g(2, 'Efeito de cada medida no saldo (M€)', r7.linhas.length ? G.divergentes(r7.linhas.map(l => ({ rotulo: l.nome, v: l.dS })), F) : '<p>Sem medidas.</p>', 'cálculos MyOE2027.') +
        N.g(2, 'Posição na bússola orçamental', clonar('e7Bussola'), 'método MyOE2027 (representação simplificada).') + `</div>`,
        `<p>${esc(notaPartidos)}</p><ul>${LIMITACOES.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
      ];
    }
    return { caps, cs, nova: i => i === 0 };
  }
  /* Junta uma ou mais partes num só corpo, com capítulos numerados de seguida e um índice comum */
  function montarRelatorio(construtores, nota) {
    let base = 0;
    const partes = construtores.map((f, k) => {
      const p = f(base); base += p.caps.length; p.ordem = k; return p;
    });
    const varias = partes.length > 1, ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
    const capsInd = [];
    let n = 0, corpo = '';
    partes.forEach((p, k) => {
      if (varias) capsInd.push({ parte: `Parte ${ROM[k]} · ${p.titulo}` });
      p.caps.forEach((c, i) => {
        capsInd.push(c); n++;
        const antes = varias && i === 0 ? `<p class="rel-parte">Parte ${ROM[k]} · ${esc(p.titulo)}</p>` : '';
        corpo += capitulo(n, c, p.cs[i], varias ? i === 0 || p.nova(i) : p.nova(i), antes);
      });
    });
    return { caps: capsInd, corpo: indice(capsInd, nota) + corpo };
  }
  function parteNaoConsultada(titulo, texto) {
    return () => ({ titulo, caps: [titulo], cs: [`<p>${esc(texto)}</p>`], nova: () => true });
  }

  /* extra: construtor do conteúdo pessoal da etapa 7, fornecido por js/impacto-ui.js no momento do pedido.
   * Recebe (N, H) — numeração e ajudas — e devolve { caps, cs, nova }. Não fica guardado. */
  function construirRelatorio(tipo, nome, extra) {
    tipo = TIPOS_REL[tipo] ? tipo : 'perfil';
    if (TIPOS_REL[tipo].pessoal && typeof extra !== 'function') tipo = 'perfil';
    nome = (nome || '').trim() || 'Utilizador da app';
    const T = TIPOS_REL[tipo];
    const H = { tabela: tabelaRel, esc: esc, fM: fM, fPct: fPct, kpis: kpisRel };
    const pessoal = base => Object.assign({ titulo: TIPOS_REL.impacto.curto }, extra(criarNumeracao(base), H));
    let construtores;
    if (tipo === 'perfil') construtores = [relatorioPerfil];
    else if (tipo === 'impacto') construtores = [pessoal];
    else if (tipo === 'completo') {
      construtores = [
        base => Object.assign({ titulo: 'Perfil orçamental' }, relatorioPerfil(base)),
        base => Object.assign({ titulo: 'Comparador' }, relatorioClonado('comparador', base)),
        E.e5.revelar ? base => Object.assign({ titulo: 'Orçamento dos partidos' }, relatorioClonado('partidos', base))
          : parteNaoConsultada('Orçamento dos partidos', 'Etapa não consultada: a origem partidária das medidas não foi revelada.'),
        E.e5.revelar ? base => Object.assign({ titulo: 'Combinar propostas' }, relatorioClonado('combinar', base))
          : parteNaoConsultada('Combinar propostas', 'Etapa não consultada: a origem partidária das medidas não foi revelada.'),
        pessoal
      ];
    } else construtores = [base => relatorioClonado(tipo, base)];
    const conteudo = montarRelatorio(construtores, tipo === 'impacto' ? 'Valores em euros por ano, salvo indicação em contrário (as contas do Estado estão em M€).' : tipo === 'completo' ? 'Partes I a IV: valores em milhões de euros (M€). Parte V: valores em euros por ano, salvo indicação em contrário.' : '');
    const cab = `MyOE2027 · ${T.curto} · ${nome}`.replace(/["\\]/g, '');
    $('relatorio').innerHTML = `
      <style>@page { @top-right { content: "${cab}"; } } @page :first { @top-right { content: none; } @top-left { content: none; } }</style>
      <div class="rel-rod">Resulta de um exercício académico criado com a app <a href="${esc(urlInicio())}">MyOE2027</a> · ${esc(nome)} · ${dataLonga()}</div>
      <table class="rel-moldura"><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>
        ${capa(tipo, nome)}
        ${conteudo.corpo}
        <p class="rel-fim">Fim do relatório. Resulta de um exercício académico criado com a app <a href="${esc(urlInicio())}">MyOE2027</a>.</p>
      </td></tr></tbody></table>`;
    $('relatorio').dataset.tipo = tipo;
    return conteudo;
  }
  function cssDaPagina() {
    let t = '';
    for (const sh of Array.from(document.styleSheets)) { try { for (const r of Array.from(sh.cssRules)) t += r.cssText + '\n'; } catch (e) { /* folha inacessível */ } }
    return t;
  }
  function documentoRelatorio(tipo, nome) {
    const T = TIPOS_REL[tipo];
    return `<!doctype html><html lang="pt-PT" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(T.titulo)} · ${esc(nome)} · MyOE2027</title><style>${cssDaPagina()}</style></head><body class="so-relatorio">` +
      `<p class="rel-instr">Para guardar em PDF: abre a janela de impressão (Ctrl+P ou Cmd+P) e escolhe "Guardar como PDF". Ativa "Gráficos de fundo" para manter as cores.</p>` +
      $('relatorio').outerHTML.replace(' aria-hidden="true"', '') +
      `<script>window.addEventListener('load', function () { setTimeout(function () { try { window.print(); } catch (e) {} }, 600); });<\/script></body></html>`;
  }
  const pDownloads = EM_MOLDURA && window.claude && typeof window.claude.use === 'function'
    ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
  async function entregarFicheiro(nome, dados) {
    const dl = await pDownloads;
    if (!dl) return false;
    try { await dl.save({ filename: nome, data: dados }); return 'guardado'; }
    catch (e) { return e && e.code === 'declined' ? 'recusado' : false; }
  }
  let relPedido = null;
  function abrirDialogoRelatorio(tipo, modo, extra) {
    relPedido = { tipo, modo, extra };
    const T = TIPOS_REL[tipo];
    const pessoal = !!T.pessoal;
    $('dlgRelNome').required = !pessoal;
    $('dlgRelNome').placeholder = pessoal ? 'Opcional' : 'Nome e apelido';
    $('dlgRelNomeRot').textContent = pessoal ? 'Nome para a capa e o rodapé (opcional)' : 'O teu nome, para a capa e o rodapé';
    $('dlgRelPessoal').hidden = !pessoal;
    $('dlgRelPessoal').textContent = pessoal ? 'Este relatório inclui os dados que introduziste em "O impacto na minha vida" (rendimentos ou valores da empresa). Fica apenas no ficheiro que guardares ou imprimires' + (EM_MOLDURA ? '; neste visualizador, o ficheiro é entregue através da plataforma onde a página está alojada.' : '.') : '';
    $('dlgRelTipo').textContent = T.titulo;
    $('dlgRelT').textContent = modo === 'imprimir' ? 'Imprimir relatório' : 'Exportar PDF';
    $('dlgRelComo').textContent = EM_MOLDURA
      ? 'Neste visualizador, o relatório é entregue como ficheiro pronto a imprimir. Ao abri-lo, a janela de impressão aparece: escolhe "Guardar como PDF" ou uma impressora.'
      : (modo === 'imprimir' ? 'Vai abrir a janela de impressão. Escolhe a impressora.' : 'Vai abrir a janela de impressão. Em "Destino", escolhe "Guardar como PDF".') + ' Ativa "Gráficos de fundo" para manter as cores.';
    $('dlgRelNome').value = nomeRelatorio;
    const dlg = $('dlgRel');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    $('dlgRelNome').focus(); $('dlgRelNome').select();
  }
  async function gerarRelatorio(tipo, modo, nome, extra) {
    if (!TIPOS_REL[tipo].pessoal) nomeRelatorio = nome;
    construirRelatorio(tipo, nome, extra);
    relConstruido = true;
    if (EM_MOLDURA) {
      const res = await entregarFicheiro(`MyOE2027-${TIPOS_REL[tipo].ficheiro}.html`, documentoRelatorio(tipo, nome));
      if (res === 'guardado') { avisar('Relatório guardado. Abre o ficheiro: a janela de impressão aparece; escolhe "Guardar como PDF".'); return; }
      if (res === 'recusado') return;
    }
    setTimeout(() => { try { window.print(); } catch (e) { avisar('Não foi possível abrir a impressão neste visualizador.'); } }, 60);
  }
  let relConstruido = false;
  $('dlgRel').addEventListener('close', () => {
    const dlg = $('dlgRel');
    const pedido = relPedido; relPedido = null;
    if (dlg.returnValue !== 'ok' || !pedido) return;
    const nome = $('dlgRelNome').value.trim();
    if (!nome && !TIPOS_REL[pedido.tipo].pessoal) return;
    gerarRelatorio(pedido.tipo, pedido.modo, nome, pedido.extra);
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-relatorio]');
    if (b) { ev.preventDefault(); abrirDialogoRelatorio(b.dataset.relatorio, b.dataset.modo || 'pdf'); }
  });
  /* Ctrl+P sem passar pelo botão: imprime o relatório da etapa atual com o último nome usado */
  window.addEventListener('beforeprint', () => {
    if (relConstruido) { relConstruido = false; return; }
    const tipo = ({ 3: 'perfil', 4: 'comparador', 5: E.e5.revelar ? 'partidos' : 'perfil', 6: E.e5.revelar ? 'combinar' : 'perfil' })[E.etapa] || 'perfil';
    construirRelatorio(tipo, nomeRelatorio);
  });
  window.addEventListener('afterprint', () => { relConstruido = false; });
  /* O relatório da etapa 7 tem dados pessoais: é apagado da página com os restantes dados da etapa */
  function apagarRelatorioPessoal() {
    const el = $('relatorio');
    if (el && TIPOS_REL[el.dataset.tipo] && TIPOS_REL[el.dataset.tipo].pessoal) { el.innerHTML = ''; delete el.dataset.tipo; }
    relPedido = null;
  }
  document.addEventListener('mf:etapa', ev => { if (ev.detail && ev.detail.de === 7) apagarRelatorioPessoal(); });
  document.addEventListener('mf:recomecar', apagarRelatorioPessoal);
  document.addEventListener('mf:limpar-etapa7', apagarRelatorioPessoal);
  window.addEventListener('pagehide', apagarRelatorioPessoal);
  /* =========================================================
   * 9b. Documentação: páginas do site (geradas de docs/ por scripts/gerar-docs.js)
   * ========================================================= */
  const DOCS = window.MF_DOCS || [];
  function abrirDoc(id) {
    const d = DOCS.filter(x => x.id === id)[0] || DOCS[0];
    if (!d) return;
    esconderCapa();
    if ($('navAtual')) $('navAtual').textContent = 'Documentação · ' + d.titulo;
    if (!docAberto) avisarMudanca(vistaAtual(), 'doc');
    docAberto = true; analiseAberta = false;
    document.body.classList.remove('em-analise');
    document.querySelectorAll('section.etapa').forEach(s => { s.hidden = s.id !== 'etapaDoc'; });
    const sec = $('etapaDoc'); sec.classList.remove('entrar'); void sec.offsetWidth; sec.classList.add('entrar');
    document.querySelectorAll('#navEtapas button').forEach(b => b.removeAttribute('aria-current'));
    $('kpis').hidden = true; $('fxIr').hidden = true;
    $('tDoc').textContent = d.titulo;
    $('docResumo').textContent = d.resumo;
    $('docTabs').innerHTML = DOCS.map(x => `<a href="#doc-${x.id}" data-doc="${x.id}"${x.id === d.id ? ' aria-current="page"' : ''}>${esc(x.titulo)}</a>`).join('');
    const aberto = !window.matchMedia || window.matchMedia('(min-width: 901px)').matches;
    $('docIndice').innerHTML = d.indice.length ? `<details${aberto ? ' open' : ''}><summary><h2>Nesta página <span class="mut">(${d.indice.length})</span></h2></summary><ol>${d.indice.map(h => `<li><a href="#${h.id}">${esc(h.texto)}</a></li>`).join('')}</ol></details>` : '';
    $('docIndice').hidden = !d.indice.length;
    $('docCorpo').innerHTML = d.html;
    document.title = d.titulo + ' · O meu orçamento de Estado';
    try { history.replaceState(null, '', '#doc-' + d.id); } catch (e) { /* sem histórico */ }
    window.scrollTo(0, 0);
    $('tDoc').setAttribute('tabindex', '-1'); $('tDoc').focus({ preventScroll: true });
  }
  /* Âncoras internas (#secção) deslocam dentro da página, sem mexer na navegação */
  ['docCorpo', 'docIndice'].forEach(idEl => $(idEl).addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || a.dataset.doc) return;
    const alvo = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (alvo && $('etapaDoc').contains(alvo)) { ev.preventDefault(); alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }));
  $('docTopo').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  document.addEventListener('click', ev => {
    const doc = ev.target.closest('[data-doc]');
    if (doc) { ev.preventDefault(); abrirDoc(doc.dataset.doc); return; }
    const ir = ev.target.closest('[data-ir]');
    if (ir) { ev.preventDefault(); irPara(Number(ir.dataset.ir), { foco: true }); return; }
  });

  /* =========================================================
   * 9c. Capa e análise: proposta do Governo e Orçamento aprovado (dados em data/aprovado-2027.js)
   * ========================================================= */
  const T_AP = AP.totais;
  const listaPartidos = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l.join('');
  function notaAprovado() {
    return `O Orçamento aprovado não é uma combinação de medidas do catálogo: é a proposta do Governo com as variações do quadro revisto pelo Ministério das Finanças (${AP.variacoes.map(x => `${x.id === 'despesa' ? 'despesa' : x.id.toUpperCase()} ${fM(x.v, true)}`).join(', ')}). A dívida e a despesa líquida são calculadas pelo simulador. <a href="#analise">Ver a análise</a>`;
  }
  function deltaChip(d, inverter, f) {
    if (Math.abs(d) < 0.005) return '<span class="an-d">=</span>';
    return `<span class="an-d ${cls(d, inverter)}">${f(d)}</span>`;
  }
  function renderCapa() {
    const linhas = [
      { rot: 'Receitas', a: T_AP.receita.proposta, b: T_AP.receita.aprovado, inv: false },
      { rot: 'Despesas', a: T_AP.despesa.proposta, b: T_AP.despesa.aprovado, inv: true },
      { rot: 'Saldo', a: T_AP.saldo.proposta, b: T_AP.saldo.aprovado, inv: false, saldo: true }
    ];
    const max = Math.max(Math.abs(T_AP.saldo.proposta), Math.abs(T_AP.saldo.aprovado));
    const barra = (v, rot) => `<div class="cc-b"><span class="cc-br">${rot}</span><span class="cc-bt"><span class="cc-bz"></span><span class="cc-bb ${v < 0 ? 'neg' : 'pos'}" style="${v < 0 ? 'right:50%' : 'left:50%'};width:${(Math.abs(v) / max * 50).toFixed(2)}%"></span></span><b class="num ${v < 0 ? 'neg' : 'pos'}">${fM(v, true)}</b></div>`;
    $('capaComp').innerHTML = `<div class="cc cartao">
      <p class="cc-t">Contas das Administrações Públicas em 2027</p>
      <table class="cc-tab"><thead><tr><th></th><th class="n">Proposta<br><small>8 out.</small></th><th class="n">Aprovado<br><small>24 nov.</small></th><th class="n">Diferença</th></tr></thead><tbody>` +
      linhas.map(l => `<tr class="${l.saldo ? 'cc-saldo' : ''}"><th scope="row">${l.rot}</th><td class="n num">${fM(l.a, l.saldo)}</td><td class="n num"><b>${fM(l.b, l.saldo)}</b></td><td class="n num">${deltaChip(l.b - l.a, l.inv, x => fM(x, true))}</td></tr>`).join('') +
      `</tbody></table>
      <div class="cc-barras" role="img" aria-label="Saldo: proposta ${fM(T_AP.saldo.proposta, true)}, ${fPct(T_AP.saldo.proposta / REF.pib.v * 100, 1, true)} do PIB; aprovado ${fM(T_AP.saldo.aprovado, true)}, ${fPct(T_AP.saldoPct.aprovado, 1, true)} do PIB">${barra(T_AP.saldo.proposta, 'Proposta')}${barra(T_AP.saldo.aprovado, 'Aprovado')}</div>
      <p class="cc-f">Milhões de euros. Saldo de ${fPct(T_AP.saldoPct.proposta, 1, true)} para ${fPct(T_AP.saldoPct.aprovado, 1, true)} do PIB. Fonte: quadro revisto do Ministério das Finanças, citado pela Lusa.</p>
    </div>`;
    const v = AP.votacao;
    $('capaVotos').textContent = `Votação final global: a favor ${listaPartidos(v.favor)}; abstenção ${listaPartidos(v.abstencao)}; contra ${listaPartidos(v.contra)}.`;
    if ($('capaEstado')) $('capaEstado').textContent = `${AP.situacaoCurta}. O Governo diz que não vai aplicar o IVA zero no cabaz, que conta −200 M€ no quadro revisto.`;
    /* Faixa da infografia: mesmos valores por residente que a secção «Quanto custa a cada um» */
    const porRes = v => fE(v.reduce((a, b) => a + b, 0));
    $('capaInfoV').textContent = porRes(PC.cofogPorResidente(2024));
    $('capaInfoD').textContent = `Despesa pública por residente em 2024. Na média da UE: ${porRes(PC.cofogUePorResidente())}.`;
  }

  function linhaFontes(ids) { return (ids || []).map(linkFonte).filter(Boolean).join(' · '); }
  function renderAnalise() {
    const pib = REF.pib.v, rA = Motor.calcular(REF_AP, CAT, {}, pressupostosIniciais()), rP = Motor.calcular(REF, CAT, {}, pressupostosIniciais());
    const v = AP.votacao, alt = AP.alteracoes;
    $('anLead').textContent = `A ${AP.dataTxt}, a Assembleia da República aprovou o Orçamento do Estado para 2027 com ${alt.aprovadas} alterações à proposta que o Governo entregou a 8 de outubro. Segundo o Ministério das Finanças, as alterações custam cerca de ${fM(Math.abs(AP.impacto.v))}: o saldo passa de um excedente de ${fPct(T_AP.saldoPct.proposta, 1)} para um défice de ${fPct(Math.abs(T_AP.saldoPct.aprovado), 1)} do PIB.`;
    $('anEstado').innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-info"/></svg><div><strong>Situação</strong><p>${esc(AP.situacao)}</p></div>`;
    const tiles = [
      { rot: 'Receitas', a: T_AP.receita.proposta, b: T_AP.receita.aprovado, inv: false, sub: `${fPct(T_AP.receitaPct.aprovado, 1)} do PIB` },
      { rot: 'Despesas', a: T_AP.despesa.proposta, b: T_AP.despesa.aprovado, inv: true, sub: `${fPct(T_AP.despesaPct.aprovado, 1)} do PIB` },
      { rot: 'Saldo', a: T_AP.saldo.proposta, b: T_AP.saldo.aprovado, inv: false, saldo: true, sub: `${fPct(T_AP.saldoPct.proposta, 1, true)} → ${fPct(T_AP.saldoPct.aprovado, 1, true)} do PIB` }
    ];
    $('anKpis').innerHTML = tiles.map(t => `<div class="an-kpi cartao${t.saldo ? ' an-kpi-saldo' : ''}"><span class="kpi-r">${t.rot}</span>
      <span class="an-kpi-de num">Proposta: ${fM(t.a, t.saldo)}</span>
      <b class="an-kpi-v num ${t.saldo ? (t.b < 0 ? 'neg' : 'pos') : ''}">${fM(t.b, t.saldo)}</b>
      <span class="an-kpi-sub">${deltaChip(t.b - t.a, t.inv, x => fM(x, true))} <span class="mut">${t.sub}</span></span></div>`).join('');
    const passos = [{ rotulo: 'Proposta', v: T_AP.saldo.proposta, total: true }]
      .concat(AP.variacoes.map(x => ({ rotulo: x.id === 'isp' ? 'ISP sem subidas' : x.id === 'iva' ? 'IVA zero no cabaz' : 'Mais despesa', v: x.lado === 'receita' ? x.v : -x.v })))
      .concat([{ rotulo: 'Aprovado', v: T_AP.saldo.aprovado, total: true }]);
    $('anCascata').innerHTML = `<figcaption><strong>Do excedente ao défice</strong><span class="peq mut">Saldo em M€ e efeito de cada alteração</span></figcaption>` +
      G.cascataSaldo(passos, F, { rotulo: 'Saldo de 2027: proposta, efeito das alterações e Orçamento aprovado, em milhões de euros', passo: 250 }) +
      `<p class="leg-mini"><span><i class="cs-i cs-tot-pos"></i>excedente</span><span><i class="cs-i cs-tot-neg"></i>défice</span><span><i class="cs-i cs-piora"></i>piora o saldo</span></p>` +
      `<p class="peq mut">Fonte: quadro revisto do Ministério das Finanças (24 nov. 2026), citado pela imprensa. ${prov({ nat: 'oficial', val: 'secundario', fonte: AP.totais.fonte })}</p>`;
    /* Tabela */
    const ofi = { nat: 'oficial', val: 'secundario', fonte: AP.totais.fonte };
    const calc = metodo => ({ nat: 'calculado', val: 'pendente', fonte: [], metodo: metodo });
    const RE = REF.contexto.receitaEstado.itens, REA = REF_AP.contexto.receitaEstado.itens, imp = nome => [RE.filter(i => i.nome === nome)[0].v, REA.filter(i => i.nome === nome)[0].v];
    const isp = imp('ISP (combustíveis)'), iva = imp('IVA');
    const L = [
      { g: 'Conta das Administrações Públicas (contabilidade nacional, M€)' },
      { rot: 'Receita total', a: T_AP.receita.proposta, b: T_AP.receita.aprovado, f: x => fM(x), fd: x => fM(x, true), inv: false, p: ofi },
      { rot: 'Despesa total', a: T_AP.despesa.proposta, b: T_AP.despesa.aprovado, f: x => fM(x), fd: x => fM(x, true), inv: true, p: ofi },
      { rot: 'Saldo', a: T_AP.saldo.proposta, b: T_AP.saldo.aprovado, f: x => fM(x, true), fd: x => fM(x, true), inv: false, p: ofi, forte: true },
      { rot: 'Saldo em % do PIB (Governo, a uma casa)', a: T_AP.saldoPct.proposta, b: T_AP.saldoPct.aprovado, f: x => fPct(x, 1, true), fd: x => fPP(x, 1), inv: false, p: ofi },
      { rot: 'Receita em % do PIB', a: T_AP.receita.proposta / pib * 100, b: T_AP.receitaPct.aprovado, f: x => fPct(x, 1), fd: x => fPP(x, 1), inv: null, p: ofi, nota: 'proposta: calculado' },
      { rot: 'Despesa em % do PIB', a: T_AP.despesa.proposta / pib * 100, b: T_AP.despesaPct.aprovado, f: x => fPct(x, 1), fd: x => fPP(x, 1), inv: null, p: ofi, nota: 'proposta: calculado' },
      { rot: 'Dívida pública no fim de 2027 (% do PIB)', a: REF.divida.pct2027.v, b: REF_AP.divida.pct2027.v, f: x => fPct(x, 1), fd: x => fPP(x, 1), inv: true, p: calc(REF_AP.divida.pct2027.metodo), nota: 'aprovado: calculado' },
      { rot: 'Despesa líquida: crescimento em 2027 (recomendado: ' + fPct(REF.despesaLiquida.recomendado2027.v, 1) + ')', a: REF.despesaLiquida.crescimento2027.v, b: REF_AP.despesaLiquida.crescimento2027.v, f: x => fPct(x, 1), fd: x => fPP(x, 1), inv: true, p: calc(REF_AP.despesaLiquida.crescimento2027.metodo), nota: 'aprovado: calculado' },
      { g: 'Receita fiscal do Estado (contabilidade pública, M€)' },
      { rot: 'Total', a: AP.receitaFiscal.proposta, b: AP.receitaFiscal.aprovado, f: x => fM(x), fd: x => fM(x, true), inv: false, p: { nat: 'oficial', val: 'secundario', fonte: AP.receitaFiscal.fonte } },
      { rot: 'ISP (combustíveis)', a: isp[0], b: isp[1], f: x => fM(x), fd: x => fM(x, true), inv: false, p: { nat: 'oficial', val: 'secundario', fonte: ['F_AP_JE_ISP'] } },
      { rot: 'IVA', a: iva[0], b: iva[1], f: x => fM(x), fd: x => fM(x, true), inv: false, p: { nat: 'oficial', val: 'secundario', fonte: ['F_AP_ECO', 'F_AP_OBS_IVA'] } },
      { rot: 'IRS, IRC, ISV, IUC, tabaco e imposto do selo', txt: 'iguais à proposta', p: { nat: 'oficial', val: 'secundario', fonte: AP.impostosIguais.fonte } }
    ];
    $('anTabela').innerHTML = `<thead><tr><th></th><th class="n">Proposta do Governo<br><span class="mut">8 out. 2026</span></th><th class="n">Orçamento aprovado<br><span class="mut">24 nov. 2026</span></th><th class="n">Diferença</th><th>Natureza e fonte</th></tr></thead><tbody>` +
      L.map(l => l.g ? `<tr class="an-g"><th colspan="5" scope="colgroup">${esc(l.g)}</th></tr>` :
        l.txt ? `<tr><td>${esc(l.rot)}</td><td class="n" colspan="3">${esc(l.txt)}</td><td>${prov(l.p)}</td></tr>` :
        `<tr class="${l.forte ? 'an-forte' : ''}"><td>${esc(l.rot)}${l.nota ? `<br><small class="mut">${esc(l.nota)}</small>` : ''}</td><td class="n">${l.f(l.a)}</td><td class="n"><b>${l.f(l.b)}</b></td><td class="n ${l.inv === null ? '' : cls(l.b - l.a, l.inv)}">${Math.abs(l.b - l.a) < 0.005 ? '=' : l.fd(l.b - l.a)}</td><td>${prov(l.p)}${l.p.metodo ? `<small class="mut an-met">${esc(l.p.metodo)}</small>` : ''}</td></tr>`).join('') + '</tbody>';
    $('anTabelaNota').textContent = `O saldo em percentagem do PIB é o publicado pelo Governo, arredondado a uma casa decimal: com o PIB da proposta (${fM(pib)}), −525 M€ correspondem a ${fPct(rA.Spct, 2, true)} e +275 M€ a ${fPct(rP.Spct, 2, true)}. A receita fiscal do Estado está noutra ótica (contabilidade pública) e não se soma à conta das Administrações Públicas.`;
    /* Variações */
    $('anVariacoes').innerHTML = AP.variacoes.map(x => `<article class="an-var-c cartao">
      <div class="an-var-v"><b class="num neg">${fM(x.lado === 'receita' ? x.v : -x.v, true)}</b><span class="mut">no saldo</span></div>
      <div><h3>${esc(x.nome)}</h3><p>${esc(x.detalhe)}</p>
      <p class="peq mut">${x.lado === 'receita' ? 'Receita' : 'Despesa'} ${fM(x.v, true)}${x.proponente && x.proponente !== 'Vários' ? ` · Proposta do ${esc(x.proponente)}` : ''}${x.votos ? ' · ' + esc(x.votos) : ''} · ${linhaFontes(x.fonte)}</p></div></article>`).join('') +
      `<p class="peq mut an-var-nota">${esc(AP.impostosIguais.texto)} Total: receita ${fM(T_AP.receita.aprovado - T_AP.receita.proposta, true)}, despesa ${fM(T_AP.despesa.aprovado - T_AP.despesa.proposta, true)}, saldo ${fM(T_AP.saldo.aprovado - T_AP.saldo.proposta, true)}. Antes das alterações, a margem do Governo rondava ${fM(AP.margemAntes.v)} (${linhaFontes(AP.margemAntes.fonte)}).</p>`;
    /* Alterações por tema */
    $('anTemasNota').textContent = `Seleção das ${alt.aprovadas} alterações aprovadas, tal como noticiadas. ${alt.normas} O efeito indicado é o das fontes; "não quantificado" quer dizer que as fontes não indicam um valor.`;
    $('anTemas').innerHTML = AP.temas.map(t => `<section class="an-tema cartao"><h3>${esc(t.nome)}</h3><ul>` + t.itens.map(it => `<li><p>${esc(it.texto)}</p>
      <p class="an-meta"><span class="an-chip">${esc(it.proponente)}</span>${it.votos ? `<span class="mut">${esc(it.votos)}</span>` : ''}<span class="an-ef">${esc(it.efeito)}</span>${it.medida && POR_ID[it.medida] ? `<span class="an-sim-m" title="Medida do catálogo do simulador">No simulador: ${esc(POR_ID[it.medida].nome)}</span>` : ''}</p>
      <p class="peq mut">${linhaFontes(it.fonte)}</p></li>`).join('') + '</ul></section>').join('');
    /* Execução: normas aprovadas que o Governo diz que não aplica */
    const EX = AP.execucao, cen = EX.cenario;
    $('anExecucao').innerHTML = `<p class="an-exec-lead">${esc(EX.texto)}</p>` +
      EX.itens.map(it => `<article class="cartao an-exec-c"><h3>${esc(it.titulo)}</h3>
        <p><strong>Governo:</strong> ${esc(it.posicao)}</p><p><strong>Parlamento:</strong> ${esc(it.reacao)}</p>
        <p class="an-meta">${it.efeito ? `<span class="an-ef">No quadro revisto: receita ${fM(-it.efeito, true)}</span>` : '<span class="an-ef">Sem efeito no quadro revisto</span>'}${it.medida && POR_ID[it.medida] ? `<span class="an-sim-m">No simulador: ${esc(POR_ID[it.medida].nome)}</span>` : ''}</p>
        <p class="peq mut">${linhaFontes(it.fonte)}</p></article>`).join('') +
      `<div class="cartao an-exec-cen"><span class="kpi-r">Se o IVA zero não for aplicado</span>
        <div class="an-exec-n"><span class="mut num">Aprovado: ${fM(T_AP.saldo.aprovado, true)}</span><b class="num ${cen.saldo < 0 ? 'neg' : 'pos'}">${fM(cen.saldo, true)}</b><span class="mut">${fPct(cen.saldoPct, 1, true)} do PIB</span></div>
        <p class="peq">${prov({ nat: 'calculado', val: 'pendente', fonte: [], metodo: cen.metodo })} <small class="mut">${esc(cen.metodo)}</small></p></div>`;
    $('anProcesso').innerHTML = AP.processo.map(p => `<li class="an-proc-${p.estado}"><span class="an-proc-d">${esc(p.dataTxt)}</span><div><p>${esc(p.texto)}${p.estado === 'previsto' ? ' <span class="an-chip">previsto</span>' : ''}</p><p class="peq mut">${linhaFontes(p.fonte)}</p></div></li>`).join('');
    $('anRejeitadas').innerHTML = AP.rejeitadas.map(r => `<li><p>${esc(r.texto)}</p>${r.votos ? `<p class="peq">${esc(r.votos)}</p>` : ''}<p class="peq mut">${linhaFontes(r.fonte)}</p></li>`).join('');
    /* Votação */
    const grupo = (rot, l, c) => `<div class="an-vg an-vg-${c}"><span class="kpi-r">${rot}</span><div>${l.map(p => `<span class="an-chip">${esc(p)}</span>`).join('')}</div></div>`;
    const maxP = Math.max.apply(null, alt.porPartido.map(x => x.n));
    $('anVotacao').innerHTML = `<div class="cartao an-vot">${grupo('A favor', v.favor, 'f')}${grupo('Abstenção', v.abstencao, 'a')}${grupo('Contra', v.contra, 'c')}<p class="peq mut">${esc(v.nota)} ${linhaFontes(v.fonte)}</p></div>
      <figure class="cartao an-alt"><figcaption><strong>${alt.aprovadas} alterações aprovadas</strong><span class="peq mut">de ${esc(alt.apresentadas)} apresentadas; ${alt.daOposicao} da oposição</span></figcaption>
      <div class="an-bars" role="img" aria-label="Alterações aprovadas por partido: ${alt.porPartido.map(x => x.partido + ' ' + x.n).join(', ')}">${alt.porPartido.map(x => `<div class="an-bar"><span>${esc(x.partido)}</span><span class="an-bar-t"><span style="width:${(x.n / maxP * 100).toFixed(1)}%"></span></span><b class="num">${x.n}</b></div>`).join('')}</div>
      <p class="peq mut">${linhaFontes(alt.fonte)}</p></figure>`;
    $('anLeituras').innerHTML = AP.leituras.map(l => `<article class="cartao an-leit"><h3>${esc(l.quem)}</h3><p>${esc(l.texto)}</p><p class="peq mut">${linhaFontes(l.fonte)}</p></article>`).join('') +
      '<p class="peq mut an-leit-nota">O simulador regista as leituras sem as avaliar. Os números usados nas outras secções são os do quadro revisto do Governo.</p>';
    $('anCatalogo').innerHTML = AP.catalogo.map(c => `<li><strong>${esc(POR_ID[c.medida] ? POR_ID[c.medida].nome : c.medida)}</strong><span>${esc(c.texto)}</span></li>`).join('');
    $('anLimites').innerHTML = `<summary><h2>Limitações e pressupostos <span class="mut">(${AP.limitacoes.length})</span></h2></summary><ul>${AP.limitacoes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    renderPerCapita();
    const ids = []; (JSON.stringify(AP) + JSON.stringify(PC)).replace(/F_[A-Z0-9_]+/g, m => { if (ids.indexOf(m) < 0) ids.push(m); return m; });
    $('anFontes').innerHTML = ['F_REL'].concat(ids.filter(x => x !== 'F_REL').sort()).map(k => {
      const f = FONTES[k]; if (!f) return '';
      return `<li><strong>${esc(f.entidade)}</strong> — ${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo)}</a>` : esc(f.titulo)}. Publicação: ${esc(f.publicacao)}; consulta: ${esc(f.consulta)}.</li>`;
    }).join('');
  }

  /* =========================================================
   * 9d. Quanto custa a cada um: despesa por residente (dados em data/per-capita-2027.js)
   * ========================================================= */
  const PC = window.MF_PER_CAPITA;
  let pcDiv = 'residente';
  function fE(n, casas) { const r = Number(Number(n).toFixed(casas || 0)); return (r < 0 ? '−' : '') + agrupar(r, casas || 0) + NB + '€'; }
  function barraPc(rot, v, max, sub, cl, extra) {
    return `<div class="pc-bar${cl ? ' ' + cl : ''}"><span class="pc-bar-r">${esc(rot)}${sub ? `<small class="mut">${esc(sub)}</small>` : ''}</span><span class="pc-bar-t"><span style="width:${Math.max(0.6, v / max * 100).toFixed(1)}%"></span>${extra || ''}</span><b class="num">${fE(v)}</b></div>`;
  }
  function renderPcDivisor() {
    const D = PC.divisores.filter(d => d.id === pcDiv)[0];
    const P = REF.contexto.programas;
    const itens = P.itens.map(i => ({ nome: i.nome, v: PC.porDivisor(i.v, D), m: i.v, transf: PC.programas.tipo[i.id] === 'transferencias' })).sort((a, b) => b.v - a.v);
    const jur = PC.porDivisor(PC.juros.v, D), max = Math.max(itens[0].v, jur);
    $('pcDivNota').innerHTML = `${esc(D.ref)}: ${agrupar(D.v, 0)}. ${esc(D.nota)} ${prov(D)}`;
    $('pcProgramas').innerHTML = `<figcaption><strong>Programas do OE 2027, ${esc(D.nome)}</strong><span class="peq mut">Euros por ano. Proposta e Orçamento aprovado iguais nos programas.</span></figcaption>
      <div class="pc-bars" role="img" aria-label="Despesa por programa ${esc(D.nome)}: ${itens.map(i => i.nome + ' ' + fE(i.v)).join(', ')}">${itens.map(i => barraPc(i.nome, i.v, max, i.transf ? 'sobretudo pensões e prestações' : fM(i.m), i.transf ? 'pc-transf' : '')).join('')}
      ${barraPc('Juros da dívida', jur, max, 'à parte, contas nacionais', 'pc-juros')}</div>
      <p class="peq mut">${esc(PC.programas.nota)} ${esc(PC.juros.nota)}</p>
      <p class="peq mut">${prov({ nat: 'calculado', val: 'verificado', fonte: ['F_REL'].concat(D.fonte) })} <small>${esc(PC.programas.otica)}, a dividir por ${agrupar(D.v, 0)}.</small></p>`;
    const O = PC.orgaos;
    $('pcOrgaos').innerHTML = `<figcaption><strong>Órgãos de soberania</strong><span class="peq mut">${esc(D.nome)}, por ano</span></figcaption>` +
      O.itens.map(o => `<div class="pc-org"><div><b>${esc(o.nome)}</b><span class="num pc-org-v">${fE(PC.porDivisor(o.v, D), 2)}</span></div>
        <p class="peq">${fM(o.v, false, 1)} em 2027${o.v2026 ? `; ${fM(o.v2026, false, 1)} em 2026` : ''}. ${esc(o.detalhe)}</p><p class="peq mut">${prov(o)}</p></div>`).join('') +
      `<p class="peq mut">${esc(O.texto)}</p>`;
  }
  function renderTalao() {
    const inp = $('pcTalaoV'); let m = Number(String(inp.value).replace(/\s/g, '').replace(',', '.'));
    if (!isFinite(m) || m < 0) m = 0;
    const F2 = PC.cofog.funcoes, rep = PC.repartir(m, 2024), ord = rep.map((v, i) => ({ v, n: F2[i].nome })).sort((a, b) => b.v - a.v);
    $('pcTalaoL').innerHTML = ord.map(x => `<li><span>${esc(x.n)}</span><b class="num">${fE(x.v)}</b></li>`).join('');
  }
  function renderPerCapita() {
    const C = PC.cofog, F2 = C.funcoes, ano = 2024;
    const pt = PC.cofogPorResidente(ano), ue = PC.cofogUePorResidente();
    const ptTot = C.ptTotal[ano] * 1e6 / (C.populacao[ano] * 1000), ueTot = C.ue.despesaTotal * 1e6 / (C.ue.populacao * 1000);
    const iSau = 6, iSoc = 9;
    $('pcLead').textContent = `Em 2024, a despesa das Administrações Públicas foi de cerca de ${fE(Math.round(ptTot / 10) * 10)} por residente, contra ${fE(Math.round(ueTot / 10) * 10)} na média da UE. A maior fatia é a proteção social (${fE(Math.round(pt[iSoc] / 10) * 10)}), seguida da saúde (${fE(Math.round(pt[iSau] / 10) * 10)}). No OE 2027, o programa da Assembleia da República custa cerca de ${fE(PC.porDivisor(PC.orgaos.itens[0].v, PC.divisores[0]), 0)} por residente.`;
    $('pcDiv').innerHTML = PC.divisores.map(d => `<button type="button" class="pc-div-b" data-div="${esc(d.id)}" aria-pressed="${d.id === pcDiv}">${esc(d.nome[0].toUpperCase() + d.nome.slice(1))}</button>`).join('');
    renderPcDivisor();
    /* COFOG Portugal vs UE */
    const ord = F2.map((f, i) => ({ f, pt: pt[i], ue: ue[i], pp: C.ptPib[ano][i], up: C.ue.pib[i] })).sort((a, b) => b.ue - a.ue);
    const max = Math.max.apply(null, ord.map(o => Math.max(o.pt, o.ue)));
    $('pcCofog').innerHTML = `<figcaption><strong>Por função do Estado: Portugal e média da UE, ${ano}</strong><span class="peq mut">Euros por residente (nominais) e % do PIB</span></figcaption>
      <p class="leg-mini"><span><i class="pc-i pc-i-pt"></i>Portugal</span><span><i class="pc-i pc-i-ue"></i>Média da UE</span></p>
      <div class="pc-cofog" role="img" aria-label="Despesa por residente em ${ano}, Portugal e UE: ${ord.map(o => o.f.nome + ' ' + fE(o.pt) + ' e ' + fE(o.ue)).join('; ')}">` +
      ord.map(o => `<div class="pc-cf"><span class="pc-cf-r">${esc(o.f.nome)}${o.f.inclui ? `<small class="mut">${esc(o.f.inclui)}</small>` : ''}</span>
        <span class="pc-cf-b"><span class="pc-cf-t pt"><span style="width:${(o.pt / max * 100).toFixed(1)}%"></span><b class="num">${fE(o.pt)}</b></span><span class="pc-cf-t ue"><span style="width:${(o.ue / max * 100).toFixed(1)}%"></span><b class="num">${fE(o.ue)}</b></span></span>
        <span class="pc-cf-p num">${fPct(o.pp, 1)}<small class="mut">UE ${fPct(o.up, 1)}</small></span></div>`).join('') +
      `</div><p class="peq mut">Total: Portugal ${fE(ptTot)} (${fPct(C.ptPibTotal[ano], 1)} do PIB), UE ${fE(ueTot)} (${fPct(C.ue.pibTotal, 1)} do PIB). Em % do PIB a distância é muito menor do que em euros, porque o PIB por residente de Portugal é mais baixo e os preços também.</p>
      <p class="peq mut">Portugal: ${prov({ nat: 'calculado', val: 'secundario', fonte: C.fontePt })} <small>${esc(C.notaPt)}</small></p>
      <p class="peq mut">UE: ${prov({ nat: 'calculado', val: 'verificado', fonte: C.ue.fonte })} <small>${esc(C.ue.metodo)}</small></p>`;
    /* Evolução 2015–2024 */
    const spark = (vals, cl) => {
      const mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), w = 120, h = 34, d = mx - mn || 1;
      const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / d * (h - 6)).toFixed(1)}`).join(' ');
      return `<svg class="pc-sp ${cl}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
    };
    const a0 = C.anos[0], a1 = C.anos[C.anos.length - 1];
    $('pcEvol').innerHTML = `<figcaption><strong>Evolução em Portugal, ${a0}–${a1}</strong><span class="peq mut">Euros correntes por residente (linha azul) e % do PIB (linha ocre)</span></figcaption><div class="pc-evol">` +
      F2.map((f, i) => {
        const e = C.anos.map(a => C.pt[a][i] * 1e6 / (C.populacao[a] * 1000)), p = C.anos.map(a => C.ptPib[a][i]);
        return `<div class="pc-ev"><span class="pc-ev-n">${esc(f.nome)}</span><div class="pc-ev-g">${spark(e, 'eur')}${spark(p, 'pib')}</div>
          <span class="pc-ev-v num">${fE(e[0])} → <b>${fE(e[e.length - 1])}</b></span><span class="pc-ev-v num mut">${fPct(p[0], 1)} → ${fPct(p[p.length - 1], 1)} do PIB</span></div>`;
      }).join('') + `</div><p class="peq mut">Os euros correntes sobem também com a inflação; a % do PIB mostra o peso de cada função na economia. Os picos de 2017 e 2020 em assuntos económicos refletem apoios extraordinários (recapitalização da CGD em 2017 e apoios da pandemia em 2020). ${prov({ nat: 'calculado', val: 'secundario', fonte: C.fontePt })}</p>`;
    /* Talão */
    $('pcTalao').innerHTML = `<h3 id="pcTalaoT">Para onde iriam os teus impostos</h3><p class="peq">${esc(PC.talao.texto)}</p>
      <label class="pc-talao-in" for="pcTalaoV">Impostos pagos por ano (€)<input id="pcTalaoV" type="text" inputmode="decimal" autocomplete="off" value="${PC.talao.exemplo}"></label>
      <ol class="pc-talao-l" id="pcTalaoL"></ol><p class="peq mut">${prov({ nat: 'calculado', val: 'secundario', fonte: ['F_COFOG_PORDATA'] })} <small>Pesos de 2024.</small></p>`;
    renderTalao();
    $('pcTalaoV').addEventListener('input', renderTalao);
    $('pcDiv').addEventListener('click', ev => { const b = ev.target.closest('[data-div]'); if (!b) return; pcDiv = b.dataset.div; $('pcDiv').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderPcDivisor(); });
    $('pcLimites').innerHTML = `<summary><h2>Despesa por residente: limitações <span class="mut">(${PC.limitacoes.length})</span></h2></summary><ul>${PC.limitacoes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  }
  let analiseFeita = false;
  function abrirAnalise() {
    esconderCapa();
    const anterior = vistaAtual();
    docAberto = false;
    if (!analiseFeita) { renderAnalise(); analiseFeita = true; }
    document.querySelectorAll('section.etapa').forEach(s => { s.hidden = s.id !== 'etapaAnalise'; });
    const sec = $('etapaAnalise'); sec.classList.remove('entrar'); void sec.offsetWidth; sec.classList.add('entrar');
    document.body.classList.add('em-analise');
    document.querySelectorAll('#navEtapas button').forEach(b => b.removeAttribute('aria-current'));
    $('kpis').hidden = true; $('fxIr').hidden = true;
    if ($('navAtual')) $('navAtual').textContent = 'Análise · proposta e Orçamento aprovado';
    document.title = 'Proposta e Orçamento aprovado · ' + TITULO;
    try { history.replaceState(null, '', '#analise'); } catch (e) { /* sem histórico */ }
    window.scrollTo(0, 0);
    $('tA').setAttribute('tabindex', '-1'); $('tA').focus({ preventScroll: true });
    if (!analiseAberta) { analiseAberta = true; if (anterior !== 'analise') avisarMudanca(anterior, 'analise'); }
  }
  $('etapaAnalise').addEventListener('click', ev => {
    const a = ev.target.closest('a[href^="#an"]');
    if (a) { const alvo = document.getElementById(a.getAttribute('href').slice(1)); if (alvo) { ev.preventDefault(); alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  });
  $('anTopo').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  $('anComparar').addEventListener('click', () => { E.e5.a = 'referencia'; E.e5.b = 'aprovado'; irPara(4, { foco: true }); });
  $('anImpacto').addEventListener('click', () => { cenarioPedido7 = 'aprovado'; irPara(7, { foco: true }); });

  /* =========================================================
   * 10. Arranque
   * ========================================================= */
  /* Tema claro/escuro: por omissão segue o sistema; a escolha fica neste navegador */
  const CHAVE_TEMA = 'mf-tema';
  function temaEfetivo() {
    const t = document.documentElement.dataset.theme;
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function atualizarBotaoTema() {
    const escuro = temaEfetivo() === 'dark', b = $('temaBtn');
    document.documentElement.classList.toggle('tema-escuro', escuro);
    const txt = escuro ? 'Mudar para o modo claro' : 'Mudar para o modo escuro';
    b.setAttribute('aria-label', txt); b.title = txt;
    b.querySelector('.tema-t').textContent = escuro ? 'Claro' : 'Escuro';
  }
  function iniciarTema() {
    try { const t = localStorage.getItem(CHAVE_TEMA); if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; } catch (e) { /* sem armazenamento */ }
    atualizarBotaoTema();
    if (window.matchMedia) { const mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', atualizarBotaoTema); }
    $('temaBtn').addEventListener('click', () => {
      const novo = temaEfetivo() === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = novo;
      try { localStorage.setItem(CHAVE_TEMA, novo); } catch (e) { /* sem armazenamento */ }
      atualizarBotaoTema();
    });
  }

  function arrancar() {
    if (!document.documentElement.lang) document.documentElement.lang = 'pt-PT';
    iniciarTema();
    document.querySelectorAll('#navEtapas button').forEach(b => b.addEventListener('click', () => irPara(Number(b.dataset.etapa), { foco: true })));
    $('iniContinuar').addEventListener('click', () => irPara(E.ultima || 1, { foco: true }));
    window.addEventListener('hashchange', () => {
      const d = /^#doc-([a-z]+)$/.exec(location.hash);
      if (d) { abrirDoc(d[1]); return; }
      if (location.hash === '#analise') { if (!analiseAberta || capaVisivel()) abrirAnalise(); return; }
      const fora = () => !$('etapaDoc').hidden || !$('etapaAnalise').hidden;
      const m = /^#etapa([0-7])$/.exec(location.hash); if (m && (Number(m[1]) !== E.etapa || fora() || capaVisivel())) irPara(Number(m[1]));
      if (location.hash === '#inicio' && (E.etapa !== 0 || capaVisivel() || fora())) irPara(0);
    });
    if (EM_MOLDURA) {
      /* Dentro do visualizador: os ficheiros saem pela capacidade "downloads", se estiver disponível */
      document.querySelectorAll('.so-local').forEach(el => { el.hidden = true; });
      document.querySelectorAll('.so-moldura').forEach(el => { el.hidden = false; });
      pDownloads.then(dl => {
        if (!dl) return;
        document.querySelectorAll('.so-local').forEach(el => { el.hidden = false; });
        document.querySelectorAll('.so-moldura').forEach(el => { el.hidden = true; });
      });
    }
    $('estadoDocumento').title = REF.estado;
    $('listaFontes').innerHTML = Object.keys(FONTES).map(k => {
      const f = FONTES[k];
      return `<li><strong>${esc(f.entidade)}</strong> — ${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo)}</a>` : esc(f.titulo)}. Publicação: ${esc(f.publicacao)}; consulta: ${esc(f.consulta)}. <span class="mut">${esc(f.notas)}</span></li>`;
    }).join('');
    $('recomecar').addEventListener('click', ev => {
      const b = ev.currentTarget;
      if (b.dataset.confirmar !== '1') { b.dataset.confirmar = '1'; b.textContent = 'Confirmar: apagar todas as escolhas'; setTimeout(() => { if (b.isConnected) { b.dataset.confirmar = ''; b.textContent = 'Recomeçar a experiência'; } }, 5000); return; }
      E = estadoInicial(); b.dataset.confirmar = ''; b.textContent = 'Recomeçar a experiência';
      try { document.dispatchEvent(new CustomEvent('mf:recomecar')); } catch (e) { /* sem CustomEvent */ }
      sincronizarControlos(); sincronizarPressupostos(); recalcular(); renderInicio(); irPara(0, { foco: true });
    });
    $('e4Guardar').addEventListener('click', guardarCenario);
    $('fxIr').addEventListener('click', () => { const p = $('e3Painel'); p.scrollIntoView({ block: 'start' }); p.setAttribute('tabindex', '-1'); p.focus({ preventScroll: true }); });

    renderE1Estatico();
    renderE2Estatico();
    construirE3();
    recalcular();
    renderInicio();
    construirE6E7();
    renderCapa();
    $('capaAnalise').addEventListener('click', () => abrirAnalise());
    $('capaSimulador').addEventListener('click', () => irPara(0, { foco: true }));
    $('marcaCapa').addEventListener('click', () => mostrarCapa(true));
    /* Arranque: as escolhas começam sempre do zero. Uma ligação direta (#analise, #etapaN, #inicio, #doc-…)
     * abre essa vista; sem ligação direta, mostra-se a capa (comparação entre a proposta e o aprovado). */
    const h = location.hash, md = /^#doc-([a-z]+)$/.exec(h), me = /^#etapa([0-7])$/.exec(h);
    if (md) { irPara(0, { semScroll: false }); abrirDoc(md[1]); }
    else if (h === '#analise') { irPara(0, { semScroll: false }); abrirAnalise(); }
    else if (me) irPara(Number(me[1]), { semScroll: false });
    else { irPara(0, { semScroll: false }); if (h !== '#inicio') mostrarCapa(); }
  }
  arrancar();

  /* Exposto só para testes automáticos de interface */
  /* Etapa 7: cenários que o utilizador pode escolher (cópias; só leitura) e contas de um cenário */
  function cenariosParaImpacto() {
    recalcular();
    const copia = v => Object.assign({}, v);
    const ops = [
      { id: 'atual', nome: 'O meu orçamento', grupo: 'meu', valores: copia(E.valores) },
      { id: 'referencia', nome: 'Proposta do Governo, sem alterações', grupo: 'meu', valores: {} },
      { id: 'aprovado', nome: NOME_AP, grupo: 'meu', valores: {}, ref: 'aprovado',
        nota: 'As alterações aprovadas no Parlamento não mudam as regras de IRS, Segurança Social e IRC que esta etapa calcula: o resultado para ti é igual ao da proposta. O IVA zero no cabaz alimentar, o travão ao ISP, o fim da taxa de 10% nas rendas moderadas ou o congelamento das propinas afetam o teu orçamento por outras vias, que esta etapa não calcula. As contas do Estado mudam: saldo de −525 M€ em vez de +275 M€.' }
    ];
    E.guardados.forEach(g => ops.push({ id: g.id, nome: g.nome, grupo: 'guardado', valores: copia(g.valores) }));
    CONT.cenarios.forEach(c => ops.push({ id: c.id, nome: c.nome + ' (ilustrativo)', grupo: 'exemplo', valores: copia(c.valores) }));
    if (E.e5.revelar) {
      if (Object.keys(E.e7.sel).length) ops.push({ id: 'sel7', nome: 'A minha seleção em Combinar propostas', grupo: 'partidos', valores: copia(E.e7.sel) });
      MED.partidos.forEach(p => ops.push({ id: 'p:' + p, nome: p + ': propostas noticiadas (não validado)', grupo: 'partidos', valores: copia(PACOTES[p].valores) }));
    }
    return { opcoes: ops, partidosRevelados: !!E.e5.revelar };
  }
  function contasDe(valores, ref) {
    const r = Motor.calcular(ref === 'aprovado' ? REF_AP : REF, CAT, valores || {}, pressupostosIniciais());
    ref = { S: REF.saldo.v, D: REF.despesa.total.v, ap: ref === 'aprovado' }; /* diferenças sempre face à proposta do Governo */
    return { S: r.S, Spct: r.Spct, dS: r.S - ref.S, dividaPct: r.dividaPct, R: r.R, D: r.D, dR: ref.ap ? r.R - REF.receita.total.v : r.dR, dD: r.D - ref.D, ignoradas: r.linhas.filter(l => l.ignorada).map(l => l.id), linhas: r.linhas.map(l => ({ id: l.id, nome: l.nome, valor: l.valor, dS: l.dS, ignorada: !!l.ignorada })) };
  }
  function cenarioPedido() { const c = cenarioPedido7; cenarioPedido7 = null; return c; }
  window.MF_APP = { mostrarCapa: mostrarCapa, abrirAnalise: abrirAnalise, cenarioPedido: cenarioPedido, estado: () => E, resultado: () => R, resumoObjeto: resumoObjeto, irPara: irPara, abrirDoc: abrirDoc, pacotes: () => PACOTES, construirRelatorio: construirRelatorio, documentoRelatorio: documentoRelatorio,
    cenariosParaImpacto: cenariosParaImpacto, contasDe: contasDe, pedirRelatorio: abrirDialogoRelatorio, fValor: (id, v) => fValor(POR_ID[id], v) };
})();
