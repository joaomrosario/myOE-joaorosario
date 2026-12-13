/*
 * Cenário de referência — Proposta de Lei do Orçamento do Estado para 2027 (PL n.º 110/XVII/2.ª)
 * ---------------------------------------------------------------------------------------------
 * Cada valor é um objeto com:
 *   v       valor numérico
 *   u       unidade ('M€', '% PIB', '%', 'p.p.')
 *   ano     ano de referência
 *   nat     natureza: 'oficial'     publicado por entidade pública (inclui as previsões da proposta)
 *                     'estimado'    estimativa ou projeção de uma entidade identificada (custos de medidas, CFP, sensibilidades)
 *                     'calculado'   derivado pelo simulador com método explícito
 *                     'ilustrativo' sem base; só para simular
 *   val     validação: 'verificado' (lido na fonte oficial)
 *                      'secundario' (oficial, mas lido em imprensa ou consultora que o cita)
 *                      'pendente'   (não foi possível confirmar)
 *   fonte   identificadores em data/fontes.js;  ref: quadro ou página do documento
 *   metodo  como foi obtido, quando não é leitura direta
 *
 * Versão 4 (28 out. 2026): valores validados no Relatório do OE 2027 e no Relatório 08/2026 do CFP.
 */
(function (root) {
  var REL = 'F_REL', CFP = 'F_CFP_REL';
  var REF = {
    ano: 2027,
    documento: 'Proposta de Lei do Orçamento do Estado para 2027 (n.º 110/XVII/2.ª)',
    estado: 'Proposta do Governo entregue na Assembleia da República a 8 de outubro de 2026. Aprovada com alterações em votação final global a 24 de novembro de 2026; os totais da versão aprovada estão na análise «Proposta e aprovado».',
    estadoFonte: ['F_CFP_REL', 'F_ED_CFP'],
    otica: 'Administrações Públicas, contas nacionais, sem PRR (Quadro 3.1 do Relatório)',
    oticaNota: 'Conta das Administrações Públicas em contabilidade nacional (Quadro 3.1 do Relatório do OE 2027). Em 2027 já não há despesa nem receita do PRR. A execução mensal da Entidade Orçamental está noutra ótica (contabilidade pública, caixa).',

    /* ---------- Totais que entram no cálculo do saldo (Quadro 3.1) ---------- */
    receita: {
      componentes: [
        { id: 'indiretos', nome: 'Impostos sobre a produção e importação (IVA, ISP, tabaco…)', curto: 'Impostos indiretos', v: 48667, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'diretos', nome: 'Impostos sobre o rendimento e o património (IRS, IRC…)', curto: 'Impostos diretos', v: 32219, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'contrib', nome: 'Contribuições sociais', curto: 'Contribuições', v: 44636, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'vendas', nome: 'Vendas de bens e serviços', curto: 'Vendas', v: 9127, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'outrasCorr', nome: 'Outra receita corrente', curto: 'Outra corrente', v: 6230, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'capital', nome: 'Receita de capital', curto: 'Capital', v: 2477, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' }
      ],
      crescimento: { v: 4.3, u: '% face a 2026 (sem PRR)', nat: 'oficial', val: 'verificado', fonte: [REL, 'F_OE_GN'], ref: 'Quadro 3.1' }
    },
    despesa: {
      componentes: [
        { id: 'prestDinheiro', nome: 'Prestações sociais em dinheiro (pensões, subsídios, abonos…)', curto: 'Prestações em dinheiro', v: 53455, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'pessoal', nome: 'Despesas com pessoal', curto: 'Pessoal', v: 35983, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'ci', nome: 'Consumo intermédio (compras de bens e serviços)', curto: 'Consumo intermédio', v: 16744, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'fbcf', nome: 'Investimento (formação bruta de capital fixo)', curto: 'Investimento', v: 9687, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'outrasCorr', nome: 'Outra despesa corrente', curto: 'Outra corrente', v: 9564, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'juros', nome: 'Juros da dívida', curto: 'Juros', v: 8217, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'prestEspecie', nome: 'Prestações sociais em espécie', curto: 'Prestações em espécie', v: 6536, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'subsidios', nome: 'Subsídios', curto: 'Subsídios', v: 1936, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
        { id: 'outrasCap', nome: 'Outra despesa de capital', curto: 'Outra capital', v: 959, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' }
      ],
      crescimento: { v: 5.7, u: '% face a 2026 (sem PRR)', nat: 'oficial', val: 'verificado', fonte: [REL, 'F_OE_GN'], ref: 'Quadro 3.1' }
    },
    agregados: {
      receitaFiscal: { v: 80886, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      prestacoes: { v: 59991, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      despesaCorrente: { v: 132435, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      despesaCapital: { v: 10646, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      saldoPrimario: { v: 8492, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' }
    },

    saldoPct: { v: 0.1, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL, CFP], ref: 'Quadro 3.1' },
    pib: { v: 340539, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1', metodo: 'PIB nominal previsto para 2027. Pode ser alterado nos pressupostos.' },

    /* Anos anteriores (para comparação e evolução) */
    historico: {
      saldoPct: [{ ano: 2025, v: 0.7 }, { ano: 2026, v: 0.0 }, { ano: 2027, v: 0.1 }],
      dividaPct: [{ ano: 2024, v: 93.0 }, { ano: 2025, v: 89.2 }, { ano: 2026, v: 87.5 }, { ano: 2027, v: 84.5 }],
      receita2026semPRR: 137481, despesa2026semPRR: 135366, pib2026: 325495,
      nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadros 3.1 e 3.6 (2026 é estimativa, 2027 é previsão)'
    },

    divida: {
      pct2026: { v: 87.5, u: '% PIB', ano: 2026, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.6' },
      pct2027: { v: 84.5, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.6' },
      decomposicao2027: { saldoPrimario: -2.5, juros: 2.4, pib: -3.9, ajustamento: 0.9, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.6' },
      referenciaTratado: { v: 60, u: '% PIB', nat: 'oficial', val: 'verificado', fonte: [], metodo: 'Valor de referência do Tratado sobre o Funcionamento da UE (Protocolo n.º 12).' }
    },

    juros: {
      v2026: { v: 6669, u: 'M€', ano: 2026, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      v2027: { v: 8217, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      pct2027: { v: 2.4, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      /* Sensibilidade oficial a uma subida das taxas em toda a curva (contas nacionais) */
      sensibilidade: [{ pb: 0, v: 0 }, { pb: 25, v: 127 }, { pb: 50, v: 254 }, { pb: 75, v: 380 }, { pb: 100, v: 505 }],
      sensibilidadeMeta: { nat: 'estimado', val: 'verificado', fonte: [REL], ref: 'Quadro 6.7 (IGCP)', metodo: 'Aumento dos encargos com juros em 2027, em contas nacionais, para um choque em toda a curva de rendimentos da dívida portuguesa.' },
      cfp: { nat: 'estimado', val: 'verificado', fonte: [CFP], texto: 'O CFP considera que o aumento de 1,5 mil M€ nos juros é quase o dobro do indicado no quadro de políticas invariantes de agosto e acima da sua projeção, o que sugere uma possível sobrestimação.' }
    },

    financiamento: {
      necessidadesLiquidas: { v: 16744, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 4.27 (Estado, contabilidade pública)' },
      amortizacoes: { v: 58746, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 4.27' },
      necessidadesBrutas: { v: 75489, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 4.27' },
      emissoes: { v: 75424, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 4.27' }
    },

    /* Regra europeia da despesa líquida (Quadro 3.4) e avaliação do CFP */
    despesaLiquida: {
      base2026: { v: 124500, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.4 (linha 7, 2026)' },
      crescimento2027: { v: 2.5, u: '%', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.4 (linha 11)' },
      recomendado2027: { v: 1.2, u: '%', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.4 (linha 12)' },
      desvioAcumulado: { v: 0.9, u: '% PIB', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.4 (linha 17)' },
      desvioAposDefesa: { v: 0.5, u: '% PIB', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.4 (linha 25)' },
      limiar: { v: 0.6, u: '% PIB', nat: 'oficial', val: 'verificado', fonte: [CFP], ref: 'CFP, Relatório 08/2026, p. 13–14 (Regulamento (UE) 2024/1264)' },
      cfpCrescimento2027: { v: 3.5, u: '%', nat: 'estimado', val: 'verificado', fonte: [CFP] },
      cfpDesvio2027: { v: 2.0, u: '% PIB', nat: 'estimado', val: 'verificado', fonte: [CFP], metodo: 'Desvio acumulado após flexibilidade da defesa, segundo a projeção do CFP.' },
      cfpDefice: { v: 0.5, u: '% PIB', nat: 'estimado', val: 'verificado', fonte: [CFP], metodo: 'O CFP sublinha a importância de Portugal não apresentar um défice superior a 0,5% do PIB, porque um desvio acima do limiar pode levar a Comissão a preparar um relatório ao abrigo do artigo 126.º, n.º 3, do TFUE.' }
    },

    macro: {
      pibReal: { v: 2.1, u: '%', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 2.3' },
      inflacao: { v: 2.3, u: '% (IHPC)', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 2.3' },
      desemprego: { v: 5.7, u: '%', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 2.3' },
      investimentoPublico: { v: 2.8, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1 (FBCF; 4,3% em 2026 com PRR)' },
      defesaNato: { v: 2.15, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Relatório, cap. 1' },
      prestacoesPct: { v: 17.6, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1' },
      cargaFiscal: { v: 35.0, u: '% PIB', ano: 2027, nat: 'oficial', val: 'verificado', fonte: [CFP], ref: 'CFP, sumário executivo' }
    },

    /* ---------- Compromissos já incluídos na referência (Quadro A1.1 — políticas invariantes) ---------- */
    compromissos: {
      despesaTotal: { v: 5562, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro A1.1', metodo: 'Aumento da despesa em 2027 resultante de decisões já tomadas.' },
      impactoSaldo: { v: 5411, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro A1.1' },
      itens: [
        { nome: 'Juros devidos pelas Administrações Públicas', v: 1548, u: 'M€', fonte: [REL] },
        { nome: 'Pensões', v: 1475, u: 'M€', fonte: [REL] },
        { nome: 'Despesas com pessoal (acordos, progressões, salário mínimo)', v: 1231, u: 'M€', fonte: [REL] },
        { nome: 'Investimento público (sem PRR)', v: 617, u: 'M€', fonte: [REL] },
        { nome: 'Consumo intermédio', v: 418, u: 'M€', fonte: [REL] },
        { nome: 'Transferência para o orçamento da UE', v: 273, u: 'M€', fonte: [REL] }
      ],
      efeitosSaldo: [
        { nome: 'IRC: redução da taxa em 1 p.p.', v: -300, u: 'M€', fonte: [REL] },
        { nome: 'IRS: atualização da dedução específica e dos escalões', v: -431, u: 'M€', fonte: [REL] },
        { nome: 'IRS: mínimo de existência', v: -121, u: 'M€', fonte: [REL] },
        { nome: 'Habitação: IVA de 6% na construção (−94) e IRS de 10% nas rendas moderadas (−209)', v: -303, u: 'M€', fonte: [REL] },
        { nome: 'Combate à fraude no IVA dos combustíveis (o CFP não o inclui)', v: 300, u: 'M€', fonte: [REL, CFP] },
        { nome: 'Reforço do Complemento Solidário para Idosos (despesa)', v: -100, u: 'M€', fonte: [REL] }
      ],
      metaReceita: { nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadros 3.2 e A1.1 (efeito no saldo: negativo = custo)' }
    },

    /* ---------- Cenários de risco: análise de sensibilidade do Ministério das Finanças (Caixa 6.1) ---------- */
    sensibilidade: [
      { id: 'nenhum', nome: 'Cenário base da proposta', saldoPP: 0, dividaPP: 0, pibPP: 0 },
      { id: 'juros', nome: 'Juros de curto prazo +2 p.p.', saldoPP: -0.5, dividaPP: 0.6, pibPP: -0.2 },
      { id: 'procuraInterna', nome: 'Procura interna cresce 1 p.p. menos', saldoPP: -0.2, dividaPP: 0.7, pibPP: -0.6 },
      { id: 'procuraExterna', nome: 'Procura externa cresce 2 p.p. menos', saldoPP: -0.1, dividaPP: 0.4, pibPP: -0.4 },
      { id: 'petroleo', nome: 'Petróleo 20% mais caro', saldoPP: 0, dividaPP: 0, pibPP: -0.1, nota: 'O Ministério indica um impacto residual nas finanças públicas; o simulador usa 0.' }
    ],
    sensibilidadeMeta: { nat: 'estimado', val: 'verificado', fonte: [REL], ref: 'Caixa 6.1 e Gráficos 6.1 a 6.4', metodo: 'Efeitos em 2027 face ao cenário base, em pontos percentuais do PIB. No choque de procura externa, a redução da dívida é 0,4 p.p. menor, tratada como +0,4 p.p.' },

    /* ---------- Avaliação independente ---------- */
    cfp: {
      saldo2027: { v: -0.1, u: '% PIB', nat: 'estimado', val: 'verificado', fonte: [CFP, 'F_CFP_NI'], metodo: 'Projeção do CFP com as medidas especificadas na proposta. Com as medidas não especificadas (fraude nos combustíveis, venda de imóveis) e o efeito das retenções de IRS de novembro de 2026, ficaria próxima do excedente do Governo.' },
      saldo2026: { v: 0.1, u: '% PIB', nat: 'estimado', val: 'verificado', fonte: [CFP] },
      contencao: { v: 3761.9, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [CFP], metodo: 'Instrumentos de contenção (reservas e dotações) previstos para 2027: 1,1% do PIB.' },
      notas: [
        'O CFP considera plausível a trajetória do saldo apresentada pelo Ministério das Finanças.',
        'Projeta um défice de 0,1% do PIB em 2027, contra o excedente de 0,1% do Governo.',
        'O défice da Administração Central sobe para 2,8% do PIB, compensado sobretudo pelo excedente da Segurança Social.',
        'Os juros podem estar sobrestimados; algumas prestações sociais podem estar subestimadas.',
        'Na regra da despesa líquida, projeta um desvio acumulado de 2,0% do PIB em 2027, acima do limiar de 0,6%.',
        'Riscos descendentes: massa salarial abaixo do previsto, fraude nos combustíveis aquém do previsto, aprovação de medidas que ponham em causa as metas, Fundo de Resolução (credores do BES), PPP, garantias públicas (habitação jovem, SATA, linhas de crédito).',
        'Fatores favoráveis: preços ou atividade melhores, juros mais baixos, uso mais condicionado das reservas.'
      ]
    },

    /* ---------- Execução orçamental (outra ótica) ---------- */
    execucao: {
      descricao: 'Administrações Públicas, janeiro a julho de 2026, contabilidade pública (ótica de caixa)',
      saldo: { v: 281.7, u: 'M€', nat: 'oficial', val: 'verificado', fonte: ['F_EO_EXEC'] },
      receita: { v: 76537.8, u: 'M€', nat: 'oficial', val: 'verificado', fonte: ['F_EO_EXEC'] },
      despesa: { v: 76256.1, u: 'M€', nat: 'oficial', val: 'verificado', fonte: ['F_EO_EXEC'] },
      receitaVar: { v: 7.4, u: '% homóloga', nat: 'oficial', val: 'verificado', fonte: ['F_EO_EXEC'] },
      despesaVar: { v: 10.6, u: '% homóloga', nat: 'oficial', val: 'verificado', fonte: ['F_EO_EXEC'] }
    },

    /* ---------- Contexto (outras óticas: não entram no saldo) ---------- */
    contexto: {
      receitaEstado: {
        otica: 'Receita fiscal do subsetor Estado, contabilidade pública', fonte: [REL], ref: 'Quadro 4.4', nat: 'oficial', val: 'verificado',
        itens: [
          { nome: 'IVA', v: 30283 }, { nome: 'IRS', v: 20385 }, { nome: 'IRC', v: 9605 }, { nome: 'ISP (combustíveis)', v: 3796 },
          { nome: 'Imposto do selo', v: 2485 }, { nome: 'Tabaco', v: 1864 }, { nome: 'IUC', v: 611 }, { nome: 'Veículos (ISV)', v: 486 },
          { nome: 'CESE, AIMI, CSB e CST (em conjunto)', v: 434 }, { nome: 'IABA', v: 392 }
        ],
        total: { v: 70672, u: 'M€' }
      },
      programas: {
        otica: 'Despesa total consolidada por programa, Administração Central, contabilidade pública', ref: 'Quadro 4.32', nat: 'oficial', val: 'verificado',
        itens: [
          { id: 'saude', nome: 'Saúde', v: 17858.4, fonte: [REL] },
          { id: 'trabalho', nome: 'Trabalho, Solidariedade e Segurança Social', v: 31023.9, fonte: [REL] },
          { id: 'infra', nome: 'Infraestruturas e Habitação', v: 8115.8, fonte: [REL] },
          { id: 'educacao', nome: 'Educação', v: 7787.9, fonte: [REL] },
          { id: 'ensino', nome: 'Ensino Superior, Ciência e Inovação', v: 3855.4, fonte: [REL] },
          { id: 'defesa', nome: 'Defesa', v: 3798.8, fonte: [REL] },
          { id: 'seguranca', nome: 'Segurança Interna', v: 3164.0, fonte: [REL] },
          { id: 'ambiente', nome: 'Ambiente e Energia', v: 2264.6, fonte: [REL] },
          { id: 'justica', nome: 'Justiça', v: 2128.4, fonte: [REL] }
        ]
      },
      segurancaSocial: {
        otica: 'Segurança Social, contabilidade pública', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 4.17',
        contribuicoes: 34895.9, pensoes: 26420.1, excedente: 8382.7, psu: 734.3, abono: 1435.8, csi: 709.7, receita: 53151.4, suplemento2026: 354.5
      },
      receitasNaoFiscais: [
        { nome: 'Dividendos da Caixa Geral de Depósitos', v: 987.5, fonte: [REL], ref: 'Quadro 4.23' },
        { nome: 'Venda de bens de investimento (Administração Central, contabilidade pública)', v: 530.3, fonte: [REL], ref: 'Quadro 4.3' }
      ]
    }
  };

  function soma(lista) { return lista.reduce(function (a, c) { return a + c.v; }, 0); }
  REF.receita.total = { v: soma(REF.receita.componentes), u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1 (receita total sem PRR)', metodo: 'Igual à soma das componentes.' };
  REF.despesa.total = { v: soma(REF.despesa.componentes), u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1 (despesa total sem PRR)', metodo: 'Igual à soma das componentes.' };
  REF.saldo = { v: REF.receita.total.v - REF.despesa.total.v, u: 'M€', nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1 (capacidade líquida de financiamento)' };
  REF.despesa2026 = { v: REF.historico.despesa2026semPRR, u: 'M€', ano: 2026, nat: 'oficial', val: 'verificado', fonte: [REL], ref: 'Quadro 3.1 (2026, sem PRR)' };

  if (typeof module !== 'undefined' && module.exports) module.exports = REF;
  else root.MF_REFERENCIA = REF;
})(this);
