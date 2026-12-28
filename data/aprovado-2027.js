/*
 * Orçamento do Estado para 2027 aprovado em votação final global (24 de novembro de 2026)
 * ----------------------------------------------------------------------------------------
 * Compara a proposta do Governo (data/referencia-2027.js) com a versão aprovada pela Assembleia
 * da República. Os totais revistos são os do quadro que o Ministério das Finanças enviou ao
 * Parlamento a 24 de novembro, tal como noticiado (Lusa e outros). Atualizado a 28 de dezembro de 2026:
 * o Presidente da República promulgou o Orçamento a 23 de dezembro e anunciou que vai pedir a fiscalização
 * sucessiva de três normas. Não foi encontrada a publicação da lei em Diário da República e não há totais
 * novos, por isso os valores continuam os do quadro revisto.
 *
 * Regras
 *   - Só entram valores publicados (nat 'oficial', val 'secundario': oficial, lido em imprensa que o cita).
 *   - O que o simulador deriva (dívida, regra da despesa) fica marcado como 'calculado', com método.
 *   - Nenhuma alteração é convertida em medidas do catálogo: o Orçamento aprovado é a proposta mais as
 *     variações do quadro revisto (ISP −500 M€, IVA −200 M€, despesa +100 M€).
 *
 * referencia(REF) devolve uma cópia de MF_REFERENCIA com os totais aprovados, para o motor de cálculo.
 */
(function (root) {
  var AP = {
    id: 'aprovado',
    nome: 'Orçamento aprovado (votação final global)',
    curto: 'Orçamento aprovado',
    data: '2026-11-24',
    dataTxt: '24 de novembro de 2026',
    consulta: '2026-12-28',
    situacao: 'Aprovado em votação final global a 24 de novembro de 2026 e promulgado pelo Presidente da República a 23 de dezembro. O Presidente anunciou que vai pedir ao Tribunal Constitucional a fiscalização sucessiva de três normas: o IVA zero no cabaz e o fim da taxa de 10% das rendas moderadas (artigo 106.º, n.º 1), as condições para não tributar as mais-valias da venda de habitação (artigo 92.º) e a transmissão de touradas pela RTP (artigo 342.º, n.º 1). Esse pedido não impede a entrada em vigor, prevista para 1 de janeiro de 2027. Os números continuam os do quadro revisto do Ministério das Finanças, tal como noticiado. À data da consulta (28 de dezembro), não encontrámos a publicação da lei em Diário da República.',
    situacaoCurta: 'Promulgado a 23 dez. 2026 · três normas seguem para o Tribunal Constitucional',
    fonte: ['F_AP_CM', 'F_AP_FORBES', 'F_AP_ECO', 'F_AP_DAR_ECO', 'F_AP_DAR_OBS', 'F_AP_PR', 'F_AP_PROM_ECO'],

    /* Do Parlamento à lei. estado: 'feito' (já aconteceu) ou 'previsto' (data prevista ou prazo). */
    processo: [
      { data: '2026-10-08', dataTxt: '8 out.', estado: 'feito', texto: 'O Governo entrega a proposta de lei na Assembleia da República.', fonte: ['F_REL'] },
      { data: '2026-11-24', dataTxt: '24 nov.', estado: 'feito', texto: 'Votação final global: aprovado com 343 alterações. O Governo envia ao Parlamento o quadro revisto (saldo de +275 para −525 M€).', fonte: ['F_AP_FORBES', 'F_AP_CM'] },
      { data: '2026-11-25', dataTxt: '25 nov.', estado: 'feito', texto: 'O primeiro-ministro diz que o Governo não vai aplicar o IVA zero no cabaz nem o fim da taxa de 10% para as rendas moderadas, por as considerar recomendações.', fonte: ['F_AP_DN_CHEGA', 'F_AP_CJ_GOV'] },
      { data: '2026-11-27', dataTxt: '27 nov.', estado: 'feito', texto: 'O Chega apresenta um projeto de lei com a lista de alimentos do IVA zero de 2023; BE e JPP avançam com projetos próprios.', fonte: ['F_AP_DN_CHEGA', 'F_AP_CJ_GOV'] },
      { data: '2026-12-10', dataTxt: '10 dez.', estado: 'feito', texto: 'Redação final aprovada na comissão de Orçamento e Finanças. O Chega viabiliza-a com uma declaração anexa à ata sobre o cabaz, sem força vinculativa; a norma do IVA zero mantém a formulação aprovada.', fonte: ['F_AP_DAR_ECO', 'F_AP_DAR_OBS', 'F_AP_DN_RF'] },
      { data: '2026-12-11', dataTxt: '11 dez.', estado: 'feito', texto: 'Decreto da Assembleia publicado no Diário da Assembleia da República, assinado pelo Presidente da Assembleia.', fonte: ['F_AP_DAR_ECO', 'F_AP_DAR_OBS'] },
      { data: '2026-12-15', dataTxt: '15 dez.', estado: 'feito', texto: 'O decreto chega ao Palácio de Belém.', fonte: ['F_AP_PROM_ECO', 'F_AP_PROM_IDEAL'] },
      { data: '2026-12-23', dataTxt: '23 dez.', estado: 'feito', texto: 'O Presidente da República promulga o Orçamento e anuncia que vai pedir a fiscalização sucessiva de três normas: IVA zero e rendas moderadas, mais-valias da habitação e touradas na RTP.', fonte: ['F_AP_PR', 'F_AP_PROM_ECO'] },
      { data: '', dataTxt: 'até 31 dez.', estado: 'previsto', texto: 'Referenda do primeiro-ministro e publicação da lei em Diário da República.', fonte: ['F_AP_PROM_NAM'] },
      { data: '2027-01-01', dataTxt: '1 jan. 2027', estado: 'previsto', texto: 'Entrada em vigor. A fiscalização sucessiva não a impede.', fonte: ['F_AP_PROM_NAM', 'F_AP_SIMULA'] },
      { data: '', dataTxt: 'sem prazo', estado: 'previsto', texto: 'Pedido de fiscalização ao Tribunal Constitucional, depois da publicação da lei. O Presidente pede a máxima celeridade, mas o tribunal não tem prazo fixo para decidir.', fonte: ['F_AP_PR', 'F_AP_PROM_ECO', 'F_AP_PROM_NAM'] }
    ],

    /* Aprovado não quer dizer aplicado: normas que o Governo diz que não vai executar. */
    execucao: {
      texto: 'O Governo distingue entre normas que o obrigam e normas que o autorizam ou lhe recomendam algo. Segundo o primeiro-ministro, duas das alterações aprovadas contra os partidos do Governo são deste segundo tipo e não serão aplicadas. Montenegro disse também que o Governo não tem, nesta fase, intenção de pedir a fiscalização da constitucionalidade. A 23 de dezembro, o Presidente da República anunciou que vai pedir ao Tribunal Constitucional a fiscalização sucessiva da norma que junta as duas alterações (artigo 106.º, n.º 1).',
      itens: [
        { medida: 'ivaFood', titulo: 'IVA zero no cabaz de alimentos', posicao: 'O Governo não vai definir a lista de alimentos. Sem lista, a taxa zero não se aplica.', reacao: 'O Chega propôs, por projeto de lei, a lista de 2023 (44 bens); BE e JPP apresentaram projetos próprios. O PS remete para a mesma lista.', efeito: 200, fonte: ['F_AP_DN_CHEGA', 'F_AP_CJ_GOV', 'F_AP_DAR_ECO'] },
        { medida: null, titulo: 'Fim da taxa de IRS de 10% para as rendas moderadas', posicao: 'O Governo diz que não concretiza a revogação; as rendas moderadas continuariam na taxa de 10%.', reacao: 'O quadro revisto não atribuía receita a esta norma (IRS igual à proposta).', efeito: 0, fonte: ['F_AP_CJ_GOV', 'F_AP_JE_ISP'] }
      ],
      cenario: { saldo: -325, saldoPct: -0.1, metodo: 'Cálculo do simulador: saldo aprovado (−525 M€) sem a perda de 200 M€ no IVA do quadro revisto. O Governo não publicou contas para esta hipótese.' },
      fonte: ['F_AP_CJ_GOV', 'F_AP_DN_CHEGA', 'F_AP_PR']
    },

    votacao: {
      favor: ['PSD', 'CDS-PP'],
      abstencao: ['PS', 'JPP'],
      contra: ['Chega', 'IL', 'Livre', 'PCP', 'BE', 'PAN'],
      fonte: ['F_AP_FORBES', 'F_AP_ED', 'F_AP_RTP'],
      nota: 'As fontes consultadas não indicam o número de deputados em cada sentido de voto.'
    },

    /* Totais da conta das Administrações Públicas (contabilidade nacional, sem PRR) */
    totais: {
      receita: { proposta: 143356, aprovado: 142656 },
      despesa: { proposta: 143081, aprovado: 143181 },
      saldo: { proposta: 275, aprovado: -525 },
      saldoPct: { proposta: 0.1, aprovado: -0.2 },
      receitaPct: { aprovado: 41.9 },
      despesaPct: { aprovado: 42.0 },
      nat: 'oficial', val: 'secundario', fonte: ['F_AP_CM', 'F_AP_FORBES'], ref: 'Quadro revisto do Ministério das Finanças (24 nov. 2026), citado pela Lusa'
    },
    impacto: { v: -800, u: 'M€', nat: 'oficial', val: 'secundario', fonte: ['F_AP_VISAO', 'F_AP_FORBES'], texto: 'Efeito das alterações aprovadas no saldo, segundo o Ministro das Finanças.' },
    margemAntes: { v: 200, u: 'M€', fonte: ['F_AP_RTP'], texto: 'Margem orçamental de que o Governo dispunha antes das alterações, segundo a RTP.' },

    /* Variações do quadro revisto face à proposta. Sinal: variação da receita ou da despesa. */
    variacoes: [
      { id: 'isp', lado: 'receita', componente: 'indiretos', v: -500, nome: 'ISP: as taxas não podem subir em 2027 sem uma lei do Parlamento',
        detalhe: 'As taxas máximas de 2027 ficam nas que vigorarem a 31 de dezembro de 2026. A receita prevista passa de 3 796 M€ (+5,2% face a 2026) para 3 296 M€ (−8,7%).',
        proponente: 'PS', votos: 'Aprovada contra PSD e CDS-PP.', fonte: ['F_AP_JE_ISP', 'F_AP_ECO'] },
      { id: 'iva', lado: 'receita', componente: 'indiretos', v: -200, nome: 'IVA: taxa zero num cabaz de alimentos essenciais',
        detalhe: 'De 1 de janeiro a 31 de março de 2027, renovável por trimestres; a lista é definida pelo Governo. A receita de IVA fica 200 M€ abaixo da proposta (−0,7%).',
        proponente: 'PS', votos: 'Aprovada com os votos do Chega.', fonte: ['F_AP_OBS_IVA', 'F_AP_NEG2', 'F_AP_ECO'] },
      { id: 'despesa', lado: 'despesa', componente: 'alteracoesAR', v: 100, nome: 'Despesa: efeito líquido das alterações aprovadas',
        detalhe: 'O Governo não discriminou estes 100 M€ nas fontes consultadas.',
        proponente: 'Vários', votos: '', fonte: ['F_AP_ED', 'F_AP_CM'] }
    ],
    receitaFiscal: { proposta: 70672, aprovado: 69972, u: 'M€', otica: 'Receita fiscal do subsetor Estado, contabilidade pública', fonte: ['F_AP_ECO'], ref: 'Quadro 4.4 da proposta; previsão revista' },
    impostosIguais: { texto: 'IRS, IRC, ISV, IUC, imposto sobre o tabaco e imposto do selo mantêm a previsão da proposta.', fonte: ['F_AP_JE_ISP'] },

    alteracoes: {
      apresentadas: 'cerca de 2 900',
      aprovadas: 343,
      daOposicao: 273,
      porPartido: [
        { partido: 'PS', n: 108 }, { partido: 'PSD e CDS-PP', n: 70 }, { partido: 'Chega', n: 57 }, { partido: 'BE', n: 33 },
        { partido: 'PCP', n: 26 }, { partido: 'Livre', n: 21 }, { partido: 'PAN', n: 12 }, { partido: 'JPP', n: 11 }, { partido: 'IL', n: 5 }
      ],
      normas: 'O Governo entregou 138 normas; o Parlamento acrescentou 220, 130 delas do PS ou do Chega.',
      fonte: ['F_AP_ED', 'F_AP_RTP', 'F_AP_VISAO']
    },

    /* Principais alterações aprovadas, por tema. medida: id do catálogo do simulador, quando existe. */
    temas: [
      { id: 'impostos', nome: 'Impostos', itens: [
        { texto: 'IVA a 0% num cabaz de alimentos essenciais de 1 de janeiro a 31 de março de 2027, renovável por períodos de três meses. O Governo define a lista e divulga todos os meses a perda de receita.', proponente: 'PS', votos: 'com o Chega', efeito: 'IVA −200 M€', medida: 'ivaFood', fonte: ['F_AP_NEG2', 'F_AP_OBS_IVA'] },
        { texto: 'Fim da taxa de IRS de 10% para senhorios com rendas moderadas (até 2 300 €): voltam à taxa de 25%. É a contrapartida apresentada para o IVA zero.', proponente: 'PS', votos: 'com o Chega', efeito: 'IRS igual à proposta no quadro revisto', fonte: ['F_AP_EURONEWS', 'F_AP_JE_ISP'] },
        { texto: 'ISP: qualquer subida das taxas em 2027 passa a exigir uma lei aprovada no Parlamento; as taxas máximas ficam nas de 31 de dezembro de 2026.', proponente: 'PS', votos: 'contra PSD e CDS-PP', efeito: 'ISP −500 M€', medida: 'isp', fonte: ['F_AP_JE_ISP'] },
        { texto: 'Isenção de mais-valias, durante três anos, na venda de segundas habitações até 300 mil euros; entre 300 e 500 mil euros, tributa-se 25% da mais-valia.', proponente: 'PS', efeito: 'não quantificado', fonte: ['F_AP_NEG'] },
        { texto: 'Retenção na fonte do IRS dos trabalhadores a recibos verdes ajustada ao rendimento anual.', proponente: 'PS', efeito: 'não quantificado', fonte: ['F_AP_NEG'] },
        { texto: 'IRS reduzido para pensionistas emigrantes que regressem a Portugal (Programa Regressar).', proponente: 'PS', efeito: 'não quantificado', fonte: ['F_AP_RTP', 'F_AP_NEG'] },
        { texto: 'Dedução de despesas de educação alargada aos serviços de ama, ao lado de creches e jardins de infância.', proponente: 'várias propostas', efeito: 'não quantificado', fonte: ['F_AP_SIMULA'] },
        { texto: 'Dedução em IRS dos bilhetes de cinema.', proponente: 'PS', efeito: 'não quantificado', fonte: ['F_AP_FORBES_ESP'] },
        { texto: 'Ganhos de jogos online passam a ser englobados no rendimento.', proponente: 'Livre', efeito: 'não quantificado', fonte: ['F_AP_FORBES_ESP'] }
      ] },
      { id: 'pensoes', nome: 'Pensões', itens: [
        { texto: 'Se houver um bónus extraordinário aos pensionistas em 2027, passa a ser uma atualização permanente das pensões.', proponente: 'PS', votos: 'contra PSD, CDS-PP e IL', efeito: 'depende de o bónus ser pago', medida: 'pensSup', fonte: ['F_AP_EURONEWS', 'F_AP_DN'] }
      ] },
      { id: 'educacao', nome: 'Ensino superior', itens: [
        { texto: 'Propinas de 2027/2028 congeladas nos valores de 2026/2027. A proposta previa 697 € mais a inflação.', proponente: 'Chega, PS, PAN, BE e JPP', efeito: 'não quantificado', medida: 'propinas', fonte: ['F_AP_EURONEWS', 'F_AP_NEG'] }
      ] },
      { id: 'habitacao', nome: 'Habitação e crédito', itens: [
        { texto: 'Garantia pública para jovens até 35 anos na compra de terreno e construção de casa própria: financiamento até 100%, isenção de IMT no terreno e três anos de carência.', proponente: 'PSD e CDS-PP', efeito: 'não quantificado', fonte: ['F_AP_NEG'] },
        { texto: 'Garantia pública facultativa para senhorios em caso de falta de pagamento da renda.', proponente: 'PS', votos: 'com o Chega', efeito: 'não quantificado', fonte: ['F_AP_EURONEWS'] },
        { texto: 'Comissões de amortização antecipada no crédito à habitação de taxa variável: suspensas em 2027 (PSD e CDS-PP) e proibidas de forma permanente (PS).', proponente: 'PSD e CDS-PP; PS', efeito: 'sem efeito direto nas contas', fonte: ['F_AP_EURONEWS'] },
        { texto: 'Programa único de apoios ao arrendamento: levantamento até 31 de março e proposta de lei até 30 de junho de 2027.', proponente: 'IL', efeito: 'sem efeito em 2027', fonte: ['F_AP_NEG'] },
        { texto: 'Programa Chave Sénior: apoio mensal, não reembolsável, à renda de pensionistas com insuficiência económica, pago pela Segurança Social. Valor e condições por definir.', proponente: 'Chega', votos: 'com a mudança de voto do PSD', efeito: 'não quantificado', fonte: ['F_AP_FORBES_ESP', 'F_AP_SIMULA'] },
        { texto: 'Programa de habitação pública para profissionais essenciais.', proponente: 'Chega', votos: 'com a mudança de voto do PSD', efeito: 'não quantificado', fonte: ['F_AP_FORBES_ESP'] }
      ] },
      { id: 'estado', nome: 'Administração Pública, saúde e autarquias', itens: [
        { texto: 'Suplementos da PSP e da GNR atualizados e indexados à inflação.', proponente: 'PS', votos: 'com o Chega', efeito: 'não quantificado', fonte: ['F_AP_EURONEWS', 'F_AP_RTP'] },
        { texto: 'Recuperação do tempo de serviço congelado dos funcionários públicos (2005–2007 e 2011–2017), com medidas a adotar em 2027.', proponente: 'Chega', efeito: 'não quantificado', fonte: ['F_AP_EURONEWS'] },
        { texto: 'Reforço de 110 M€ para o INEM, com a parte dos prémios de seguros que lhe é destinada a subir de 2,5% para 4%.', proponente: 'PS', efeito: '+110 M€ para o INEM, financiado por receita consignada', fonte: ['F_AP_DN'] },
        { texto: 'Participação das freguesias nos impostos do Estado de 2,50% para 2,75%.', proponente: 'PSD e CDS-PP', efeito: '+44 M€', fonte: ['F_AP_OBS'] }
      ] },
      { id: 'regras', nome: 'Regras de execução do orçamento', itens: [
        { texto: 'Limites ao uso, pelo Governo, do saldo dos ativos financeiros.', proponente: 'PS e Chega', efeito: 'sem efeito direto no saldo', fonte: ['F_AP_DN'] },
        { texto: 'Rejeitadas as normas do Governo que permitiam alterações orçamentais no capítulo 60 e na dotação centralizada do Ministério das Finanças.', proponente: 'votos do PS, Chega, Livre e BE', efeito: 'sem efeito direto no saldo', fonte: ['F_AP_NEG'] }
      ] }
    ],

    rejeitadas: [
      { texto: 'Descida das taxas do ISP equivalente a um IVA de 13% nos combustíveis.', votos: 'Contra PSD, CDS-PP e IL; abstenção do Chega e do PAN.', medida: 'isp', fonte: ['F_AP_NEG2'] },
      { texto: 'Suspensão da descida do IRC (de 19% para 18%), proposta pelo PS como compensação. A previsão da receita de IRC não muda.', medida: 'irc', fonte: ['F_AP_NEG2', 'F_AP_JE_ISP'] },
      { texto: 'A versão do Chega para o IVA zero nos alimentos (foi aprovada a do PS).', medida: 'ivaFood', fonte: ['F_AP_OBS'] }
    ],

    /* Leituras diferentes dos números (sem juízo do simulador) */
    leituras: [
      { quem: 'Governo', texto: 'As alterações custam cerca de 800 M€ e levam o saldo de um excedente de 0,1% do PIB para um défice de 0,2%.', fonte: ['F_AP_VISAO'] },
      { quem: 'PS', texto: 'Contesta as contas: diz que o Governo atribui o défice a um aumento do ISP de 500 M€ que não estava explicitado na proposta e fala em "défice de transparência".', fonte: ['F_AP_RTP', 'F_AP_DN'] },
      { quem: 'Comissão Europeia', texto: 'Considerou a proposta inicial conforme ao Pacto de Estabilidade, com uma posição próxima do equilíbrio, mas alertou para o risco de Portugal exceder o crescimento máximo recomendado da despesa líquida; a revisão do saldo terá de ser reanalisada.', fonte: ['F_AP_FORBES', 'F_AP_RTP'] },
      { quem: 'Governo, depois da votação', texto: 'O primeiro-ministro considera "meras recomendações" o IVA zero no cabaz e o fim da taxa de 10% nas rendas moderadas, e diz que não os vai aplicar. Antes da votação final, o ministro da Presidência tinha dito que o pacote do PS podia levar o défice a 0,3% do PIB; o quadro revisto ficou nos 0,2%.', fonte: ['F_AP_CJ_GOV', 'F_AP_DN_CHEGA', 'F_AP_FORBES_ESP'] },
      { quem: 'Chega, PS, BE e JPP', texto: 'Defendem que o IVA zero foi aprovado e tem de ser aplicado. O Chega propõe fixar por lei a lista de 2023 e tentou, sem sucesso, mudar a redação final; acabou por a viabilizar com uma declaração sem força vinculativa.', fonte: ['F_AP_DN_CHEGA', 'F_AP_DN_RF', 'F_AP_DAR_ECO'] },
      { quem: 'Fraude no IVA dos combustíveis', texto: 'A nova regra só entra em vigor depois de autorização do Conselho da UE, mas o Governo manteve nas contas os 300 M€ de receita esperada.', fonte: ['F_AP_OBS_IVA'] }
    ],

    /* Relação com o catálogo do simulador */
    catalogo: [
      { medida: 'ivaFood', texto: 'No catálogo, a medida vale −800 M€ porque assume o IVA zero durante todo o ano. A versão aprovada dura três meses (renovável) e o Governo estima −200 M€, mas diz que não a vai aplicar.' },
      { medida: 'isp', texto: 'No catálogo, o ISP varia em cêntimos por litro face à proposta. A alteração aprovada não desce a taxa: impede a subida que a proposta pressupunha, o que retira 500 M€ à receita prevista.' },
      { medida: 'propinas', texto: 'O congelamento aprovado corresponde a esta medida; o custo no catálogo (15 M€) é ilustrativo.' },
      { medida: 'pensSup', texto: 'O catálogo trata o suplemento como pagamento único. A norma aprovada diz que, se for pago, passa a permanente; não obriga a pagá-lo.' },
      { medida: 'irc', texto: 'A suspensão da descida para 18% foi rejeitada: a taxa de 18% da proposta mantém-se.' }
    ],

    limitacoes: [
      'Os valores revistos vêm do quadro do Ministério das Finanças citado pela imprensa; o texto final da lei e os mapas oficiais não foram lidos. As fontes sobre a promulgação não indicam valores novos.',
      'O Orçamento aprovado inclui o efeito do IVA zero (−200 M€), que o Governo diz que não vai aplicar. O saldo sem esse efeito (−325 M€) é um cálculo do simulador, não um valor publicado.',
      'À data da consulta (28 de dezembro de 2026), não encontrámos a publicação da lei em Diário da República, e o Tribunal Constitucional ainda não se pronunciou sobre as três normas. Se alguma for declarada inconstitucional, os números podem mudar.',
      'O Governo não discriminou o aumento de 100 M€ na despesa; o simulador regista-o numa linha própria.',
      'A dívida pública e a regra da despesa líquida da versão aprovada não foram publicadas nas fontes consultadas: o simulador calcula-as somando o efeito de 800 M€ à proposta.',
      'O PIB nominal é o da proposta (340 539 M€), coerente com os rácios do quadro revisto (receita 41,9% e despesa 42% do PIB).',
      'A lista de alterações é uma seleção das noticiadas; foram aprovadas 343.'
    ]
  };

  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function arred(n, c) { var f = Math.pow(10, c); return Math.round(n * f) / f; }

  /* Cópia de MF_REFERENCIA com os totais da versão aprovada (para o motor de cálculo) */
  AP.referencia = function (REF) {
    var R = clonar(REF), N = { nat: 'oficial', val: 'secundario', fonte: AP.totais.fonte };
    var dRec = 0, dDesp = 0;
    AP.variacoes.forEach(function (x) {
      if (x.lado === 'receita') {
        var c = R.receita.componentes.filter(function (k) { return k.id === x.componente; })[0];
        c.v += x.v; c.val = 'secundario'; c.fonte = (c.fonte || []).concat(x.fonte); c.ref = 'Quadro 3.1 da proposta, com a variação do quadro revisto';
        dRec += x.v;
      } else {
        R.despesa.componentes.push({ id: x.componente, nome: 'Alterações aprovadas no Parlamento (efeito líquido, não discriminado)', curto: 'Alterações aprovadas', v: x.v, u: 'M€', nat: 'oficial', val: 'secundario', fonte: x.fonte, ref: 'Quadro revisto (24 nov. 2026)' });
        dDesp += x.v;
      }
    });
    function soma(l) { return l.reduce(function (a, c) { return a + c.v; }, 0); }
    R.documento = 'Orçamento do Estado para 2027 aprovado em votação final global (' + AP.dataTxt + ')';
    R.estado = AP.situacao; R.estadoFonte = AP.fonte;
    R.receita.total = Object.assign({ v: soma(R.receita.componentes), u: 'M€', ref: 'Quadro revisto (24 nov. 2026)' }, N);
    R.despesa.total = Object.assign({ v: soma(R.despesa.componentes), u: 'M€', ref: 'Quadro revisto (24 nov. 2026)' }, N);
    R.saldo = Object.assign({ v: R.receita.total.v - R.despesa.total.v, u: 'M€', ref: 'Quadro revisto (24 nov. 2026)' }, N);
    R.saldoPct = Object.assign({ v: AP.totais.saldoPct.aprovado, u: '% PIB', ano: 2027, ref: 'Quadro revisto (24 nov. 2026)' }, N);
    R.agregados.receitaFiscal = Object.assign({}, R.agregados.receitaFiscal, { v: R.agregados.receitaFiscal.v + dRec, val: 'secundario', metodo: 'Proposta com a variação do ISP e do IVA do quadro revisto.' });
    var efeito = dRec - dDesp, pib = R.pib.v;
    R.divida.pct2027 = { v: arred(REF.divida.pct2027.v - efeito / pib * 100, 3), u: '% PIB', ano: 2027, nat: 'calculado', val: 'pendente', fonte: ['F_REL'].concat(AP.totais.fonte),
      metodo: 'Dívida da proposta (84,5% do PIB) mais o défice adicional de ' + Math.abs(efeito) + ' M€, sobre o mesmo PIB. O valor revisto não foi publicado nas fontes consultadas.' };
    if (R.despesaLiquida) {
      var DL = R.despesaLiquida, imp = -efeito; /* receita discricionária a menos e despesa a mais contam ambas */
      DL.crescimento2027 = { v: arred(REF.despesaLiquida.crescimento2027.v + imp / DL.base2026.v * 100, 2), u: '%', nat: 'calculado', val: 'pendente', fonte: ['F_REL'], metodo: 'Crescimento da proposta (2,5%) mais o efeito de ' + imp + ' M€ sobre a base de 2026.' };
      DL.desvioAposDefesa = { v: arred(REF.despesaLiquida.desvioAposDefesa.v + imp / pib * 100, 3), u: '% PIB', nat: 'calculado', val: 'pendente', fonte: ['F_REL'], metodo: 'Desvio da proposta (0,5% do PIB) mais o efeito de ' + imp + ' M€.' };
    }
    if (R.contexto && R.contexto.receitaEstado) {
      var RE = R.contexto.receitaEstado;
      RE.itens.forEach(function (i) { if (i.nome === 'IVA') i.v -= 200; if (i.nome === 'ISP (combustíveis)') i.v -= 500; });
      RE.total = { v: AP.receitaFiscal.aprovado, u: 'M€' };
      RE.fonte = RE.fonte.concat(AP.receitaFiscal.fonte);
    }
    R.aprovado = true;
    return R;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = AP;
  else root.MF_APROVADO = AP;
})(this);
