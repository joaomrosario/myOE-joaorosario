/*
 * Mapeamento das medidas para a Etapa 7 (O impacto na minha vida)
 * ---------------------------------------------------------------
 * Aponta para os id de data/medidas.js, que continua a ser a única fonte de verdade
 * (nome, valores, limites, fonte, natureza). Aqui só se diz como cada medida chega a uma
 * pessoa ou a uma empresa.
 *
 * classe:
 *   'calculado'   regra suficientemente definida para estimar o efeito em euros
 *   'potencial'   há um mecanismo, mas faltam dados para o quantificar
 *   'semImpacto'  não afeta diretamente o rendimento nem os encargos fiscais de quem simula
 *   'porValidar'  não é possível garantir que o efeito não está já na base ou noutra medida
 * perfis: 'conta_outrem' | 'independente' | 'pensionista' | 'empresa'
 * variavel: o que muda no cálculo (só nas medidas 'calculado').
 * base: o que já está no Cenário A (proposta do OE 2027).
 * etapa: onde a medida é escolhida (todas em O meu orçamento, etapa 2; algumas chegam lá pelas etapas 1 ou 6).
 */
(function (root) {
  var TODOS = ['conta_outrem', 'independente', 'pensionista'];
  var M = {
    irs16: { classe: 'calculado', perfis: TODOS, variavel: 'irs.taxas1a6', regra: 'Soma o valor escolhido (p.p.) às taxas dos escalões 1 a 6 da tabela de 2027.', base: 'A tabela de 2027 já inclui a atualização de 3,88% dos limites e a descida das taxas proposta.', duplaContagem: 'Não: a medida é definida como diferença face à tabela da proposta.' },
    irs79: { classe: 'calculado', perfis: TODOS, variavel: 'irs.taxas7a9', regra: 'Soma o valor escolhido (p.p.) às taxas dos escalões 7 a 9.', base: 'Taxas de 43,1%, 44,6% e 48% da proposta.', duplaContagem: 'Não.' },
    pensX: { classe: 'calculado', perfis: ['pensionista'], variavel: 'pensao', regra: 'Multiplica a pensão de 2027 indicada por (1 + valor escolhido %).', base: 'A atualização legal das pensões de 2027 já está na pensão que o utilizador indica.', duplaContagem: 'Não, desde que a pensão indicada seja a de 2027 sem aumentos extraordinários.' },
    fpX: { classe: 'calculado', perfis: ['conta_outrem'], variavel: 'salarioAP', regra: 'Só para quem trabalha na Administração Pública: multiplica o salário de 2027 indicado por (1 + valor escolhido %).', base: 'Os acordos salariais já assinados estão no salário de 2027 que o utilizador indica.', duplaContagem: 'Não, desde que o salário indicado já inclua os aumentos acordados.' },
    irc: { classe: 'calculado', perfis: ['empresa'], variavel: 'irc.taxaGeral', regra: 'Substitui a taxa geral de 18% pelo valor escolhido. A taxa PME de 15% nos primeiros 50 000 € não muda.', base: '18% em 2027 (Lei n.º 64/2025).', duplaContagem: 'Não: com o valor de 18% o Cenário B é igual ao A.' },
    tsu: { classe: 'calculado', perfis: ['empresa'], variavel: 'tsu.empregador', regra: 'Soma o valor escolhido (p.p.) aos 23,75% pagos pelo empregador. O custo adicional reduz o resultado antes de impostos e só depois se calcula o IRC.', base: '23,75%.', duplaContagem: 'Não: o efeito no IRC é calculado sobre o resultado já ajustado, uma única vez.' },

    pensSup: { classe: 'porValidar', perfis: ['pensionista'], regra: 'Suplemento de 100 a 200 € para pensões até cerca de 1 611 €: o catálogo não define a regra de escalonamento.', base: 'A proposta admite um suplemento só se houver folga orçamental; não está na referência.', duplaContagem: 'Por validar.' },
    benef: { classe: 'porValidar', perfis: TODOS.concat(['empresa']), regra: 'A medida não identifica os benefícios fiscais revistos.', base: 'Não se sabe se os benefícios em causa estão na base ou noutra medida.', duplaContagem: 'Por validar.' },

    jhab: { classe: 'potencial', perfis: ['conta_outrem', 'independente', 'pensionista'], regra: 'Dedução dos juros do crédito à habitação: precisa dos juros pagos e dos limites da dedução, que o catálogo não define.' },
    poup: { classe: 'potencial', perfis: TODOS, regra: 'Isenção dos rendimentos de contas de poupança: precisa dos juros, dividendos e mais-valias.' },
    ivaN: { classe: 'potencial', perfis: TODOS, regra: 'Taxa normal do IVA: depende do consumo de cada família.' },
    ivaFuel: { classe: 'potencial', perfis: TODOS.concat(['empresa']), regra: 'IVA dos combustíveis: depende do consumo; as empresas recuperam em geral o IVA.' },
    ivaFood: { classe: 'potencial', perfis: TODOS, regra: 'IVA zero no cabaz: depende das compras de alimentos.' },
    ivaRefund: { classe: 'potencial', perfis: TODOS, regra: 'Devolução do IVA do cabaz: depende do limiar de pobreza e das compras.' },
    ivaEnergy: { classe: 'potencial', perfis: TODOS, regra: 'IVA da eletricidade e do gás: depende do consumo da casa.' },
    ivaVet: { classe: 'potencial', perfis: TODOS, regra: 'IVA dos cuidados veterinários: depende da despesa.' },
    isp: { classe: 'potencial', perfis: TODOS.concat(['empresa']), regra: 'ISP: depende dos litros consumidos.' },
    tab: { classe: 'potencial', perfis: TODOS, regra: 'Imposto sobre o tabaco: depende do consumo.' },
    aimi: { classe: 'potencial', perfis: TODOS.concat(['empresa']), regra: 'Adicional ao IMI: só para patrimónios imobiliários elevados; o catálogo não define os limiares.' },
    wealth: { classe: 'potencial', perfis: TODOS, regra: 'Imposto sobre grandes patrimónios: o catálogo não define a regra.' },
    banca: { classe: 'potencial', perfis: ['empresa'], regra: 'Contribuição sobre o setor bancário: só para bancos; verba global, sem regra por empresa.' },
    cese: { classe: 'potencial', perfis: ['empresa'], regra: 'Contribuição sobre o setor energético: só para empresas do setor; verba global, sem regra por empresa.' },
    pensMin: { classe: 'potencial', perfis: ['pensionista'], regra: 'Pensões mínimas: verba global, sem a regra por escalão de pensão.' },
    ref65: { classe: 'potencial', perfis: ['pensionista', 'conta_outrem', 'independente'], regra: 'Reforma aos 65 anos: depende da carreira contributiva.' },
    abono: { classe: 'potencial', perfis: ['conta_outrem', 'independente'], regra: 'Abono de família: verba global, sem a regra por escalão de rendimento.' },
    heranca: { classe: 'potencial', perfis: ['conta_outrem', 'independente'], regra: 'Dotação por recém-nascido: só para quem tiver filhos em 2027.' },
    propinas: { classe: 'potencial', perfis: ['conta_outrem', 'independente'], regra: 'Propinas: só para estudantes do ensino superior.' },
    mob: { classe: 'potencial', perfis: TODOS, regra: 'Passes: depende da utilização dos transportes públicos.' },
    portagens: { classe: 'potencial', perfis: TODOS.concat(['empresa']), regra: 'Portagens nas pontes de Lisboa: depende das travessias.' },

    sns: { classe: 'semImpacto' }, edu: { classe: 'semImpacto' }, ens: { classe: 'semImpacto' }, hab: { classe: 'semImpacto' },
    ferrovia: { classe: 'semImpacto' }, inv: { classe: 'semImpacto' }, temp: { classe: 'semImpacto' }, ci: { classe: 'semImpacto' },
    fraude: { classe: 'semImpacto' }, priv: { classe: 'semImpacto' }, depositos: { classe: 'semImpacto' }, imoveis: { classe: 'semImpacto' },
    cgd: { classe: 'semImpacto' }, def: { classe: 'semImpacto' }, seg: { classe: 'semImpacto' }, amb: { classe: 'semImpacto' }, reg: { classe: 'semImpacto' }
  };
  var NOTA_SEM_IMPACTO = 'Afeta serviços públicos, investimento, dívida ou a economia, mas não o teu rendimento nem os teus impostos de forma direta. Efeitos indiretos não são estimados.';
  Object.keys(M).forEach(function (k) {
    if (M[k].classe === 'semImpacto') { M[k].regra = NOTA_SEM_IMPACTO; M[k].perfis = []; }
    M[k].etapa = 'O meu orçamento (etapa 2)';
  });
  var DADOS = { medidas: M };
  if (typeof module !== 'undefined' && module.exports) module.exports = DADOS;
  else root.MF_IMPACTO_MEDIDAS = DADOS;
})(this);
