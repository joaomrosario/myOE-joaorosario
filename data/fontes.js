/*
 * Registo de proveniência — O meu orçamento de Estado
 * ----------------------------------------------------------
 * Cada fonte tem um identificador usado nos ficheiros de dados.
 *
 * tipo:
 *   'oficial'            documento ou página de uma entidade pública, lido diretamente
 *   'oficial-indireto'   documento oficial citado por imprensa ou consultora (o original não foi lido)
 *   'imprensa'           notícia; usada para anúncios políticos e declarações
 *   'consultora'         análise técnica privada que cita documentos oficiais
 *
 * consulta: data em que o conteúdo foi lido para este projeto.
 */
(function (root) {
  var FONTES = {
    F_OE_GN: {
      titulo: 'Grandes Números — Orçamento do Estado 2027',
      entidade: 'Governo de Portugal (portal oe.gov.pt)',
      url: 'https://www.oe.gov.pt/grandes-numeros/',
      publicacao: '2026-10-08', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Receita e despesa por classificação económica para 2027, "excluindo PRR". A página não indica a ótica contabilística. Os indicadores macro aparecem em separadores por ano; a atribuição ao ano 2027 é inferida pela ordem.'
    },
    F_GOV_NOT: {
      titulo: 'Portugal cresce acima da média europeia, reduz dívida e mantém contas equilibradas',
      entidade: 'Governo de Portugal (portugal.gov.pt)',
      url: 'https://portugal.gov.pt/gc25/comunicacao/noticias/portugal-cresce-acima-da-media-europeia-reduz-divida-e-mantem-contas-equilibradas-',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial',
      notas: 'Saldo de 0,1% do PIB e dívida de 84,5% do PIB em 2027.'
    },
    F_REL: {
      titulo: 'Orçamento do Estado 2027 — Relatório (Proposta de Lei n.º 110/XVII/2.ª)',
      entidade: 'Ministério das Finanças',
      url: 'https://portugal.gov.pt/api/media/edge/Project/Portal-do-Governo/Portal-do-Governo/gc25/documentos/Financas/20261008-CM-Relat%C3%B3rio-do-Or%C3%A7amento-do-Estado-27.pdf',
      publicacao: '2026-10-08', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Documento principal (466 páginas), lido integralmente em texto. Quadros usados: 2.3 (cenário macroeconómico), 3.1 (conta das AP em contas nacionais), 3.2 (medidas de política), 3.4 (despesa líquida), 3.6 (dívida), 4.3, 4.4 (receita fiscal do Estado), 4.17 (Segurança Social), 4.23 (dividendos), 4.27 (necessidades de financiamento), 4.32 (programas), 6.7 (sensibilidade dos juros), A1.1 (políticas invariantes) e Caixa 6.1 (sensibilidade macroeconómica).'
    },
    F_CFP_REL: {
      titulo: 'Análise da Proposta de Orçamento do Estado para 2027 — Relatório n.º 08/2026',
      entidade: 'Conselho das Finanças Públicas',
      url: 'https://www.cfp.pt/pt/publicacoes/orcamento-do-estado/analise-da-proposta-de-orcamento-do-estado-para-2027',
      publicacao: '2026-10-26', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Relatório completo (47 páginas) e sumário executivo, lidos integralmente. Fonte independente: saldo projetado, despesa líquida, juros, riscos.'
    },
    F_CFP_NI: {
      titulo: 'Nota de imprensa — Relatório n.º 08/2026',
      entidade: 'Conselho das Finanças Públicas',
      url: 'https://www.cfp.pt/pt/publicacoes/orcamento-do-estado/analise-da-proposta-de-orcamento-do-estado-para-2027',
      publicacao: '2026-10-26', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Resumo oficial das conclusões do CFP.'
    },
    F_EO_MAPA7: {
      titulo: 'OE 2027 — Mapa 7: Resumo, por Ministérios, das Receitas e Despesas',
      entidade: 'Entidade Orçamental',
      url: 'https://www.eo.gov.pt/politicaorcamental/OrcamentodeEstado/OE2027_Mapa07_Informativos.pdf',
      publicacao: '2026-10-08', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Administração Central, contabilidade pública. Não é comparável com os totais das Administrações Públicas em contas nacionais.'
    },
    F_EO_EXEC: {
      titulo: 'Síntese da Execução Orçamental — julho de 2026',
      entidade: 'Entidade Orçamental',
      url: 'https://www.eo.gov.pt/execucaoorcamental/SintesedaExecucaoOrcamentalMensal/2026/agosto/0826-SinteseExecucaoOrcamental_julho2026.pdf',
      publicacao: '2026-08-31', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Administrações Públicas, janeiro a julho de 2026, contabilidade pública (ótica de caixa).'
    },
    F_CFP_POE: {
      titulo: 'Análise da Proposta de Orçamento do Estado para 2027 (Relatório n.º 08/2026)',
      entidade: 'Conselho das Finanças Públicas',
      url: 'https://www.cfp.pt/pt/publicacoes/orcamento-do-estado/analise-da-proposta-de-orcamento-do-estado-para-2027',
      publicacao: '2026-10-26', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Entidade independente. A página confirma que a previsão do Governo aponta para um excedente de 0,1% do PIB. Os detalhes (projeção do CFP, juros, riscos) foram lidos em imprensa: ver F_OBS_CFP e F_ED_CFP.'
    },
    F_OBS_CFP: {
      titulo: 'Conselho das Finanças Públicas diz que projeção do Governo para encargos com juros em 2027 pode estar sobrestimada',
      entidade: 'Observador',
      url: 'https://observador.pt/2026/10/26/conselho-das-financas-publica-diz-que-projecao-do-governo-para-encargos-com-juros-em-2027-pode-estar-sobrestimada/',
      publicacao: '2026-10-26', consulta: '2026-10-28', tipo: 'oficial-indireto',
      notas: 'Cita o Relatório 08/2026 do CFP: défice de 0,1% do PIB em 2027 na projeção do CFP; juros +9% (vs. +23,2% do Governo); 300 M€ de combate à fraude no IVA dos combustíveis não incluídos pelo CFP; instrumentos de contenção de 3 761,9 M€.'
    },
    F_ED_CFP: {
      titulo: 'OE2027: CFP considera excedente plausível mas apela a gestão mais eficiente',
      entidade: 'Executive Digest',
      url: 'https://executivedigest.sapo.pt/oe2027-cfp-considera-excedente-plausivel-mas-apela-a-gestao-mais-eficiente/',
      publicacao: '2026-10-26', consulta: '2026-10-28', tipo: 'oficial-indireto',
      notas: 'Cita o CFP. Indica o calendário: debate na generalidade a 27–28 out. e votação final global prevista para 24 nov. 2026.'
    },
    F_ECO_GUIA: {
      titulo: 'Da despesa ao investimento: guia para acompanhar a audição de Sarmento sobre o OE2027',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/10/22/da-despesa-ao-investimento-guia-para-acompanhar-a-audicao-de-sarmento-sobre-o-oe2027/',
      publicacao: '2026-10-22', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Cita o Relatório: juros das AP de 8 217 M€ (2,4% do PIB, +23,2%); dívida de 87,5% para 84,5%.'
    },
    F_JE_DIVIDA: {
      titulo: 'OE2027: Dívida fecha próximo ano em 84,5%, mas despesa com juros dispara 23,2%',
      entidade: 'Jornal Económico',
      url: 'https://jornaleconomico.sapo.pt/noticias/oe2027-divida-fecha-proximo-ano-em-845-mas-despesa-com-juros-dispara-232/',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Cita o Relatório: juros de 6 669 M€ em 2026 e 8 217 M€ em 2027; contributos para a variação da dívida.'
    },
    F_ECO_SENS: {
      titulo: 'Riscos no OE2027: subida de juros levaria a défice, enquanto quebra na procura interna é maior ameaça ao crescimento',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/10/09/riscos-no-oe2027-subida-de-juros-levaria-a-defice-enquanto-quebra-na-procura-interna-e-maior-ameaca-ao-crescimento/',
      publicacao: '2026-10-09', consulta: '2026-10-28', tipo: 'oficial-indireto',
      notas: 'Cita a análise de sensibilidade do Relatório do OE 2027 (choques de juros, procura interna, procura externa e petróleo).'
    },
    F_CNN: {
      titulo: 'Orçamento do Estado 2027 em números',
      entidade: 'CNN Portugal',
      url: 'https://cnnportugal.iol.pt/interativo/oe-2027',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Cita o Relatório: receita de 42,1% e despesa de 42,0% do PIB em 2027.'
    },
    F_JE_PREST: {
      titulo: 'Peso das prestações sociais no PIB será 2.º mais baixo em 19 anos',
      entidade: 'Jornal Económico',
      url: 'https://jornaleconomico.sapo.pt/noticias/peso-das-prestacoes-sociais-no-pib-sera-2-o-mais-baixo-em-19-anos/',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Prestações sociais ≈ 17,6% do PIB e despesas com pessoal ≈ 10,6% do PIB em 2027.'
    },
    F_POSTAL_IMP: {
      titulo: 'Impostos vão render mais 2 864 milhões ao Estado em 2027: só um deverá baixar',
      entidade: 'Postal',
      url: 'https://postal.pt/economia/impostos-vao-render-mais-2-864-milhoes-ao-estado-em-2027-so-um-devera-baixar/',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Receita fiscal do subsetor Estado por imposto (contabilidade pública). Ótica diferente dos totais das AP.'
    },
    F_EY: {
      titulo: 'Tax Alert — Proposta de Lei do Orçamento do Estado para 2027',
      entidade: 'EY Portugal',
      url: 'https://www.ey.com/content/dam/ey-unified-site/ey-com/pt-pt/services/tax/documents/ey-taxalert2027.pdf',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'consultora',
      notas: 'Cita o Quadro de Políticas Invariantes: despesa já comprometida de 5 562 M€ (juros 1 548, pensões 1 475, pessoal 1 231); IRC 18% (≈300 M€); habitação 303 M€ (94 + 209).'
    },
    F_ED_QPI: {
      titulo: 'IRC, habitação e pensões: Governo antecipa mais 4,8 mil milhões de euros de impacto no OE 2027',
      entidade: 'Executive Digest',
      url: 'https://executivedigest.sapo.pt/?p=808327',
      publicacao: '2026-09', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Versão de setembro do Quadro de Políticas Invariantes (4 783 M€). IRC 19%→18%: 300 M€.'
    },
    F_RR_IRS: {
      titulo: 'Taxas do IRS descem 0,3 e 0,5 pontos até ao 6.º escalão',
      entidade: 'Renascença / Lusa',
      url: 'https://rr.pt/noticia/economia/2026/09/17/taxas-do-irs-descem-03-e-05-pontos-ate-ao-6-escalao/485878/',
      publicacao: '2026-09-17', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Declaração do Primeiro-Ministro: impacto de 400 M€.'
    },
    F_ECO_IVA: {
      titulo: 'Portugal arrisca défice em 2027 com propostas da oposição para baixar o IVA, avisa Miranda Sarmento',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/09/23/portugal-arrisca-defice-em-2027-com-propostas-da-oposicao-para-baixar-o-iva-avisa-miranda-sarmento/',
      publicacao: '2026-09-23', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Estimativas do Ministro das Finanças: IVA dos combustíveis de 23% para 13% ≈ 1 200 M€/ano; IVA zero num cabaz alimentar ≈ 800 M€/ano.'
    },
    F_24N_PENS: {
      titulo: 'Bónus nas pensões vão custar 400 milhões',
      entidade: '24notícias',
      url: 'https://24noticias.sapo.pt/atualidade/artigos/bonus-nas-pensoes-vao-custar-400-milhoes-quanto-vai-receber-cada-pensionista',
      publicacao: '2026', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Suplemento extraordinário de pensões pago em 2026: ≈ 400 M€.'
    },
    F_ED_MEDIDAS: {
      titulo: 'OE2027: Do IRS às pensões, veja as principais medidas e o que os partidos querem mudar',
      entidade: 'Executive Digest',
      url: 'https://executivedigest.sapo.pt/oe2027-do-irs-as-pensoes-veja-as-principais-medidas-e-o-que-os-partidos-querem-mudar/',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'imprensa',
      notas: 'Medidas da proposta (programas, CSI, PSU, banca 210 M€, CESE 434 M€, dividendos CGD 987,5 M€) e anúncios dos partidos.'
    },
    F_ED_PARTIDOS: {
      titulo: 'Quem quer baixar impostos e quem quer taxar os "super ricos"? As propostas dos partidos para o OE2027',
      entidade: 'Executive Digest',
      url: 'https://executivedigest.sapo.pt/quem-quer-baixar-impostos-e-quem-quer-taxar-os-super-ricos-as-propostas-dos-partidos-para-o-oe2027/',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'imprensa',
      notas: 'Anúncios dos partidos antes da entrega da proposta.'
    },
    F_RTP_SS: {
      titulo: 'Governo prevê excedente da Segurança Social acima dos 8 300 M€ em 2027',
      entidade: 'RTP / Lusa',
      url: 'https://www.rtp.pt/noticias/economia/governo-preve-excedente-da-seguranca-social-acima-dos-8300-me-em-2027_n1770437',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Cita o Relatório: contribuições 34 895,9 M€; pensões 26 429,8 M€; excedente 8 382,7 M€; PSU 734,3 M€ (contabilidade pública).'
    },
    F_ECO_FIN: {
      titulo: 'Famílias "emprestam" 3,2 mil milhões ao Estado. Certificados do Tesouro ainda não convencem',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/10/08/familias-emprestam-32-mil-milhoes-ao-estado-certificados-do-tesouro-ainda-nao-convencem/',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Plano de financiamento: emissão líquida de 16,7 mil M€; OT 10,8 mil M€; reembolsos FEEF/MEEF de 3 mil M€.'
    },
    F_RTP_INV: {
      titulo: 'Ministro das Finanças entregou proposta de Orçamento do Estado na Assembleia da República',
      entidade: 'RTP',
      url: 'https://www.rtp.pt/noticias/politica/governo-apresenta-proposta-de-orcamento-do-estado-para-2027_e1770215',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Investimento público de 2,8% do PIB em 2027 (4,3% em 2026); receita do ISP; programas de Justiça e Ambiente.'
    },
    F_ECO_DEF: {
      titulo: 'OE 2027. Defesa vai atingir 2,15% do PIB',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/10/08/oe-2027-defesa-vai-atingir-215-do-pib/',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Programa Defesa: 3 798,8 M€; despesa em defesa ≈ 2,15% do PIB (critério NATO).'
    },
    F_NAM_SAUDE: {
      titulo: 'Redução de 1,5% no orçamento da Saúde no OE2027',
      entidade: 'Notícias ao Minuto / Lusa',
      url: 'https://www.noticiasaominuto.com/pais/3063545/reducao-de-1-5-no-orcamento-da-saude-no-oe2027',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'oficial-indireto',
      notas: 'Programa Saúde: 17 858,4 M€ (2027) vs. 18 125,9 M€ (2026); investimento de 1 022 para 678 M€.'
    },
    F_JE_IMOVEIS: {
      titulo: 'OE2027: Governo prevê encaixar 530 milhões com venda de imóveis',
      entidade: 'Jornal Económico',
      url: 'https://jornaleconomico.sapo.pt/noticias/oe2027-governo-preve-encaixar-530-milhoes-com-venda-de-imoveis/',
      publicacao: '2026-10', consulta: '2026-10-28', tipo: 'oficial-indireto',
      notas: 'Valor retirado do título da notícia; o texto não foi lido.'
    },
    F_DN_CHEGA: {
      titulo: 'Chega propõe IVA zero nos alimentos essenciais, redução do IVA nos combustíveis e fim das portagens nas pontes 25 de Abril e Vasco da Gama',
      entidade: 'Diário de Notícias',
      url: 'https://www.dn.pt/pol%C3%ADtica/chega-prope-iva-zero-nos-alimentos-descida-nos-combustveis-e-fim-das-portagens-no-tejo',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'imprensa', notas: 'Anúncio partidário.'
    },
    F_DN_LIVRE: {
      titulo: 'Livre quer passe nacional alargado, subida do abono e lares estatais no OE2027',
      entidade: 'Diário de Notícias',
      url: 'https://www.dn.pt/pol%C3%ADtica/livre-quer-passe-nacional-alargado-subida-do-abono-e-lares-estatais-no-oe2027',
      publicacao: '2026-10', consulta: '2026-10-24', tipo: 'imprensa', notas: 'Anúncio partidário.'
    },
    F_DN_PCP: {
      titulo: 'PCP sem "ilusões" no Orçamento do Estado de 2027 apela a subidas de salário, pensões e mais creches',
      entidade: 'Diário de Notícias',
      url: 'https://www.dn.pt/pol%C3%ADtica/pcp-sem-iluses-no-oramento-do-estado-de-2027-apela-a-subidas-de-salrio-penses-e-mais-creches',
      publicacao: '2026-09', consulta: '2026-10-24', tipo: 'imprensa', notas: 'Anúncio partidário, sem montantes.'
    },
    F_RTP_PS: {
      titulo: 'OE2027: PS impõe quatro exigências',
      entidade: 'RTP',
      url: 'https://www.rtp.pt/noticias/economia/oe2027-ps-impoe-quatro-exigencias_n1764315',
      publicacao: '2026-09', consulta: '2026-10-24', tipo: 'imprensa', notas: 'Condições do PS para viabilizar o orçamento.'
    },
    F_JPN_PROP: {
      titulo: 'PS e Chega querem travar atualização das propinas prevista no OE2027',
      entidade: 'JPN',
      url: 'https://www.jpn.up.pt/2026/10/19/ps-e-chega-querem-travar-o-descongelamento-das-propinas-previsto-no-oe2027',
      publicacao: '2026-10-19', consulta: '2026-10-28', tipo: 'imprensa', notas: 'Anúncio partidário.'
    },
    F_RTP_REAC: {
      titulo: 'OE2027: Governo elogia contas sólidas, oposição critica proposta',
      entidade: 'RTP',
      url: 'https://www.rtp.pt/noticias/economia/oe2027-governo-elogia-contas-solidas-oposicao-critica-proposta_n1770470',
      publicacao: '2026-10-08', consulta: '2026-10-24', tipo: 'imprensa', notas: 'Reações dos partidos à proposta.'
    },
    F_ECO_PROP: {
      titulo: 'Partidos apresentam 2.847 propostas de alteração ao Orçamento. Novo máximo histórico',
      entidade: 'ECO (com Lusa)', url: 'https://eco.sapo.pt/2026/11/06/partidos-apresentam-2-847-propostas-de-alteracao-ao-orcamento-novo-maximo-historico/',
      publicacao: '2026-11-06', consulta: '2026-11-10', tipo: 'imprensa',
      notas: 'Propostas de alteração entregues até 6 nov. 2026 (Chega 711, PCP 650, Livre 504, BE 368, PS 195, JPP 164, PAN 125, PSD/CDS 81, IL 50). Resumo jornalístico; não substitui os textos publicados pela Assembleia da República.'
    },
    F_RTP_ALT: {
      titulo: 'Alterações ao Orçamento. AD admite novo "bónus" nas pensões, Chega insiste na descida da idade da reforma',
      entidade: 'RTP (com Lusa)', url: 'https://www.rtp.pt/noticias/economia/alteracoes-ao-orcamento-ad-admite-novo-bonus-nas-pensoes-chega-insiste-na-descida-da-idade-da-reforma_n1777449',
      publicacao: '2026-11-06', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Propostas de alteração de PSD/CDS, PS, Chega, PCP e PAN.'
    },
    F_SAB_CHEGA: {
      titulo: 'Chega insiste na descida da idade da reforma e do IVA dos combustíveis',
      entidade: 'Sábado (Lusa)', url: 'https://www.sabado.pt/portugal/detalhe/chega-insiste-na-descida-da-idade-da-reforma-e-do-iva-dos-combustiveis',
      publicacao: '2026-11-06', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Propostas de alteração do Chega.'
    },
    F_CM_IL: {
      titulo: 'IL propõe alterações ao OE2027 para "aliviar custo de vida" focadas na habitação',
      entidade: 'Correio da Manhã', url: 'https://www.cmjornal.pt/politica/detalhe/il-propoe-alteracoes-ao-oe2027-para-aliviar-custo-de-vida-focadas-na-habitacao',
      publicacao: '2026-11', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Propostas de alteração da IL.'
    },
    F_RTP_BE: {
      titulo: 'BE avança com 30 propostas para habitação e regresso do "autovoucher" nos combustíveis',
      entidade: 'RTP', url: 'https://www.rtp.pt/noticias/especiais/be-avanca-com-30-propostas-para-habitacao-e-regresso-do-autovoucher-nos-combustiveis_e1777371',
      publicacao: '2026-11', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Propostas de alteração do BE.'
    },
    F_DNOT_JPP: {
      titulo: 'JPP quer reforço de 35,4 milhões de euros para municípios da Madeira e dos Açores',
      entidade: 'DNoticias.pt', url: 'https://www.dnoticias.pt/2026/11/4/511613-jpp-quer-reforco-de-354-milhoes-de-euros-para-municipios-da-madeira-e-dos-acores/',
      publicacao: '2026-11-04', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Proposta de alteração do JPP.'
    },
    F_FORBES_GEN: {
      titulo: 'OE2027: Proposta aprovada na generalidade por PSD e CDS-PP com abstenções de PS, PAN e JPP',
      entidade: 'Forbes Portugal (Lusa)', url: 'https://www.forbespt.com/?p=198109',
      publicacao: '2026-10-28', consulta: '2026-11-10', tipo: 'imprensa', notas: 'Votação na generalidade: a favor PSD e CDS-PP; abstenção PS, PAN, JPP; contra Chega, IL, Livre, PCP, BE.'
    },
    F_CODIGO_CONTRIB: {
      titulo: 'Código dos Regimes Contributivos do Sistema Previdencial de Segurança Social — taxa contributiva global do regime geral',
      entidade: 'Diário da República',
      url: null,
      publicacao: '2009', consulta: '2026-10-28', tipo: 'oficial',
      notas: 'Lei n.º 110/2009 (Código Contributivo). Taxa global do regime geral: 34,75% (23,75% entidade empregadora + 11% trabalhador). Referência normativa estável; o endereço exato no Diário da República não foi verificado neste projeto (pendente).'
    },
    /* ---- Etapa 7: parâmetros fiscais e contributivos (v9) ---- */
    F_PPL: {
      titulo: 'Proposta de Lei do Orçamento do Estado para 2027 (artigos 60.º e seguintes: alterações ao Código do IRS)',
      entidade: 'Presidência do Conselho de Ministros / Assembleia da República',
      url: null,
      publicacao: '2026-10-08', consulta: '2026-10-31', tipo: 'oficial',
      notas: 'Ficheiro anexado pelo utilizador (282 páginas), lido em texto. Artigo 60.º: nova tabela do artigo 68.º (9 escalões, taxas normais e médias), taxa adicional de solidariedade (artigo 68.º-A) e valor de referência do mínimo de existência (artigo 70.º, n.º 1). É uma proposta: não está aprovada.'
    },
    F_PORT455: {
      titulo: 'Portaria n.º 455/2026/1, de 13 de outubro — coeficiente de atualização dos escalões do IRS',
      entidade: 'Ministério das Finanças (Diário da República, 1.ª série, n.º 198)',
      url: null,
      publicacao: '2026-10-13', consulta: '2026-10-31', tipo: 'oficial',
      notas: 'Ficheiro anexado pelo utilizador. Deflator do PIB +3,4124%, PIB por trabalhador +0,4567%, coeficiente de atualização 1,0388 (artigo 68.º-B do Código do IRS).'
    },
    F_CIRS: {
      titulo: 'Código do IRS (versão republicada) — artigos 25.º, 31.º, 53.º, 68.º-B, 69.º, 70.º, 78.º-A e 78.º-B',
      entidade: 'Autoridade Tributária e Aduaneira (Portal das Finanças)',
      url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs68b.aspx',
      publicacao: 'em vigor', consulta: '2026-10-31', tipo: 'oficial',
      notas: 'Dedução específica de 8,54 × IAS (art. 25.º, n.º 1, a), ou as contribuições, se superiores (n.º 2); pensões (art. 53.º); coeficientes do regime simplificado e regra dos 15% (art. 31.º); quociente conjugal (art. 69.º); mínimo de existência por abatimento ao rendimento (art. 70.º, n.ºs 2 a 4); 600 € por dependente, +126 € até 3 anos, +300 € do segundo dependente até 6 anos (art. 78.º-A); despesas gerais familiares, limite de 250 € por sujeito passivo (art. 78.º-B).'
    },
    F_CIRS68_2026: {
      titulo: 'Código do IRS — artigo 68.º (taxas gerais em vigor em 2026)',
      entidade: 'Autoridade Tributária e Aduaneira (Portal das Finanças)',
      url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/pages/irs68.aspx',
      publicacao: 'em vigor desde 2026-01-01', consulta: '2026-11-01', tipo: 'oficial',
      notas: 'Redação da Lei n.º 73-A/2025, de 30 de dezembro (Orçamento do Estado para 2026): até 8 342 € 12,5%; até 12 587 € 15,7%; até 17 838 € 21,2%; até 23 089 € 24,1%; até 29 397 € 31,1%; até 43 090 € 34,9%; até 46 566 € 43,1%; até 86 634 € 44,6%; acima 48%.'
    },
    F_CIRS68A_2026: {
      titulo: 'Código do IRS — artigo 68.º-A (taxa adicional de solidariedade em vigor)',
      entidade: 'Autoridade Tributária e Aduaneira (Portal das Finanças)',
      url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs68a.aspx',
      publicacao: 'em vigor', consulta: '2026-11-01', tipo: 'oficial',
      notas: '2,5% sobre a parte do rendimento coletável entre 80 000 € e 250 000 €; 5% acima de 250 000 €. A proposta para 2027 sobe o limiar para 89 995 € (RTP, 2026-10-08).'
    },
    F_CIRS70_2026: {
      titulo: 'Código do IRS — artigo 70.º, n.º 1 (mínimo de existência em vigor em 2026)',
      entidade: 'Informador Fiscal (texto do Código do IRS)',
      url: 'https://informador.pt/legislacao/lexit/codigos/direito-fiscal/codigo-do-irs/capitulo-iii-taxas/artigo-70-o-minimo-de-existencia/',
      publicacao: 'em vigor desde 2026-01-01', consulta: '2026-11-01', tipo: 'secundaria',
      notas: 'Valor de referência: o maior entre 12 880 € e 1,5 × 14 × IAS, na redação da Lei n.º 73-A/2025, de 30 de dezembro (antes: 12 180 €).'
    },
    F_CIRC_87A: {
      titulo: 'Código do IRC — artigo 87.º-A (derrama estadual)',
      entidade: 'Autoridade Tributária e Aduaneira (Portal das Finanças)',
      url: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/CIRC_2R/Pages/irc87a.aspx',
      publicacao: 'em vigor', consulta: '2026-10-31', tipo: 'oficial',
      notas: 'Sobre a parte do lucro tributável: 3% de 1,5 a 7,5 M€; 5% de 7,5 a 35 M€; 9% acima de 35 M€.'
    },
    F_PWC_IRC: {
      titulo: 'IRC — Redução das taxas gerais de IRC (Lei n.º 64/2025)',
      entidade: 'PwC Portugal (Inforfisco)',
      url: 'https://www.pwc.pt/pt/pwcinforfisco/flash/irc/reducao-taxas-gerais-irc.html',
      publicacao: '2025-11', consulta: '2026-10-31', tipo: 'consultora',
      notas: 'Taxa geral de 19% (2026), 18% (2027), 17% (2028); 15% sobre os primeiros 50 000 € de lucro tributável das PME e small mid caps.'
    },
    F_PWC_SS: {
      titulo: 'Guia Fiscal 2026 — Segurança Social',
      entidade: 'PwC Portugal',
      url: 'https://www.pwc.pt/pt/pwcinforfisco/guia-fiscal/2026/seguranca-social.html',
      publicacao: '2026', consulta: '2026-10-31', tipo: 'consultora',
      notas: 'Regime geral: 23,75% entidade empregadora e 11% trabalhador. Independentes: 21,4%. IAS de 2026: 537,13 €.'
    },
    F_ISS_TI: {
      titulo: 'Perguntas frequentes — novo regime dos trabalhadores independentes',
      entidade: 'Instituto da Segurança Social, I.P.',
      url: 'https://seg-social.pt/documents/10152/14965/1009+Trabalhador+independente+-+novo+regime+-+Perguntas+Frequentes/9b8e7299-98c0-4d5b-9556-2e650604b72a',
      publicacao: '2023-06-02', consulta: '2026-10-31', tipo: 'oficial',
      notas: 'Taxa de 21,4% (25,2% para empresários em nome individual); rendimento relevante de 70% das prestações de serviços e 20% das vendas de bens; contribuição mínima de 20 € por mês; base limitada a 12 × IAS por mês.'
    },

    /* ---------- Orçamento aprovado em votação final global (24 nov. 2026) ---------- */
    F_AP_CM: {
      titulo: 'OE2027: Governo prevê défice de 0,2% do PIB com impacto das alterações aprovadas',
      entidade: 'Correio da Manhã / Lusa',
      url: 'https://www.cmjornal.pt/politica/detalhe/oe2027-governo-preve-defice-de-0-2-do-pib-com-impacto-das-alteracoes-aprovadas',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'oficial-indireto',
      notas: 'Quadro revisto enviado pelo Ministério das Finanças ao Parlamento: receita de 143 356 para 142 656 M€ (41,9% do PIB), despesa de 143 081 para 143 181 M€ (42% do PIB), saldo de +275 M€ (0,1%) para −525 M€ (−0,2%); ISP 3 296 M€ (−8,7%); IVA 200 M€ abaixo da proposta.'
    },
    F_AP_FORBES: {
      titulo: 'OE2027: votação final global confirma aprovação. Bruxelas alerta para aumento da despesa acima do recomendado',
      entidade: 'Forbes Portugal',
      url: 'https://www.forbespt.com/oe2027-votacao-final-global-confirma-aprovacao-bruxelas-alerta-para-aumento-da-despesa-acima-do-recomendado/',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'oficial-indireto',
      notas: 'Votação: a favor PSD e CDS-PP; abstenção PS e JPP; contra Chega, IL, Livre, PCP, BE e PAN. Impacto de 800 M€ segundo o Ministro das Finanças. Comissão Europeia: proposta conforme ao Pacto, com risco de exceder o crescimento máximo recomendado da despesa líquida.'
    },
    F_AP_ECO: {
      titulo: 'Orçamento do Estado para 2027 aprovado em votação final graças à abstenção do PS',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/11/24/orcamento-do-estado-para-2027-aprovado-em-votacao-final-gracas-a-abstencao-do-ps/',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'oficial-indireto',
      notas: 'Receita fiscal revista: 69 972 M€ (+3,2% face a 2026; antes +4,2%). ISP 3 296 M€ (−8,7%). IVA 30 083 M€ (+4,6%; antes +5,5%).'
    },
    F_AP_JE_ISP: {
      titulo: 'Receita do ISP baixa 500 milhões de euros após travão da oposição',
      entidade: 'Jornal Económico / Lusa',
      url: 'https://jornaleconomico.sapo.pt/noticias/receita-do-isp-baixa-500-milhoes-de-euros-apos-travao-da-oposicao/',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'oficial-indireto',
      notas: 'Proposta do PS: as taxas máximas do ISP em 2027 ficam nas que vigorarem a 31 de dezembro de 2026; subir exige lei do Parlamento. Previsão de 3 796 M€ (+5,2%) revista para 3 296 M€ (−8,7%). IRS, IRC, ISV, IUC, tabaco e selo iguais à proposta; IVA −0,7%.'
    },
    F_AP_ED: {
      titulo: 'PS viabiliza, Chega contraria e Governo faz novas contas: Orçamento do Estado aprovado com 343 alterações e previsão de défice',
      entidade: 'Executive Digest',
      url: 'https://executivedigest.sapo.pt/ps-viabiliza-chega-contraria-e-governo-faz-novas-contas-orcamento-do-estado-aprovado-com-343-alteracoes-e-previsao-de-defice/',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'imprensa',
      notas: '343 propostas aprovadas (273 da oposição) em quase 2 900: PS 108, PSD e CDS-PP 70, Chega 57, BE 33, PCP 26, Livre 21, PAN 12, JPP 11, IL 5. Receita −700 M€ (ISP −500, IVA −200), despesa +100 M€.'
    },
    F_AP_RTP: {
      titulo: 'Proposta de Orçamento do Estado para 2027 aprovada em votação final global',
      entidade: 'RTP',
      url: 'https://www.rtp.pt/noticias/economia/orcamento-do-estado-para-2027-submetido-a-votacao-final-global-no-parlamento_e1781227',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'Margem orçamental antes das alterações de cerca de 200 M€. O PS contesta a atribuição do impacto ao ISP. Reforço de 110 M€ para o INEM; suplementos da PSP e GNR; IRS reduzido para pensionistas emigrantes que regressem.'
    },
    F_AP_NEG: {
      titulo: 'As principais alterações do OE 2027 que vai a votação final',
      entidade: 'Jornal de Negócios',
      url: 'https://www.jornaldenegocios.pt/economia/financas-publicas/orcamento-do-estado/detalhe/as-principais-alteracoes-do-oe-2027-que-vai-a-votacao-final',
      publicacao: '2026-11-23', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'Lista de alterações aprovadas por tema e proponente. Rejeitadas as normas do Governo sobre alterações orçamentais no capítulo 60 e na dotação centralizada das Finanças.'
    },
    F_AP_NEG2: {
      titulo: 'IVA zero no cabaz alimentar aprovado por PS e Chega. Benefícios em IRS para "renda moderada" revogados',
      entidade: 'Jornal de Negócios',
      url: 'https://www.jornaldenegocios.pt/economia/financas-publicas/orcamento-do-estado/detalhe/impostos-e-habitacao-marcam-segundo-dia-de-debate-e-votacao-do-oe-na-especialidade',
      publicacao: '2026-11-19', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'Chumbada a descida das taxas do ISP (equivalente a IVA de 13%) e a suspensão da descida do IRC proposta pelo PS. Aprovado o prolongamento dos limites máximos do ISP até 31 de dezembro de 2027.'
    },
    F_AP_OBS: {
      titulo: 'IVA zero nos alimentos, subidas no ISP na AR, isenção nas mais-valias: PS já transformou o Orçamento para 2027 com ajuda do Chega',
      entidade: 'Observador',
      url: 'https://observador.pt/especiais/iva-zero-nos-alimentos-subidas-no-isp-na-ar-isencao-nas-mais-valias-ps-ja-transformou-o-orcamento-para-2027-com-ajuda-do-chega/',
      publicacao: '2026-11-20', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'Votações de 19 de novembro: 105 alterações aprovadas. Freguesias +44 M€; bombeiros ≈ +3,5 M€.'
    },
    F_AP_OBS_IVA: {
      titulo: 'Fraude nos combustíveis. Alteração ao IVA que ia dar mais 300 milhões de receita em 2027 suspensa até ao aval de Bruxelas',
      entidade: 'Observador',
      url: 'https://observador.pt/2026/11/25/fraude-nos-combustiveis-alteracao-ao-iva-que-ia-dar-mais-300-milhoes-de-receita-em-2027-suspenso-ate-ao-aval-de-bruxelas/',
      publicacao: '2026-11-25', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'A nova regra do IVA nos combustíveis só entra em vigor depois de autorização do Conselho da UE. O Governo manteve os 300 M€ nas contas. A quebra de 200 M€ no IVA é atribuída ao IVA zero no cabaz.'
    },
    F_AP_EURONEWS: {
      titulo: 'Há um novo OE2027? Principais alterações aprovadas mexem na habitação, pensões, alimentação e propinas',
      entidade: 'Euronews',
      url: 'https://pt.euronews.com/2026/11/24/ha-um-novo-oe2027-principais-alteracoes-aprovadas-mexem-na-habitacao-pensoes-alimentacao-e',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'imprensa',
      notas: '343 alterações aprovadas em 2 864 apresentadas. Propinas de 2027/2028 com teto igual aos valores de 2026/2027.'
    },
    F_AP_DN: {
      titulo: 'OE2027. Proposta aprovada esta terça-feira em votação final global após várias alterações à revelia do Governo',
      entidade: 'Diário de Notícias',
      url: 'https://www.dn.pt/pol%C3%ADtica/oe2027-proposta-aprovada-esta-tera-feira-em-votao-final-global-aps-vrias-alteraes-revelia-do-governo',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'imprensa',
      notas: 'Limites ao acesso do Governo ao saldo dos ativos financeiros; bónus de pensões convertido em atualização permanente; INEM +110 M€; vistos gold em investigação de 500 mil para 250 mil euros.'
    },
    F_AP_VISAO: {
      titulo: 'OE2027: Governo diz que alterações de 800 milhões levam contas a défice',
      entidade: 'Visão / Lusa',
      url: 'https://visao.pt/atualidade/economia/2026-11-24-oe2027-governo-diz-que-alteracoes-de-800-milhoes-levam-contas-a-defice/',
      publicacao: '2026-11-24', consulta: '2026-12-02', tipo: 'oficial-indireto',
      notas: 'O Governo entregou 138 normas; o Parlamento acrescentou 220, 130 do PS ou do Chega (Secretário de Estado do Orçamento).'
    },

    /* ---------- Depois da votação: redação final, decreto e execução (consulta a 11 dez. 2026) ---------- */
    F_AP_DAR_ECO: {
      titulo: 'Decreto do OE2027 publicado no Diário da Assembleia da República',
      entidade: 'ECO / Lusa',
      url: 'https://eco.sapo.pt/2026/12/11/decreto-do-oe2027-publicado-no-diario-da-assembleia-da-republica/',
      publicacao: '2026-12-11', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Redação final aprovada a 10 de dezembro na comissão de Orçamento e Finanças; prazo de reclamações reduzido de três dias para um (requerimento do PSD, aprovado por unanimidade); envio para Belém na terça-feira. O Chega viabilizou a redação final com uma declaração anexa à ata, sem força vinculativa; o artigo 106.º (IVA zero) manteve a formulação aprovada.'
    },
    F_AP_DAR_OBS: {
      titulo: 'OE27. Decreto publicado no Diário da Assembleia da República',
      entidade: 'Observador / Lusa',
      url: 'https://observador.pt/2026/12/11/oe2027-decreto-publicado-no-diario-da-assembleia-da-republica/',
      publicacao: '2026-12-11', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Decreto assinado pelo Presidente da Assembleia. A redação final harmoniza as normas aprovadas na especialidade, corrige gralhas e faz revisão linguística. O Presidente da República tem 20 dias a contar da receção para promulgar ou vetar, ou 8 dias para pedir a fiscalização preventiva; entrada em vigor a 1 de janeiro de 2027.'
    },
    F_AP_DN_RF: {
      titulo: 'Chega faz última tentativa para inscrever IVA Zero no OE2027 antes do envio para Belém',
      entidade: 'Diário de Notícias',
      url: 'https://www.dn.pt/pol%C3%ADtica/chega-quer-colocar-iva-zero-num-artigo-autnomo-e-mudar-redao-final-do-oramento-do-estado',
      publicacao: '2026-12-08', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Requerimento do Chega para passar o IVA zero para um artigo autónomo na redação final. A redação final tem de ser fixada sem votos contra. Prazos do Presidente: 20 dias para promulgar ou vetar, 8 dias para pedir fiscalização preventiva; o Tribunal Constitucional tem, em regra, 25 dias.'
    },
    F_AP_DN_CHEGA: {
      titulo: 'Chega apresenta projeto de lei para aplicar IVA zero ao mesmo cabaz alimentar de 2023',
      entidade: 'Diário de Notícias / Lusa',
      url: 'https://www.dn.pt/pol%C3%ADtica/chega-apresenta-projeto-de-lei-para-aplicar-iva-zero-ao-mesmo-cabaz-alimentar-de-2023',
      publicacao: '2026-11-27', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Projeto de lei do Chega com a lista de 2023, para vigorar de 1 de janeiro a 31 de março de 2027. O primeiro-ministro disse a 25 de novembro, na RTP, que o Governo não vai implementar o IVA zero, que considera interferência na esfera executiva e meras recomendações. O PS remete para a lista de 44 bens de 2023.'
    },
    F_AP_CJ_GOV: {
      titulo: 'Governo recusa aplicar medidas do PS e Chega no OE2027',
      entidade: 'ComparaJá (resumo de imprensa)',
      url: 'https://www.comparaja.pt/financas-pessoais/noticias/governo-recusa-aplicar-medidas-do-ps-e-chega-no-oe2027',
      publicacao: '2026-12-04', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'O Governo não vai definir o cabaz do IVA zero nem concretizar a revogação da taxa de 10% para as rendas moderadas; entende que nem todas as normas que mandam o Executivo agir são vinculativas. Sem intenção, nesta fase, de recorrer ao Tribunal Constitucional. Debate de urgência pedido pelo Chega a 3 de dezembro; projetos do BE e do JPP para definir a lista. Página de um comparador comercial que resume notícias (cita o ECO).'
    },
    F_AP_FORBES_ESP: {
      titulo: 'OE2027: O que foi votado e aprovado na especialidade',
      entidade: 'Forbes Portugal',
      url: 'https://www.forbespt.com/oe2027-o-que-foi-votado-e-aprovado-na-especialidade/',
      publicacao: '2026-11-19', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Chave Sénior e habitação pública para profissionais essenciais (Chega), aprovados com a mudança de voto do PSD; dedução dos bilhetes de cinema (PS); englobamento dos ganhos de jogos online (Livre). O ministro da Presidência disse que o pacote do PS podia levar o défice a 0,3% do PIB.'
    },
    F_AP_SIMULA: {
      titulo: 'Orçamento de 2027 aprovado: o que muda no IRS e nas famílias',
      entidade: 'Simula.pt',
      url: 'https://simula.pt/noticias/orcamento-2027-aprovado-votacao-final/',
      publicacao: '2026-11-25', consulta: '2026-12-11', tipo: 'imprensa',
      notas: 'Leitura das propostas de alteração aprovadas (Proposta de Lei n.º 110/XVII/2.ª): despesas de educação com serviços de ama; IVA zero (proposta 2090C); Chave Sénior (564C); conversão do suplemento de pensões em atualização (1960C). Entrada em vigor a 1 de janeiro de 2027. Anterior à redação final.'
    },

    /* ---------- Despesa por residente (consulta a 12 dez. 2026) ---------- */
    F_POP_ECO: {
      titulo: 'Mais residentes, menos PIB per capita. Portugal cai no ranking europeu',
      entidade: 'ECO (dados do INE)',
      url: 'https://eco.sapo.pt/2026/06/23/mais-residentes-menos-pib-per-capita-portugal-cai-no-ranking-europeu/',
      publicacao: '2026-06-23', consulta: '2026-12-12', tipo: 'oficial-indireto',
      notas: 'INE: 11 424 031 residentes a 31 de dezembro de 2025; série revista desde 2021 com dados administrativos da AIMA.'
    },
    F_POP_PORDATA: {
      titulo: 'População residente, média anual: total e por sexo',
      entidade: 'PORDATA (INE)',
      url: 'https://www.pordata.pt/en/portugal/annual+average+resident+population+total+and+by+sex-6',
      publicacao: '2026-08-05', consulta: '2026-12-12', tipo: 'oficial-indireto',
      notas: 'Milhares: 2015 10 381,8 … 2024 11 295,8; 2025 11 405,6. 2021–2024 revistos pelo INE a 22 de junho de 2026.'
    },
    F_IRS_GOV: {
      titulo: 'Campanha de IRS: mais de 6 milhões de declarações entregues',
      entidade: 'Governo de Portugal',
      url: 'https://portugal.gov.pt/gc25/comunicacao/comunicados/campanha-de-irs-mais-de-6-milhoes-de-declaracoes-entregues',
      publicacao: '2025-07-03', consulta: '2026-12-12', tipo: 'oficial',
      notas: 'Cerca de 6,3 milhões de declarações de IRS entregues até 30 de junho de 2025 (rendimentos de 2024).'
    },
    F_OAR27: {
      titulo: 'Orçamento da Assembleia da República 2027 (proposta)',
      entidade: 'Assembleia da República',
      url: 'https://www.parlamento.pt/GestaoAR/Documents/oar/PropostaOrcamentoAR2027.pdf',
      publicacao: '2026', consulta: '2026-12-12', tipo: 'oficial',
      notas: 'Despesa total 191 622 725 €; transferências do OE 191 097 225 € (+28,8%): 141 333 916 € para a Assembleia, 27 796 563 € para entidades autónomas e 21 966 746 € de subvenções aos partidos.'
    },
    F_OS_LUSA: {
      titulo: 'OE2027: Parlamento e Constitucional com dotação maior, Presidência desce',
      entidade: 'Rádio Comercial / Lusa',
      url: 'https://radiocomercial.pt/noticia/oe2027-dotacao-do-parlamento-e-tribunal-constitucional-sobe-e-da-presidencia-desce',
      publicacao: '2026-10-08', consulta: '2026-12-12', tipo: 'oficial-indireto',
      notas: 'Assembleia da República 191,1 M€ (148,4 M€ em 2026, +28,8%); Presidência da República 22,19 M€ (22,39 M€ em 2026); Tribunal Constitucional 10,7 M€ (+2,2%).'
    },
    F_COFOG_PORDATA: {
      titulo: 'Despesas das Administrações Públicas: total e por funções',
      entidade: 'PORDATA (INE)',
      url: 'https://www.pordata.pt/portugal/despesas+das+administracoes+publicas+total+e+por+funcoes-3699',
      publicacao: '2026-03-30', consulta: '2026-12-12', tipo: 'oficial-indireto',
      notas: 'Milhões de euros, 2015–2024 (2024 provisório), dez funções da COFOG. Total de 2024: 122 805,3 M€.'
    },
    F_COFOG_PORDATA_PIB: {
      titulo: 'Despesas das Administrações Públicas em % do PIB: total e por funções',
      entidade: 'PORDATA (INE)',
      url: 'https://www.pordata.pt/portugal/despesas+das+administracoes+publicas+em+percentagem+do+pib+total+e+por+funcoes-3700',
      publicacao: '2026-09-23', consulta: '2026-12-12', tipo: 'oficial-indireto',
      notas: '% do PIB, 2015–2024 (2024 provisório). Total de 2024: 42,2%.'
    },
    /* ---------- Promulgação e IAS de 2027 (consulta a 28 dez. 2026) ---------- */
    F_AP_PR: {
      titulo: 'Presidente da República promulga Lei do Orçamento do Estado para 2027 e requer a fiscalização sucessiva de normas ao Tribunal Constitucional',
      entidade: 'Presidência da República',
      url: 'https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/12/presidente-da-republica-promulga-lei-do-orcamento-do-estado-para-2027-e-requer-a-fiscalizacao-sucessiva-de-normas-ao-tribunal-constitucional/',
      publicacao: '2026-12-23', consulta: '2026-12-28', tipo: 'oficial',
      notas: 'Promulgação e anúncio do pedido de fiscalização sucessiva do artigo 106.º, n.º 1 (IVA zero e rendas moderadas), do artigo 10.º, n.ºs 34 a 36, do Código do IRS na redação do artigo 92.º (mais-valias da habitação) e do artigo 342.º, n.º 1 (touradas na RTP).'
    },
    F_AP_PROM_ECO: {
      titulo: 'Seguro promulga Orçamento, mas vai enviar IVA zero, mais-valias e touradas para o Constitucional',
      entidade: 'ECO',
      url: 'https://eco.sapo.pt/2026/12/23/seguro-promulga-orcamento-para-2027-mas-leva-normas-ao-constitucional/',
      publicacao: '2026-12-23', consulta: '2026-12-28', tipo: 'imprensa',
      notas: 'O decreto chegou a Belém a 15 de dezembro. O pedido ao Tribunal Constitucional só pode ser formalizado depois da publicação em Diário da República.'
    },
    F_AP_PROM_IDEAL: {
      titulo: 'OE2027 promulgado – mas PR pede fiscalização das mais-valias imobiliárias',
      entidade: 'Idealista / Lusa',
      url: 'https://www.idealista.pt/news/imobiliario/habitacao/2026/12/23/79747-oe2027-promulgado-mas-pr-pede-fiscalizacao-das-mais-valias-imobiliarias',
      publicacao: '2026-12-23', consulta: '2026-12-28', tipo: 'imprensa',
      notas: 'Confirma a chegada do decreto a Belém a 15 de dezembro.'
    },
    F_AP_PROM_NAM: {
      titulo: 'Após o Orçamento do Estado para 2027 promulgado, o que se segue? Entenda',
      entidade: 'Notícias ao Minuto',
      url: 'https://www.noticiasaominuto.com/politica/3104725/apos-o-orcamento-do-estado-para-2027-promulgado-o-que-se-segue-entenda',
      publicacao: '2026-12-24', consulta: '2026-12-28', tipo: 'imprensa',
      notas: 'Passos seguintes: referenda, publicação e entrada em vigor a 1 de janeiro de 2027. A fiscalização sucessiva não impede a entrada em vigor e o Tribunal Constitucional não tem prazo fixo.'
    },
    F_IAS_2027: {
      titulo: 'Maior parte das pensões vai mesmo subir 3,4% em janeiro',
      entidade: 'Observador',
      url: 'https://observador.pt/2026/12/14/maior-parte-das-pensoes-de-reforma-vai-mesmo-subir-34-em-janeiro/',
      publicacao: '2026-12-14', consulta: '2026-12-28', tipo: 'imprensa',
      notas: 'IAS de 2027 calculado pelo Observador com a inflação definitiva de novembro do INE: 555,39 € (+18,26 €; +3,4%). Falta a portaria que fixa o valor; não a encontrámos à data da consulta.'
    },
    F_COFOG_EUROSTAT: {
      titulo: 'Government expenditure by function – COFOG (Statistics Explained)',
      entidade: 'Eurostat',
      url: 'https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Government_expenditure_by_function_%E2%80%93_COFOG',
      publicacao: '2026-08-20', consulta: '2026-12-12', tipo: 'oficial',
      notas: 'UE, 2024: despesa total 49,1% do PIB (8 855 mil M€); proteção social 19,6%, saúde 7,4%, serviços gerais 6,1%, assuntos económicos 5,3%, educação 4,8%, segurança 1,7%, defesa 1,5%, cultura 1,2%, ambiente 0,8%, habitação 0,7%.'
    },
    F_POP_EUROSTAT: {
      titulo: 'EU population increases for the 4th consecutive year',
      entidade: 'Eurostat',
      url: 'https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20250711-1',
      publicacao: '2025-07-11', consulta: '2026-12-12', tipo: 'oficial',
      notas: 'População da UE a 1 de janeiro de 2025: 450,4 milhões (+1 070 702 face a 2024).'
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = FONTES;
  else root.MF_FONTES = FONTES;
})(this);
