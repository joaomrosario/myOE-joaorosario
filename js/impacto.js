/*
 * Motor da Etapa 7 — O impacto na minha vida (MyOE2027)
 * -----------------------------------------------------
 * Funções puras e determinísticas (navegador: MFImpacto; Node: require).
 * Compara o rendimento (ou o resultado da empresa) de 2026 com o de 2027:
 *   A — 2026, regras em vigor (Lei n.º 73-A/2025 e legislação em vigor), rendimento bruto de 2026;
 *   P — 2027, proposta do Governo sem alterações, rendimento bruto de 2027 (passo intermédio);
 *   B — 2027, proposta com as medidas do cenário escolhido pelo utilizador.
 * Impacto = B − A, sem arredondamentos (só a apresentação arredonda). Decomposição exata:
 *   B − A = (variação do rendimento bruto) + (regras de 2027: proposta do Governo e IAS) + (medidas do cenário).
 * Os parâmetros de 2026 que diferem de 2027 estão em P.vigor2026; os restantes são iguais nos dois anos.
 *
 * Valores desconhecidos nunca viram zero: um indicador que não se pode calcular é
 * { porCalcular: 'motivo' }. Use val(x) para saber se é um número.
 *
 * Convenção de sinais nas diferenças:
 *   rendimento líquido: + = mais rendimento disponível;
 *   impostos e contribuições: + = mais encargo;
 *   custos da empresa: + = mais custo.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFImpacto = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nd(motivo) { return { porCalcular: motivo }; }
  function val(x) { return typeof x === 'number' && isFinite(x); }
  function dif(b, a) { return val(a) && val(b) ? b - a : nd(!val(a) ? a.porCalcular : b.porCalcular); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- Regras dos dois cenários ---------- */
  function regrasBase(P, ano) {
    var V = ano === 2026 && P.vigor2026 ? P.vigor2026 : {};
    var p = function (k) { return V[k] || P[k]; };
    return {
      ano: ano || 2027,
      escaloes: clone(p('irsEscaloes').v),
      solidariedade: clone(p('irsSolidariedade').v),
      minimoRef: p('irsMinimoReferencia').v,
      minimoCoef: clone(P.irsMinimoCoef.v),
      ias: p('ias').v,
      dedEspecifica: P.irsDeducaoEspecificaIAS.v * p('ias').v,
      dependente: clone(P.irsDependente.v),
      despesasGeraisLimite: P.irsDespesasGeraisLimite.v,
      coefSimplificado: clone(P.irsSimplificadoCoef.v),
      ssTrab: P.ssTrabalhador.v,
      ssEmp: P.ssEmpregador.v,
      ssInd: clone(P.ssIndependente.v),
      ircGeral: p('ircGeral').v,
      ircPME: clone(P.ircPME.v),
      derramaEstadual: clone(P.derramaEstadual.v),
      fatorPensao: 1,
      fatorSalarioAP: 1,
      aplicadas: []
    };
  }
  /* valores: medidas escolhidas JÁ sem as ignoradas por incompatibilidade (ver contadas()) */
  function regras(P, valores) {
    var A = regrasBase(P, 2026), P27 = regrasBase(P, 2027), B = regrasBase(P, 2027);
    var v = valores || {};
    if (v.irs16 !== undefined) { for (var i = 0; i < 6; i++) B.escaloes[i].taxa += v.irs16; B.aplicadas.push('irs16'); }
    if (v.irs79 !== undefined) { for (var j = 6; j < 9; j++) B.escaloes[j].taxa += v.irs79; B.aplicadas.push('irs79'); }
    if (v.pensX !== undefined) { B.fatorPensao = 1 + v.pensX / 100; B.aplicadas.push('pensX'); }
    if (v.fpX !== undefined) { B.fatorSalarioAP = 1 + v.fpX / 100; B.aplicadas.push('fpX'); }
    if (v.irc !== undefined) { B.ircGeral = v.irc; B.aplicadas.push('irc'); }
    if (v.tsu !== undefined) { B.ssEmp = P27.ssEmp + v.tsu; B.aplicadas.push('tsu'); }
    return { A: A, P: P27, B: B };
  }
  /* Remove as medidas que o motor principal ignora por incompatibilidade */
  function contadas(valores, catalogo, Motor) {
    var inc = Motor.resolverIncompatibilidades(catalogo, valores || {});
    var out = {};
    Object.keys(valores || {}).forEach(function (k) { if (!inc.ignoradas[k]) out[k] = valores[k]; });
    return out;
  }

  /* ---------- IRS ---------- */
  function tabela(coletavel, escaloes) {
    var imposto = 0, ant = 0;
    for (var i = 0; i < escaloes.length; i++) {
      var topo = escaloes[i].ate === null ? Infinity : escaloes[i].ate;
      if (coletavel > ant) imposto += (Math.min(coletavel, topo) - ant) * escaloes[i].taxa / 100;
      ant = topo;
      if (coletavel <= topo) break;
    }
    return imposto;
  }
  function solidariedade(coletavel, faixas) {
    var t = 0;
    faixas.forEach(function (f) {
      var topo = f.ate === null ? Infinity : f.ate;
      if (coletavel > f.de) t += (Math.min(coletavel, topo) - f.de) * f.taxa / 100;
    });
    return t;
  }
  /* Abatimento do mínimo de existência (artigo 70.º, n.ºs 2 e 3), por titular */
  function abatimentoMinimo(rb, de, R) {
    var ref = R.minimoRef, ldg = R.despesasGeraisLimite, t1 = R.escaloes[0].taxa / 100, lim1 = R.escaloes[0].ate, k = R.minimoCoef;
    var L = ref - ldg / (t1 * k.l) + lim1 / k.l;
    var a;
    if (rb <= ref) a = ref - (de + ldg / t1);
    else if (rb <= L) a = ref - k.b * (rb - ref) - (de + ldg / t1);
    else a = L - lim1 - k.c * (rb - L) - de;
    return Math.max(0, Math.min(a, rb - de));
  }
  function deducaoDependentes(dep, R) {
    if (!dep || !dep.n) return 0;
    var d = R.dependente, n = dep.n, ate3 = Math.min(dep.ate3 || 0, n), ate6 = Math.min((dep.ate3 || 0) + (dep.de4a6 || 0), n);
    /* pressuposto: o primeiro dependente é o mais velho; os seguintes até 6 anos recebem +300 € */
    var extra6 = Math.min(ate6, n - 1);
    return d.base * n + d.ate3 * ate3 + d.segundoAte6 * Math.max(0, extra6);
  }
  /*
   * titulares: [{ rb, de, ah }] — rb rendimento bruto englobado, de dedução específica (ou dedução de cat. B já aplicada),
   *            ah = rendimentos predominantemente do trabalho dependente ou pensões (para o mínimo de existência)
   *            liquidoCat: rendimento depois da dedução (para categoria B, o rendimento tributável)
   * conjunta: true aplica o quociente conjugal; fracaoDependentes: 1 ou 0,5
   */
  function irs(titulares, conjunta, dependentes, fracaoDependentes, R) {
    var nSP = titulares.length;
    var rbTotal = titulares.reduce(function (s, t) { return s + t.rb; }, 0);
    var exclusao = rbTotal > R.minimoCoef.exclusaoIAS * R.ias * nSP;
    var col = 0, abat = 0;
    titulares.forEach(function (t) {
      var liq = Math.max(0, t.liquidoCat !== undefined ? t.liquidoCat : t.rb - t.de);
      var a = (t.ah && !exclusao) ? abatimentoMinimo(t.rb, t.de, R) : 0;
      abat += a;
      col += Math.max(0, liq - a) + (t.outros || 0);
    });
    var coleta = conjunta ? 2 * tabela(col / 2, R.escaloes) : tabela(col, R.escaloes);
    var sol = conjunta ? 2 * solidariedade(col / 2, R.solidariedade) : solidariedade(col, R.solidariedade);
    var ded = deducaoDependentes(dependentes, R) * fracaoDependentes;
    return { coletavel: col, abatimentoMinimo: abat, coleta: coleta, solidariedade: sol, deducoes: Math.min(ded, coleta + sol), irs: Math.max(0, coleta + sol - ded), exclusaoMinimo: exclusao };
  }

  /* ---------- Rendimento individual ---------- */
  var REGIOES_SEM_TABELA = { acores: 'Açores', madeira: 'Madeira' };

  function validarPessoa(perfil, d) {
    var e = [];
    var pos = function (x) { return val(x) && x >= 0; };
    var anualOuMensal = val(d.anual) ? d.anual : d.mensal; /* o formulário pede o valor anual; mensal mantém-se por compatibilidade */
    if (perfil === 'conta_outrem') { if (!pos(anualOuMensal) || anualOuMensal <= 0) e.push('Indica o salário bruto anual.'); }
    else if (perfil === 'pensionista') { if (!pos(anualOuMensal) || anualOuMensal <= 0) e.push('Indica a pensão bruta anual.'); }
    else if (perfil === 'independente') {
      if (!pos(d.anual) || d.anual <= 0) e.push('Indica o rendimento bruto anual.');
      if (d.regime === 'simplificado' && d.atividade !== 'vendas' && !pos(d.despesas)) e.push('Indica as despesas com faturas (0 se não tiveres): são precisas para a regra dos 15%.');
    } else e.push('Escolhe um perfil.');
    if (perfil !== 'independente' && [12, 14].indexOf(d.pagamentos) < 0) e.push('Escolhe 12 ou 14 pagamentos.');
    if (d.anual2027 !== undefined && d.anual2027 !== null && (!pos(d.anual2027) || d.anual2027 <= 0)) e.push('O rendimento bruto previsto para 2027 tem de ser positivo (deixa vazio se for igual ao de 2026).');
    if (d.estado === 'casado' && d.tributacao === 'conjunta') {
      if (!pos(d.conjugeAnual)) e.push('Indica o rendimento bruto anual do cônjuge (0 se não tiver).');
    }
    if (d.dependentes && (!(d.dependentes.n >= 0) || (d.dependentes.ate3 || 0) + (d.dependentes.de4a6 || 0) > d.dependentes.n)) e.push('O número de dependentes até 6 anos não pode ser maior do que o total.');
    if (d.outrosAnual !== undefined && d.outrosAnual !== null && !pos(d.outrosAnual)) e.push('Os outros rendimentos não podem ser negativos.');
    return e;
  }

  function cenarioPessoa(perfil, d, R) {
    var regiao = d.regiao || 'continente';
    var semTabela = REGIOES_SEM_TABELA[regiao];
    var res = { notas: [] };
    var outros = d.outrosEnglobados ? (d.outrosAnual || 0) : 0;
    if (!d.outrosEnglobados && d.outrosAnual > 0) res.notas.push('Os outros rendimentos indicados como tributados à parte (rendas, juros, dividendos) não entram no cálculo: têm taxas próprias e não mudam com as medidas.');
    var titular, ss, bruto;

    if (perfil === 'conta_outrem' || perfil === 'pensionista') {
      var mensal = val(d.anual) ? d.anual / d.pagamentos : d.mensal;
      if (perfil === 'pensionista') mensal *= R.fatorPensao;
      if (perfil === 'conta_outrem' && d.ap) mensal *= R.fatorSalarioAP;
      bruto = mensal * d.pagamentos;
      ss = perfil === 'conta_outrem' ? bruto * R.ssTrab / 100 : 0;
      var de = perfil === 'conta_outrem' ? Math.max(R.dedEspecifica, ss) : Math.min(bruto, R.dedEspecifica);
      titular = { rb: bruto + outros, de: de, ah: true, liquidoCat: bruto - de, outros: outros };
      res.porPagamento = null;
      res.pagamentos = d.pagamentos;
      res.subsidios = d.pagamentos === 14 ? 2 * mensal : 0;
    } else {
      bruto = d.anual;
      var vendas = d.atividade === 'vendas';
      var base = Math.min(bruto * (vendas ? R.ssInd.relevanteVendas : R.ssInd.relevanteServicos), R.ssInd.baseMaxIAS * R.ias * 12);
      var taxa = d.eni ? R.ssInd.taxaENI : R.ssInd.taxa;
      ss = Math.max(R.ssInd.minimoMensal * 12, base * taxa / 100);
      if (d.regime !== 'simplificado') {
        res.ss = ss; res.bruto = bruto;
        ['coletavel', 'irs', 'liquido', 'liquidoMensal'].forEach(function (k) { res[k] = nd('Contabilidade organizada: o imposto depende do lucro tributável apurado na contabilidade, que este simulador não pede.'); });
        res.notas.push('Contabilidade organizada: só a Segurança Social é estimada.');
        return res;
      }
      var coef = R.coefSimplificado[d.atividade];
      var trib = bruto * coef;
      if (!vendas) {
        trib -= Math.max(0, Math.min(ss - 0.10 * bruto, trib)); /* art. 31.º, n.º 2 */
        var a = Math.max(R.dedEspecifica, ss);
        var acrescimo = Math.max(0, 0.15 * bruto - (a + (d.despesas || 0))); /* art. 31.º, n.º 13 */
        trib += acrescimo;
        res.acrescimo15 = acrescimo;
      }
      titular = { rb: bruto + outros, de: 0, ah: false, liquidoCat: Math.max(0, trib), outros: outros };
      res.notas.push('O mínimo de existência não é aplicado aos rendimentos empresariais e profissionais (pressuposto).');
    }
    res.bruto = bruto + outros;
    res.ss = ss;

    if (semTabela) {
      ['coletavel', 'irs', 'liquido', 'liquidoMensal'].forEach(function (k) { res[k] = nd('As taxas regionais do IRS de 2027 para ' + semTabela + ' ainda não estão publicadas.'); });
      return res;
    }
    var tits = [titular], conjunta = d.estado === 'casado' && d.tributacao === 'conjunta';
    if (conjunta) {
      var cb = d.conjugeAnual || 0, ct = d.conjugeTipo || 'trabalho';
      var css = ct === 'trabalho' ? cb * R.ssTrab / 100 : 0;
      var cde = cb <= 0 ? 0 : (ct === 'trabalho' ? Math.max(R.dedEspecifica, css) : Math.min(cb, R.dedEspecifica));
      tits.push({ rb: cb, de: cde, ah: cb > 0, liquidoCat: cb - cde });
    }
    var fracao = d.estado === 'casado' && !conjunta ? 0.5 : 1;
    var r = irs(tits, conjunta, d.dependentes, fracao, R);
    /* Na tributação conjunta, o imposto é do agregado: atribui-se ao utilizador a parte proporcional ao seu coletável */
    var imposto = r.irs;
    if (conjunta) {
      res.irsAgregado = r.irs;
      res.notas.push('Tributação conjunta: o imposto mostrado é o de todo o agregado; o rendimento líquido inclui o do cônjuge.');
      res.bruto += d.conjugeAnual || 0;
      res.ss += (d.conjugeTipo || 'trabalho') === 'trabalho' ? (d.conjugeAnual || 0) * R.ssTrab / 100 : 0;
    }
    res.coletavel = r.coletavel;
    res.abatimentoMinimo = r.abatimentoMinimo;
    res.irs = imposto;
    res.liquido = res.bruto - res.ss - imposto;
    res.liquidoMensal = res.liquido / 12;
    if (res.pagamentos) res.porPagamento = res.liquido / res.pagamentos;
    if (fracao === 0.5 && d.dependentes && d.dependentes.n) res.notas.push('Tributação separada: a dedução por dependentes foi repartida em partes iguais (pressuposto).');
    return res;
  }

  /* Efeito isolado de cada medida calculada: proposta 2027 só com essa medida − proposta 2027 sem medidas */
  function efeitosIsolados(fn, P, valores, chave) {
    var base = fn(regras(P, {}).P), out = [];
    regras(P, valores).B.aplicadas.forEach(function (id) {
      var so = {}; so[id] = valores[id];
      var B = fn(regras(P, so).B);
      out.push({ id: id, efeito: dif(B[chave], base[chave]) });
    });
    return out;
  }
  var CHAVES_PESSOA = ['bruto', 'ss', 'irs', 'liquido', 'liquidoMensal', 'porPagamento', 'subsidios'];
  function diferencas(B, A, chaves) {
    var D = {};
    chaves.forEach(function (k) { if (A[k] === undefined || A[k] === null) return; D[k] = dif(B[k], A[k]); });
    return D;
  }
  function com(d, extra) { var o = {}; Object.keys(d).forEach(function (k) { o[k] = d[k]; }); Object.keys(extra).forEach(function (k) { o[k] = extra[k]; }); return o; }

  function simularPessoa(perfil, d, P, valores) {
    var erros = validarPessoa(perfil, d);
    if (erros.length) return { erros: erros };
    var R = regras(P, valores);
    var bruto26 = val(d.anual) ? d.anual : d.mensal * d.pagamentos;
    var bruto27 = val(d.anual2027) ? d.anual2027 : bruto26;
    var d26 = com(d, { anual: bruto26 }), d27 = com(d, { anual: bruto27 });
    var A = cenarioPessoa(perfil, d26, R.A);           /* 2026, regras em vigor */
    var X = cenarioPessoa(perfil, d27, R.A);           /* bruto de 2027 com as regras de 2026 */
    var Pp = cenarioPessoa(perfil, d27, R.P);          /* 2027, proposta sem alterações */
    var B = cenarioPessoa(perfil, d27, R.B);           /* 2027, cenário escolhido */
    var D = diferencas(B, A, CHAVES_PESSOA);
    var passo = function (k) { return { bruto: dif(X[k], A[k]), proposta: dif(Pp[k], X[k]), medidas: dif(B[k], Pp[k]) }; };
    var iso = efeitosIsolados(function (r) { return cenarioPessoa(perfil, d27, r); }, P, valores, 'liquido');
    return {
      A: A, P: Pp, B: B, dif: D, difMedidas: diferencas(B, Pp, CHAVES_PESSOA),
      decomposicao: { liquido: passo('liquido'), irs: passo('irs'), ss: passo('ss') },
      bruto2026: bruto26, bruto2027: bruto27, brutoIgual: !val(d.anual2027),
      efeitos: iso, classificacao: classificar(valores, perfil), erros: []
    };
  }

  /* ---------- Empresa ---------- */
  function validarEmpresa(d) {
    var e = [];
    if (d.tipo === 'eni') return e;
    if (!val(d.rai)) e.push('Indica o resultado antes de impostos (pode ser negativo).');
    if (!val(d.despesasPessoal) || d.despesasPessoal < 0) e.push('Indica as despesas anuais com pessoal (0 se não tiver trabalhadores).');
    if (['micro', 'pequena', 'media', 'grande'].indexOf(d.dimensao) < 0) e.push('Escolhe a dimensão da empresa.');
    if (d.derramaMunicipal !== null && d.derramaMunicipal !== undefined && (!val(d.derramaMunicipal) || d.derramaMunicipal < 0 || d.derramaMunicipal > 1.5)) e.push('A derrama municipal vai de 0% a 1,5%.');
    return e;
  }
  function cenarioEmpresa(d, R, A) {
    /* A massa salarial é a mesma nos dois cenários: obtém-se com a taxa de referência */
    var massa = d.incluiTSU ? d.despesasPessoal / (1 + A.ssEmp / 100) : d.despesasPessoal;
    var tsu = massa * R.ssEmp / 100, tsuA = massa * A.ssEmp / 100;
    var rai = d.rai - (tsu - tsuA);
    var L = Math.max(0, rai); /* pressuposto: lucro tributável = resultado antes de impostos */
    var pme = d.dimensao !== 'grande';
    var irc = pme ? R.ircPME.taxa / 100 * Math.min(L, R.ircPME.limite) + R.ircGeral / 100 * Math.max(0, L - R.ircPME.limite) : R.ircGeral / 100 * L;
    var derEst = solidariedade(L, R.derramaEstadual);
    var temMun = val(d.derramaMunicipal);
    var derMun = temMun ? L * d.derramaMunicipal / 100 : nd('Taxa de derrama municipal não indicada.');
    var liquido = rai - irc - derEst - (temMun ? derMun : 0);
    return { massaSalarial: massa, tsu: tsu, rai: rai, lucroTributavel: L, irc: irc, derramaEstadual: derEst, derramaMunicipal: derMun, resultadoLiquido: liquido, semDerramaMunicipal: !temMun, volume: val(d.volume) ? d.volume : null };
  }
  function simularEmpresa(d, P, valores) {
    if (d.tipo === 'eni') return { encaminhar: 'independente', erros: [] };
    var erros = validarEmpresa(d);
    if (erros.length) return { erros: erros };
    var R = regras(P, valores);
    var A = cenarioEmpresa(d, R.A, R.A);   /* 2026, regras em vigor */
    var Pp = cenarioEmpresa(d, R.P, R.P);  /* 2027, proposta sem alterações */
    var B = cenarioEmpresa(d, R.B, R.P);   /* 2027, cenário escolhido */
    var CH = ['tsu', 'rai', 'irc', 'derramaEstadual', 'derramaMunicipal', 'resultadoLiquido'];
    var D = {}, DM = {};
    CH.forEach(function (k) { D[k] = dif(B[k], A[k]); DM[k] = dif(B[k], Pp[k]); });
    D.resultadoLiquidoPct = A.resultadoLiquido !== 0 ? D.resultadoLiquido / Math.abs(A.resultadoLiquido) * 100 : nd('O resultado líquido de 2026 é zero.');
    var Pb = regras(P, {}).P;
    var iso = regras(P, valores).B.aplicadas.filter(function (id) { return id === 'irc' || id === 'tsu'; }).map(function (id) {
      var so = {}; so[id] = valores[id];
      return { id: id, efeito: cenarioEmpresa(d, regras(P, so).B, Pb).resultadoLiquido - Pp.resultadoLiquido };
    });
    var passo = function (k) { return { proposta: dif(Pp[k], A[k]), medidas: dif(B[k], Pp[k]) }; };
    return { A: A, P: Pp, B: B, dif: D, difMedidas: DM, decomposicao: { resultadoLiquido: passo('resultadoLiquido'), irc: passo('irc'), tsu: passo('tsu') }, efeitos: iso, classificacao: classificar(valores, 'empresa'), erros: [] };
  }

  /* ---------- Classificação das medidas escolhidas para um perfil ---------- */
  var MAPA = null;
  function usarMapa(m) { MAPA = m; }
  function classificar(valores, perfil) {
    var out = { calculado: [], potencial: [], semImpacto: [], porValidar: [] };
    Object.keys(valores || {}).forEach(function (id) {
      var m = MAPA && MAPA[id];
      if (!m) { out.porValidar.push(id); return; }
      var classe = m.classe;
      if (classe !== 'semImpacto' && m.perfis.indexOf(perfil) < 0) classe = 'semImpacto';
      out[classe].push(id);
    });
    return out;
  }

  return {
    nd: nd, val: val, regras: regras, contadas: contadas, tabela: tabela, solidariedade: solidariedade,
    abatimentoMinimo: abatimentoMinimo, deducaoDependentes: deducaoDependentes, irs: irs,
    validarPessoa: validarPessoa, simularPessoa: simularPessoa, cenarioPessoa: cenarioPessoa,
    validarEmpresa: validarEmpresa, simularEmpresa: simularEmpresa, cenarioEmpresa: cenarioEmpresa,
    classificar: classificar, usarMapa: usarMapa
  };
}));
