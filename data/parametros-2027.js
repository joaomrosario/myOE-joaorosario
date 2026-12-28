/*
 * Parâmetros fiscais e contributivos de 2027 — Etapa 7 (O impacto na minha vida)
 * ------------------------------------------------------------------------------
 * Cada parâmetro: v (valor), u (unidade), descricao, fonte (ids de data/fontes.js),
 *   estado: 'proposta' (Proposta de Lei do OE 2027; texto final não conferido) | 'aprovada' (lei publicada) | 'em vigor'
 *           | 'estimado' (valor ainda sem ato oficial que o fixe)
 *   val:    'verificado' (lido na fonte primária) | 'secundario' (lido em consultora ou entidade que cita a lei)
 *           | 'provisorio' (valor de 2027 ainda não fixado oficialmente; usa a melhor estimativa publicada)
 *   notas:  pressupostos e limitações.
 * Um valor desconhecido é null, nunca 0. Os motores de cálculo recusam calcular com null.
 * Os parâmetros ficam separados da interface: atualizar um valor não exige mexer no código.
 */
(function (root) {
  var P = {
    dataReferencia: '2026-12-28',
    nota: 'Regras em vigor em 2026 e regras da Proposta de Lei do Orçamento do Estado para 2027. O Orçamento foi promulgado a 23 de dezembro de 2026, mas estes parâmetros ainda não foram conferidos com o texto final da lei. Estimativas pedagógicas: não substituem aconselhamento fiscal ou contabilístico.',

    /* ---------- IRS ---------- */
    irsEscaloes: {
      v: [
        { ate: 8666, taxa: 12.20 }, { ate: 13075, taxa: 15.20 }, { ate: 18530, taxa: 20.70 },
        { ate: 23985, taxa: 23.60 }, { ate: 30538, taxa: 30.60 }, { ate: 44762, taxa: 34.60 },
        { ate: 48373, taxa: 43.10 }, { ate: 89995, taxa: 44.60 }, { ate: null, taxa: 48.00 }
      ],
      u: '€ de rendimento coletável; taxa marginal em %',
      descricao: 'Tabela do artigo 68.º do Código do IRS para 2027 (taxas normais). Os limites resultam da atualização de 3,88% (coeficiente 1,0388) e as taxas dos escalões 1 a 6 incluem a descida já proposta.',
      fonte: ['F_PPL', 'F_PORT455'], estado: 'proposta', val: 'verificado',
      notas: 'Proposta de Lei, artigo 60.º. Medidas irs16 e irs79 do simulador somam p.p. a estas taxas.'
    },
    irsSolidariedade: {
      v: [{ de: 89995, ate: 250000, taxa: 2.5 }, { de: 250000, ate: null, taxa: 5.0 }],
      u: '€ de rendimento coletável; taxa em %',
      descricao: 'Taxa adicional de solidariedade (artigo 68.º-A).',
      fonte: ['F_PPL'], estado: 'proposta', val: 'verificado', notas: ''
    },
    irsMinimoReferencia: {
      v: 13580, u: '€ por ano',
      descricao: 'Valor de referência do mínimo de existência: o maior entre 13 580 € e 1,5 × 14 × IAS.',
      fonte: ['F_PPL'], estado: 'proposta', val: 'verificado',
      notas: 'Com o IAS de 2027 (555,39 €, provisório), 1,5 × 14 × IAS = 11 663 €: vale 13 580 €.'
    },
    irsMinimoCoef: {
      v: { b: 2.60, c: 1.35, l: 3.60, exclusaoIAS: 2.2 * 14 }, u: 'coeficientes',
      descricao: 'Coeficientes do abatimento do mínimo de existência (artigo 70.º, n.ºs 2 a 4): 2,60 e 1,35 nas zonas de transição, 3,60 no cálculo de L, exclusão acima de 2,2 × 14 × IAS por sujeito passivo.',
      fonte: ['F_CIRS'], estado: 'em vigor', val: 'verificado',
      notas: 'O texto do n.º 3 foi lido como L = referência − limite despesas gerais ÷ (taxa do 1.º escalão × 3,60) + limite do 1.º escalão ÷ 3,60: é a única leitura em que as alíneas b) e c) coincidem em L (verificado nos testes).'
    },
    irsDeducaoEspecificaIAS: {
      v: 8.54, u: '× IAS por titular',
      descricao: 'Dedução específica dos rendimentos do trabalho dependente (artigo 25.º, n.º 1, a)) e das pensões (artigo 53.º); se as contribuições obrigatórias forem superiores, deduzem-se as contribuições (artigo 25.º, n.º 2).',
      fonte: ['F_CIRS'], estado: 'em vigor', val: 'verificado', notas: 'Em euros: 4 587,09 € em 2026 e 4 743,03 € em 2027 (IAS provisório).'
    },
    irsDependente: {
      v: { base: 600, ate3: 126, segundoAte6: 300 }, u: '€ de dedução à coleta',
      descricao: '600 € por dependente; mais 126 € se tiver até 3 anos; mais 300 € a partir do segundo dependente, se tiver até 6 anos (artigo 78.º-A).',
      fonte: ['F_CIRS'], estado: 'em vigor', val: 'verificado',
      notas: 'Na tributação separada de pessoas casadas, o simulador reparte a dedução em partes iguais (pressuposto).'
    },
    irsDespesasGeraisLimite: {
      v: 250, u: '€ por sujeito passivo',
      descricao: 'Limite da dedução de despesas gerais familiares (artigo 78.º-B, n.º 1). Usado apenas na fórmula do mínimo de existência.',
      fonte: ['F_CIRS'], estado: 'em vigor', val: 'verificado',
      notas: 'A dedução efetiva depende das faturas de cada família e não é calculada.'
    },
    irsSimplificadoCoef: {
      v: { profissoes151: 0.75, outrosServicos: 0.35, vendas: 0.15 }, u: 'coeficiente sobre o rendimento bruto',
      descricao: 'Regime simplificado (artigo 31.º, n.º 1): 0,75 para as profissões da tabela do artigo 151.º; 0,35 para outras prestações de serviços; 0,15 para vendas de mercadorias e produtos e restauração.',
      fonte: ['F_CIRS'], estado: 'em vigor', val: 'verificado',
      notas: 'Regra dos 15% (n.º 13): só aplicada quando o utilizador indica as despesas; sem elas, fica por calcular. Dedução das contribuições acima de 10% do rendimento bruto (n.º 2) aplicada.'
    },

    /* ---------- IAS ---------- */
    ias: {
      v: 555.39, u: '€ por mês',
      descricao: 'Indexante dos Apoios Sociais em 2027. Valor calculado com a inflação definitiva do INE; falta a portaria que o fixa.',
      fonte: ['F_IAS_2027'], estado: 'estimado', val: 'provisorio',
      notas: 'Afeta a dedução específica (8,54 × IAS = 4 743,03 €), o limite de exclusão do mínimo de existência e os limites das contribuições dos independentes.'
    },

    /* ---------- Segurança Social ---------- */
    ssTrabalhador: { v: 11.0, u: '%', descricao: 'Taxa contributiva do trabalhador por conta de outrem (regime geral).', fonte: ['F_PWC_SS', 'F_CODIGO_CONTRIB'], estado: 'em vigor', val: 'secundario', notas: '' },
    ssEmpregador: { v: 23.75, u: '%', descricao: 'Taxa contributiva da entidade empregadora (regime geral). A medida tsu soma p.p. a esta taxa.', fonte: ['F_PWC_SS', 'F_CODIGO_CONTRIB'], estado: 'em vigor', val: 'secundario', notas: '' },
    ssIndependente: {
      v: { taxa: 21.4, taxaENI: 25.2, relevanteServicos: 0.70, relevanteVendas: 0.20, minimoMensal: 20, baseMaxIAS: 12 },
      u: '% e coeficientes',
      descricao: 'Trabalhadores independentes: 21,4% (25,2% para empresários em nome individual) sobre o rendimento relevante (70% das prestações de serviços, 20% das vendas), com contribuição mínima de 20 € por mês e base limitada a 12 × IAS por mês.',
      fonte: ['F_ISS_TI', 'F_PWC_SS'], estado: 'em vigor', val: 'verificado',
      notas: 'Cálculo anual simplificado (a lei apura por trimestre). Não considera a isenção dos primeiros 12 meses de atividade.'
    },

    /* ---------- IRC ---------- */
    ircGeral: { v: 18, u: '%', descricao: 'Taxa geral de IRC em 2027. A medida irc substitui este valor.', fonte: ['F_PWC_IRC'], estado: 'aprovada', val: 'secundario', notas: 'Lei n.º 64/2025.' },
    ircPME: { v: { taxa: 15, limite: 50000 }, u: '% e €', descricao: 'Taxa reduzida para PME e small mid caps sobre os primeiros 50 000 € de lucro tributável.', fonte: ['F_PWC_IRC'], estado: 'aprovada', val: 'secundario', notas: 'Não alterada por nenhuma medida do simulador.' },
    derramaEstadual: {
      v: [{ de: 1500000, ate: 7500000, taxa: 3 }, { de: 7500000, ate: 35000000, taxa: 5 }, { de: 35000000, ate: null, taxa: 9 }],
      u: '€ de lucro tributável; taxa em %', descricao: 'Derrama estadual (artigo 87.º-A do Código do IRC).',
      fonte: ['F_CIRC_87A'], estado: 'em vigor', val: 'verificado', notas: ''
    },
    derramaMunicipalMax: {
      v: 1.5, u: '%', descricao: 'A derrama municipal é fixada por cada município, até 1,5% do lucro tributável. O simulador não tem a tabela por município: usa a taxa indicada pelo utilizador.',
      fonte: [], estado: 'em vigor', val: 'pendente', notas: 'Limite máximo do regime financeiro das autarquias (Lei n.º 73/2013), não verificado neste projeto; serve só para validar o valor introduzido. Sem taxa indicada, a derrama municipal fica por calcular.'
    }
  ,
    /* ---------- Regras em vigor em 2026 (Cenário A da etapa 7) ----------
     * Só os parâmetros que mudam de 2026 para 2027. Os restantes (deduções, coeficientes,
     * taxas da Segurança Social, derrama estadual) são os mesmos nos dois anos. */
    vigor2026: {
      ias: {
        v: 537.13, u: '€ por mês', descricao: 'Indexante dos Apoios Sociais em 2026.',
        fonte: ['F_PWC_SS'], estado: 'em vigor', val: 'secundario', notas: 'Dedução específica: 8,54 × IAS = 4 587,09 €.'
      },
      irsEscaloes: {
        v: [
          { ate: 8342, taxa: 12.50 }, { ate: 12587, taxa: 15.70 }, { ate: 17838, taxa: 21.20 },
          { ate: 23089, taxa: 24.10 }, { ate: 29397, taxa: 31.10 }, { ate: 43090, taxa: 34.90 },
          { ate: 46566, taxa: 43.10 }, { ate: 86634, taxa: 44.60 }, { ate: null, taxa: 48.00 }
        ],
        u: '€ de rendimento coletável; taxa marginal em %',
        descricao: 'Tabela do artigo 68.º do Código do IRS em vigor em 2026 (Lei n.º 73-A/2025, Orçamento do Estado para 2026).',
        fonte: ['F_CIRS68_2026'], estado: 'em vigor', val: 'verificado',
        notas: 'Os limites de 2027 da proposta são estes × 1,0388 (verificado: 8 342 × 1,0388 = 8 666).'
      },
      irsSolidariedade: {
        v: [{ de: 80000, ate: 250000, taxa: 2.5 }, { de: 250000, ate: null, taxa: 5.0 }],
        u: '€ de rendimento coletável; taxa em %',
        descricao: 'Taxa adicional de solidariedade em vigor em 2026 (artigo 68.º-A).',
        fonte: ['F_CIRS68A_2026'], estado: 'em vigor', val: 'verificado', notas: ''
      },
      irsMinimoReferencia: {
        v: 12880, u: '€ por ano',
        descricao: 'Valor de referência do mínimo de existência em 2026: o maior entre 12 880 € e 1,5 × 14 × IAS.',
        fonte: ['F_CIRS70_2026'], estado: 'em vigor', val: 'secundario', notas: 'Com o IAS de 2026, 1,5 × 14 × IAS = 11 280 €: vale 12 880 €.'
      },
      ircGeral: {
        v: 19, u: '%', descricao: 'Taxa geral de IRC em 2026.',
        fonte: ['F_PWC_IRC'], estado: 'em vigor', val: 'secundario', notas: 'Lei n.º 64/2025: 19% em 2026, 18% em 2027.'
      }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.MF_PARAMETROS = P;
})(this);
