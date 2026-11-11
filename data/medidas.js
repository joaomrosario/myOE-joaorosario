/*
 * Catálogo de medidas — O meu orçamento de Estado
 * ------------------------------------------------------
 * Todas as medidas são INCREMENTAIS face à proposta do OE 2027: o que já está
 * na proposta aparece em `naReferencia` e nunca é somado outra vez.
 *
 * Campos
 *   id, nome (neutro), descricao, categoria
 *   tipo        'receita' | 'despesa' | 'poupanca' | 'financiamento'
 *   controlo    { tipo: 'intervalo', min, max, passo, base, unidade }  ou  { tipo: 'interruptor' }
 *   efeito      intervalo:   { porUnidade }  M€ por unidade de afastamento face à base
 *               interruptor: { montante }    M€ quando ativa
 *               Sinal: variação da RECEITA (tipo receita), da DESPESA (despesa e poupança)
 *               ou do FINANCIAMENTO SEM DÍVIDA (financiamento). Nunca do saldo.
 *   duracao     'permanente' | 'temporaria' | 'pontual'
 *   natureza    'oficial' | 'estimado' | 'calculado' | 'ilustrativo'   (do montante do efeito)
 *   validacao   'verificado' | 'secundario' | 'pendente'
 *   fonte, metodo, incerteza ('baixa' | 'media' | 'alta')
 *   destinatario  grupo que recebe o efeito direto (ver MF_GRUPOS)
 *   beneficiarios, prejudicados, indiretos (qualitativo, não quantificado), pressupostos
 *   incompativel  ids que não podem estar ativos ao mesmo tempo (mesma base)
 *   interacoes    [{ id, nota }]  efeitos não totalmente aditivos
 *   bussola     { mais: {x, y}, menos: {x, y}, justificacao }
 *               x: −1 famílias … +1 empresas;  y: −1 contenção da despesa … +1 mais despesa e intervenção
 *               null = a medida não diz nada sobre esse eixo
 *               'mais' = valor acima da base (ou interruptor ligado); 'menos' = abaixo
 *   origem      anúncios partidários (OCULTO até às etapas 4 a 6; não validado)
 */
(function (root) {
  var CATEGORIAS = [
    { id: 'irs', nome: 'IRS e rendimento das famílias' },
    { id: 'irc', nome: 'IRC e tributação das empresas' },
    { id: 'iva', nome: 'IVA e outros impostos' },
    { id: 'fraude', nome: 'Combate à fraude e evasão fiscal' },
    { id: 'saude', nome: 'Saúde' },
    { id: 'educacao', nome: 'Educação' },
    { id: 'pensoes', nome: 'Pensões e prestações sociais' },
    { id: 'habitacao', nome: 'Habitação' },
    { id: 'transportes', nome: 'Transportes e ferrovia' },
    { id: 'investimento', nome: 'Investimento público' },
    { id: 'funcionamento', nome: 'Funcionamento da Administração Pública' },
    { id: 'divida', nome: 'Juros e dívida pública' },
    { id: 'outras', nome: 'Outras medidas' }
  ];

  var GRUPOS = {
    familias: 'Famílias',
    pensionistas: 'Pensionistas',
    trabalhadores_ap: 'Trabalhadores da Administração Pública',
    empresas: 'Empresas',
    rendimentos_elevados: 'Rendimentos e patrimónios elevados',
    utentes: 'Utentes de serviços públicos',
    geral: 'População em geral e economia'
  };

  var M = [
    /* ================= IRS ================= */
    {
      id: 'irs16', categoria: 'irs', tipo: 'receita',
      nome: 'Taxas do IRS do 1.º ao 6.º escalão',
      descricao: 'Sobe ou desce as taxas dos seis primeiros escalões. Como o IRS é progressivo, todos os contribuintes sentem a mudança.',
      controlo: { tipo: 'intervalo', min: -2, max: 1, passo: 0.1, base: 0, unidade: 'p.p.' },
      efeito: { porUnidade: 890 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'secundario', fonte: ['F_RR_IRS'],
      metodo: 'O Governo estima 400 M€ para descer estas taxas entre 0,3 e 0,5 p.p. (média ≈ 0,45 p.p.). 400 ÷ 0,45 ≈ 890 M€ por ponto percentual, em aproximação linear.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Agregados com rendimento tributável (com uma descida).',
      prejudicados: 'Agregados que pagam IRS (com uma subida). Quem não paga IRS não é afetado.',
      indiretos: 'Mais rendimento disponível pode aumentar o consumo; o efeito não está quantificado.',
      pressupostos: 'Efeito linear no ano completo; sem mudança de comportamento dos contribuintes.',
      naReferencia: 'A proposta já atualiza a dedução específica e os escalões (−431 M€) e o mínimo de existência (−121 M€), segundo os Quadros 3.2 e A1.1 do Relatório. As taxas destes escalões (12,2% a 34,6%) já incluem a descida de 0,3 a 0,5 p.p.',
      bussola: { mais: { x: 0.5, y: null }, menos: { x: -1, y: null }, justificacao: 'Descer o IRS alivia diretamente as famílias. Subir reduz a prioridade dada às famílias, com peso menor porque não beneficia diretamente as empresas.' },
      origem: [
        { partido: 'IL', formulacao: 'Descer entre 1,4 e 2,3 p.p. as taxas dos seis primeiros escalões (cerca de 1 600 M€).', fonte: 'F_ECO_PROP', formal: true, valor: -1.8, nota: 'A descida varia por escalão; o simulador usa o ponto médio (−1,8 p.p.).' },
        { partido: 'Livre', formulacao: 'Descer a carga fiscal sobre os rendimentos do trabalho e sobre quem tem menores rendimentos.', fonte: 'F_ED_PARTIDOS' }
      ]
    },
    {
      id: 'irs79', categoria: 'irs', tipo: 'receita',
      nome: 'Taxas do IRS do 7.º ao 9.º escalão',
      descricao: 'Sobe ou desce as taxas dos escalões mais altos (43,1%, 44,6% e 48% na proposta).',
      controlo: { tipo: 'intervalo', min: -3, max: 3, passo: 0.5, base: 0, unidade: 'p.p.' },
      efeito: { porUnidade: 250 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Ordem de grandeza ilustrativa. Uma estimativa fiável exige microssimulação com dados da Autoridade Tributária.',
      incerteza: 'alta', destinatario: 'rendimentos_elevados',
      beneficiarios: 'Contribuintes com rendimentos elevados (com uma descida).',
      prejudicados: 'Contribuintes com rendimentos elevados (com uma subida).',
      indiretos: 'Rendimentos altos reagem mais a mudanças de taxa (planeamento fiscal, mobilidade); não quantificado.',
      pressupostos: 'Sem reação dos contribuintes.',
      bussola: { mais: { x: null, y: null }, menos: { x: -0.5, y: null }, justificacao: 'Descer beneficia famílias de rendimento elevado. Subir redistribui entre famílias, o que a bússola não mede.' },
      origem: []
    },
    {
      id: 'jhab', categoria: 'irs', tipo: 'receita',
      nome: 'Dedução no IRS dos juros do crédito à habitação',
      descricao: 'Permite deduzir juros do crédito à habitação a famílias de rendimento baixo e médio.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -120 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; depende do teto da dedução e do número de contratos elegíveis.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Famílias com crédito à habitação e rendimento baixo ou médio.',
      prejudicados: 'Ninguém diretamente; o custo é suportado pelo orçamento.',
      indiretos: 'Pode aumentar a procura de habitação; não quantificado.',
      pressupostos: 'Medida aplicada em todo o ano.',
      bussola: { mais: { x: -1, y: null }, justificacao: 'Benefício fiscal dirigido a famílias.' },
      origem: [
        { partido: 'PAN', formulacao: 'Dedução dos juros do crédito à habitação.', fonte: 'F_RTP_ALT', formal: true, exato: true },
        { partido: 'Chega', formulacao: 'Regresso da dedução em IRS dos juros do crédito à habitação, até 1 200 €.', fonte: 'F_SAB_CHEGA', formal: true, nota: 'O simulador usa os parâmetros da medida do catálogo, não o limite de 1 200 €.' },
        { partido: 'IL', formulacao: 'Dedução dos juros do crédito à habitação de 400 € (até 600 € para rendimentos mais baixos).', fonte: 'F_ECO_PROP', formal: true, nota: 'O simulador usa os parâmetros da medida do catálogo.' }
      ]
    },
    {
      id: 'poup', categoria: 'irs', tipo: 'receita',
      nome: 'Contas de poupança isentas de imposto até 20 000 € por ano',
      descricao: 'Juros, dividendos e mais-valias dentro da conta deixam de pagar imposto.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -150 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; o custo cresce com o tempo à medida que as contas acumulam saldo.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Famílias com capacidade de poupança.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Pode aumentar a poupança ou apenas transferir aplicações existentes; não quantificado.',
      pressupostos: 'Custo do primeiro ano.',
      bussola: { mais: { x: -0.5, y: null }, justificacao: 'Benefício fiscal para famílias aforradoras.' },
      origem: [{ partido: 'IL', formulacao: 'Contas de poupança isentas de impostos até 20 000 € por ano.', fonte: 'F_ED_MEDIDAS' , exato: true }]
    },

    /* ================= IRC e empresas ================= */
    {
      id: 'irc', categoria: 'irc', tipo: 'receita',
      nome: 'Taxa geral do IRC',
      descricao: 'Imposto sobre o lucro das empresas. A proposta aplica 18% em 2027.',
      controlo: { tipo: 'intervalo', min: 12, max: 21, passo: 0.5, base: 18, unidade: '%' },
      efeito: { porUnidade: 300 },
      duracao: 'permanente', natureza: 'estimado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: 'Estimativa do Governo para 1 p.p. (de 19% para 18%): 300 M€ (Quadros 3.2 e A1.1 do Relatório), aplicada de forma linear.',
      incerteza: 'media', destinatario: 'empresas',
      beneficiarios: 'Empresas com lucro tributável e os seus acionistas (com uma descida).',
      prejudicados: 'Empresas com lucro (com uma subida).',
      indiretos: 'Pode influenciar o investimento e a localização de empresas a prazo; não quantificado.',
      pressupostos: 'Efeito linear e imediato; a cobrança efetiva desfasa-se parcialmente para o ano seguinte.',
      naReferencia: 'Já legislado (Lei n.º 64/2025): 18% em 2027, com custo de ≈300 M€ incluído; 17% previsto para 2028; 15% nos primeiros 50 000 € das PME.',
      bussola: { mais: { x: -0.5, y: null }, menos: { x: 1, y: null }, justificacao: 'Descer o IRC beneficia diretamente as empresas. Subir reduz a prioridade dada às empresas.' },
      origem: [
        { partido: 'IL', formulacao: 'Redução do IRC pago pelas empresas.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'PS', formulacao: 'Suspender em 2027 a descida de 1 p.p. do IRC: a taxa geral fica nos 19%.', fonte: 'F_RTP_ALT', formal: true, valor: 19, exato: true },
        { partido: 'PCP', formulacao: 'Repor a taxa geral do IRC nos 21%.', fonte: 'F_ECO_PROP', formal: true, valor: 21, exato: true },
        { partido: 'BE', formulacao: 'IRC de 21% para empresas com faturação superior a 50 M€ por ano.', fonte: 'F_RTP_BE', formal: true, fora: 'Só para grandes empresas: o simulador não separa a taxa por dimensão da empresa.' }
      ]
    },
    {
      id: 'tsu', categoria: 'irc', tipo: 'receita',
      nome: 'TSU paga pelas entidades empregadoras',
      descricao: 'Contribuição para a Segurança Social paga pelo empregador (23,75% no regime geral).',
      controlo: { tipo: 'intervalo', min: -3, max: 2, passo: 0.25, base: 0, unidade: 'p.p.' },
      efeito: { porUnidade: 1004 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL', 'F_CODIGO_CONTRIB'],
      metodo: 'Contribuições e quotizações da Segurança Social em 2027 (34 895,9 M€, Quadro 4.17) ÷ taxa global do regime geral (34,75%) ≈ 1 004 M€ por p.p. É um majorante, porque há regimes com taxas reduzidas.',
      incerteza: 'media', destinatario: 'empresas',
      beneficiarios: 'Empregadores (com uma descida).',
      prejudicados: 'Empregadores (com uma subida); o saldo da Segurança Social varia no mesmo montante.',
      indiretos: 'Pode afetar o emprego e os salários; não quantificado.',
      pressupostos: 'Sem efeito no emprego.',
      bussola: { mais: { x: -0.5, y: null }, menos: { x: 1, y: null }, justificacao: 'Descer a TSU do empregador reduz custos das empresas.' },
      origem: []
    },
    {
      id: 'banca', categoria: 'irc', tipo: 'receita',
      nome: 'Contribuição adicional sobre o setor bancário',
      descricao: 'Receita cobrada aos bancos além da que já está prevista. O Relatório não publica o valor isolado: CESE, AIMI, CSB e CST rendem 434 M€ em conjunto.',
      controlo: { tipo: 'intervalo', min: 0, max: 600, passo: 10, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: ['F_REL'],
      metodo: 'Montante adicional escolhido pelo utilizador, sem estimativa da base tributável. Correção da versão anterior: os 210 M€ citados pela imprensa não constam do Relatório (Quadro 4.4 só mostra 434 M€ para CESE + AIMI + CSB + CST).',
      incerteza: 'media', destinatario: 'empresas',
      beneficiarios: 'Contribuintes em geral, pela receita adicional.',
      prejudicados: 'Bancos e, em parte, os seus clientes, se o custo for repercutido.',
      indiretos: 'Repercussão em comissões e spreads; não quantificado.',
      pressupostos: 'Receita cobrada integralmente no ano.',
      bussola: { mais: { x: -0.5, y: 0.5 }, menos: { x: 0.5, y: -0.5 }, justificacao: 'Contribuição setorial sobre empresas; é também um instrumento de intervenção do Estado.' },
      origem: []
    },
    {
      id: 'cese', categoria: 'irc', tipo: 'receita',
      nome: 'Contribuição adicional sobre o setor energético',
      descricao: 'Receita cobrada às empresas de energia além da que já está prevista (incluída nos 434 M€ de CESE, AIMI, CSB e CST).',
      controlo: { tipo: 'intervalo', min: 0, max: 600, passo: 10, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: ['F_REL'],
      metodo: 'Montante adicional escolhido pelo utilizador. Correção da versão anterior: os 434 M€ atribuídos pela imprensa só à CESE correspondem, no Relatório, ao conjunto CESE + AIMI + CSB + CST (Quadro 4.4).',
      incerteza: 'media', destinatario: 'empresas',
      beneficiarios: 'Contribuintes em geral.',
      prejudicados: 'Empresas de energia e, possivelmente, os consumidores.',
      indiretos: 'Possível repercussão nos preços; não quantificado.',
      pressupostos: 'Receita cobrada integralmente.',
      bussola: { mais: { x: -0.5, y: 0.5 }, menos: { x: 0.5, y: -0.5 }, justificacao: 'Contribuição setorial sobre empresas; instrumento de intervenção.' },
      origem: []
    },

    /* ================= IVA e outros impostos ================= */
    {
      id: 'ivaN', categoria: 'iva', tipo: 'receita',
      nome: 'Taxa normal do IVA',
      descricao: 'A taxa aplicada à maioria dos bens e serviços (23% no continente).',
      controlo: { tipo: 'intervalo', min: 20, max: 25, passo: 0.5, base: 23, unidade: '%' },
      efeito: { porUnidade: 950 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: ['F_REL'],
      metodo: 'Majorante calculado: receita de IVA do Estado (30 283 M€, Quadro 4.4) ÷ 23 ≈ 1 317 M€ por p.p., se toda a base estivesse à taxa normal. Como parte está a 6% e 13%, usa-se 950 M€ como valor ilustrativo.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Consumidores finais (com uma descida).',
      prejudicados: 'Consumidores finais (com uma subida). As empresas recuperam o IVA que pagam, por isso o imposto recai sobretudo nas famílias.',
      indiretos: 'Efeito nos preços e no consumo; não quantificado.',
      pressupostos: 'Repercussão total nos preços.',
      bussola: { mais: { x: 0.5, y: null }, menos: { x: -1, y: null }, justificacao: 'O IVA recai sobre o consumidor final; descê-lo alivia sobretudo as famílias.' },
      origem: []
    },
    {
      id: 'ivaFuel', categoria: 'iva', tipo: 'receita',
      nome: 'IVA dos combustíveis de 23% para 13%',
      descricao: 'Aplica a taxa intermédia do IVA à gasolina e ao gasóleo.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -1200 },
      duracao: 'permanente', natureza: 'estimado', validacao: 'secundario', fonte: ['F_ECO_IVA'],
      metodo: 'Estimativa anual do Ministro das Finanças.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Consumidores de combustível; as empresas recuperam o IVA, por isso beneficiam pouco.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Pode aumentar o consumo de combustíveis e as emissões; parte do benefício pode ir para quem não reside em Portugal. Não quantificado.',
      pressupostos: 'Repercussão total no preço.',
      interacoes: [{ id: 'isp', nota: 'Com IVA a 13%, uma descida do ISP reduz menos o IVA cobrado sobre o ISP. Os custos das duas medidas não se somam exatamente; o simulador soma os efeitos diretos.' }],
      bussola: { mais: { x: -1, y: null }, justificacao: 'Alívio no preço pago pelo consumidor final.' },
      origem: [
        { partido: 'Chega', formulacao: 'Reduzir temporariamente o IVA dos combustíveis, enquanto se mantiver a crise dos combustíveis.', fonte: 'F_SAB_CHEGA', formal: true, nota: 'A proposta não indica a taxa nem a duração; o simulador usa 13% (anúncio anterior) durante o ano inteiro.' },
        { partido: 'BE', formulacao: 'Descer o IVA dos combustíveis de 23% para 13% e fixar um preço máximo.', fonte: 'F_ED_MEDIDAS', exato: true }
      ]
    },
    {
      id: 'ivaFood', categoria: 'iva', tipo: 'receita',
      nome: 'IVA zero num cabaz de bens alimentares essenciais',
      descricao: 'Isenta de IVA um conjunto de alimentos básicos, para todos os consumidores.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -800 },
      duracao: 'permanente', natureza: 'estimado', validacao: 'secundario', fonte: ['F_ECO_IVA'],
      metodo: 'Estimativa anual do Ministro das Finanças (≈800 M€).',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Todos os consumidores, em proporção do que gastam nesses alimentos.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Parte da descida pode não chegar ao preço final (como em 2023); não quantificado.',
      pressupostos: 'Medida em vigor todo o ano.',
      incompativel: ['ivaRefund'],
      bussola: { mais: { x: -1, y: null }, justificacao: 'Alívio no preço dos alimentos para as famílias.' },
      origem: [
        { partido: 'Chega', formulacao: 'IVA zero num cabaz de alimentos essenciais.', fonte: 'F_DN_CHEGA', exato: true },
        { partido: 'BE', formulacao: 'IVA zero temporário no cabaz alimentar, renovável trimestralmente, com acordos de preços.', fonte: 'F_ED_MEDIDAS' },
        { partido: 'PS', formulacao: 'Isenção de IVA no cabaz alimentar essencial, financiada pelo fim do regime das rendas moderadas.', fonte: 'F_RTP_ALT', formal: true, exato: true },
        { partido: 'JPP', formulacao: 'Redução temporária do IVA nos alimentos.', fonte: 'F_ED_MEDIDAS' }
      ]
    },
    {
      id: 'ivaRefund', categoria: 'iva', tipo: 'receita',
      nome: 'Devolver o IVA do cabaz alimentar a famílias abaixo do limiar de pobreza',
      descricao: 'Em vez de descer o IVA para todos, devolve o IVA pago nesses alimentos só às famílias mais pobres.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -150 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; depende do número de beneficiários e do mecanismo de devolução.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Famílias abaixo do limiar de pobreza.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Exige um sistema de identificação e pagamento; custos administrativos não incluídos.',
      pressupostos: 'Todos os elegíveis recebem.',
      incompativel: ['ivaFood'],
      bussola: { mais: { x: -1, y: 0.5 }, justificacao: 'Apoio dirigido a famílias através de um novo instrumento público.' },
      origem: [{ partido: 'PAN', formulacao: 'Devolver o IVA do cabaz essencial a famílias carenciadas.', fonte: 'F_RTP_ALT', formal: true, exato: true }]
    },
    {
      id: 'ivaEnergy', categoria: 'iva', tipo: 'receita',
      nome: 'IVA reduzido na eletricidade e no gás das casas',
      descricao: 'Alarga a taxa reduzida do IVA a mais consumo doméstico de energia.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -300 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; depende do escalão de consumo abrangido.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Famílias, em proporção do consumo de energia.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Pode aumentar o consumo de energia; não quantificado.',
      pressupostos: 'Medida em vigor todo o ano.',
      bussola: { mais: { x: -1, y: null }, justificacao: 'Alívio no preço da energia doméstica.' },
      origem: [
        { partido: 'PS', formulacao: 'Baixar o custo da eletricidade e do gás.', fonte: 'F_ED_MEDIDAS' },
        { partido: 'PCP', formulacao: 'IVA de 6% em bens alimentares, energia e telecomunicações.', fonte: 'F_ECO_PROP', formal: true, nota: 'O simulador aplica só a parte da eletricidade e do gás das casas.' }
      ]
    },
    {
      id: 'ivaVet', categoria: 'iva', tipo: 'receita',
      nome: 'IVA reduzido em cuidados de saúde animal',
      descricao: 'Desce o IVA dos serviços veterinários, hoje a 23%.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: -25 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Famílias com animais de companhia.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Repercussão total no preço.',
      bussola: { mais: { x: -1, y: null }, justificacao: 'Alívio no preço pago pelas famílias.' },
      origem: [{ partido: 'PAN', formulacao: 'Descer o IVA dos serviços veterinários de 23% para 6%.', fonte: 'F_RTP_ALT', formal: true, exato: true }]
    },
    {
      id: 'isp', categoria: 'iva', tipo: 'receita',
      nome: 'ISP: imposto sobre os combustíveis',
      descricao: 'Variação do imposto por litro de gasolina e gasóleo. A receita prevista é de 3 796 M€.',
      controlo: { tipo: 'intervalo', min: -15, max: 10, passo: 1, base: 0, unidade: 'cêntimos/litro' },
      efeito: { porUnidade: 75 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: ['F_REL'],
      metodo: 'Ordem de grandeza ilustrativa (inclui o IVA cobrado sobre o ISP). Receita de ISP de 3 796 M€ (Quadro 4.4). Depende do volume de combustível vendido, que não foi recolhido.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Famílias e empresas que usam combustíveis (com uma descida).',
      prejudicados: 'Famílias e empresas que usam combustíveis (com uma subida).',
      indiretos: 'Efeito nas emissões e nos preços de transporte; não quantificado.',
      pressupostos: 'Volume de consumo constante.',
      interacoes: [{ id: 'ivaFuel', nota: 'Os custos do ISP e do IVA dos combustíveis não se somam exatamente.' }],
      bussola: { mais: { x: 0, y: null }, menos: { x: 0, y: null }, justificacao: 'Afeta famílias e empresas de forma semelhante.' },
      origem: [
        { partido: 'IL', formulacao: 'Baixar o ISP para aliviar o preço dos combustíveis.', fonte: 'F_ED_MEDIDAS' },
        { partido: 'PS', formulacao: 'Baixar o ISP e/ou o IVA dos combustíveis.', fonte: 'F_ED_MEDIDAS' }
      ]
    },
    {
      id: 'tab', categoria: 'iva', tipo: 'receita',
      nome: 'Imposto sobre o tabaco',
      descricao: 'Variação percentual das taxas do imposto sobre o tabaco (receita prevista: 1 864 M€).',
      controlo: { tipo: 'intervalo', min: -10, max: 20, passo: 1, base: 0, unidade: '%' },
      efeito: { porUnidade: 18.6 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: '1% da receita do imposto sobre o tabaco (1 864 M€, Quadro 4.4) ≈ 18,6 M€ por ponto. Não considera a redução do consumo nem o contrabando, que diminuem a receita de uma subida.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Saúde pública, se o consumo diminuir.',
      prejudicados: 'Consumidores de tabaco (com uma subida).',
      indiretos: 'Redução do consumo e risco de comércio ilícito; não quantificado.',
      pressupostos: 'Consumo constante.',
      bussola: { mais: { x: null, y: 0.5 }, menos: { x: null, y: -0.5 }, justificacao: 'Imposto com função reguladora (saúde pública).' },
      origem: []
    },
    {
      id: 'aimi', categoria: 'iva', tipo: 'receita',
      nome: 'Duplicar o Adicional ao IMI (AIMI)',
      descricao: 'O AIMI incide sobre património imobiliário de valor elevado.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 150 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; a receita atual do AIMI não foi recolhida.',
      incerteza: 'alta', destinatario: 'rendimentos_elevados',
      beneficiarios: 'Contribuintes em geral.',
      prejudicados: 'Proprietários de imóveis de valor elevado (famílias e empresas).',
      indiretos: 'Possível efeito no mercado imobiliário; não quantificado.',
      pressupostos: 'Sem alteração de comportamento.',
      bussola: { mais: { x: null, y: 0.5 }, justificacao: 'Tributação redistributiva de património; a bússola não mede redistribuição entre famílias.' },
      origem: [{ partido: 'BE', formulacao: 'Duplicar o Adicional ao IMI.', fonte: 'F_RTP_BE', formal: true, exato: true }]
    },
    {
      id: 'wealth', categoria: 'iva', tipo: 'receita',
      nome: 'Imposto sobre grandes patrimónios',
      descricao: 'Novo imposto anual sobre patrimónios muito elevados.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 300 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; depende do limiar, das isenções e da capacidade de avaliar patrimónios.',
      incerteza: 'alta', destinatario: 'rendimentos_elevados',
      beneficiarios: 'Contribuintes em geral.',
      prejudicados: 'Detentores de grandes patrimónios.',
      indiretos: 'Risco de saída de capitais ou de residentes; não quantificado.',
      pressupostos: 'Receita cobrada no primeiro ano.',
      bussola: { mais: { x: null, y: 0.5 }, justificacao: 'Novo instrumento redistributivo.' },
      origem: [{ partido: 'Livre', formulacao: 'Criar um imposto para os "super ricos".', fonte: 'F_ED_PARTIDOS' }]
    },
    {
      id: 'benef', categoria: 'iva', tipo: 'receita',
      nome: 'Rever benefícios fiscais',
      descricao: 'Reduz isenções e deduções selecionadas para obter receita adicional.',
      controlo: { tipo: 'intervalo', min: 0, max: 500, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador (exemplo original: +250 M€). Não identifica que benefícios seriam revistos.',
      incerteza: 'alta', destinatario: 'geral',
      beneficiarios: 'Contribuintes em geral.',
      prejudicados: 'Quem usa os benefícios revistos (famílias ou empresas, consoante a escolha).',
      indiretos: 'Depende dos benefícios escolhidos; não quantificado.',
      pressupostos: 'Receita integralmente cobrada.',
      bussola: { mais: { x: 0, y: null }, justificacao: 'Sem identificar os benefícios, o efeito é repartido.' },
      origem: [{ partido: 'PS', formulacao: 'Revogar o regime fiscal das rendas moderadas (receita de 209 M€, segundo o PS).', fonte: 'F_RTP_ALT', formal: true, valor: 200, nota: 'Arredondado para 200 M€ (passo do controlo).' }]
    },

    /* ================= Fraude ================= */
    {
      id: 'fraude', categoria: 'fraude', tipo: 'receita',
      nome: 'Reforçar o combate à fraude e evasão fiscal',
      descricao: 'Mais meios de inspeção e cruzamento de dados para cobrar impostos devidos e não pagos.',
      controlo: { tipo: 'intervalo', min: 0, max: 600, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'temporaria', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Objetivo de receita escolhido pelo utilizador (exemplo original: +400 M€). O resultado depende da execução e não é garantido.',
      incerteza: 'alta', destinatario: 'geral',
      beneficiarios: 'Contribuintes cumpridores e o orçamento.',
      prejudicados: 'Quem não cumpre as obrigações fiscais.',
      indiretos: 'Receita pode diminuir com o tempo à medida que os comportamentos se ajustam.',
      pressupostos: 'Receita adicional concretiza-se no ano.',
      naReferencia: 'A proposta já conta com 300 M€ de combate à fraude no IVA dos combustíveis (Quadro 3.2). O CFP não o incluiu na sua projeção e lembra que, pela metodologia europeia, esta receita não pode ser deduzida à despesa líquida.',
      bussola: { mais: { x: null, y: null }, justificacao: 'Questão de eficácia da administração; não altera a orientação.' },
      origem: []
    },

    /* ================= Saúde ================= */
    {
      id: 'sns', categoria: 'saude', tipo: 'despesa',
      nome: 'Financiamento do Serviço Nacional de Saúde',
      descricao: 'Mais (ou menos) verbas para profissionais, equipamentos e acesso a cuidados.',
      controlo: { tipo: 'intervalo', min: -500, max: 2000, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador (exemplo original: +1 000 M€).',
      incerteza: 'baixa', destinatario: 'utentes',
      beneficiarios: 'Utentes do SNS e profissionais de saúde.',
      prejudicados: 'Com um corte: utentes, por eventual redução de serviços.',
      indiretos: 'Efeito no acesso e nos tempos de espera depende de como a verba é usada; não quantificado.',
      pressupostos: 'A verba é executada no ano.',
      naReferencia: 'Programa da Saúde: 17 858,4 M€, menos 1,5% do que a execução estimada de 2026. O investimento cai de 1 022 para 678 M€ no primeiro ano sem PRR.',
      bussola: { mais: { x: -0.5, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais despesa pública num serviço usado sobretudo pelas famílias.' },
      origem: [
        { partido: 'PCP', formulacao: 'Integrar o internato médico na carreira e criar um programa de regresso de profissionais ao SNS.', fonte: 'F_RTP_ALT', formal: true },
        { partido: 'BE', formulacao: 'Mais investimento nos serviços públicos.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'PAN', formulacao: 'Mais investimento no SNS e na saúde mental.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'JPP', formulacao: 'Reforço do SNS.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'PS', formulacao: 'Medidas na saúde.', fonte: 'F_ED_MEDIDAS' }
      ]
    },

    /* ================= Educação ================= */
    {
      id: 'edu', categoria: 'educacao', tipo: 'despesa',
      nome: 'Escola pública e creches',
      descricao: 'Verbas para professores, escolas e rede de creches.',
      controlo: { tipo: 'intervalo', min: -300, max: 1000, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'baixa', destinatario: 'utentes',
      beneficiarios: 'Alunos, famílias com crianças e profissionais de educação.',
      prejudicados: 'Com um corte: alunos e famílias.',
      indiretos: 'Efeitos de longo prazo no capital humano; não quantificados.',
      pressupostos: 'A verba é executada no ano.',
      naReferencia: 'Programa da Educação: 7 787,9 M€ (+1,5%).',
      bussola: { mais: { x: -0.5, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais despesa num serviço usado pelas famílias.' },
      origem: [{ partido: 'PCP', formulacao: 'Material escolar, refeições e visitas de estudo gratuitos e valorização da carreira docente.', fonte: 'F_RTP_ALT', formal: true }]
    },
    {
      id: 'ens', categoria: 'educacao', tipo: 'despesa',
      nome: 'Ensino superior e ciência',
      descricao: 'Verbas para universidades, politécnicos e investigação.',
      controlo: { tipo: 'intervalo', min: -200, max: 600, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'baixa', destinatario: 'utentes',
      beneficiarios: 'Estudantes, investigadores e instituições.',
      prejudicados: 'Com um corte: estudantes e investigadores.',
      indiretos: 'Efeitos de longo prazo na inovação; não quantificados.',
      pressupostos: 'A verba é executada no ano.',
      naReferencia: 'Programa do Ensino Superior, Ciência e Inovação: 3 855,4 M€ (−7,6%).',
      bussola: { mais: { x: -0.5, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais despesa pública num serviço público.' },
      origem: []
    },
    {
      id: 'propinas', categoria: 'educacao', tipo: 'despesa',
      nome: 'Manter as propinas congeladas',
      descricao: 'Trava a atualização das propinas do ensino superior prevista na proposta; o Estado compensa as instituições.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 15 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Custo não quantificado nas fontes consultadas; montante meramente ilustrativo.',
      incerteza: 'alta', destinatario: 'familias',
      beneficiarios: 'Estudantes e famílias.',
      prejudicados: 'Ninguém diretamente, se o Estado compensar as instituições.',
      indiretos: 'Não quantificado.',
      pressupostos: 'O Estado compensa a receita que as instituições deixam de cobrar.',
      bussola: { mais: { x: -1, y: 0.5 }, justificacao: 'O Estado assume um custo para aliviar famílias.' },
      origem: [
        { partido: 'PS', formulacao: 'Congelar as propinas do ensino superior.', fonte: 'F_RTP_ALT', formal: true, exato: true },
        { partido: 'Chega', formulacao: 'Travar a atualização das propinas.', fonte: 'F_JPN_PROP', exato: true }
      ]
    },

    /* ================= Pensões e prestações ================= */
    {
      id: 'pensX', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Aumento extraordinário de todas as pensões',
      descricao: 'Aumento além da atualização prevista na lei. Fica na despesa dos anos seguintes.',
      controlo: { tipo: 'intervalo', min: -1, max: 5, passo: 0.25, base: 0, unidade: '%' },
      efeito: { porUnidade: 264 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: '1% das pensões da Segurança Social em 2027 (26 420,1 M€, Quadro 4.17) ≈ 264 M€. Não inclui a Caixa Geral de Aposentações (valor pendente), por isso é um minorante.',
      incerteza: 'baixa', destinatario: 'pensionistas',
      beneficiarios: 'Pensionistas (com um aumento).',
      prejudicados: 'Pensionistas (com valor negativo, que exige alterar a lei).',
      indiretos: 'Parte regressa em IRS; não descontado.',
      pressupostos: 'Aplicado a todo o ano.',
      naReferencia: 'Pensões: +1 475 M€ em políticas invariantes (Quadro A1.1). Reforço do Complemento Solidário para Idosos: +100 M€ (Quadro 3.2).',
      interacoes: [{ id: 'pensMin', nota: 'Quem recebe pensões mínimas beneficia dos dois aumentos; os efeitos somam-se.' }],
      bussola: { mais: { x: -1, y: 1 }, menos: { x: 0.5, y: -1 }, justificacao: 'Transferência para famílias de pensionistas.' },
      origem: [
        { partido: 'PCP', formulacao: 'Valorização efetiva das pensões.', fonte: 'F_DN_PCP' },
        { partido: 'BE', formulacao: 'Aumentos de pensões.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'Chega', formulacao: 'Aumentar 1,5% as pensões até três vezes o IAS.', fonte: 'F_ECO_PROP', formal: true, valor: 1.5, nota: 'O simulador aplica o aumento a todas as pensões: sobrestima o custo.' }
      ]
    },
    {
      id: 'pensSup', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Suplemento extraordinário de pensões (100 a 200 €)',
      descricao: 'Pagamento único a pensões até cerca de 1 611 €, como em 2026.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 355 },
      duracao: 'pontual', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: 'Suplemento pago pela Segurança Social em 2026: 354,5 M€ (previsão de execução, Quadro 4.17), repetido em 2027. Não inclui a Caixa Geral de Aposentações, por isso é um minorante (a imprensa referiu ≈400 M€ no total).',
      incerteza: 'baixa', destinatario: 'pensionistas',
      beneficiarios: 'Pensionistas com pensões até cerca de 1 611 €.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Mesmo universo e montantes de 2026.',
      naReferencia: 'A proposta admite um suplemento só se houver folga orçamental; não está incluído na referência.',
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Transferência para pensionistas.' },
      origem: []
    },
    {
      id: 'pensMin', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Aumentar as pensões mínimas',
      descricao: 'Reforço dirigido às pensões mais baixas.',
      controlo: { tipo: 'intervalo', min: 0, max: 900, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador (exemplo original: +450 M€).',
      incerteza: 'baixa', destinatario: 'pensionistas',
      beneficiarios: 'Pensionistas com pensões mínimas.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Aplicado a todo o ano.',
      interacoes: [{ id: 'pensX', nota: 'Os dois aumentos somam-se para quem recebe pensões mínimas.' }],
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Transferência para pensionistas de rendimento baixo.' },
      origem: []
    },
    {
      id: 'ref65', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Reforma aos 65 anos sem penalização com 40 anos de descontos',
      descricao: 'Antecipa a idade de reforma sem corte para carreiras longas.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 400 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; o custo cresce nos anos seguintes à medida que mais pessoas se reformam mais cedo.',
      incerteza: 'alta', destinatario: 'pensionistas',
      beneficiarios: 'Trabalhadores com carreiras contributivas longas.',
      prejudicados: 'Sustentabilidade da Segurança Social a prazo.',
      indiretos: 'Menos contribuições de quem deixa de trabalhar; não quantificado.',
      pressupostos: 'Custo do primeiro ano.',
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Mais despesa em prestações para famílias.' },
      origem: [{ partido: 'Chega', formulacao: 'Reforma aos 65 anos sem penalização para quem tem pelo menos 40 anos de descontos.', fonte: 'F_ED_MEDIDAS' , exato: true }]
    },
    {
      id: 'abono', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Abono de família e garantia para a infância',
      descricao: 'Reforço das prestações para famílias com crianças.',
      controlo: { tipo: 'intervalo', min: 0, max: 800, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'baixa', destinatario: 'familias',
      beneficiarios: 'Famílias com crianças, sobretudo de rendimento baixo.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Efeitos na pobreza infantil; não quantificados.',
      pressupostos: 'Aplicado a todo o ano.',
      naReferencia: 'Abono de família: 1 435,8 M€; Prestação Social Única: 734,3 M€ (Quadro 4.17).',
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Transferência para famílias.' },
      origem: [{ partido: 'Livre', formulacao: 'Aumentar o abono de família e reforçar a garantia para a infância.', fonte: 'F_DN_LIVRE' }]
    },
    {
      id: 'heranca', categoria: 'pensoes', tipo: 'despesa',
      nome: 'Dotação de 5 000 € por recém-nascido, acessível aos 18 anos',
      descricao: 'O Estado deposita um montante por cada bebé, que o jovem pode usar ao atingir a maioridade.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 425 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: '5 000 € × cerca de 85 000 nascimentos por ano. O número de nascimentos é aproximado e está pendente de validação com o INE.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Crianças nascidas a partir da entrada em vigor.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Efeito económico só a 18 anos; não quantificado.',
      pressupostos: 'A dotação conta como despesa no ano do nascimento.',
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Nova transferência pública para famílias.' },
      origem: [{ partido: 'Livre', formulacao: '"Herança social" de cerca de 5 000 € por bebé, acessível aos 18 anos.', fonte: 'F_DN_LIVRE' , exato: true }]
    },

    /* ================= Habitação ================= */
    {
      id: 'hab', categoria: 'habitacao', tipo: 'despesa',
      nome: 'Construir e reabilitar habitação pública',
      descricao: 'Investimento direto do Estado em casas para arrendamento acessível.',
      controlo: { tipo: 'intervalo', min: 0, max: 1500, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador (exemplo original: +350 M€).',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Famílias com dificuldade de acesso à habitação.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'A oferta de casas demora anos a aumentar; efeitos nos preços não quantificados.',
      pressupostos: 'Verba executada no ano (na prática, obras atrasam com frequência).',
      naReferencia: 'Incentivos fiscais já aprovados: IVA de 6% na construção (−94 M€) e IRS de 10% nas rendas moderadas (−209 M€).',
      bussola: { mais: { x: -0.5, y: 1 }, justificacao: 'Intervenção pública direta no mercado de habitação.' },
      origem: [
        { partido: 'PCP', formulacao: '900 M€ para investimento público em habitação.', fonte: 'F_ECO_PROP', formal: true, valor: 900, exato: true },
        { partido: 'PAN', formulacao: 'Programa de 90 M€ para cooperativas de habitação.', fonte: 'F_ECO_PROP', formal: true, valor: 100, nota: 'Arredondado para 100 M€ (passo do controlo).' },
        { partido: 'PS', formulacao: 'Medidas para a habitação.', fonte: 'F_ED_MEDIDAS' }
      ]
    },

    /* ================= Transportes ================= */
    {
      id: 'ferrovia', categoria: 'transportes', tipo: 'despesa',
      nome: 'Investimento em ferrovia e transportes públicos',
      descricao: 'Infraestrutura e material circulante, além do previsto.',
      controlo: { tipo: 'intervalo', min: 0, max: 1000, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador (exemplo original: +250 M€).',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Utilizadores de transportes e empresas que dependem deles.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Efeitos na mobilidade e nas emissões a prazo; não quantificados.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Investimento em ferrovia e estradas: 843 M€.',
      bussola: { mais: { x: 0, y: 1 }, justificacao: 'Mais investimento público que serve famílias e empresas.' },
      origem: []
    },
    {
      id: 'mob', categoria: 'transportes', tipo: 'despesa',
      nome: 'Passes e tarifas mais baratos nos transportes públicos',
      descricao: 'Alargar passes nacionais ou baixar o preço dos passes metropolitanos.',
      controlo: { tipo: 'intervalo', min: 0, max: 600, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'media', destinatario: 'familias',
      beneficiarios: 'Utilizadores de transportes públicos.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Pode aumentar a procura de transporte público; não quantificado.',
      pressupostos: 'O Estado compensa os operadores.',
      bussola: { mais: { x: -1, y: 1 }, justificacao: 'Despesa pública que reduz custos das famílias.' },
      origem: [
        { partido: 'Livre', formulacao: 'Passe de mobilidade nacional, a partir do Passe Ferroviário Verde.', fonte: 'F_DN_LIVRE' },
        { partido: 'PCP', formulacao: 'Passes mensais de 20 € e transportes públicos gratuitos para maiores de 65 anos.', fonte: 'F_ECO_PROP', formal: true },
        { partido: 'PAN', formulacao: 'Passes gratuitos ou quase gratuitos para alguns grupos.', fonte: 'F_ED_PARTIDOS' }
      ]
    },
    {
      id: 'portagens', categoria: 'transportes', tipo: 'despesa',
      nome: 'Fim das portagens nas pontes 25 de Abril e Vasco da Gama',
      descricao: 'O Estado compensa a concessionária pela receita perdida.',
      controlo: { tipo: 'interruptor' }, efeito: { montante: 110 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante ilustrativo; depende dos termos do contrato de concessão.',
      incerteza: 'alta', destinatario: 'geral',
      beneficiarios: 'Quem atravessa as pontes (famílias e empresas).',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Pode aumentar o tráfego automóvel; não quantificado.',
      pressupostos: 'Compensação anual à concessionária.',
      bussola: { mais: { x: -0.5, y: 0.5 }, justificacao: 'O Estado assume um custo que hoje é pago sobretudo por famílias.' },
      origem: [{ partido: 'Chega', formulacao: 'Fim das portagens nas pontes 25 de Abril e Vasco da Gama.', fonte: 'F_DN_CHEGA' , exato: true }]
    },

    /* ================= Investimento ================= */
    {
      id: 'inv', categoria: 'investimento', tipo: 'despesa',
      nome: 'Investimento público (escolas, hospitais, equipamentos)',
      descricao: 'Mais ou menos investimento do que o previsto, depois do fim do PRR.',
      controlo: { tipo: 'intervalo', min: -1500, max: 3000, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador. Cada 0,1% do PIB corresponde a cerca de 341 M€.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'População e empresas que usam os equipamentos.',
      prejudicados: 'Com um corte: projetos adiados.',
      indiretos: 'Efeito no crescimento potencial; não quantificado.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Investimento (FBCF) de 9 687 M€, 2,8% do PIB (4,3% em 2026 com PRR), incluindo +617 M€ de investimento nacional já decidido (Quadros 3.1 e A1.1).',
      bussola: { mais: { x: 0, y: 1 }, menos: { x: 0, y: -1 }, justificacao: 'Mais ou menos despesa pública de capital, para todos.' },
      origem: [
        { partido: 'PS', formulacao: 'Garantir o financiamento dos projetos do PRR por concluir (escolas, hospitais, centros de saúde).', fonte: 'F_RTP_PS' },
        { partido: 'PCP', formulacao: 'Reforçar o investimento público.', fonte: 'F_DN_PCP' }
      ]
    },
    {
      id: 'temp', categoria: 'investimento', tipo: 'despesa',
      nome: 'Recuperação dos danos das tempestades de fevereiro',
      descricao: 'Apoios a famílias, empresas e autarquias afetadas.',
      controlo: { tipo: 'intervalo', min: 0, max: 800, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'pontual', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Famílias, empresas e autarquias afetadas.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Despesa pontual.',
      bussola: { mais: { x: 0, y: 1 }, justificacao: 'Despesa pública de reconstrução.' },
      origem: [{ partido: 'PS', formulacao: 'Financiar os apoios prometidos às vítimas das tempestades.', fonte: 'F_RTP_PS' }]
    },

    /* ================= Funcionamento ================= */
    {
      id: 'fpX', categoria: 'funcionamento', tipo: 'despesa',
      nome: 'Aumento salarial adicional na Administração Pública',
      descricao: 'Além dos acordos já assinados. Valores negativos adiam aumentos acordados.',
      controlo: { tipo: 'intervalo', min: -1, max: 5, passo: 0.25, base: 0, unidade: '%' },
      efeito: { porUnidade: 360 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: '1% das despesas com pessoal de 2027 (35 983 M€) ≈ 360 M€ (valor bruto).',
      incerteza: 'baixa', destinatario: 'trabalhadores_ap',
      beneficiarios: 'Trabalhadores da Administração Pública (com um aumento).',
      prejudicados: 'Trabalhadores da Administração Pública (com valor negativo, que rompe acordos assinados).',
      indiretos: 'Parte regressa como IRS e contribuições; o simulador não desconta esse retorno, por isso o custo líquido é menor.',
      pressupostos: 'Aplicado a todo o ano.',
      naReferencia: 'Acordos e valorizações já decididos: +1 231 M€ (Quadro A1.1).',
      bussola: { mais: { x: -0.5, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais despesa pública; os trabalhadores são famílias.' },
      origem: [
        { partido: 'PCP', formulacao: 'Valorização efetiva dos salários.', fonte: 'F_DN_PCP' },
        { partido: 'BE', formulacao: 'Aumentos de salários.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'PS', formulacao: 'Medidas para os salários.', fonte: 'F_ED_MEDIDAS' }
      ]
    },
    {
      id: 'ci', categoria: 'funcionamento', tipo: 'poupanca',
      nome: 'Poupança nos custos de funcionamento',
      descricao: 'Cortar na compra de bens e serviços correntes do Estado (consumo intermédio).',
      controlo: { tipo: 'intervalo', min: 0, max: 5, passo: 0.5, base: 0, unidade: '% de redução' },
      efeito: { porUnidade: -167.44 },
      duracao: 'permanente', natureza: 'calculado', validacao: 'verificado', fonte: ['F_REL'],
      metodo: '1% do consumo intermédio de 2027 (16 744 M€) ≈ 167 M€. O exemplo original (−300 M€) corresponde a cerca de 1,8%.',
      incerteza: 'alta', destinatario: 'utentes',
      beneficiarios: 'Contribuintes, se a poupança vier de eficiência.',
      prejudicados: 'Utentes, se a poupança reduzir serviços.',
      indiretos: 'Poupanças grandes e rápidas raramente se concretizam por inteiro.',
      pressupostos: 'A poupança é integralmente realizada (ver pressuposto de prudência).',
      naReferencia: 'A proposta tem instrumentos de contenção (reservas e dotações) de 3 761,9 M€, 1,1% do PIB (CFP, Relatório 08/2026).',
      bussola: { mais: { x: null, y: -1 }, justificacao: 'Contenção da despesa pública.' },
      origem: []
    },

    /* ================= Juros e dívida ================= */
    {
      id: 'priv', categoria: 'divida', tipo: 'financiamento',
      nome: 'Privatizações (venda de participações em empresas)',
      descricao: 'O encaixe paga dívida. Não melhora o saldo, porque é uma operação financeira.',
      controlo: { tipo: 'intervalo', min: 0, max: 3000, passo: 100, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'pontual', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'alta', destinatario: 'geral',
      beneficiarios: 'Reduz a dívida e as necessidades de financiamento.',
      prejudicados: 'O Estado perde dividendos futuros e controlo sobre as empresas.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Venda concretizada no ano, pelo valor indicado.',
      bussola: { mais: { x: null, y: -0.5 }, justificacao: 'Reduz a presença do Estado na economia.' },
      origem: []
    },
    {
      id: 'depositos', categoria: 'divida', tipo: 'financiamento',
      nome: 'Usar depósitos do Tesouro para amortizar dívida',
      descricao: 'Reduz a dívida bruta, mas também a almofada de liquidez do Estado.',
      controlo: { tipo: 'intervalo', min: 0, max: 3000, passo: 100, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'pontual', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador; o saldo dos depósitos do Tesouro não foi recolhido.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Menos dívida bruta.',
      prejudicados: 'Menos margem para responder a choques nos mercados.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Depósitos disponíveis.',
      bussola: { mais: { x: null, y: null }, justificacao: 'Gestão de tesouraria; não altera a orientação.' },
      origem: []
    },
    {
      id: 'imoveis', categoria: 'divida', tipo: 'receita',
      nome: 'Venda de imóveis do Estado',
      descricao: 'A proposta prevê 530 M€. É uma receita que não se repete.',
      controlo: { tipo: 'intervalo', min: 0, max: 1500, passo: 10, base: 530, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'pontual', natureza: 'ilustrativo', validacao: 'verificado', fonte: ['F_REL', 'F_CFP_REL'],
      metodo: 'Base: venda de bens de investimento de 530,3 M€ na Administração Central (Quadro 4.3, contabilidade pública), arredondada a 530. Outros montantes são escolhidos pelo utilizador. O CFP não obteve o impacto em contas nacionais. Em contas nacionais regista-se como redução da despesa de capital; o efeito no saldo é o mesmo.',
      incerteza: 'alta', destinatario: 'geral',
      beneficiarios: 'Orçamento do ano.',
      prejudicados: 'O Estado deixa de ter o imóvel.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Venda concretizada no ano. O CFP considerou a medida insuficientemente especificada.',
      bussola: { mais: { x: null, y: null }, menos: { x: null, y: null }, justificacao: 'Gestão de património; não altera a orientação.' },
      origem: []
    },
    {
      id: 'cgd', categoria: 'divida', tipo: 'receita',
      nome: 'Dividendos da Caixa Geral de Depósitos',
      descricao: 'A proposta prevê 987,5 M€. Mais dividendos hoje deixam menos capital no banco público.',
      controlo: { tipo: 'intervalo', min: 0, max: 1200, passo: 12.5, base: 987.5, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'temporaria', natureza: 'ilustrativo', validacao: 'verificado', fonte: ['F_REL'],
      metodo: 'Base: 987,5 M€ (Quadro 4.23 do Relatório); outros montantes são escolhidos pelo utilizador. Dividendos acima dos lucros podem ser tratados como operação financeira em contas nacionais.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Orçamento do ano.',
      prejudicados: 'Capital disponível na Caixa.',
      indiretos: 'Não quantificado.',
      pressupostos: 'A Caixa tem lucros suficientes.',
      bussola: { mais: { x: null, y: null }, menos: { x: null, y: null }, justificacao: 'Gestão de participações; não altera a orientação.' },
      origem: []
    },

    /* ================= Outras ================= */
    {
      id: 'def', categoria: 'outras', tipo: 'despesa',
      nome: 'Defesa nacional',
      descricao: 'Equipamento, pessoal e operações das Forças Armadas.',
      controlo: { tipo: 'intervalo', min: -700, max: 2000, passo: 50, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'baixa', destinatario: 'geral',
      beneficiarios: 'Segurança coletiva; indústria de defesa.',
      prejudicados: 'Com um corte: capacidade militar e compromissos internacionais.',
      indiretos: 'Parte do equipamento é importado; não quantificado.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Programa Defesa: 3 798,8 M€. Despesa em defesa ≈ 2,15% do PIB (critério NATO).',
      bussola: { mais: { x: null, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais ou menos despesa pública; não se dirige a famílias nem a empresas.' },
      origem: []
    },
    {
      id: 'seg', categoria: 'outras', tipo: 'despesa',
      nome: 'Segurança interna e justiça',
      descricao: 'Polícias, tribunais e sistema prisional.',
      controlo: { tipo: 'intervalo', min: -300, max: 800, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'baixa', destinatario: 'geral',
      beneficiarios: 'População em geral.',
      prejudicados: 'Com um corte: tempos de resposta e de decisão.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Segurança Interna: 3 164 M€ (+9,3%). Justiça: 2 128,4 M€ (+9,3%).',
      bussola: { mais: { x: null, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais ou menos despesa pública.' },
      origem: []
    },
    {
      id: 'amb', categoria: 'outras', tipo: 'despesa',
      nome: 'Ambiente e energia',
      descricao: 'Proteção ambiental, eficiência energética e combate à pobreza energética.',
      controlo: { tipo: 'intervalo', min: -300, max: 800, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'População em geral; famílias em pobreza energética.',
      prejudicados: 'Com um corte: programas ambientais.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Programa Ambiente e Energia: 2 265,2 M€.',
      bussola: { mais: { x: null, y: 1 }, menos: { x: null, y: -1 }, justificacao: 'Mais ou menos despesa pública.' },
      origem: []
    },
    {
      id: 'reg', categoria: 'outras', tipo: 'despesa',
      nome: 'Regiões autónomas, municípios e continuidade territorial',
      descricao: 'Transferências e apoio às ligações com as ilhas (mobilidade, ferry).',
      controlo: { tipo: 'intervalo', min: 0, max: 600, passo: 25, base: 0, unidade: 'M€' },
      efeito: { porUnidade: 1 },
      duracao: 'permanente', natureza: 'ilustrativo', validacao: 'pendente', fonte: [],
      metodo: 'Montante escolhido pelo utilizador.',
      incerteza: 'media', destinatario: 'geral',
      beneficiarios: 'Residentes nas regiões e municípios.',
      prejudicados: 'Ninguém diretamente.',
      indiretos: 'Não quantificado.',
      pressupostos: 'Verba executada no ano.',
      naReferencia: 'Fundo de Equilíbrio Financeiro dos municípios: 3 466,3 M€.',
      bussola: { mais: { x: null, y: 1 }, justificacao: 'Mais despesa pública territorial.' },
      origem: [
        { partido: 'JPP', formulacao: 'Subsídio social de mobilidade sem adiantamento, Estatuto da Continuidade Territorial e ferry Madeira–continente.', fonte: 'F_ED_PARTIDOS' },
        { partido: 'JPP', formulacao: 'Reforço de 35,4 M€ para municípios e freguesias dos Açores e da Madeira.', fonte: 'F_DNOT_JPP', formal: true, fora: 'Financiado pela dotação provisional do Ministério das Finanças: não altera o saldo.' }
      ]
    }
  ];

  /* Partidos com anúncios registados (ordem alfabética, sem hierarquia) */
  var PARTIDOS = ['BE', 'Chega', 'IL', 'JPP', 'Livre', 'PAN', 'PCP', 'PS'];

  /* Estado da base de dados de origens */
  var ORIGENS_META = {
    validada: false,
    estado: 'propostas formais noticiadas',
    dataAtualizacao: '2026-11-10',
    motivo: 'As correspondências marcadas como proposta formal vêm das propostas de alteração entregues pelos partidos até 6 de novembro de 2026, tal como foram noticiadas (2 847 propostas, um máximo histórico). As restantes vêm de anúncios anteriores. Ainda não foram conferidas com os textos publicados pela Assembleia da República. A votação na especialidade começa a 18 de novembro e a votação final global está marcada para 24 de novembro de 2026.',
    fonteCalendario: 'F_ECO_PROP',
    atualizar: 'Conferir com os textos da Assembleia da República (parlamento.pt); depois de 24 nov. 2026, registar quais foram aprovadas e marcar validada: true.',
    /* Propostas formais relevantes sem medida correspondente no catálogo (não entram nos pacotes) */
    naoMapeadas: [
      { partido: 'PS', texto: 'Isentar de IRS as mais-valias da venda de segundas habitações até 300 000 € (metade entre 300 000 € e 500 000 €).', fonte: 'F_ECO_PROP' },
      { partido: 'PS', texto: 'Duplicar o apoio ao gasóleo agrícola, de 10 para 20 cêntimos por litro.', fonte: 'F_RTP_ALT' },
      { partido: 'PS', texto: 'Alargar as tarifas sociais a quem ganha até 8 640 € por ano.', fonte: 'F_ECO_PROP' },
      { partido: 'Chega', texto: 'Congelar a idade da reforma em 66 anos e 9 meses em 2027.', fonte: 'F_SAB_CHEGA' },
      { partido: 'Chega', texto: 'Aumentar para 25% a dedução das rendas em IRS; subir o subsídio de refeição.', fonte: 'F_SAB_CHEGA' },
      { partido: 'IL', texto: 'Dedução das rendas de 1 000 € (até 1 500 €), IVA de 6% na construção de habitação, taxa autónoma de 15% no trabalho suplementar e fim da CESE.', fonte: 'F_ECO_PROP' },
      { partido: 'Livre', texto: 'Adicional de 7,5% na transmissão de imóveis de valor igual ou superior a 1 150 853 €; mais 200 € na dedução de educação em agregados com mais de quatro pessoas.', fonte: 'F_ECO_PROP' },
      { partido: 'BE', texto: '"Autovoucher" de 20 € por mês nos combustíveis no primeiro semestre; IMT de 50% na compra de casas por fundos e grandes proprietários.', fonte: 'F_RTP_BE' },
      { partido: 'PAN', texto: 'Aumentar para 1 000 € o limite da dedução das rendas; restringir o IRS Jovem.', fonte: 'F_RTP_ALT' },
      { partido: 'PSD/CDS-PP', texto: 'Novo suplemento extraordinário de pensões, se as finanças públicas o permitirem (corresponde à medida "Suplemento extraordinário de pensões"; o partido do Governo não tem pacote no simulador).', fonte: 'F_RTP_ALT' }
    ]
  };

  var DADOS = { categorias: CATEGORIAS, grupos: GRUPOS, medidas: M, partidos: PARTIDOS, origensMeta: ORIGENS_META };
  if (typeof module !== 'undefined' && module.exports) module.exports = DADOS;
  else root.MF_MEDIDAS = DADOS;
})(this);
