/*
 * Despesa pública por residente: programas do OE 2027 e funções do Estado (COFOG)
 * --------------------------------------------------------------------------------
 * Duas óticas, que não se somam nem se comparam diretamente:
 *   1. Programas orçamentais do OE 2027 (classificação orgânica): despesa total consolidada por programa
 *      da Administração Central, contabilidade pública (Relatório, Quadro 4.32), e as dotações de três
 *      órgãos de soberania (Assembleia da República, Presidência da República, Tribunal Constitucional).
 *   2. Funções do Estado (COFOG): despesa das Administrações Públicas por função, contas nacionais
 *      (INE, via PORDATA), 2015–2024, comparada com a média da UE em 2024 (Eurostat).
 *
 * Regras
 *   - Os valores em M€ são os publicados; os valores por residente são 'calculado', com o método indicado.
 *   - O Orçamento aprovado não alterou os programas nas fontes consultadas: as variações do quadro revisto
 *     (ISP, IVA e +100 M€ de despesa não discriminada) não estão afetas a programas.
 *   - Valores nominais (euros correntes). A evolução também é mostrada em % do PIB, que não depende da inflação.
 */
(function (root) {
  var PC = {
    consulta: '2026-12-12',

    /* Divisores */
    divisores: [
      { id: 'residente', nome: 'por residente', v: 11424031, nat: 'oficial', val: 'secundario', fonte: ['F_POP_ECO', 'F_POP_PORDATA'],
        ref: 'População residente a 31 de dezembro de 2025 (INE, estimativas revistas em junho de 2026)',
        nota: 'A população de 2027 ainda não está estimada: usa-se a mais recente. A série foi revista em alta desde 2021; com a série antiga (cerca de 10,7 milhões) os valores por residente seriam cerca de 6% mais altos.' },
      { id: 'agregado', nome: 'por agregado que entrega IRS', v: 6300000, nat: 'oficial', val: 'secundario', fonte: ['F_IRS_GOV'],
        ref: 'Cerca de 6,3 milhões de declarações de IRS entregues na campanha de 2025 (rendimentos de 2024)',
        nota: 'Número arredondado pelo Governo. Mostra quanto cabe a cada agregado que declara rendimentos; não quer dizer que todos paguem IRS.' }
    ],

    /* 1. Programas do OE 2027 (proposta). Os valores vêm de MF_REFERENCIA.contexto.programas. */
    programas: {
      otica: 'Despesa total consolidada por programa, Administração Central, contabilidade pública (Quadro 4.32 do Relatório)',
      nota: 'Só os nove maiores programas sociais e de soberania que o simulador já usa; faltam, por exemplo, Finanças, Gestão da Dívida Pública, Economia, Cultura e Negócios Estrangeiros. "Trabalho, Solidariedade e Segurança Social" inclui as transferências do Estado para a Segurança Social, que pagam sobretudo pensões e prestações: é dinheiro que passa para as famílias, não um serviço.',
      tipo: { trabalho: 'transferencias' }
    },
    juros: { v: 8217, u: 'M€', ano: 2027, nat: 'oficial', val: 'verificado', fonte: ['F_REL'], ref: 'Quadro 3.1 (contas nacionais, Administrações Públicas)',
      nota: 'Mostrado à parte: são encargos com a dívida, não um serviço às pessoas, e estão noutra ótica (contas nacionais).' },

    orgaos: {
      texto: 'Dotações do Orçamento do Estado para 2027 de três órgãos de soberania. O total do programa Órgãos de Soberania, que inclui também os tribunais superiores e outras entidades, não foi lido nas fontes consultadas.',
      itens: [
        { id: 'ar', nome: 'Assembleia da República', v: 191.097225, v2026: 148.4, nat: 'oficial', val: 'verificado', fonte: ['F_OAR27', 'F_OS_LUSA'],
          detalhe: 'Transferência do OE para o orçamento da Assembleia (191,6 M€ no total, com receitas próprias). Inclui 22,0 M€ de subvenções aos partidos e 27,8 M€ para entidades independentes que funcionam junto da Assembleia (Provedoria de Justiça, CNPD, CNE, ERC e outras). Sobe 28,8% porque não conta com saldos de anos anteriores.' },
        { id: 'pr', nome: 'Presidência da República', v: 22.19, v2026: 22.39, nat: 'oficial', val: 'secundario', fonte: ['F_OS_LUSA'], detalhe: 'Desce menos de 1% face a 2026.' },
        { id: 'tc', nome: 'Tribunal Constitucional', v: 10.7, v2026: null, nat: 'oficial', val: 'secundario', fonte: ['F_OS_LUSA'], detalhe: 'Sobe 2,2% (cerca de 231 mil euros).' }
      ]
    },

    /* 2. COFOG: Portugal 2015–2024 (M€, INE via PORDATA) e população média anual (milhares) */
    cofog: {
      funcoes: [
        { id: 'gps', nome: 'Serviços gerais', inclui: 'órgãos executivos e legislativos, finanças, juros da dívida' },
        { id: 'def', nome: 'Defesa' },
        { id: 'seg', nome: 'Segurança e ordem pública', inclui: 'polícias, bombeiros, tribunais, prisões' },
        { id: 'eco', nome: 'Assuntos económicos', inclui: 'transportes, energia, agricultura, apoio às empresas' },
        { id: 'amb', nome: 'Proteção do ambiente' },
        { id: 'hab', nome: 'Habitação e infraestruturas coletivas' },
        { id: 'sau', nome: 'Saúde' },
        { id: 'cul', nome: 'Desporto, cultura e religião' },
        { id: 'edu', nome: 'Educação' },
        { id: 'soc', nome: 'Proteção social', inclui: 'pensões, desemprego, família, exclusão social' }
      ],
      anos: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024],
      /* M€, pela ordem de funcoes */
      pt: {
        2015: [15649.8, 1820.5, 3334.6, 8865.8, 1084.5, 855.7, 11059.9, 1514.5, 9134.4, 33357.8],
        2016: [15242.3, 1592.7, 3327.5, 5965.4, 1041.1, 782.5, 11390.7, 1579.9, 8897.3, 33801.6],
        2017: [14793.9, 1700.6, 3341.5, 10304.4, 1185.5, 863.8, 12244.2, 1660.3, 8980.6, 33854.5],
        2018: [14550.1, 1771.3, 3508.4, 7682.0, 1236.8, 944.4, 13256.5, 1782.0, 9102.8, 34891.6],
        2019: [13960.9, 1753.0, 3546.4, 7843.4, 1346.8, 944.8, 13920.4, 1873.5, 9580.4, 36347.5],
        2020: [13914.1, 1661.3, 3817.7, 12482.2, 1388.6, 1045.3, 14930.5, 1895.8, 9486.3, 38131.7],
        2021: [14105.5, 1783.2, 3800.5, 11916.4, 1683.3, 1154.3, 16423.9, 2199.3, 10160.9, 39267.6],
        2022: [13554.1, 1841.0, 3973.6, 11734.1, 1734.5, 1261.2, 17315.8, 2190.2, 10813.0, 42615.9],
        2023: [15750.1, 2075.5, 4341.4, 11850.8, 1866.6, 1570.9, 18045.3, 2257.8, 11549.1, 44333.3],
        2024: [16871.8, 2525.8, 4777.6, 10497.4, 2001.0, 1684.9, 19811.3, 2398.4, 12587.7, 49649.4]
      },
      ptTotal: { 2015: 86677.4, 2016: 83621.0, 2017: 88929.0, 2018: 88725.9, 2019: 91117.2, 2020: 98753.5, 2021: 102495.1, 2022: 107033.6, 2023: 113640.9, 2024: 122805.3 },
      /* % do PIB, pela ordem de funcoes (INE via PORDATA) */
      ptPib: {
        2015: [8.7, 1.0, 1.9, 4.9, 0.6, 0.5, 6.2, 0.8, 5.1, 18.6],
        2016: [8.2, 0.9, 1.8, 3.2, 0.6, 0.4, 6.1, 0.8, 4.8, 18.1],
        2017: [7.6, 0.9, 1.7, 5.3, 0.6, 0.4, 6.3, 0.8, 4.6, 17.3],
        2018: [7.1, 0.9, 1.7, 3.7, 0.6, 0.5, 6.5, 0.9, 4.4, 17.0],
        2019: [6.5, 0.8, 1.7, 3.7, 0.6, 0.4, 6.5, 0.9, 4.5, 16.9],
        2020: [6.9, 0.8, 1.9, 6.2, 0.7, 0.5, 7.4, 0.9, 4.7, 19.0],
        2021: [6.5, 0.8, 1.8, 5.5, 0.8, 0.5, 7.6, 1.0, 4.7, 18.1],
        2022: [5.6, 0.8, 1.6, 4.8, 0.7, 0.5, 7.1, 0.9, 4.4, 17.5],
        2023: [5.8, 0.8, 1.6, 4.4, 0.7, 0.6, 6.7, 0.8, 4.3, 16.4],
        2024: [5.8, 0.9, 1.6, 3.6, 0.7, 0.6, 6.8, 0.8, 4.3, 17.1]
      },
      ptPibTotal: { 2015: 48.3, 2016: 44.9, 2017: 45.5, 2018: 43.3, 2019: 42.5, 2020: 49.1, 2021: 47.3, 2022: 43.9, 2023: 42.0, 2024: 42.2 },
      populacao: { 2015: 10381.8, 2016: 10356.5, 2017: 10340.1, 2018: 10334.6, 2019: 10354.4, 2020: 10384.8, 2021: 10496.7, 2022: 10764.4, 2023: 11067.0, 2024: 11295.8 },
      fontePt: ['F_COFOG_PORDATA', 'F_COFOG_PORDATA_PIB', 'F_POP_PORDATA'],
      notaPt: '2024: dados provisórios. População média anual, com a revisão do INE de junho de 2026 (2021–2024).',

      /* UE 2024: % do PIB por função e despesa total (Eurostat), população média */
      ue: {
        ano: 2024,
        pib: [6.1, 1.5, 1.7, 5.3, 0.8, 0.7, 7.4, 1.2, 4.8, 19.6],
        pibTotal: 49.1,
        despesaTotal: 8855000, /* M€ */
        populacao: 449850, /* milhares: média de 449,3 (1 jan. 2024) e 450,4 milhões (1 jan. 2025) */
        fonte: ['F_COFOG_EUROSTAT', 'F_POP_EUROSTAT'],
        metodo: 'Despesa total da UE em 2024 (8 855 mil M€) repartida pelas funções segundo o peso de cada uma no PIB (por exemplo, saúde 7,4 de 49,1), a dividir pela população média de 2024 (449,85 milhões). Valores nominais em euros, sem correção do nível de preços.'
      }
    },

    talao: {
      texto: 'Reparte um montante de impostos pelas funções do Estado, com o peso de cada uma na despesa pública de Portugal em 2024. É uma ilustração: os impostos não estão consignados a funções, e parte da despesa é paga com contribuições sociais, outras receitas e dívida. O valor que escreves fica só nesta página e não é guardado.',
      exemplo: 3000
    },

    limitacoes: [
      'Os programas e a COFOG são óticas diferentes (contabilidade pública da Administração Central e contas nacionais das Administrações Públicas): os totais não coincidem nem devem ser somados.',
      'A comparação com a UE é em euros nominais: com preços mais baixos, cada euro compra mais em Portugal. Em paridades de poder de compra a distância seria menor; esse cálculo não foi feito.',
      'Os valores por residente da UE são calculados pelo simulador a partir do peso de cada função no PIB e da despesa total; o Eurostat publica-os por país, mas a base de dados não foi lida diretamente.',
      'A COFOG mais recente é de 2024 (provisória): não cobre o Orçamento de 2027.',
      'A evolução por residente está em euros correntes, sem descontar a inflação; a evolução em % do PIB mostra o peso real de cada função na economia.',
      'Os programas são os da proposta; o Orçamento aprovado não os alterou nas fontes consultadas. Os mapas da lei não foram lidos.'
    ]
  };

  /* Cálculos auxiliares (sem estado) */
  PC.porDivisor = function (mEur, div) { return mEur * 1e6 / div.v; };
  PC.cofogPorResidente = function (ano) {
    var C = PC.cofog, pop = C.populacao[ano] * 1000;
    return C.pt[ano].map(function (v) { return v * 1e6 / pop; });
  };
  PC.cofogUePorResidente = function () {
    var U = PC.cofog.ue, tot = U.despesaTotal * 1e6 / (U.populacao * 1000);
    return U.pib.map(function (p) { return tot * p / U.pibTotal; });
  };
  PC.repartir = function (montante, ano) {
    var C = PC.cofog, tot = C.ptTotal[ano || 2024];
    return C.pt[ano || 2024].map(function (v) { return montante * v / tot; });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PC;
  else root.MF_PER_CAPITA = PC;
})(this);
