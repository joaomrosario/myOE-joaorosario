/*
 * Conteúdos pedagógicos e cenários exemplificativos
 * -------------------------------------------------
 * Os cenários exemplificativos são combinações ILUSTRATIVAS de medidas do catálogo,
 * com nomes que descrevem a prioridade orçamental. Não representam nenhum partido.
 */
(function (root) {
  var CENARIOS = [
    {
      id: 'ex_contencao', nome: 'Exemplo A: contenção da despesa',
      descricao: 'Poupa nos custos de funcionamento, adia investimento e vende participações para reduzir a dívida.',
      valores: { ci: 3, inv: -500, priv: 1000, def: -200 }
    },
    {
      id: 'ex_servicos', nome: 'Exemplo B: reforço dos serviços públicos',
      descricao: 'Mais verbas para saúde, educação e habitação, pagas com contribuições sobre setores e património.',
      valores: { sns: 1000, edu: 500, hab: 500, banca: 400, aimi: 1, wealth: 1 }
    },
    {
      id: 'ex_familias', nome: 'Exemplo C: alívio fiscal às famílias',
      descricao: 'Desce o IRS e o IVA dos alimentos, compensando parte com poupanças de funcionamento.',
      valores: { irs16: -1, ivaFood: 1, isp: -5, ci: 2 }
    },
    {
      id: 'ex_empresas', nome: 'Exemplo D: alívio fiscal às empresas',
      descricao: 'Desce o IRC e a TSU do empregador, compensando com poupanças e privatizações.',
      valores: { irc: 16, tsu: -1, ci: 3, priv: 1000 }
    },
    {
      id: 'ex_investimento', nome: 'Exemplo E: empresas e investimento público',
      descricao: 'Desce o IRC e a TSU do empregador e reforça o investimento público e a despesa em ambiente e energia, sem compensação: o défice aumenta.',
      valores: { irc: 16, tsu: -2, inv: 1500, amb: 300 }
    }
  ];

  /* Etapa 1 — conceitos. `ref` aponta para um valor em MF_REFERENCIA (caminho com pontos). */
  var CONCEITOS = [
    { id: 'receitas', titulo: 'Receitas do Estado',
      texto: 'Todo o dinheiro que entra nas Administrações Públicas (Estado, Segurança Social, regiões e autarquias): impostos, contribuições e outras receitas.',
      exemplo: 'Em 2027, a proposta prevê {receita.total} de receita.' },
    { id: 'impostos', titulo: 'Impostos diretos e indiretos',
      texto: 'Os diretos incidem sobre o rendimento ou o património (IRS, IRC, IMI). Os indiretos incidem sobre o consumo (IVA, ISP, tabaco) e são pagos quando se compra.',
      exemplo: 'A receita fiscal prevista é de {agregados.receitaFiscal}: {receita.indiretos} em impostos indiretos e {receita.diretos} em diretos.' },
    { id: 'contribuicoes', titulo: 'Contribuições sociais',
      texto: 'Descontos de trabalhadores e empregadores que financiam pensões, subsídios de desemprego e outras prestações.',
      exemplo: 'Previstas {receita.contrib} em 2027.' },
    { id: 'corrente', titulo: 'Despesa corrente',
      texto: 'Gastos do dia a dia: salários, compras de bens e serviços, prestações sociais e juros. Repetem-se todos os anos.',
      exemplo: 'Pessoal ({despesa.pessoal}) e consumo intermédio ({despesa.ci}) são duas das maiores parcelas.' },
    { id: 'investimento', titulo: 'Investimento público',
      texto: 'Despesa em bens duradouros: escolas, hospitais, estradas, ferrovia, equipamento. Os efeitos duram muitos anos.',
      exemplo: 'O investimento previsto é de {despesa.fbcf} (2,8% do PIB), contra 4,3% em 2026, ano em que ainda havia PRR.' },
    { id: 'prestacoes', titulo: 'Prestações sociais',
      texto: 'Pagamentos às pessoas: pensões, abono de família, subsídio de desemprego, complementos. É a maior despesa do Estado.',
      exemplo: 'Previstas {agregados.prestacoes}, cerca de 17,6% do PIB: {despesa.prestDinheiro} em dinheiro e {despesa.prestEspecie} em espécie.' },
    { id: 'saldo', titulo: 'Saldo orçamental',
      texto: 'Receitas menos despesas, num ano. Mede se o Estado gasta mais ou menos do que recebe.',
      exemplo: 'Na proposta: {saldo} ({saldoPct} do PIB).' },
    { id: 'defice', titulo: 'Défice e excedente',
      texto: 'Se o saldo é negativo há défice; se é positivo há excedente. As regras europeias usam 3% do PIB como valor de referência para o défice.',
      exemplo: 'O Governo prevê um excedente de 0,1% do PIB. O Conselho das Finanças Públicas, que é independente, projeta um défice de 0,1%.' },
    { id: 'divida', titulo: 'Dívida pública',
      texto: 'O total que o Estado deve, acumulado ao longo dos anos. O défice de um ano soma-se à dívida; um excedente ajuda a reduzi-la.',
      exemplo: 'Prevista em {divida.pct2027} do PIB no fim de 2027 (87,5% em 2026).' },
    { id: 'juros', titulo: 'Juros da dívida',
      texto: 'O preço de ter dívida. Quanto maior a dívida e as taxas de juro, mais se gasta em juros e menos sobra para outras áreas.',
      exemplo: 'O Governo prevê {juros.v2027} em juros (2,4% do PIB), mais 23,2% do que em 2026. O CFP considera este aumento possivelmente sobrestimado.' },
    { id: 'crescimento', titulo: 'Crescimento económico',
      texto: 'Variação da produção do país (PIB). Com mais crescimento, cobram-se mais impostos e o peso da dívida no PIB diminui.',
      exemplo: 'O Governo prevê crescimento real de {macro.pibReal} em 2027.' },
    { id: 'inflacao', titulo: 'Inflação',
      texto: 'Subida geral dos preços. Faz crescer a receita em euros (o IVA acompanha os preços), mas também despesas como pensões e salários.',
      exemplo: 'Prevista em {macro.inflacao} em 2027.' }
  ];

  /* Etapa 2 — desafio do SNS (valores ilustrativos, preservados do HTML original) */
  var DESAFIO = {
    custo: 1000,
    titulo: 'Reforçar o SNS em 1 000 M€ por ano',
    aviso: 'O valor é ilustrativo. Não é uma estimativa oficial do custo de uma medida concreta.',
    presets: {
      cut: { nome: 'Encontrar poupanças noutras despesas', descricao: 'Reduzir 1 000 M€ noutra área do orçamento. O total da despesa fica, em princípio, inalterado.', poupanca: 1000, receita: 0, divida: 0 },
      tax: { nome: 'Aumentar receitas', descricao: 'Obter 1 000 M€ adicionais através de impostos ou outras receitas. A incidência depende da medida escolhida.', poupanca: 0, receita: 1000, divida: 0 },
      debt: { nome: 'Aceitar um défice maior', descricao: 'Financiar a medida por endividamento adicional, aumentando as necessidades de financiamento.', poupanca: 0, receita: 0, divida: 1000 },
      mix: { nome: 'Combinar várias soluções', descricao: '500 M€ de poupanças e 500 M€ de receitas adicionais, como exemplo de financiamento repartido. Ajusta à vontade.', poupanca: 500, receita: 500, divida: 0 }
    },
    fontes: {
      poupanca: {
        nome: 'Poupanças noutras despesas',
        vantagens: 'Não aumenta impostos nem dívida. Obriga a rever prioridades.',
        desvantagens: 'Cortar noutra área significa escolher onde gastar menos. A poupança não é gratuita: há serviços ou projetos que podem ser adiados ou reduzidos.',
        beneficiarios: 'Contribuintes (não pagam mais) e utentes do SNS.',
        riscos: 'As poupanças anunciadas nem sempre se concretizam por inteiro.'
      },
      receita: {
        nome: 'Receitas adicionais',
        vantagens: 'Mantém o saldo e os outros serviços.',
        desvantagens: 'É preciso definir que receita aumenta, quem paga e como essa alteração pode afetar o comportamento económico.',
        beneficiarios: 'Utentes do SNS; quem paga o imposto suporta o custo.',
        riscos: 'A receita estimada pode não se concretizar integralmente.'
      },
      divida: {
        nome: 'Endividamento adicional',
        vantagens: 'Ninguém paga mais hoje e nenhum serviço é cortado.',
        desvantagens: 'A dívida adicional implica juros futuros e reduz a margem para responder a choques.',
        beneficiarios: 'Utentes do SNS hoje; o custo passa para os contribuintes do futuro.',
        riscos: 'O efeito final depende das condições de financiamento e da evolução económica.'
      }
    },
    licoes: {
      cut: 'Financiaste a medida ao dar prioridade ao SNS em relação a outra despesa. O saldo fica igual no cálculo direto, mas muda a composição do orçamento.',
      tax: 'O saldo mantém-se neste cálculo simplificado, mas a escolha de impostos pode ter efeitos distributivos e económicos que não estão aqui modelados.',
      debt: 'Escolheste realizar a medida sem financiamento compensatório. O custo aparece no saldo e pode aumentar a dívida, embora a evolução efetiva da dívida dependa de outros fatores.',
      mix: 'Repartiste o financiamento por várias fontes. O resultado contabilístico direto depende da parte que fica a cargo da dívida, e a distribuição dos custos depende das medidas concretas.'
    }
  };

  var DADOS = { cenarios: CENARIOS, conceitos: CONCEITOS, desafio: DESAFIO };
  if (typeof module !== 'undefined' && module.exports) module.exports = DADOS;
  else root.MF_CONTEUDOS = DADOS;
})(this);
