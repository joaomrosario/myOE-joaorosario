/*
 * Testes do motor de cálculo, da bússola, dos pacotes e dos conteúdos
 * --------------------------------------------------------------------
 * Node:      node tests/testes.js
 * Navegador: abrir tests/testes.html
 */
(function (root) {
  'use strict';
  var emNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  var REF, MED, CONT, Motor, Bussola, Partidos, CF, IMP, PAR, MAPA, AP, FON, PC;
  if (emNode) {
    REF = require('../data/referencia-2027.js');
    MED = require('../data/medidas.js');
    CONT = require('../data/cenarios.js');
    Motor = require('../js/motor.js');
    Bussola = require('../js/bussola.js');
    Partidos = require('../js/partidos.js');
    CF = require('../js/cenario-ficheiro.js');
    IMP = require('../js/impacto.js'); PAR = require('../data/parametros-2027.js'); MAPA = require('../data/impacto-medidas.js');
    AP = require('../data/aprovado-2027.js'); FON = require('../data/fontes.js'); PC = require('../data/per-capita-2027.js');
  } else {
    REF = root.MF_REFERENCIA; MED = root.MF_MEDIDAS; CONT = root.MF_CONTEUDOS; Motor = root.MFMotor; Bussola = root.MFBussola; Partidos = root.MFPartidos; CF = root.MFCenarioFicheiro; IMP = root.MFImpacto; PAR = root.MF_PARAMETROS; MAPA = root.MF_IMPACTO_MEDIDAS; AP = root.MF_APROVADO; FON = root.MF_FONTES; PC = root.MF_PER_CAPITA;
  }
  var CAT = MED.medidas;
  var PIB = REF.pib.v;
  var resultados = [];

  function teste(nome, fn) {
    try { fn(); resultados.push({ nome: nome, ok: true }); }
    catch (e) { resultados.push({ nome: nome, ok: false, erro: e.message }); }
  }
  function igual(a, b, msg, tol) {
    tol = tol === undefined ? 1e-6 : tol;
    if (typeof a === 'number' && typeof b === 'number') {
      if (Math.abs(a - b) > tol) throw new Error((msg || '') + ' esperado ' + b + ', obtido ' + a);
    } else if (a !== b) throw new Error((msg || '') + ' esperado ' + b + ', obtido ' + a);
  }
  function verdade(c, msg) { if (!c) throw new Error(msg || 'condição falsa'); }
  function calc(v, p) { return Motor.calcular(REF, CAT, v || {}, p || {}); }
  function pos(v) {
    var inc = Motor.resolverIncompatibilidades(CAT, v);
    return Bussola.posicao(CAT, v, { ignoradas: inc.ignoradas });
  }

  /* ================= Dados ================= */
  teste('Dados: identificadores de medidas únicos', function () {
    var vistos = {};
    CAT.forEach(function (m) { verdade(!vistos[m.id], 'id repetido ' + m.id); vistos[m.id] = 1; });
  });
  teste('Dados: todas as medidas têm os campos obrigatórios', function () {
    var obrig = ['id', 'nome', 'descricao', 'categoria', 'tipo', 'controlo', 'efeito', 'duracao', 'natureza', 'validacao', 'metodo', 'incerteza', 'destinatario', 'beneficiarios', 'prejudicados', 'indiretos', 'pressupostos', 'bussola'];
    var cats = MED.categorias.map(function (c) { return c.id; });
    CAT.forEach(function (m) {
      obrig.forEach(function (k) { verdade(m[k] !== undefined, m.id + ' sem ' + k); });
      verdade(cats.indexOf(m.categoria) >= 0, m.id + ' categoria inválida');
      verdade(['receita', 'despesa', 'poupanca', 'financiamento'].indexOf(m.tipo) >= 0, m.id + ' tipo inválido');
      verdade(['oficial', 'estimado', 'calculado', 'ilustrativo'].indexOf(m.natureza) >= 0, m.id + ' natureza inválida');
      verdade(MED.grupos[m.destinatario], m.id + ' destinatário inválido');
      if (m.controlo.tipo === 'intervalo') {
        var c = m.controlo;
        verdade(c.min <= c.base && c.base <= c.max, m.id + ' base fora dos limites');
        verdade(c.passo > 0, m.id + ' passo inválido');
      }
    });
  });
  teste('Dados: o valor de base de cada medida é exato (não é alterado pelo passo)', function () {
    CAT.forEach(function (m) { igual(Motor.limitar(m, Motor.valorBase(m)), Motor.valorBase(m), m.id); });
  });
  teste('Dados: as 13 categorias da especificação existem e têm medidas', function () {
    igual(MED.categorias.length, 13, 'n.º de categorias');
    MED.categorias.forEach(function (c) { verdade(CAT.some(function (m) { return m.categoria === c.id; }), 'categoria vazia ' + c.id); });
  });
  teste('Dados: incompatibilidades são simétricas e apontam para medidas existentes', function () {
    CAT.forEach(function (m) {
      (m.incompativel || []).forEach(function (id) {
        var o = CAT.filter(function (x) { return x.id === id; })[0];
        verdade(o, m.id + ' → ' + id + ' não existe');
        verdade((o.incompativel || []).indexOf(m.id) >= 0, 'incompatibilidade não simétrica ' + m.id + '/' + id);
      });
    });
  });
  teste('Dados: fontes referidas existem', function () {
    var F = emNode ? require('../data/fontes.js') : root.MF_FONTES;
    CAT.forEach(function (m) {
      (m.fonte || []).forEach(function (f) { verdade(F[f], m.id + ' fonte ' + f); });
      (m.origem || []).forEach(function (o) { verdade(F[o.fonte], m.id + ' origem ' + o.fonte); });
    });
  });
  teste('Dados: totais de referência = soma das componentes oficiais', function () {
    igual(REF.receita.total.v, 143356, 'receita (Quadro 3.1)');
    igual(REF.despesa.total.v, 143081, 'despesa (Quadro 3.1)');
    igual(REF.saldo.v, 275, 'saldo (Quadro 3.1)');
    igual(48667 + 32219, REF.agregados.receitaFiscal.v, 'receita fiscal = diretos + indiretos');
    igual(53455 + 6536, REF.agregados.prestacoes.v, 'prestações = dinheiro + espécie');
    igual(REF.agregados.despesaCorrente.v + REF.agregados.despesaCapital.v, REF.despesa.total.v, 'corrente + capital');
    igual(REF.saldo.v + REF.juros.v2027.v, REF.agregados.saldoPrimario.v, 'saldo primário');
  });
  teste('Dados: PIB oficial coerente com o saldo oficial de 0,1% (arredondado)', function () {
    igual(PIB, 340539, 'PIB nominal 2027');
    var pct = REF.saldo.v / PIB * 100;
    verdade(pct >= 0.05 && pct < 0.15, 'saldo % = ' + pct);
  });

  /* ================= Motor ================= */
  teste('Referência sem medidas: totais, saldo e dívida oficiais', function () {
    var r = calc();
    igual(r.R, 143356); igual(r.D, 143081); igual(r.S, 275);
    igual(r.dividaPct, 84.5, 'dívida', 1e-9);
    igual(r.necessidadeAdicional, 0); igual(r.emissao, 16744); igual(r.nAtivas, 0);
  });
  teste('Saldo positivo: +400 M€ de contribuição bancária', function () {
    var r = calc({ banca: 400 });
    igual(r.dR, 400); igual(r.S, 675);
    igual(r.dividaPct, 84.5 - 400 / PIB * 100, 'dívida', 1e-9);
    igual(r.necessidadeAdicional, -400);
  });
  teste('Saldo negativo: IVA dos combustíveis a 13% (−1 200 M€)', function () {
    var r = calc({ ivaFuel: 1 });
    igual(r.dR, -1200); igual(r.S, -925);
    verdade(r.Spct < 0, 'saldo devia ser negativo');
    igual(r.necessidadeAdicional, 1200); igual(r.emissao, 16744 + 1200);
    igual(r.dividaPct, 84.5 + 1200 / PIB * 100, 'dívida', 1e-9);
  });
  teste('Alteração de receita: IRS 1.º–6.º escalão −1 p.p. = −890 M€', function () {
    var r = calc({ irs16: -1 });
    igual(r.dR, -890); igual(r.dD, 0); igual(r.S, 275 - 890);
  });
  teste('Alteração de despesa: SNS +1 000 M€ e poupança de 2% no funcionamento', function () {
    var r = calc({ sns: 1000 });
    igual(r.dD, 1000); igual(r.S, -725);
    var r2 = calc({ ci: 2 });
    igual(r2.dD, -334.88); igual(r2.S, 275 + 334.88, 's', 1e-6);
  });
  teste('Financiamento por dívida: despesa sem compensação aumenta a dívida no mesmo montante', function () {
    var r = calc({ sns: 1000 });
    igual(r.necessidadeAdicional, 1000);
    igual(r.dividaM - r.referencia.dividaM, 1000, 'dívida M€', 0.01);
  });
  teste('Financiamento não é receita: privatização não mexe no saldo, só na dívida', function () {
    var r = calc({ priv: 1000 });
    igual(r.dR, 0); igual(r.dD, 0); igual(r.dF, 1000); igual(r.S, 275);
    igual(r.necessidadeAdicional, -1000);
    igual(r.dividaPct, 84.5 - 1000 / PIB * 100, 'dívida', 1e-9);
  });
  teste('Identidade contabilística: Saldo = Receitas − Despesas (+ ajustamentos explícitos)', function () {
    var combos = [{}, { sns: 500, irs16: -0.5 }, { ivaN: 24, def: 300, priv: 500 }, { tsu: -2, ci: 4, pensX: 1.5 }];
    combos.forEach(function (v) {
      var r = calc(v, { partida: 'defice1000', risco: 'juros' });
      igual(r.S, r.R - r.D + r.ajustePartida + r.dSrisco, 'identidade', 1e-6);
      var r2 = calc(v);
      igual(r2.S, r2.R - r2.D, 'identidade sem ajustamentos', 1e-6);
    });
  });
  teste('Incrementalidade: valor da proposta não tem efeito (sem dupla contagem da base)', function () {
    igual(calc({ irc: 18 }).dR, 0); igual(calc({ banca: 0 }).dR, 0); igual(calc({ imoveis: 530 }).dR, 0); igual(calc({ cgd: 987.5 }).dR, 0);
    igual(calc({ irc: 17 }).dR, -300); igual(calc({ irc: 19 }).dR, 300);
  });
  teste('Aditividade: efeito conjunto = soma dos efeitos individuais (medidas compatíveis)', function () {
    var a = calc({ irs16: -1 }), b = calc({ sns: 800 }), ab = calc({ irs16: -1, sns: 800 });
    igual(ab.S - 275, (a.S - 275) + (b.S - 275), 'aditividade', 1e-6);
  });
  teste('Medidas incompatíveis: só a primeira do catálogo conta e há aviso', function () {
    var r = calc({ ivaFood: 1, ivaRefund: 1 });
    igual(r.dR, -800, 'só o IVA zero conta');
    verdade(r.avisos.some(function (a) { return a.tipo === 'incompativel'; }), 'falta aviso');
    verdade(r.linhas.filter(function (l) { return l.id === 'ivaRefund'; })[0].ignorada, 'devia estar ignorada');
  });
  teste('Interação não aditiva é assinalada (IVA e ISP dos combustíveis)', function () {
    var r = calc({ ivaFuel: 1, isp: -5 });
    verdade(r.avisos.some(function (a) { return a.tipo === 'interacao'; }), 'falta aviso de interação');
    igual(r.avisos.filter(function (a) { return a.tipo === 'interacao'; }).length, 1, 'aviso duplicado');
  });
  teste('Limites e passo: valores fora do intervalo são corrigidos', function () {
    var irc = CAT.filter(function (m) { return m.id === 'irc'; })[0];
    igual(Motor.limitar(irc, 5), 12); igual(Motor.limitar(irc, 30), 21); igual(Motor.limitar(irc, 'abc'), 18);
    var irs = CAT.filter(function (m) { return m.id === 'irs16'; })[0];
    igual(Motor.limitar(irs, -0.33), -0.3);
  });
  teste('Ponto de partida ilustrativo: défice de 1 000 M€', function () {
    igual(calc({}, { partida: 'defice1000' }).S, -1000);
    igual(calc({ sns: 1000 }, { partida: 'defice1000' }).S, -2000);
  });
  teste('Cenário de risco: juros +2 p.p. aplica a sensibilidade do Ministério das Finanças', function () {
    var r = calc({}, { risco: 'juros' });
    igual(r.S, 275 - 0.005 * PIB, 'saldo', 0.01);
    igual(r.dividaPct, 84.5 + 0.6, 'dívida', 1e-9);
  });
  teste('Pressuposto de PIB: muda os rácios, não os montantes', function () {
    var r = calc({ sns: 500 }, { pib: 345000 });
    igual(r.S, -225);
    igual(r.dividaPct, (0.845 * PIB + 500) / 345000 * 100, 'dívida', 1e-9);
  });
  teste('PIB inválido volta ao valor de referência', function () {
    igual(calc({}, { pib: 10 }).pressupostos.pib, PIB);
  });
  teste('Prudência: desconta só o que melhora as contas', function () {
    var r = calc({ fraude: 400, ivaFuel: 1 }, { prudencia: true });
    igual(r.dR, 400 * 0.5 - 1200, 'prudência');
  });
  teste('Duração: efeitos permanentes e pontuais separados', function () {
    var r = calc({ pensX: 1, pensSup: 1 });
    igual(r.porDuracao.permanente, -264); igual(r.porDuracao.pontual, -355);
  });
  teste('Destinatários: sinal correto (ganho positivo, custo negativo)', function () {
    var r = calc({ ivaFuel: 1, tsu: -1, ivaN: 24 });
    igual(r.grupos.familias, 1200 - 950, 'famílias');
    igual(r.grupos.empresas, 1004, 'empresas');
  });
  teste('Cenários exemplificativos: só usam medidas e valores válidos', function () {
    CONT.cenarios.forEach(function (c) {
      Object.keys(c.valores).forEach(function (id) {
        var m = CAT.filter(function (x) { return x.id === id; })[0];
        verdade(m, c.id + ': medida ' + id + ' não existe');
        igual(Motor.limitar(m, c.valores[id]), c.valores[id], c.id + '/' + id + ' fora dos limites');
      });
    });
  });

  /* ================= Etapa 2 ================= */
  teste('Desafio: as parcelas nunca excedem o custo (sem dupla contagem)', function () {
    var rep = Motor.repartirDesafio(1000, { poupanca: 1000, receita: 0, divida: 0 }, 'receita', 400);
    igual(rep.poupanca + rep.receita + rep.divida, 1000);
    igual(rep.receita, 400); igual(rep.poupanca, 600);
    var rep2 = Motor.repartirDesafio(1000, rep, 'divida', 300);
    igual(rep2.divida, 300); igual(rep2.receita, 100); igual(rep2.poupanca, 600);
    var rep3 = Motor.repartirDesafio(1000, rep2, 'poupanca', 5000);
    igual(rep3.poupanca, 1000); igual(rep3.receita + rep3.divida, 0);
  });
  teste('Desafio: impacto no saldo igual pelas duas vias de cálculo', function () {
    [[1000, 0, 0], [0, 1000, 0], [0, 0, 1000], [500, 500, 0], [300, 200, 0], [0, 0, 0], [250, 250, 250]].forEach(function (t) {
      var r = Motor.resultadoDesafio(1000, { poupanca: t[0], receita: t[1], divida: t[2] });
      igual(r.impactoSaldo, r.impactoSaldoVerificacao, 'vias ' + t.join('/'));
      igual(r.financiado + r.porDecidir, 1000, 'soma');
    });
    var p = Motor.resultadoDesafio(1000, { poupanca: 300, receita: 200, divida: 0 });
    igual(p.porDecidir, 500); igual(p.impactoSaldo, -500); igual(p.necessidadeFinanciamento, 500);
  });

  /* ================= Bússola ================= */
  teste('Bússola: sem escolhas fica no centro com consistência baixa', function () {
    var p = pos({});
    igual(p.x, 0); igual(p.y, 0); igual(p.n, 0); igual(p.eixoX.nivel, 'baixa');
  });
  teste('Bússola: descer o IRS move para as famílias (x < 0) e não mexe em y', function () {
    var p = pos({ irs16: -1 });
    igual(p.x, -0.5 / 1.5, 'x', 1e-9); igual(p.y, 0);
  });
  teste('Bússola: descer o IRC move para as empresas (x > 0)', function () {
    verdade(pos({ irc: 15 }).x > 0);
  });
  teste('Bússola: medidas opostas de igual intensidade anulam-se em x', function () {
    var p = pos({ irs16: -1, irc: 15 });
    igual(p.x, 0, 'x', 1e-9); igual(p.eixoX.nivel, 'baixa');
  });
  teste('Bússola: mais despesa sobe (y > 0); poupança desce (y < 0)', function () {
    verdade(pos({ sns: 1000 }).y > 0, 'sns');
    igual(pos({ ci: 5 }).y, -0.5, 'ci', 1e-9);
  });
  teste('Bússola: monotonia na intensidade', function () {
    var a = Math.abs(pos({ irs16: -0.5 }).x), b = Math.abs(pos({ irs16: -1 }).x), c = Math.abs(pos({ irs16: -2 }).x);
    verdade(a < b && b < c, a + ' < ' + b + ' < ' + c);
  });
  teste('Bússola: medidas que não se aplicam a um eixo não o alteram', function () {
    var base = pos({ irs16: -1 }), com = pos({ irs16: -1, def: 1000 });
    igual(com.x, base.x, 'x inalterado', 1e-12); verdade(com.y > 0, 'defesa sobe y');
  });
  teste('Bússola: simetria famílias/empresas', function () {
    var f = pos({ irs16: -2 }), e = pos({ irc: 12 });
    igual(f.x, -e.x, 'simetria', 1e-12);
  });
  teste('Bússola: mais escolhas concordantes afastam do centro (efeito de K)', function () {
    var x1 = pos({ ivaFood: 1 }).x, x2 = pos({ ivaFood: 1, ivaVet: 1 }).x, x3 = pos({ ivaFood: 1, ivaVet: 1, jhab: 1 }).x;
    verdade(x1 > x2 && x2 > x3, x1 + ' > ' + x2 + ' > ' + x3);
    igual(x1, -0.5, 'uma medida', 1e-12);
  });
  teste('Bússola: limitada a ]−1, 1[ mesmo com tudo no máximo', function () {
    var v = {};
    CAT.forEach(function (m) { v[m.id] = m.controlo.tipo === 'interruptor' ? 1 : m.controlo.max; });
    var p = pos(v);
    verdade(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, p.x + ',' + p.y);
  });
  teste('Bússola: medidas incompatíveis ignoradas não contam', function () {
    var a = pos({ ivaFood: 1 }), b = pos({ ivaFood: 1, ivaRefund: 1 });
    igual(b.x, a.x, 'x', 1e-12); igual(b.y, a.y, 'y', 1e-12);
  });
  teste('Bússola: os montantes em euros não entram (só a intensidade relativa)', function () {
    igual(pos({ ivaVet: 1 }).x, pos({ ivaFood: 1 }).x, 'IVA vet (25 M€) = IVA cabaz (800 M€)', 1e-12);
  });
  teste('Bússola: cenários exemplificativos caem no quadrante esperado', function () {
    var ex = {}; CONT.cenarios.forEach(function (c) { ex[c.id] = pos(c.valores); });
    verdade(ex.ex_contencao.y < 0, 'A: y<0 (' + ex.ex_contencao.y + ')');
    verdade(ex.ex_servicos.y > 0 && ex.ex_servicos.x < 0, 'B: y>0 e x<0');
    verdade(ex.ex_familias.x < 0, 'C: x<0');
    verdade(ex.ex_empresas.x > 0 && ex.ex_empresas.y < 0, 'D: x>0 e y<0');
    verdade(ex.ex_investimento.x > 0.2 && ex.ex_investimento.y > 0.2, 'E: quadrante superior direito (' + ex.ex_investimento.x.toFixed(2) + ', ' + ex.ex_investimento.y.toFixed(2) + ')');
  });
  teste('Bússola: descrição textual coerente com a posição', function () {
    verdade(/famílias/.test(Bussola.descrever(pos({ irs16: -2, ivaFood: 1 })).x));
    verdade(/equilibradas/.test(Bussola.descrever(pos({})).x));
  });

  /* ================= Juros e despesa líquida ================= */
  teste('Juros: subida de 100 pb usa a sensibilidade oficial (+505 M€) e piora saldo e dívida', function () {
    var r = calc({}, { jurosPb: 100 });
    igual(r.dJuros, 505); igual(r.D, 143081 + 505); igual(r.S, 275 - 505);
    igual(r.dividaM - r.referencia.dividaM, 505, 'dívida', 0.01);
    igual(calc({}, { jurosPb: 30 }).dJuros, 0, 'valor fora da tabela é ignorado');
  });
  teste('Juros: não soma ao choque macroeconómico de juros (sem dupla contagem)', function () {
    var r = calc({}, { jurosPb: 100, risco: 'juros' });
    igual(r.dJuros, 0); verdade(r.avisos.some(function (a) { return a.tipo === 'pressuposto'; }), 'falta aviso');
  });
  teste('Despesa líquida: proposta reproduz o Quadro 3.4 (2,5% e desvio de 0,5% do PIB)', function () {
    var d = calc().despesaLiquida;
    igual(d.crescimento, 2.5); igual(d.desvio, 0.5); verdade(!d.excede, 'não excede');
    igual(d.margem, 0.001 * PIB, 'margem até 0,6%', 0.01);
  });
  teste('Despesa líquida: mais despesa permanente aumenta o desvio; pontual, defesa e fraude não contam', function () {
    var d = calc({ sns: 1000 }).despesaLiquida;
    igual(d.desvio, 0.5 + 1000 / PIB * 100, 'sns', 1e-9); verdade(d.excede, 'excede o limiar');
    igual(calc({ pensSup: 1 }).despesaLiquida.desvio, 0.5, 'pontual');
    igual(calc({ def: 1000 }).despesaLiquida.desvio, 0.5, 'defesa');
    igual(calc({ fraude: 400 }).despesaLiquida.desvio, 0.5, 'fraude');
    igual(calc({ irs16: -1 }).despesaLiquida.desvio, 0.5 + 890 / PIB * 100, 'descida de imposto conta', 1e-9);
  });

  /* ================= Pacotes partidários ================= */
  teste('Partidos: todos os partidos têm pacote com valores válidos e sem incompatibilidades', function () {
    MED.partidos.forEach(function (p) {
      var pk = Partidos.pacote(CAT, p);
      verdade(pk.itens.length > 0, p + ' sem medidas');
      Object.keys(pk.valores).forEach(function (id) {
        var m = CAT.filter(function (x) { return x.id === id; })[0];
        igual(Motor.limitar(m, pk.valores[id]), pk.valores[id], p + '/' + id + ' fora da grelha');
        verdade(Motor.ativa(m, pk.valores[id]), p + '/' + id + ' sem efeito');
      });
      igual(Motor.resolverIncompatibilidades(CAT, pk.valores).avisos.length, 0, p + ' incompatível');
    });
  });
  teste('Partidos: intensidade-padrão de 25% no sentido do anúncio', function () {
    var irs = CAT.filter(function (m) { return m.id === 'irs16'; })[0], sns = CAT.filter(function (m) { return m.id === 'sns'; })[0], irc = CAT.filter(function (m) { return m.id === 'irc'; })[0];
    igual(Partidos.valorPadrao(irs), -0.5); igual(Partidos.valorPadrao(sns), 500); igual(Partidos.valorPadrao(irc), 16.5);
  });
  teste('Partidos: propostas que o simulador não representa ficam fora do pacote, mas listadas', function () {
    var be = Partidos.pacote(CAT, 'BE');
    verdade(be.valores.irc === undefined, 'IRC 21% só para grandes empresas não entra');
    verdade(be.excluidos.some(function (i) { return i.id === 'irc' && i.fora; }), 'listado como fora');
    var jpp = Partidos.pacote(CAT, 'JPP');
    verdade(jpp.valores.reg !== undefined && jpp.excluidos.some(function (i) { return i.id === 'reg' && i.fora; }), 'JPP: anúncio entra, proposta neutra fica fora');
    var ps = Partidos.pacote(CAT, 'PS');
    verdade(ps.valores.ivaFuel === undefined && ps.valores.isp !== undefined, 'PS: proposta formal é ISP, não IVA');
  });
  teste('Partidos: propostas formais com valor usam o valor do partido (também a subir impostos)', function () {
    var v = function (p, id) { return Partidos.pacote(CAT, p).valores[id]; };
    igual(v('PS', 'irc'), 19, 'PS: IRC fica nos 19%', 1e-9);
    igual(v('PCP', 'irc'), 21, 'PCP: IRC de 21%', 1e-9);
    igual(v('IL', 'irs16'), -1.8, 'IL: ponto médio de −1,4 a −2,3 p.p.', 1e-9);
    igual(v('PS', 'isp'), -4, 'PS: 16 cêntimos durante 3 meses = 4 cêntimos anuais', 1e-9);
    igual(v('Chega', 'pensX'), 1.5, 'Chega: +1,5%', 1e-9);
    igual(v('PCP', 'hab'), 900, 'PCP: 900 M€', 1e-9);
    igual(v('PAN', 'hab'), 100, 'PAN: 90 M€ arredondado ao passo', 1e-9);
    var it = Partidos.pacote(CAT, 'PS').itens.filter(function (i) { return i.id === 'irc'; })[0];
    verdade(it.formal && it.valorPartido && !it.intensidadePadrao, 'marcado como proposta formal com valor do partido');
    var il = Partidos.pacote(CAT, 'IL').itens.filter(function (i) { return i.id === 'irc'; })[0];
    verdade(il && !il.formal && il.intensidadePadrao, 'anúncio sem valor mantém a intensidade-padrão');
    /* equivalência ISP/IVA usada na nota do PS: 16 cêntimos ≈ IVA de 23% para 13% */
    var med = function (id) { return CAT.filter(function (m) { return m.id === id; })[0]; };
    var e1 = Motor.efeitoDireto(med('ivaFuel'), 1).dR, e2 = Motor.efeitoDireto(med('isp'), -1).dR;
    igual(e1 / e2, 16, 'IVA 23%→13% equivale a 16 cêntimos de ISP', 0.5);
  });
  teste('Partidos: origens bem formadas (fontes existentes, propostas não mapeadas com fonte)', function () {
    var FON = emNode ? require('../data/fontes.js') : root.MF_FONTES;
    CAT.forEach(function (m) { (m.origem || []).forEach(function (o) {
      verdade(MED.partidos.indexOf(o.partido) >= 0, m.id + ': partido ' + o.partido);
      verdade(!!FON[o.fonte], m.id + ': fonte ' + o.fonte);
      if (o.valor !== undefined) verdade(m.controlo.tipo === 'intervalo', m.id + ': valor só em intervalos');
    }); });
    (MED.origensMeta.naoMapeadas || []).forEach(function (x) { verdade(!!FON[x.fonte], 'não mapeada: fonte ' + x.fonte); });
  });
  teste('Partidos: pacote calculado pelo mesmo motor (identidade e bússola)', function () {
    MED.partidos.forEach(function (p) {
      var v = Partidos.pacote(CAT, p).valores, r = calc(v);
      igual(r.S, r.R - r.D, p + ' identidade', 1e-6);
      var b = pos(v); verdade(Math.abs(b.x) < 1 && Math.abs(b.y) < 1, p + ' bússola limitada');
    });
  });

  /* ================= Conteúdos e documentação (v5) ================= */
  teste('Conteúdos: sem exercícios nem perguntas (pedido da versão 5)', function () {
    verdade(CONT.exercicios === undefined, 'exercícios retirados');
    verdade(CONT.desafio.quiz === undefined, 'pergunta da etapa 2 retirada');
    verdade(CONT.conceitos.length === 12, 'doze conceitos mantidos');
  });
  teste('Gráficos da etapa 1: dados de origem coerentes', function () {
    var d = REF.divida.decomposicao2027, soma = d.saldoPrimario + d.juros + d.pib + d.ajustamento;
    igual(soma, REF.divida.pct2027.v - REF.divida.pct2026.v, 'cascata soma à variação (± arredondamento)', 0.15);
    verdade(REF.historico.pib2026 > 0 && REF.pib.v > REF.historico.pib2026, 'PIB nominal cresce');
    verdade(REF.juros.sensibilidade.some(function (x) { return x.pb === 100; }), 'sensibilidade de 100 pb disponível');
    ['prestDinheiro', 'pessoal', 'ci', 'fbcf', 'juros'].forEach(function (id) { verdade(REF.despesa.componentes.some(function (c) { return c.id === id; }), id); });
  });
  var DOCS = emNode ? (function () { global.self = global; require('../data/documentacao.js'); return global.MF_DOCS; })() : root.MF_DOCS;
  teste('Documentação: três páginas pela ordem Instruções, Metodologia, Fontes; sem Auditoria nem ligações .md', function () {
    verdade(DOCS && DOCS.map(function (d) { return d.id; }).join(',') === 'instrucoes,metodologia,fontes', 'ordem: ' + DOCS.map(function (d) { return d.id; }).join(','));
    ['instrucoes', 'metodologia', 'fontes'].forEach(function (id) {
      var d = DOCS.filter(function (x) { return x.id === id; })[0];
      verdade(d && d.html.length > 1000 && d.indice.length >= 4, id + ' com conteúdo e índice');
      verdade(!/href="[^"]*\.md/.test(d.html), id + ' sem ligações .md');
      verdade(!/\*\*/.test(d.html), id + ' sem marcação por converter');
      (d.html.match(/href="#([^"]+)"/g) || []).forEach(function (h) {
        var alvo = h.slice(7, -1);
        if (alvo.indexOf('doc-') === 0) verdade(['metodologia', 'fontes', 'instrucoes'].indexOf(alvo.slice(4)) >= 0, 'página ' + alvo);
        else verdade(d.html.indexOf('id="' + alvo + '"') >= 0, id + ': âncora ' + alvo);
      });
    });
  });

  /* ================= Cenários em ficheiro (v8) ================= */
  teste('Ficheiro JSON: o formato exportado volta a dar as mesmas escolhas e o mesmo saldo', function () {
    var valores = { irs16: -1, ivaFood: 1, sns: 750, irc: 17 }, p = { pib: PIB, partida: 'oficial', risco: 'nenhum', prudencia: false, jurosPb: 50 };
    var r = calc(valores, p);
    var json = JSON.stringify({ anoReferencia: 2027, pressupostos: r.pressupostos, medidas: r.linhas.map(function (l) { return { id: l.id, valor: l.valor }; }), resultados: { saldo: r.S } });
    var c = CF.lerCenario(json, 'meu.json', CAT, REF);
    verdade(Object.keys(valores).length === Object.keys(c.valores).length && Object.keys(valores).every(function (k) { return c.valores[k] === valores[k]; }), 'valores: ' + JSON.stringify(c.valores));
    igual(c.pressupostos.jurosPb, 50, 'pressupostos');
    igual(calc(c.valores, c.pressupostos).S, r.S, 'saldo igual', 1e-9);
    igual(c.saldoFicheiro, r.S, 'saldo gravado lido', 1e-9);
  });
  teste('Ficheiro CSV: separador ;, decimais com vírgula, aspas e pressupostos', function () {
    var csv = '\uFEFFsecao;id;nome;tipo;valor;valor_proposta\r\n' +
      'medida;irs16;"Taxas do IRS; 1.º ao 6.º";receita;-1;0\r\n' +
      'medida;pensX;Pensões;despesa;1,25;0\r\n' +
      'medida;ivaFood;IVA zero;receita;1;0\r\n' +
      'pressuposto;risco;;;juros\r\npressuposto;prudencia;;;true\r\n' +
      'resultado;saldo_MEUR;;;-2 000,5\r\n';
    var c = CF.lerCenario(csv, 'meu.csv', CAT, REF);
    verdade(c.formato === 'csv' && c.valores.irs16 === -1 && c.valores.pensX === 1.25 && c.valores.ivaFood === 1, JSON.stringify(c.valores));
    verdade(c.pressupostos.risco === 'juros' && c.pressupostos.prudencia === true, 'pressupostos');
    igual(c.saldoFicheiro, -2000.5, 'saldo gravado');
  });
  teste('Ficheiro: medidas desconhecidas são ignoradas e valores fora dos limites ajustados', function () {
    var c = CF.lerCenario(JSON.stringify({ valores: { naoExiste: 5, irc: 3, sns: 999999, ivaFood: 0 } }), 'x.json', CAT, REF);
    verdade(c.ignoradas.join() === 'naoExiste', 'ignoradas');
    verdade(c.ajustadas.indexOf('irc') >= 0 && c.ajustadas.indexOf('sns') >= 0, 'ajustadas');
    var irc = CAT.filter(function (m) { return m.id === 'irc'; })[0], sns = CAT.filter(function (m) { return m.id === 'sns'; })[0];
    igual(c.valores.irc, irc.controlo.min, 'IRC no mínimo'); igual(c.valores.sns, sns.controlo.max, 'SNS no máximo');
    verdade(c.valores.ivaFood === undefined, 'interruptor desligado não conta');
  });
  teste('Ficheiro: conteúdo inválido dá erro claro', function () {
    var msg = '';
    try { CF.lerCenario('{ isto não é JSON', 'x.json', CAT, REF); } catch (e) { msg = e.message; }
    verdade(/JSON válido/.test(msg), msg);
    try { CF.lerCenario('a;b;c\n1;2;3', 'x.csv', CAT, REF); } catch (e) { msg = e.message; }
    verdade(/colunas/.test(msg), msg);
  });

  /* ================= Etapa 7: impacto na minha vida (v9) ================= */
  IMP.usarMapa(MAPA.medidas);
  var pessoa = function (perfil, d, v) { return IMP.simularPessoa(perfil, d, PAR, v || {}); };
  var BASE_T = { mensal: 1500, pagamentos: 14, estado: 'solteiro', tributacao: 'separada', dependentes: { n: 0 }, regiao: 'continente' };
  var com = function (o, extra) { var x = JSON.parse(JSON.stringify(o)); Object.keys(extra).forEach(function (k) { x[k] = extra[k]; }); return x; };

  teste('Etapa 7 · parâmetros: tabela de IRS de 2027 = Proposta de Lei (9 escalões, limites ×1,0388)', function () {
    var e = PAR.irsEscaloes.v;
    verdade(e.length === 9 && e[0].ate === 8666 && e[0].taxa === 12.2 && e[5].ate === 44762 && e[8].taxa === 48, 'tabela');
    verdade(PAR.irsMinimoReferencia.v === 13580 && PAR.irsEscaloes.estado === 'proposta' && PAR.ias.val === 'provisorio', 'estados');
    Object.keys(PAR).forEach(function (k) { var p = PAR[k]; if (p && typeof p === 'object' && 'v' in p) verdade(p.v !== null && p.fonte && p.estado && p.val, k + ' com fonte, estado e validação'); });
  });
  teste('Etapa 7 · mapeamento cobre as 46 medidas, sem medidas a mais', function () {
    var ids = CAT.map(function (m) { return m.id; }), map = Object.keys(MAPA.medidas);
    verdade(ids.every(function (i) { return MAPA.medidas[i]; }) && map.every(function (i) { return ids.indexOf(i) >= 0; }), 'cobertura');
    var c = {}; map.forEach(function (k) { c[MAPA.medidas[k].classe] = (c[MAPA.medidas[k].classe] || 0) + 1; });
    verdade(c.calculado === 6 && c.porValidar === 2 && c.potencial === 21 && c.semImpacto === 17, JSON.stringify(c));
  });
  teste('Etapa 7 · IRS pela tabela: coleta progressiva confere com as taxas médias da Proposta de Lei', function () {
    var e = PAR.irsEscaloes.v;
    igual(IMP.tabela(8666, e) / 8666 * 100, 12.2, '1.º escalão', 1e-9);
    igual(IMP.tabela(13075, e) / 13075 * 100, 13.212, 'taxa média 2.º', 0.001);
    igual(IMP.tabela(44762, e) / 44762 * 100, 24.732, 'taxa média 6.º', 0.001);
    igual(IMP.tabela(89995, e) / 89995 * 100, 34.658, 'taxa média 8.º', 0.001);
    igual(IMP.solidariedade(300000, PAR.irsSolidariedade.v), 160005 * 0.025 + 50000 * 0.05, 'solidariedade', 1e-6);
  });
  teste('Etapa 7 · IAS: 537,13 € em 2026 e 555,39 € em 2027, com a dedução específica de cada ano', function () {
    var R = IMP.regras(PAR, {});
    igual(R.A.ias, 537.13, '2026'); igual(R.P.ias, 555.39, '2027'); igual(R.B.ias, 555.39, 'cenário');
    igual(R.A.dedEspecifica, 4587.09, 'dedução 2026', 0.005); igual(R.B.dedEspecifica, 4743.03, 'dedução 2027', 0.005);
    var t = pessoa('conta_outrem', com(BASE_T, { mensal: 2000 }));
    igual(t.B.coletavel, 28000 - 8.54 * 555.39, 'coletável de 2027', 1e-6); igual(t.A.coletavel, 28000 - 8.54 * 537.13, 'coletável de 2026', 1e-6);
  });
  teste('Etapa 7 · mínimo de existência: contínuo nos limites e nunca negativo', function () {
    var R = IMP.regras(PAR, {}).A, de = 4587.09;
    var L = R.minimoRef - R.despesasGeraisLimite / (R.escaloes[0].taxa / 100 * 3.6) + R.escaloes[0].ate / 3.6;
    igual(IMP.abatimentoMinimo(R.minimoRef - 1e-7, de, R), IMP.abatimentoMinimo(R.minimoRef + 1e-7, de, R), 'em R', 1e-3);
    igual(IMP.abatimentoMinimo(L - 1e-7, de, R), IMP.abatimentoMinimo(L + 1e-7, de, R), 'em L', 1e-3);
    [5000, 10000, 13580, 15000, 18000, 40000].forEach(function (rb) { var a = IMP.abatimentoMinimo(rb, de, R); verdade(a >= 0 && a <= rb - de + 1e-9, 'limites ' + rb); });
  });
  teste('Etapa 7 · sem medidas: 2027 com o cenário = proposta ao cêntimo; a diferença para 2026 é só a da proposta', function () {
    [['conta_outrem', BASE_T], ['pensionista', BASE_T], ['independente', { anual: 30000, regime: 'simplificado', atividade: 'outrosServicos', despesas: 1000, estado: 'solteiro', dependentes: { n: 0 } }]].forEach(function (c) {
      var r = pessoa(c[0], c[1]); igual(r.difMedidas.liquido, 0, c[0], 1e-9); igual(r.difMedidas.irs, 0, c[0] + ' irs', 1e-9);
      igual(r.dif.liquido, r.decomposicao.liquido.proposta, c[0] + ': B − A = efeito da proposta', 1e-9);
      igual(r.decomposicao.liquido.bruto, 0, c[0] + ': bruto igual nos dois anos', 1e-9);
    });
    var e = IMP.simularEmpresa({ tipo: 'sociedade', rai: 100000, despesasPessoal: 200000, incluiTSU: true, dimensao: 'micro', derramaMunicipal: 1 }, PAR, {});
    igual(e.difMedidas.resultadoLiquido, 0, 'empresa', 1e-9);
  });
  teste('Dupla contagem · IRC no valor da proposta (18%) não gera impacto; medida da base não volta a contar', function () {
    var e = IMP.simularEmpresa({ tipo: 'sociedade', rai: 500000, despesasPessoal: 0, incluiTSU: true, dimensao: 'grande' }, PAR, { irc: 18 });
    igual(e.difMedidas.irc, 0, 'IRC', 1e-9); igual(e.difMedidas.resultadoLiquido, 0, 'resultado', 1e-9);
    igual(e.dif.irc, -5000, 'de 2026 (19%) para 2027 (18%): −1% de 500 000 €', 1e-6);
  });
  teste('Dupla contagem · IRS −1 p.p. nos escalões 1–6 conta uma vez: 1% do coletável até 44 762 €', function () {
    var r = pessoa('conta_outrem', BASE_T, { irs16: -1 });
    igual(-r.difMedidas.irs, r.P.coletavel * 0.01, 'coletável abaixo do 6.º escalão', 1e-6);
    var alto = pessoa('conta_outrem', com(BASE_T, { mensal: 6000 }), { irs16: -1 });
    igual(-alto.difMedidas.irs, 44762 * 0.01, 'coletável acima do 6.º escalão', 1e-6);
    igual(r.efeitos[0].efeito, r.difMedidas.liquido, 'efeito isolado = efeito das medidas com uma medida', 1e-9);
  });
  teste('Dupla contagem · TSU: o custo extra reduz o resultado e só depois entra no IRC', function () {
    var d = { tipo: 'sociedade', rai: 200000, despesasPessoal: 495000, incluiTSU: true, dimensao: 'pequena', derramaMunicipal: 1.5 };
    var e = IMP.simularEmpresa(d, PAR, { tsu: 1 });
    var massa = 495000 / 1.2375;
    igual(e.difMedidas.tsu, massa * 0.01, 'ΔTSU', 1e-6);
    igual(e.difMedidas.rai, -massa * 0.01, 'ΔRAI', 1e-6);
    igual(e.difMedidas.irc, -massa * 0.01 * 0.18, 'ΔIRC à taxa marginal', 1e-6);
    igual(e.difMedidas.resultadoLiquido, -massa * 0.01 * (1 - 0.18 - 0.015), 'Δresultado', 1e-6);
  });
  teste('Dupla contagem · medidas por validar ou potenciais não geram euros; incompatível ignorada', function () {
    var r = pessoa('pensionista', BASE_T, { pensSup: 1, benef: 200, ivaFood: 1 });
    igual(r.difMedidas.liquido, 0, 'sem euros', 1e-9);
    verdade(r.classificacao.porValidar.join() === 'pensSup,benef' && r.classificacao.potencial.join() === 'ivaFood', JSON.stringify(r.classificacao));
    var c = IMP.contadas({ ivaFood: 1, ivaRefund: 1, irs16: -1 }, CAT, Motor);
    verdade(Object.keys(c).length === 2 && c.irs16 === -1, 'contadas: ' + JSON.stringify(c));
  });
  teste('Etapa 7 · 2026 em vigor: tabela da Lei 73-A/2025 confere com as taxas médias; limites × 1,0388 = 2027', function () {
    var V = PAR.vigor2026.irsEscaloes.v, med = [12.5, 13.579, 15.823, 17.705, 20.579, 25.130, 26.472, 34.856];
    med.forEach(function (m, i) { igual(IMP.tabela(V[i].ate, V), V[i].ate * m / 100, 'escalão ' + (i + 1), V[i].ate * 5e-6 + 0.01); /* taxas médias publicadas com 3 casas */ });
    V.slice(0, 8).forEach(function (e, i) { igual(Math.round(e.ate * 1.0388), PAR.irsEscaloes.v[i].ate, 'limite ' + (i + 1), 1); });
    igual(IMP.solidariedade(100000, PAR.vigor2026.irsSolidariedade.v), 500, 'solidariedade 2026 acima de 80 000 €', 1e-9);
    igual(IMP.solidariedade(100000, PAR.irsSolidariedade.v), (100000 - 89995) * 0.025, 'solidariedade 2027 acima de 89 995 €', 1e-9);
    var R = IMP.regras(PAR, {});
    verdade(R.A.minimoRef === 12880 && R.P.minimoRef === 13580 && R.A.ircGeral === 19 && R.P.ircGeral === 18, 'mínimo e IRC por ano');
  });
  teste('Etapa 7 · decomposição exata: bruto + proposta + medidas = 2027 − 2026', function () {
    [[{}, null], [{ irs16: -1, irs79: 1 }, 23000], [{ irs16: 0.5 }, 19000]].forEach(function (c) {
      var r = pessoa('conta_outrem', com(BASE_T, c[1] ? { anual2027: c[1] } : {}), c[0]), d = r.decomposicao.liquido;
      igual(d.bruto + d.proposta + d.medidas, r.dif.liquido, 'líquido ' + JSON.stringify(c), 1e-9);
      igual(r.decomposicao.irs.bruto + r.decomposicao.irs.proposta + r.decomposicao.irs.medidas, r.dif.irs, 'IRS', 1e-9);
      if (c[1]) igual(r.dif.bruto, c[1] - 21000, 'variação do bruto', 1e-9);
    });
    var sem = pessoa('conta_outrem', BASE_T, {});
    verdade(sem.dif.irs < 0 && sem.dif.liquido > 0, 'com o mesmo bruto, a proposta de 2027 baixa o IRS face a 2026');
    var e = IMP.simularEmpresa({ tipo: 'sociedade', rai: 200000, despesasPessoal: 300000, incluiTSU: true, dimensao: 'pequena', derramaMunicipal: 1.5 }, PAR, { irc: 16, tsu: -1 });
    igual(e.decomposicao.resultadoLiquido.proposta + e.decomposicao.resultadoLiquido.medidas, e.dif.resultadoLiquido, 'empresa', 1e-9);
    verdade(pessoa('conta_outrem', com(BASE_T, { anual2027: -5 })).erros.length > 0, 'bruto de 2027 negativo recusado');
  });
  teste('Etapa 7 · perfis: pensão +2% só para pensionistas; aumento da AP só para quem trabalha na AP', function () {
    var p = pessoa('pensionista', com(BASE_T, { mensal: 700 }), { pensX: 2 });
    igual(p.dif.bruto, 700 * 0.02 * 14, 'pensão', 1e-9);
    var t = pessoa('conta_outrem', BASE_T, { pensX: 2, fpX: 1 });
    igual(t.dif.bruto, 0, 'privado sem efeito', 1e-9);
    verdade(t.classificacao.semImpacto.indexOf('pensX') >= 0, 'pensX sem impacto para trabalhador');
    var ap = pessoa('conta_outrem', com(BASE_T, { ap: true }), { fpX: 1 });
    igual(ap.dif.bruto, 1500 * 0.01 * 14, 'AP', 1e-9); igual(ap.dif.ss, 1500 * 0.01 * 14 * 0.11, 'SS sobre o aumento', 1e-9);
  });
  teste('Etapa 7 · 12 e 14 pagamentos: mesmo total anual dá o mesmo imposto', function () {
    var anu = pessoa('conta_outrem', com(BASE_T, { mensal: undefined, anual: 21000 }), { irs16: -1 }), men = pessoa('conta_outrem', BASE_T, { irs16: -1 });
    verdade(Math.abs(anu.B.liquido - men.B.liquido) < 1e-9 && Math.abs(anu.dif.irs - men.dif.irs) < 1e-9, 'valor anual 21 000 € = 1 500 € × 14');
    var anu12 = pessoa('conta_outrem', com(BASE_T, { mensal: undefined, anual: 21000, pagamentos: 12 }), { irs16: -1 });
    verdade(Math.abs(anu12.B.irs - anu.B.irs) < 1e-9 && Math.abs(anu12.B.porPagamento - 21000 / 12 + anu12.B.ss / 12 + anu12.B.irs / 12) < 1e-6, 'com o valor anual, 12 ou 14 pagamentos não mudam o IRS');
    verdade(pessoa('pensionista', com(BASE_T, { mensal: undefined, anual: null })).erros[0].indexOf('anual') >= 0, 'pede a pensão anual');
    var a = pessoa('conta_outrem', com(BASE_T, { mensal: 1400, pagamentos: 12 }), { irs16: -1 });
    var b = pessoa('conta_outrem', com(BASE_T, { mensal: 1200, pagamentos: 14 }), { irs16: -1 });
    igual(a.A.irs, b.A.irs, 'IRS', 1e-9); igual(a.dif.liquido, b.dif.liquido, 'diferença', 1e-9);
    igual(b.A.subsidios, 2400, 'subsídios com 14 pagamentos'); igual(a.A.subsidios, 0, 'sem subsídios com 12');
  });
  teste('Etapa 7 · casado: conjunta com quociente conjugal; dependentes reduzem o imposto', function () {
    var sep = pessoa('conta_outrem', com(BASE_T, { estado: 'casado', tributacao: 'separada', mensal: 3000 }));
    var conj = pessoa('conta_outrem', com(BASE_T, { estado: 'casado', tributacao: 'conjunta', mensal: 3000, conjugeAnual: 0, conjugeTipo: 'trabalho' }));
    verdade(conj.A.irs < sep.A.irs, 'conjunta com cônjuge sem rendimento paga menos');
    var d0 = pessoa('conta_outrem', com(BASE_T, { mensal: 3000 })), d3 = pessoa('conta_outrem', com(BASE_T, { mensal: 3000, dependentes: { n: 3, ate3: 1, de4a6: 1 } }));
    var baixo = pessoa('conta_outrem', com(BASE_T, { dependentes: { n: 3, ate3: 1, de4a6: 1 } }));
    igual(baixo.A.irs, 0, 'deduções maiores do que o imposto: IRS zero, nunca negativo');
    igual(d0.A.irs - d3.A.irs, 600 * 3 + 126 + 300 * 2, 'dependentes: 600×3 + 126 + 300×2', 1e-6);
  });
  teste('Etapa 7 · Açores, Madeira, contabilidade organizada e dados em falta: nada vira zero', function () {
    var ac = pessoa('conta_outrem', com(BASE_T, { regiao: 'acores' }), { irs16: -1 });
    verdade(!IMP.val(ac.A.irs) && ac.A.irs.porCalcular && !IMP.val(ac.dif.liquido), 'IRS por calcular nos Açores');
    verdade(IMP.val(ac.A.ss), 'Segurança Social continua calculada');
    var co = pessoa('independente', { anual: 40000, regime: 'organizada', atividade: 'profissoes151', estado: 'solteiro', dependentes: { n: 0 } });
    verdade(!IMP.val(co.A.irs) && IMP.val(co.A.ss), 'contabilidade organizada');
    verdade(pessoa('conta_outrem', com(BASE_T, { mensal: null })).erros.length > 0, 'salário em falta');
    verdade(pessoa('independente', { anual: 30000, regime: 'simplificado', atividade: 'outrosServicos', estado: 'solteiro' }).erros.length > 0, 'despesas em falta');
    var semMun = IMP.simularEmpresa({ tipo: 'sociedade', rai: 100000, despesasPessoal: 0, incluiTSU: true, dimensao: 'micro' }, PAR, { irc: 16 });
    verdade(!IMP.val(semMun.A.derramaMunicipal) && semMun.A.semDerramaMunicipal, 'derrama municipal por calcular');
    verdade(IMP.simularEmpresa({ tipo: 'eni' }, PAR, {}).encaminhar === 'independente', 'ENI sem IRC');
  });
  teste('Consistência · diferença = B − A; sinais; determinismo; independente com regra dos 15%', function () {
    var v = { irs16: -2, irs79: 3 };
    var r1 = pessoa('conta_outrem', com(BASE_T, { mensal: 5000 }), v), r2 = pessoa('conta_outrem', com(BASE_T, { mensal: 5000 }), v);
    igual(r1.dif.liquido, r1.B.liquido - r1.A.liquido, 'B − A', 1e-9);
    verdade(JSON.stringify(r1) === JSON.stringify(r2), 'determinismo');
    var desce = pessoa('conta_outrem', BASE_T, { irs16: -1 });
    verdade(desce.dif.irs < 0 && desce.dif.liquido > 0, 'descida de IRS: imposto −, rendimento +');
    var i = pessoa('independente', { anual: 30000, regime: 'simplificado', atividade: 'outrosServicos', despesas: 0, estado: 'solteiro', dependentes: { n: 0 } });
    igual(i.A.ss, 30000 * 0.7 * 0.214, 'SS do independente', 1e-6);
    igual(i.A.acrescimo15, Math.max(0, 0.15 * 30000 - Math.max(8.54 * 537.13, i.A.ss)), 'acréscimo da regra dos 15% (limitado a zero)', 1e-6);
    var j = pessoa('independente', { anual: 80000, regime: 'simplificado', atividade: 'outrosServicos', despesas: 0, estado: 'solteiro', dependentes: { n: 0 } });
    igual(j.A.acrescimo15, 0.15 * 80000 - Math.max(8.54 * 537.13, j.A.ss), 'acréscimo positivo com rendimento alto e sem despesas', 1e-6);
  });

  /* ================= Orçamento aprovado (votação final global) ================= */
  teste('Aprovado · totais do quadro revisto: receita 142 656, despesa 143 181, saldo −525 M€', function () {
    var RA = AP.referencia(REF), r = Motor.calcular(RA, CAT, {}, {});
    igual(r.R, AP.totais.receita.aprovado, 'receita'); igual(r.D, AP.totais.despesa.aprovado, 'despesa'); igual(r.S, AP.totais.saldo.aprovado, 'saldo');
    igual(r.S - REF.saldo.v, AP.impacto.v, 'efeito de −800 M€ face à proposta');
    igual(Math.round(r.R / REF.pib.v * 1000) / 10, AP.totais.receitaPct.aprovado, 'receita em % do PIB');
    igual(Math.round(r.D / REF.pib.v * 100), Math.round(AP.totais.despesaPct.aprovado), 'despesa em % do PIB');
    igual(Math.round(r.Spct * 10) / 10, AP.totais.saldoPct.aprovado, 'saldo em % do PIB, a uma casa');
  });
  teste('Aprovado · a referência da proposta não muda e as variações somam −700 / +100', function () {
    var antes = JSON.stringify(REF); AP.referencia(REF);
    verdade(JSON.stringify(REF) === antes, 'MF_REFERENCIA ficou intacta');
    igual(REF.saldo.v, 275, 'saldo da proposta');
    var dR = 0, dD = 0; AP.variacoes.forEach(function (x) { if (x.lado === 'receita') dR += x.v; else dD += x.v; });
    igual(dR, AP.totais.receita.aprovado - AP.totais.receita.proposta, 'receita'); igual(dD, AP.totais.despesa.aprovado - AP.totais.despesa.proposta, 'despesa');
    igual(AP.receitaFiscal.aprovado, AP.receitaFiscal.proposta + dR, 'receita fiscal do Estado');
    igual(AP.totais.receita.proposta, REF.receita.total.v, 'proposta igual à referência'); igual(AP.totais.despesa.proposta, REF.despesa.total.v, 'despesa da proposta');
  });
  teste('Aprovado · medidas somam-se sobre a versão aprovada; dívida e despesa líquida calculadas', function () {
    var RA = AP.referencia(REF), v = { irc: 19 };
    var a = Motor.calcular(RA, CAT, v, {}), p = Motor.calcular(REF, CAT, v, {});
    igual(a.S - p.S, -800, 'a mesma medida tem o mesmo efeito nas duas bases', 1e-6);
    igual(RA.divida.pct2027.v, Math.round((84.5 + 800 / REF.pib.v * 100) * 1000) / 1000, 'dívida calculada');
    verdade(RA.divida.pct2027.nat === 'calculado' && RA.despesaLiquida.desvioAposDefesa.nat === 'calculado', 'derivados marcados como calculados');
  });
  teste('Aprovado · todas as fontes e medidas citadas existem', function () {
    var ids = JSON.stringify(AP).match(/F_[A-Z0-9_]+/g) || [];
    ids.forEach(function (i) { verdade(FON[i], 'fonte em falta: ' + i); });
    var porId = {}; CAT.forEach(function (m) { porId[m.id] = m; });
    AP.temas.forEach(function (t) { t.itens.forEach(function (it) { verdade(!it.medida || porId[it.medida], 'medida em falta: ' + it.medida); verdade(it.fonte && it.fonte.length, 'item sem fonte'); }); });
    AP.catalogo.concat(AP.rejeitadas).forEach(function (c) { verdade(!c.medida || porId[c.medida], 'medida em falta: ' + c.medida); });
    var n = AP.alteracoes.porPartido.reduce(function (a, x) { return a + x.n; }, 0);
    igual(n, AP.alteracoes.aprovadas, 'soma das alterações por partido');
  });

  teste('Aprovado · processo legislativo por ordem e cenário sem o IVA zero coerente com o quadro revisto', function () {
    var feitos = AP.processo.filter(function (p) { return p.estado === 'feito'; });
    verdade(feitos.length >= 5 && AP.processo.every(function (p) { return (p.estado === 'feito' || p.estado === 'previsto') && p.fonte && p.fonte.length; }), 'estados e fontes');
    for (var i = 1; i < feitos.length; i++) verdade(feitos[i].data >= feitos[i - 1].data, 'datas por ordem: ' + feitos[i].data);
    verdade(AP.processo.indexOf(feitos[feitos.length - 1]) < AP.processo.length - 1 && AP.processo.slice(AP.processo.indexOf(feitos[feitos.length - 1]) + 1).every(function (p) { return p.estado === 'previsto'; }), 'previstos depois dos feitos');
    var iva = AP.variacoes.filter(function (x) { return x.id === 'iva'; })[0];
    igual(AP.execucao.cenario.saldo, AP.totais.saldo.aprovado - iva.v, 'saldo sem o IVA zero = aprovado + 200 M€');
    igual(Math.round(AP.execucao.cenario.saldo / REF.pib.v * 1000) / 10, AP.execucao.cenario.saldoPct, 'em % do PIB, a uma casa');
    igual(AP.execucao.itens[0].efeito, -iva.v, 'efeito do IVA zero igual ao do quadro revisto');
  });

  /* ================= Despesa por residente ================= */
  teste('Por residente · COFOG: funções somam o total; UE reparte 8 855 mil M€; fontes existem', function () {
    var C = PC.cofog;
    C.anos.forEach(function (a) {
      var s = C.pt[a].reduce(function (x, y) { return x + y; }, 0); verdade(Math.abs(s - C.ptTotal[a]) < 0.5, 'soma ' + a + ': ' + s);
      igual(C.pt[a].length, C.funcoes.length, 'funções ' + a); igual(C.ptPib[a].length, C.funcoes.length, '% PIB ' + a);
    });
    igual(Math.round(C.ue.pib.reduce(function (x, y) { return x + y; }, 0) * 10) / 10, C.ue.pibTotal, 'UE: % do PIB somam o total');
    var ue = PC.cofogUePorResidente(), tot = ue.reduce(function (x, y) { return x + y; }, 0);
    igual(tot, C.ue.despesaTotal * 1e6 / (C.ue.populacao * 1000), 'UE: por residente soma o total', 1e-6);
    var pt = PC.cofogPorResidente(2024); igual(Math.round(pt[9]), Math.round(49649.4e6 / 11295800), 'proteção social 2024 por residente');
    var r = PC.repartir(1000, 2024); igual(r.reduce(function (x, y) { return x + y; }, 0), 1000, 'talão reparte o montante todo', 1e-9);
    (JSON.stringify(PC).match(/F_[A-Z0-9_]+/g) || []).forEach(function (i) { verdade(FON[i], 'fonte em falta: ' + i); });
  });
  teste('Por residente · programas: Saúde ≈ 1 563 € e Assembleia ≈ 16,73 € por residente', function () {
    var D = PC.divisores[0], sau = REF.contexto.programas.itens.filter(function (i) { return i.id === 'saude'; })[0];
    igual(Math.round(PC.porDivisor(sau.v, D)), 1563, 'saúde');
    igual(Math.round(PC.porDivisor(PC.orgaos.itens[0].v, D) * 100) / 100, 16.73, 'Assembleia da República');
    verdade(PC.programas.tipo.trabalho === 'transferencias' && REF.contexto.programas.itens.some(function (i) { return i.id === 'trabalho'; }), 'programa de transferências marcado');
  });

  /* ================= Relatório ================= */
  var falhas = resultados.filter(function (r) { return !r.ok; });
  var resumo = { total: resultados.length, ok: resultados.length - falhas.length, falhas: falhas, resultados: resultados };
  if (emNode) {
    resultados.forEach(function (r) { console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.nome + (r.ok ? '' : '\n      ' + r.erro)); });
    console.log('\n' + resumo.ok + '/' + resumo.total + ' testes passaram.');
    if (falhas.length) process.exitCode = 1;
    module.exports = resumo;
  } else {
    root.MF_TESTES = resumo;
  }
})(this);
