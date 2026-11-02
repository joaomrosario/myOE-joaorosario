/*
 * Motor de cálculo orçamental — O meu orçamento de Estado
 * --------------------------------------------------------------
 * Funções puras: não tocam no DOM nem em armazenamento. Funcionam no navegador
 * (global MFMotor) e em Node (require), para poderem ser testadas.
 *
 * Unidades: todos os montantes em milhões de euros (M€) por ano; rácios em % do PIB.
 * Sinais:
 *   dR  variação da receita        (+ = mais receita, melhora o saldo)
 *   dD  variação da despesa        (+ = mais despesa, piora o saldo)
 *   dF  financiamento sem dívida   (+ = encaixe que reduz a dívida, NÃO entra no saldo)
 *   dS  efeito no saldo = dR − dD
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MFMotor = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Fator de prudência por grau de incerteza (pressuposto ilustrativo, desligado por omissão).
     Aplica-se só a efeitos que MELHORAM as contas (receita extra, poupança, encaixes). */
  var PRUDENCIA = { baixa: 1, media: 0.8, alta: 0.5 };

  /* Pontos de partida ilustrativos (herdados do HTML da etapa 3). 'oficial' = sem ajustamento. */
  var PARTIDAS = {
    oficial: { nome: 'Proposta do OE 2027 (oficial)', alvo: null },
    equilibrio: { nome: 'Ilustrativo: equilíbrio (0 M€)', alvo: 0 },
    defice1000: { nome: 'Ilustrativo: défice de 1 000 M€', alvo: -1000 },
    defice3000: { nome: 'Ilustrativo: défice de 3 000 M€', alvo: -3000 },
    excedente1000: { nome: 'Ilustrativo: excedente de 1 000 M€', alvo: 1000 }
  };

  function arred(n, casas) { var f = Math.pow(10, casas || 0); return Math.round(n * f) / f; }

  function valorBase(m) { return m.controlo.tipo === 'interruptor' ? 0 : m.controlo.base; }

  /* Garante que o valor respeita os limites e o passo da medida */
  function limitar(m, v) {
    var c = m.controlo;
    if (c.tipo === 'interruptor') return v ? 1 : 0;
    var n = Number(v);
    if (!isFinite(n)) n = c.base;
    /* O passo é ancorado no valor de base, para que a base seja sempre um valor exato
       (ex.: 434 M€ com passo de 10 não pode ser arredondado para 430). */
    var passos = Math.round((n - c.base) / c.passo);
    n = arred(c.base + passos * c.passo, 6);
    return Math.min(c.max, Math.max(c.min, n));
  }

  function ativa(m, v) { return limitar(m, v) !== valorBase(m); }

  /* Efeito direto de uma medida, em M€, sem prudência */
  function efeitoDireto(m, v) {
    var x = limitar(m, v);
    var d = m.controlo.tipo === 'interruptor'
      ? (x ? m.efeito.montante : 0)
      : (x - m.controlo.base) * m.efeito.porUnidade;
    d = arred(d, 2);
    var e = { dR: 0, dD: 0, dF: 0 };
    if (m.tipo === 'receita') e.dR = d;
    else if (m.tipo === 'despesa' || m.tipo === 'poupanca') e.dD = d;
    else if (m.tipo === 'financiamento') e.dF = d;
    else throw new Error('Tipo de medida desconhecido: ' + m.tipo);
    return e;
  }

  /* Regra de não dupla contagem: medidas com a mesma base não podem contar em simultâneo.
     Em caso de conflito, conta a que aparece primeiro no catálogo; as outras são ignoradas. */
  function resolverIncompatibilidades(catalogo, valores) {
    var ativasAceites = {}, ignoradas = {}, avisos = [];
    catalogo.forEach(function (m) {
      if (!ativa(m, valores[m.id] !== undefined ? valores[m.id] : valorBase(m))) return;
      var conflito = (m.incompativel || []).filter(function (id) { return ativasAceites[id]; });
      if (conflito.length) {
        ignoradas[m.id] = conflito[0];
        avisos.push({ tipo: 'incompativel', ids: [conflito[0], m.id],
          texto: '"' + m.nome + '" não foi contada porque é incompatível com uma medida já ativa (mesma base de receita).' });
      } else {
        ativasAceites[m.id] = true;
      }
    });
    return { ignoradas: ignoradas, avisos: avisos };
  }

  function normalizarPressupostos(ref, p) {
    p = p || {};
    var pib = Number(p.pib);
    if (!isFinite(pib) || pib < 250000 || pib > 450000) pib = ref.pib.v;
    return {
      pib: pib,
      partida: PARTIDAS[p.partida] ? p.partida : 'oficial',
      risco: (ref.sensibilidade || []).some(function (s) { return s.id === p.risco; }) ? p.risco : 'nenhum',
      prudencia: !!p.prudencia,
      jurosPb: [0, 25, 50, 75, 100].indexOf(Number(p.jurosPb)) >= 0 ? Number(p.jurosPb) : 0
    };
  }

  /*
   * calcular(ref, catalogo, valores, pressupostos)
   *   ref          MF_REFERENCIA
   *   catalogo     lista de medidas (MF_MEDIDAS.medidas)
   *   valores      { idMedida: valor }  (em falta = valor de base)
   *   pressupostos { pib, partida, risco, prudencia }
   */
  function calcular(ref, catalogo, valores, pressupostos) {
    valores = valores || {};
    var P = normalizarPressupostos(ref, pressupostos);
    var R0 = ref.receita.total.v, D0 = ref.despesa.total.v, S0 = R0 - D0;
    var inc = resolverIncompatibilidades(catalogo, valores);

    var linhas = [], soma = { dR: 0, dD: 0, dF: 0 };
    var porDuracao = { permanente: 0, temporaria: 0, pontual: 0 };
    var grupos = {}, porNatureza = { oficial: 0, estimado: 0, calculado: 0, ilustrativo: 0 };

    catalogo.forEach(function (m) {
      var v = limitar(m, valores[m.id] !== undefined ? valores[m.id] : valorBase(m));
      if (v === valorBase(m)) return;
      var e = efeitoDireto(m, v);
      var ignorada = !!inc.ignoradas[m.id];
      if (ignorada) e = { dR: 0, dD: 0, dF: 0 };
      var fator = 1;
      if (P.prudencia && !ignorada) {
        var melhora = e.dR > 0 || e.dD < 0 || e.dF > 0;
        if (melhora) fator = PRUDENCIA[m.incerteza] || 1;
      }
      var ef = { dR: arred(e.dR * fator, 2), dD: arred(e.dD * fator, 2), dF: arred(e.dF * fator, 2) };
      var dS = arred(ef.dR - ef.dD, 2);
      soma.dR += ef.dR; soma.dD += ef.dD; soma.dF += ef.dF;
      porDuracao[m.duracao] = (porDuracao[m.duracao] || 0) + dS;
      if (m.tipo !== 'financiamento') {
        grupos[m.destinatario] = (grupos[m.destinatario] || 0) + (ef.dD - ef.dR);
      }
      porNatureza[m.natureza] = (porNatureza[m.natureza] || 0) + Math.abs(dS) + Math.abs(ef.dF);
      linhas.push({ id: m.id, nome: m.nome, categoria: m.categoria, tipo: m.tipo, valor: v, base: valorBase(m),
        unidade: m.controlo.unidade || '', dR: ef.dR, dD: ef.dD, dF: ef.dF, dS: dS, fator: fator,
        ignorada: ignorada, natureza: m.natureza, validacao: m.validacao, duracao: m.duracao, destinatario: m.destinatario });
    });

    soma.dR = arred(soma.dR, 2); soma.dD = arred(soma.dD, 2); soma.dF = arred(soma.dF, 2);
    var dSmed = arred(soma.dR - soma.dD, 2);

    var partida = PARTIDAS[P.partida];
    var ajuste = partida.alvo === null ? 0 : arred(partida.alvo - S0, 2);

    var risco = (ref.sensibilidade || []).filter(function (s) { return s.id === P.risco; })[0] ||
      { id: 'nenhum', nome: 'Cenário base', saldoPP: 0, dividaPP: 0, pibPP: 0 };
    var dSrisco = arred(risco.saldoPP * P.pib / 100, 2);

    /* Subida das taxas de juro: sensibilidade oficial (contas nacionais). Não se soma ao choque
       macroeconómico de juros, que já inclui a subida dos encargos. */
    var dJuros = 0;
    var avisosJuros = [];
    if (P.jurosPb > 0) {
      if (P.risco === 'juros') {
        avisosJuros.push({ tipo: 'pressuposto', ids: [], texto: 'A subida das taxas de juro não foi somada, porque o cenário de risco "juros de curto prazo +2 p.p." já inclui o efeito nos encargos.' });
      } else {
        var tab = (ref.juros && ref.juros.sensibilidade) || [];
        var pt = tab.filter(function (t) { return t.pb === P.jurosPb; })[0];
        dJuros = pt ? pt.v : 0;
      }
    }

    var R = arred(R0 + soma.dR, 2);
    var D = arred(D0 + soma.dD + dJuros, 2);
    var S = arred(R - D + ajuste + dSrisco, 2);

    /* Financiamento: o que não é coberto pelo saldo nem por encaixes sem dívida é dívida nova */
    var necessidadeAdicional = arred(-(S - S0) - soma.dF, 2);
    var emissao0 = ref.financiamento.necessidadesLiquidas.v;

    /* Dívida em nível (M€): parte da dívida de referência e soma a necessidade adicional.
       O choque de risco usa o efeito na dívida publicado pelo Ministério das Finanças. */
    var pibRef = ref.pib.v;
    var dividaRefM = ref.divida.pct2027.v / 100 * pibRef;
    var dividaM = dividaRefM - dSmed - ajuste - soma.dF + dJuros + risco.dividaPP / 100 * P.pib;
    var dividaPct = dividaM / P.pib * 100;

    var totalAbs = 0; Object.keys(porNatureza).forEach(function (k) { totalAbs += porNatureza[k]; });
    var quotaIlustrativa = totalAbs > 0 ? porNatureza.ilustrativo / totalAbs : 0;

    var avisos = inc.avisos.concat(avisosJuros);
    catalogo.forEach(function (m) {
      if (!ativa(m, valores[m.id] !== undefined ? valores[m.id] : valorBase(m)) || inc.ignoradas[m.id]) return;
      (m.interacoes || []).forEach(function (it) {
        var outra = catalogo.filter(function (o) { return o.id === it.id; })[0];
        if (!outra || inc.ignoradas[outra.id]) return;
        if (!ativa(outra, valores[outra.id] !== undefined ? valores[outra.id] : valorBase(outra))) return;
        var chave = [m.id, outra.id].sort().join('|');
        if (avisos.some(function (a) { return a.chave === chave; })) return;
        avisos.push({ tipo: 'interacao', chave: chave, ids: [m.id, outra.id], texto: it.nota });
      });
    });

    /* Regra europeia da despesa líquida (indicador simplificado, método do Quadro 3.4 do Relatório):
       despesa líquida = despesa − juros − medidas pontuais − efeito das medidas discricionárias de receita.
       Excluem-se: medidas pontuais, defesa (cláusula de flexibilidade), combate à fraude (o CFP lembra
       que não pode ser deduzido) e receitas que não são medidas fiscais (imóveis, dividendos). */
    var DL = ref.despesaLiquida, despLiq = null;
    if (DL) {
      var dNet = 0;
      linhas.forEach(function (l) {
        if (l.ignorada || l.duracao === 'pontual') return;
        if ((l.tipo === 'despesa' || l.tipo === 'poupanca') && l.id !== 'def') dNet += l.dD;
        if (l.tipo === 'receita' && l.categoria !== 'fraude' && l.id !== 'imoveis' && l.id !== 'cgd') dNet -= l.dR;
      });
      var desvio = DL.desvioAposDefesa.v + dNet / P.pib * 100;
      despLiq = {
        dNet: arred(dNet, 2),
        crescimento: DL.crescimento2027.v + dNet / DL.base2026.v * 100,
        recomendado: DL.recomendado2027.v,
        desvio: desvio, limiar: DL.limiar.v,
        margem: arred((DL.limiar.v - desvio) / 100 * P.pib, 2),
        excede: desvio > DL.limiar.v + 1e-9
      };
    }

    return {
      despesaLiquida: despLiq, dJuros: dJuros,
      pressupostos: P,
      referencia: { R: R0, D: D0, S: S0, Spct: S0 / pibRef * 100, dividaPct: ref.divida.pct2027.v, dividaM: dividaRefM, emissao: emissao0, pib: pibRef },
      linhas: linhas,
      dR: soma.dR, dD: soma.dD, dF: soma.dF, dSmedidas: dSmed,
      ajustePartida: ajuste, partidaNome: partida.nome,
      risco: risco, dSrisco: dSrisco,
      R: R, D: D, S: S, Spct: S / P.pib * 100, dS: arred(S - S0, 2),
      necessidadeAdicional: necessidadeAdicional,
      emissao: arred(emissao0 + necessidadeAdicional, 2),
      dividaM: arred(dividaM, 2), dividaPct: dividaPct,
      dividaVarPP: dividaPct - ref.divida.pct2026.v,
      porDuracao: porDuracao, grupos: grupos,
      quotaIlustrativa: quotaIlustrativa,
      crescimentoDespesa: ref.despesa2026 ? (D / ref.despesa2026.v - 1) * 100 : null,
      avisos: avisos,
      nAtivas: linhas.filter(function (l) { return !l.ignorada; }).length
    };
  }

  /* ---------------- Etapa 2: financiar um desafio sem dupla contagem ----------------
     As três fontes (poupança, receita, dívida) são parcelas do mesmo custo. A soma nunca
     excede o custo: quando uma fonte sobe, as outras descem (primeiro dívida, depois
     receita, depois poupança). O que fica por decidir é, na prática, também défice. */
  var ORDEM_REDUCAO = ['divida', 'receita', 'poupanca'];

  function repartirDesafio(custo, atual, alterado, novoValor) {
    var r = { poupanca: Math.max(0, Number(atual.poupanca) || 0), receita: Math.max(0, Number(atual.receita) || 0), divida: Math.max(0, Number(atual.divida) || 0) };
    if (alterado) r[alterado] = Math.min(custo, Math.max(0, Number(novoValor) || 0));
    var excesso = r.poupanca + r.receita + r.divida - custo;
    ORDEM_REDUCAO.forEach(function (k) {
      if (excesso <= 0 || k === alterado) return;
      var corte = Math.min(r[k], excesso);
      r[k] -= corte; excesso -= corte;
    });
    if (excesso > 0 && alterado) r[alterado] -= excesso; /* só acontece se os valores de partida já estavam acima */
    return r;
  }

  function resultadoDesafio(custo, rep) {
    var coberto = rep.poupanca + rep.receita;
    var financiado = coberto + rep.divida;
    var porDecidir = Math.max(0, custo - financiado);
    return {
      custo: custo, poupanca: rep.poupanca, receita: rep.receita, divida: rep.divida,
      cobertoSemDivida: coberto, financiado: financiado, porDecidir: porDecidir,
      impactoSaldo: -(rep.divida + porDecidir),
      necessidadeFinanciamento: rep.divida + porDecidir,
      /* verificação pela via da despesa e receita: −custo + poupança + receita */
      impactoSaldoVerificacao: -custo + rep.poupanca + rep.receita
    };
  }

  return {
    PRUDENCIA: PRUDENCIA, PARTIDAS: PARTIDAS,
    valorBase: valorBase, limitar: limitar, ativa: ativa, efeitoDireto: efeitoDireto,
    resolverIncompatibilidades: resolverIncompatibilidades, normalizarPressupostos: normalizarPressupostos,
    calcular: calcular, repartirDesafio: repartirDesafio, resultadoDesafio: resultadoDesafio, arred: arred
  };
}));
