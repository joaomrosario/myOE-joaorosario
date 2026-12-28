/*
 * Testes de interface (opcional) — requer Playwright com Chromium.
 *   npm install playwright && npx playwright install chromium
 *   node tests/e2e.js [pasta-para-capturas]
 * Verifica: página de início, navegação 0–7, indicadores dinâmicos, controlos, cálculos, incompatibilidades,
 * persistência, etapas 6 e 7 (porta de confirmação, pacotes, seleção), exportação, impressão,
 * telemóvel (sem deslocamento horizontal), modo em moldura e ausência de erros de JavaScript.
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const URL_APP = process.env.APP_URL || ('file://' + (process.env.APP ? path.resolve(process.env.APP) : path.join(RAIZ, 'index.html'))); /* APP_URL=http://… testa através de um servidor (com os cabeçalhos de _headers) */ /* APP=dist/o-meu-orcamento-de-estado.html testa a versão num só ficheiro */
const SAIDA = process.argv[2] || path.join(RAIZ, 'tests', 'capturas');
fs.mkdirSync(SAIDA, { recursive: true });

const resultados = [];
async function teste(nome, fn) {
  try { await fn(); resultados.push({ nome, ok: true }); }
  catch (e) { resultados.push({ nome, ok: false, erro: e.message.split('\n')[0] }); }
}
function verdade(c, msg) { if (!c) throw new Error(msg || 'condição falsa'); }
function perto(a, b, msg, tol = 0.01) { if (Math.abs(a - b) > tol) throw new Error(`${msg || ''} esperado ${b}, obtido ${a}`); }
const semEsp = t => t.replace(/[\s  ]/g, '');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });

  const csp = [];
  page.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text()); });
  await page.goto(URL_APP);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#capa:not([hidden])');

  const estado = () => page.evaluate(() => JSON.parse(JSON.stringify(window.MF_APP.estado())));
  const res = () => page.evaluate(() => { const r = window.MF_APP.resultado(); return { S: r.S, R: r.R, D: r.D, dF: r.dF, divida: r.dividaPct, nec: r.necessidadeAdicional, n: r.nAtivas }; });
  const ir = n => page.click(`#navEtapas button[data-etapa="${n}"]`);
  async function slider(id, valor) {
    await page.$eval('#m_' + id, (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, String(valor));
  }

  await teste('Capa: aparece ao abrir, com a comparação entre a proposta e o Orçamento aprovado e sem barra de etapas', async () => {
    verdade(await page.isVisible('#capa') && await page.isHidden('.topo') && await page.isHidden('#conteudo') && await page.isHidden('.rodape'), 'só a capa');
    const t = semEsp(await page.textContent('#capa'));
    verdade(t.includes('OquemudounoOrçamento') && t.includes('Doexcedentede0,1%aodéficede0,2%doPIB.'), 'título e frase');
    for (const v of ['143356M€', '142656M€', '143081M€', '143181M€', '+275M€', '−525M€', '−800M€']) verdade(t.includes(v), 'valor na capa: ' + v);
    verdade(t.includes('Promulgadoa23dez.2026'), 'capa: situação do Orçamento');
    verdade(t.includes('afavorPSDeCDS-PP') && t.includes('abstençãoPSeJPP'), 'votação final global');
    verdade(t.length < 1050, 'pouca informação: ' + t.length + ' caracteres');
    verdade((await page.evaluate(() => location.hash)) === '', 'sem âncora na capa');
    await page.screenshot({ path: path.join(SAIDA, 'capa.png') });
    await page.evaluate(() => window.MF_APP.mostrarCapa(true));
    verdade((await page.evaluate(() => document.activeElement.id)) === 'capaAnalise', 'foco no botão principal (análise)');
    await page.keyboard.press('Tab');
    verdade((await page.evaluate(() => document.activeElement.id)) === 'capaSimulador', 'Tab: Abrir o simulador');
    await page.keyboard.press('Enter');
    verdade((await page.evaluate(() => window.MF_APP.estado().etapa)) === 0 && await page.isVisible('#etapa0'), 'Abrir o simulador → Início do simulador');
    verdade(semEsp(await page.textContent('#iniAprovado')).includes('−525M€'), 'Início do simulador mostra o Orçamento aprovado');
  });

  await teste('Capa: faixa da infografia com os valores por residente, ligação e regresso', async () => {
    const pi = await ctx.newPage();
    pi.on('pageerror', e => erros.push('infografia pageerror: ' + e.message));
    await pi.goto(URL_APP); await pi.waitForSelector('#capa:not([hidden])');
    const t = semEsp(await pi.textContent('#capaInfo'));
    verdade(t.includes('10872€') && t.includes('19684€'), 'valores por residente: ' + t);
    const h = await pi.getAttribute('#capaInfo', 'href');
    if (h === 'infografia/') {
      await pi.goto(new URL('infografia/' + (/^https?:/.test(URL_APP) ? '' : 'index.html'), pi.url()).href);
      const cab = semEsp(await pi.textContent('.capa .ue'));
      verdade(cab.includes('19684€') && (await pi.locator('#waffle i').count()) === 100, 'infografia desenhada com os mesmos valores');
      const soma = await pi.$$eval('#fatiaL b', bs => bs.reduce((a, b) => a + Number(b.textContent.replace(/[^\d]/g, '')), 0));
      verdade(Math.abs(soma - 10872) <= 4, 'a legenda soma o total: ' + soma);
      verdade((await pi.getAttribute('.volta', 'href')) === '../', 'ligação de regresso');
    } else verdade(h === 'https://myoe.joaorosario.pt/infografia/', 'ficheiro único: ligação ao site');
    await pi.close();
  });

  await teste('Análise: capa → análise com os números do quadro revisto, sem barra de etapas, e regresso ao simulador', async () => {
    const pa = await ctx.newPage();
    const errA = []; pa.on('pageerror', e => errA.push(e.message));
    await pa.goto(URL_APP); await pa.waitForSelector('#capa:not([hidden])');
    await pa.click('#capaAnalise');
    verdade(await pa.isVisible('#etapaAnalise') && await pa.isHidden('#capa') && await pa.isVisible('.topo') && await pa.isHidden('#navEtapas'), 'análise visível, sem barra de etapas');
    verdade((await pa.evaluate(() => location.hash)) === '#analise', 'âncora #analise');
    const tab = semEsp(await pa.textContent('#anTabela'));
    for (const v of ['142656M€', '143181M€', '−525M€', '−800M€', '3296M€', '30083M€', '69972M€', '84,7%']) verdade(tab.includes(v), 'tabela: ' + v);
    verdade((await pa.$$eval('#anVariacoes .an-var-c', e => e.length)) === 3, 'três variações (ISP, IVA, despesa)');
    verdade((await pa.$$eval('#anTemas li', e => e.length)) >= 15, 'alterações por tema');
    verdade((await pa.$$eval('#anFontes li', e => e.length)) >= 14, 'lista de fontes');
    verdade(await pa.$$eval('#etapaAnalise a[href^="http"]', as => as.every(a => a.target === '_blank' && /noopener/.test(a.rel))), 'ligações externas em nova janela');
    verdade((await pa.$$eval('#anCascata rect', e => e.length)) === 5, 'cascata com 5 barras');
    verdade((await pa.$$eval('#anProcesso li', e => e.length)) >= 8 && (await pa.$$eval('#anProcesso li.an-proc-previsto', e => e.length)) >= 2, 'processo legislativo com passos feitos e previstos');
    const ex = semEsp(await pa.textContent('#anExecucao'));
    verdade(ex.includes('−325M€') && ex.includes('IVAzero'), 'execução: cenário sem o IVA zero');
    verdade(semEsp(await pa.textContent('#anEstado')).includes('promulgadopeloPresidentedaRepúblicaa23dedezembro'), 'situação atualizada com a promulgação');
    verdade((await pa.$$eval('#pcProgramas .pc-bar', e => e.length)) === 10 && (await pa.$$eval('#pcCofog .pc-cf', e => e.length)) === 10 && (await pa.$$eval('#pcEvol .pc-ev', e => e.length)) === 10, 'por residente: programas, COFOG e evolução');
    verdade(semEsp(await pa.textContent('#pcProgramas')).includes('1563€') && semEsp(await pa.textContent('#pcOrgaos')).includes('16,73€'), 'por residente: saúde e Assembleia');
    await pa.click('#pcDiv [data-div="agregado"]');
    verdade(semEsp(await pa.textContent('#pcProgramas')).includes('poragregadoqueentregaIRS') && semEsp(await pa.textContent('#pcProgramas')).includes('2835€'), 'divisor por agregado');
    await pa.fill('#pcTalaoV', '1000');
    verdade((await pa.$$eval('#pcTalaoL li', e => e.length)) === 10 && semEsp(await pa.textContent('#pcTalaoL')).includes('404€'), 'talão reparte 1000 €');
    await pa.screenshot({ path: path.join(SAIDA, 'analise.png'), fullPage: true });
    await pa.click('#topoSimulador');
    await pa.waitForFunction(() => !document.getElementById('etapa0').hidden);
    verdade(await pa.isVisible('#navEtapas') && await pa.isHidden('#etapaAnalise'), 'cabeçalho: Simulador → Início com a barra de etapas');
    await pa.click('#topoAnalise'); await pa.waitForFunction(() => !document.getElementById('etapaAnalise').hidden);
    await pa.click('#marcaCapa');
    verdade(await pa.isVisible('#capa'), 'marca → capa');
    verdade(errA.length === 0, errA.join(' | '));
    await pa.close();
  });

  await teste('Análise → simulador: Comparador e etapa 7 abrem com o Orçamento aprovado; partidos com a linha do aprovado', async () => {
    const pa = await ctx.newPage();
    await pa.goto(URL_APP + '#analise'); await pa.waitForSelector('#etapaAnalise:not([hidden])');
    await pa.click('#anComparar');
    verdade((await pa.evaluate(() => window.MF_APP.estado().etapa)) === 4, 'etapa 4');
    verdade((await pa.inputValue('#e5A')) === 'referencia' && (await pa.inputValue('#e5B')) === 'aprovado', 'A = proposta, B = aprovado');
    const t = semEsp(await pa.textContent('#e5Tabela'));
    verdade(t.includes('142656M€') && t.includes('−525M€') && t.includes('−800M€'), 'comparação com os totais aprovados');
    verdade(semEsp(await pa.textContent('#e5Diferencas')).includes('quadrorevisto'), 'nota sobre o Orçamento aprovado');
    await pa.evaluate(() => window.MF_APP.abrirAnalise());
    await pa.click('#anImpacto');
    verdade((await pa.evaluate(() => window.MF_APP.estado().etapa)) === 7 && (await pa.inputValue('#impCenario')) === 'aprovado', 'etapa 7 com o Orçamento aprovado');
    verdade(semEsp(await pa.textContent('#impMedidasResumo')).includes('−525M€'), 'saldo do aprovado na etapa 7');
    await pa.evaluate(() => { window.MF_APP.estado().e5.revelar = true; window.MF_APP.irPara(5); });
    const l = await pa.$eval('#e6Tabela tr.linha-ap', tr => tr.textContent.replace(/[\s  ]/g, ''));
    verdade(l.includes('Orçamentoaprovado') && l.includes('−525M€') && l.includes('−700M€'), 'linha do Orçamento aprovado: ' + l);
    await pa.close();
  });

  await teste('Capa: ligações diretas saltam a capa (#analise, #etapa5, #inicio, #doc-metodologia)', async () => {
    const pl = await ctx.newPage();
    await pl.goto(URL_APP); await pl.waitForSelector('#capa:not([hidden])');
    await pl.click('#capaSimulador');
    verdade((await pl.evaluate(() => window.MF_APP.estado().etapa)) === 0 && await pl.isHidden('#capa') && await pl.isVisible('#navEtapas'), 'Abrir o simulador → Início, com a barra de etapas');
    for (const [h, ok] of [['#analise', async () => await pl.isVisible('#etapaAnalise')], ['#etapa5', async () => (await pl.evaluate(() => window.MF_APP.estado().etapa)) === 5 && await pl.isVisible('#etapa5')], ['#inicio', async () => await pl.isVisible('#etapa0')], ['#doc-metodologia', async () => await pl.isVisible('#etapaDoc')]]) {
      await pl.goto(URL_APP + h); await pl.waitForFunction(() => window.MF_APP);
      verdade(await pl.isHidden('#capa') && await ok(), 'ligação ' + h);
    }
    await pl.goto(URL_APP + '#qualquer'); await pl.reload(); await pl.waitForFunction(() => window.MF_APP);
    verdade(await pl.isVisible('#capa'), 'âncora desconhecida mostra a capa');
    await pl.close();
  });

  await teste('Início: abre a partir da capa, explica o conceito e avisa que é académico', async () => {
    verdade(!(await page.isHidden('#etapa0')), 'início visível');
    verdade((await page.textContent('#t0')).includes('Orçamento do Estado'), 'título');
    verdade((await page.textContent('.ini-aviso')).includes('exercício académico'), 'aviso académico');
    await page.waitForTimeout(1100);
    verdade(semEsp(await page.textContent('#iR')).includes('143356'), 'indicador de receitas animado até ao valor final');
    verdade(await page.isVisible('#iniMapa .tm-b'), 'mapa da despesa');
    verdade(await page.isHidden('#iniContinuar'), 'sem progresso, sem "continuar"');
  });

  await teste('Rodapé: contacto com ligação de e-mail, data e direitos reservados', async () => {
    const href = await page.getAttribute('#emailLink', 'href');
    verdade(href.startsWith('mailto:joao.m.rosario@gmail.com'), 'mailto');
    const t = await page.textContent('.autor');
    verdade(t.includes('Todos os direitos reservados') && t.includes('2026'), 'direitos e data');
    verdade((await page.$$('#copiarEmail')).length === 0, 'sem botão "Copiar endereço"');
    const docs = await page.$$eval('.doc-links a', as => as.map(a => a.textContent.trim()));
    verdade(docs.join(',') === 'Como usar,Metodologia,Fontes', 'documentação: ' + docs.join(','));
  });

  await teste('Navegação: barra com 8 vistas, nomes novos e âncora', async () => {
    const nomes = (await page.$$eval('#navEtapas .etapa-t', els => els.map(e => e.textContent.trim())));
    verdade(JSON.stringify(nomes) === JSON.stringify(['Início', 'Compreender', 'O meu orçamento', 'Perfil orçamental', 'Comparador', 'Orçamento dos partidos', 'Combinar propostas', 'O impacto na minha vida']), 'nomes: ' + nomes.join(' | '));
    const sobre = await page.$$eval('section.etapa .sobre', els => els.map(e => e.textContent));
    verdade(sobre.filter(t => /Etapa \d de/.test(t)).every(t => /de 7/.test(t)), 'Etapa N de 7');
    for (const n of [1, 2, 3, 4, 5, 6, 7, 0]) {
      await ir(n);
      verdade(!(await page.isHidden('#etapa' + n)), 'etapa ' + n + ' visível');
      const outras = await page.$$eval('section.etapa', (s, k) => s.filter(x => !x.hidden && x.id !== 'etapa' + k).length, n);
      verdade(outras === 0, 'só uma etapa visível');
      verdade((await page.getAttribute(`#navEtapas button[data-etapa="${n}"]`, 'aria-current')) === 'step', 'aria-current');
    }
  });

  await teste('Título e marca: "O meu orçamento de Estado"', async () => {
    verdade((await page.title()) === 'O meu orçamento de Estado', 'título: ' + await page.title());
    verdade((await page.textContent('.marca-nome')).replace(/\s+/g, ' ').trim() === 'O meu orçamento de Estado', 'marca');
  });

  await teste('Etapa 1: seis gráficos, sem exercícios nem perguntas', async () => {
    await page.click('[data-ir="1"]');
    verdade((await page.$$('#e1Graficos .graf')).length === 6, 'seis gráficos');
    verdade((await page.$$('#e1Graficos .wf-q')).length === 200, 'dois gráficos de 100 quadrados');
    verdade(await page.isVisible('#e1Graficos svg.cascata'), 'cascata da dívida');
    verdade((await page.$$('#etapa1 .quiz-op, #etapa1 [data-classif], #e1Exercicios')).length === 0, 'sem exercícios');
  });

  await teste('Etapa 1, parte 2 (escolhas): montantes sem dupla contagem', async () => {
    await ir(1);
    verdade(await page.isVisible('#etapa1 #parteEscolhas'), 'escolhas no fim da etapa 1');
    await page.check('input[name="e2preset"][value="debt"]');
    verdade(semEsp(await page.textContent('#e2Resultado')).includes('−1000M€'), 'impacto −1000');
    await page.$eval('#e2_receita', el => { el.value = '400'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    const e = await estado();
    verdade(e.e2.receita === 400 && e.e2.divida === 600, 'repartição');
    verdade((await page.$$('#e2Caminhos .caminho')).length === 4, 'quatro caminhos');
    verdade(semEsp(await page.textContent('#e2Caminhos .caminho-tu')).includes('−600M€'), 'a tua combinação reflete a escolha');
    verdade((await page.$$('#etapa1 .quiz-op, #e2Quiz')).length === 0, 'sem pergunta');
  });

  await teste('Documentação: páginas do site com o mesmo grafismo e botão de voltar', async () => {
    await page.click('.doc-links [data-doc="metodologia"]');
    verdade(!(await page.isHidden('#etapaDoc')), 'página visível');
    verdade((await page.textContent('#tDoc')) === 'Metodologia', 'título');
    verdade(await page.isVisible('header.topo'), 'mesmo cabeçalho');
    const tabs = await page.$$eval('#docTabs a', as => as.map(a => a.textContent.trim()));
    verdade(tabs.join(',') === 'Como usar,Metodologia,Fontes', 'separadores: ' + tabs.join(','));
    await page.click('#docTabs [data-doc="fontes"]');
    verdade((await page.textContent('#tDoc')) === 'Fontes' && (await page.$$('#docCorpo table')).length > 3, 'fontes com tabelas');
    await page.click('#docCorpo a[href="#f_rel"] >> nth=0');
    await page.waitForFunction(() => Math.abs(document.getElementById('f_rel').getBoundingClientRect().top) < 400, null, { timeout: 4000 }).catch(() => {});
    const y = await page.$eval('#f_rel', el => el.getBoundingClientRect().top);
    verdade(y < 400, 'âncora interna desloca até à fonte (' + Math.round(y) + ')');
    verdade(page.url().endsWith('#doc-fontes'), 'endereço da página mantém-se');
    await page.click('.doc-voltar');
    verdade(!(await page.isHidden('#etapa0')) && await page.isHidden('#etapaDoc'), 'voltou ao início');
  });

  await teste('Tema: botão no topo alterna entre escuro e claro e fica guardado', async () => {
    const t0 = await page.evaluate(() => document.documentElement.dataset.theme || 'sistema');
    await page.click('#temaBtn');
    const t1 = await page.evaluate(() => document.documentElement.dataset.theme);
    verdade(t1 === 'dark' || t1 === 'light', 'tema definido');
    const bg1 = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.click('#temaBtn');
    const t2 = await page.evaluate(() => document.documentElement.dataset.theme);
    const bg2 = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    verdade(t1 !== t2 && bg1 !== bg2, `alterna (${t0} → ${t1} → ${t2})`);
    await page.click('#temaBtn');
    await page.reload(); await page.waitForSelector('#iniKpis .ini-kpi');
    verdade((await page.evaluate(() => document.documentElement.dataset.theme)) === t1, 'escolha guardada');
    await page.click('#temaBtn');
  });

  await teste('Rodapé: "exercício académico criado com a app MyOE2027" com ligação para o início', async () => {
    await ir(4);
    verdade((await page.textContent('.myoe')).includes('Resulta de um exercício académico criado com a app MyOE2027'), 'texto');
    await page.click('.myoe-link');
    verdade(!(await page.isHidden('#etapa0')), 'ligação leva ao início');
  });

  await teste('Etapa 2 (O meu orçamento): medidas mudam o painel e os indicadores animados', async () => {
    await ir(2);
    verdade(await page.isVisible('#kpis'), 'indicadores visíveis');
    verdade(!(await page.$eval('#e3FiltrosCaixa', d => d.open)), 'filtros minimizados ao abrir');
    verdade(await page.isDisabled('#e3LimparFiltros'), 'limpar filtros inativo sem filtro');
    await page.click('#e3FiltrosCaixa > summary');
    await page.click('#e3Filtros [data-filtro="saude"]');
    verdade((await page.textContent('#e3FiltrosEstado')).toLowerCase().includes('saúde'), 'resumo mostra o filtro');
    verdade(!(await page.isDisabled('#e3LimparFiltros')), 'limpar filtros ativo');
    await page.click('#e3LimparFiltros');
    verdade((await estado()).filtro === 'todas' && await page.isDisabled('#e3LimparFiltros'), 'filtros limpos');
    await page.check('#m_ivaFuel');
    await slider('irs16', -1);
    const r = await res();
    perto(r.S, 275 - 1200 - 890, 'saldo');
    await page.waitForTimeout(700);
    verdade(semEsp(await page.textContent('#kpiS .kpi-v')).includes('−1815M€'), 'indicador do saldo');
    verdade(await page.isVisible('#e3Graf .rd'), 'gráfico receitas e despesas');
  });

  await teste('Etapa 2: incompatibilidades e financiamento', async () => {
    await page.check('#m_ivaFood'); await page.check('#m_ivaRefund');
    verdade(!(await page.isChecked('#m_ivaFood')), 'incompatível desativada');
    const antes = await res(); await slider('priv', 1000); const depois = await res();
    perto(depois.S, antes.S, 'saldo igual'); verdade(depois.divida < antes.divida, 'dívida desce');
  });

  await teste('Etapa 2: pressuposto oficial de juros (+100 pb = +505 M€)', async () => {
    const antes = await res();
    await page.click('#e3Pressupostos summary');
    await page.selectOption('#pJuros', '100');
    perto((await res()).S, antes.S - 505, 'juros');
    await page.selectOption('#pJuros', '0');
  });

  await teste('O meu orçamento: guardar o cenário em JSON e CSV e voltar a carregá-lo', async () => {
    await ir(2);
    await page.evaluate(() => { window.MF_APP.estado().valores = {}; });
    await page.click('#e3Repor').catch(() => {});
    await page.check('#m_ivaFood'); await slider('irs16', -1); await slider('sns', 750);
    await page.$eval('#e3Pressupostos', d => { d.open = true; }); await page.selectOption('#pJuros', '50');
    const antes = await res(), vAntes = (await estado()).valores;
    const [dj] = await Promise.all([page.waitForEvent('download'), page.click('#e3FichJson')]);
    const [dc] = await Promise.all([page.waitForEvent('download'), page.click('#e3FichCsv')]);
    verdade(/^meu-cenario-OE2027-.*\.json$/.test(dj.suggestedFilename()) && /\.csv$/.test(dc.suggestedFilename()), 'nomes dos ficheiros');
    const fj = path.join(SAIDA, 'cenario.json'), fc = path.join(SAIDA, 'cenario.csv');
    await dj.saveAs(fj); await dc.saveAs(fc);
    verdade(fs.readFileSync(fc, 'utf8').includes('pressuposto;jurosPb'), 'CSV com pressupostos');
    for (const f of [fj, fc]) {
      await page.click('#e3Repor');
      await page.evaluate(() => { const E = window.MF_APP.estado(); E.pressupostos.jurosPb = 0; });
      perto((await res()).S, 275, 'reposto antes de carregar');
      await page.setInputFiles('#e3FichEntrada', f);
      await page.waitForFunction(() => !document.getElementById('e3Toast').hidden && /Carregado/.test(document.getElementById('e3Toast').textContent));
      const depois = await res(), e = await estado();
      perto(depois.S, antes.S, path.extname(f) + ': saldo recuperado');
      verdade(Object.keys(vAntes).every(k => e.valores[k] === vAntes[k]) && e.pressupostos.jurosPb === 50, path.extname(f) + ': escolhas e pressupostos');
      verdade(await page.isChecked('#m_ivaFood'), path.extname(f) + ': controlos sincronizados');
      verdade(e.guardados.some(g => /\(ficheiro\)$/.test(g.nome)), 'disponível no Comparador');
    }
    const lixo = path.join(SAIDA, 'lixo.json'); fs.writeFileSync(lixo, '{ não é json');
    await page.setInputFiles('#e3FichEntrada', lixo);
    await page.waitForFunction(() => /Não foi possível carregar/.test(document.getElementById('e3Toast').textContent));
    perto((await res()).S, antes.S, 'ficheiro inválido não muda nada');
    await page.selectOption('#pJuros', '0');
  });

  await teste('Exemplo E: empresas e investimento público no quadrante superior direito', async () => {
    await ir(2);
    verdade((await page.$$eval('#e3Exemplo option', os => os.map(o => o.textContent).join('|'))).includes('Exemplo E'), 'no seletor');
    await page.selectOption('#e3Exemplo', 'ex_investimento');
    await ir(3);
    const bs = await page.evaluate(() => window.MF_APP.resumoObjeto().bussola);
    verdade(bs.x > 0.2 && bs.y > 0.2, `posição ${bs.x}, ${bs.y}`);
    verdade((await page.textContent('#e4Bussola')).includes('E'), 'letra E na bússola');
  });

  await teste('Ao reabrir: escolhas, filtros e confirmação dos partidos começam limpos', async () => {
    await page.evaluate(() => { const E = window.MF_APP.estado(); E.e5.revelar = true; E.filtro = 'saude'; });
    verdade(Object.keys((await estado()).valores).length > 0, 'havia escolhas');
    await page.evaluate(() => history.replaceState(null, '', location.pathname));
    await page.reload();
    await page.waitForSelector('#capa:not([hidden])');
    await page.click('#capaSimulador');
    await page.waitForSelector('#iniKpis .ini-kpi');
    const e = await estado();
    verdade(!(await page.isHidden('#etapa0')), 'capa e depois início');
    verdade(await page.isHidden('#iniContinuar'), 'sem "continuar"');
    verdade(Object.keys(e.valores).length === 0 && e.filtro === 'todas' && !e.e5.revelar && Object.keys(e.e7.sel).length === 0 && e.guardados.length === 0, 'estado limpo: ' + JSON.stringify({ v: e.valores, f: e.filtro, r: e.e5.revelar }));
    verdade((await page.evaluate(() => localStorage.getItem('mf-por-um-dia-v1'))) === null, 'nada gravado no navegador');
    await ir(2);
    verdade(!(await page.$eval('#e3FiltrosCaixa', d => d.open)), 'filtros minimizados');
    await ir(5);
    verdade(!(await page.isChecked('#porta6')) && await page.isHidden('#e6Conteudo'), 'confirmação dos partidos por fazer');
    await ir(2);
  });

  await teste('Etapa 3 (Perfil orçamental): gráficos, bússola e regra da despesa líquida', async () => {
    await page.selectOption('#e3Exemplo', 'ex_familias');
    await ir(3);
    for (const sel of ['#e4Inicial .dv', '#e4RD .rd', '#e4Evol svg', '#e4Comp .tm', '#e4Areas .dv', '#e4Bussola svg']) verdade(await page.isVisible(sel), sel);
    verdade((await page.textContent('#e4Riscos')).includes('despesa líquida'), 'regra europeia');
  });

  await teste('Etapa 5 (Orçamento dos partidos): oculta até confirmar; depois compara 10 orçamentos', async () => {
    await ir(5);
    verdade(await page.isHidden('#e6Conteudo'), 'oculto');
    await page.check('#porta6');
    verdade(await page.isVisible('#e6Conteudo'), 'visível');
    verdade((await page.$$('#e6Tabela tbody tr')).length === 11, 'tu + proposta + aprovado + 8 partidos');
    verdade((await page.$$('#e6Bussola .bs-g')).length === 9, '9 pontos na bússola');
    verdade((await page.$$('#e6Matriz tbody tr')).length > 10, 'matriz de medidas');
  });

  await teste('Etapa 5 → 4: comparar em detalhe com um partido', async () => {
    await page.click('[data-detalhe="IL"]');
    verdade(!(await page.isHidden('#etapa4')), 'Comparador');
    verdade((await page.inputValue('#e5B')) === 'p:IL', 'B = IL');
  });

  await teste('Etapa 6 (Combinar propostas): pacote, incompatibilidade, bússola e juntar ao orçamento', async () => {
    await ir(6);
    verdade(await page.isVisible('#e7Conteudo'), 'conteúdo visível (confirmação partilhada)');
    await page.click('#e7Limpar');
    await page.click('[data-todas="BE"]');
    let e = await estado();
    verdade(Object.keys(e.e7.sel).length === 6, 'pacote do BE: ' + Object.keys(e.e7.sel).length);
    const t0 = await page.$eval('#e7Ponto', g => g.style.transform);
    await page.check('[data-e7="ivaRefund"][data-partido="PAN"]');
    e = await estado();
    verdade(e.e7.sel.ivaRefund === 1 && e.e7.sel.ivaFood === undefined, 'incompatível retirada');
    const t1 = await page.$eval('#e7Ponto', g => g.style.transform);
    verdade(t0 !== t1, 'ponto da bússola moveu-se');
    await page.click('#e7Juntar');
    e = await estado();
    verdade(e.valores.ivaRefund === 1 && e.valores.sns === 500, 'juntado ao orçamento');
  });

  await teste('Exportação: JSON e CSV', async () => {
    await ir(4);
    const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#xJson')]);
    const j = JSON.parse(fs.readFileSync(await d1.path(), 'utf8'));
    verdade(j.anoReferencia === 2027 && j.resultados.despesaLiquida, 'JSON');
    const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#xCsv')]);
    verdade(fs.readFileSync(await d2.path(), 'utf8').includes('saldo_MEUR'), 'CSV');
  });

  await teste('Relatório do perfil: pede o nome e gera PDF com capa, quadros, gráficos e rodapé MyOE2027', async () => {
    await ir(3);
    verdade(await page.isVisible('#etapa3 [data-relatorio="perfil"][data-modo="pdf"]') && await page.isVisible('#etapa3 [data-relatorio="perfil"][data-modo="imprimir"]'), 'botões exportar e imprimir');
    await page.click('#etapa3 [data-relatorio="perfil"][data-modo="pdf"]');
    verdade(await page.isVisible('#dlgRel'), 'diálogo do nome');
    await page.click('#dlgRelOk');
    verdade(await page.isVisible('#dlgRel'), 'nome obrigatório');
    await page.fill('#dlgRelNome', 'Ana Exemplo');
    await page.click('#dlgRelOk');
    await page.waitForTimeout(300);
    const rel = await page.evaluate(() => { const r = document.getElementById('relatorio'); return {
      capa: r.querySelector('.rel-capa').textContent, rod: r.querySelector('.rel-rod').textContent, href: r.querySelector('.rel-rod a').getAttribute('href'),
      quadros: r.querySelectorAll('.rel-quadro').length, graficos: r.querySelectorAll('.rel-graf').length, caps: r.querySelectorAll('.rel-cap').length,
      cores: r.querySelectorAll('.rel-graf .wf-q, .rel-graf svg, .rel-graf .dv-b').length }; });
    verdade(rel.capa.includes('Ana Exemplo') && /de \w+ de 20\d\d/.test(rel.capa), 'nome e data na capa');
    verdade(rel.capa.includes('MyOE2027') && rel.rod.includes('Resulta de um exercício académico criado com a app MyOE2027'), 'menção MyOE2027 na capa e no rodapé');
    verdade(/^https?:/.test(rel.href), 'ligação absoluta para o início: ' + rel.href);
    verdade(rel.caps === 6 && rel.quadros >= 4 && rel.graficos >= 6 && rel.cores > 50, `capítulos ${rel.caps}, quadros ${rel.quadros}, gráficos ${rel.graficos}`);
    await page.emulateMedia({ media: 'print' });
    verdade(await page.isVisible('#relatorio') && await page.isHidden('#conteudo'), 'só o relatório é impresso');
    await page.pdf({ path: path.join(SAIDA, 'relatorio-perfil.pdf'), preferCSSPageSize: true, printBackground: true });
    await page.emulateMedia({ media: 'screen' });
    const pdf = fs.readFileSync(path.join(SAIDA, 'relatorio-perfil.pdf'), 'latin1');
    const paginas = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
    verdade(paginas >= 6, 'páginas: ' + paginas);
    verdade((pdf.match(/\/URI/g) || []).length >= paginas, 'ligação MyOE2027 em todas as páginas');
  });

  await teste('Relatórios do Comparador, partidos e combinação: capa primeiro e tabelas dentro do relatório', async () => {
    for (const [t, n] of [['comparador', 4], ['partidos', 5], ['combinar', 6]]) {
      await ir(n);
      verdade(await page.isVisible(`#etapa${n} [data-relatorio="${t}"][data-modo="pdf"]`), 'botão na etapa ' + n);
      const ok = await page.evaluate(t => {
        window.MF_APP.construirRelatorio(t, 'Ana Exemplo');
        const td = document.querySelector('#relatorio .rel-moldura > tbody > tr > td');
        return { primeiro: td.firstElementChild.className, soltos: document.querySelectorAll('#relatorio .rel-moldura > thead, #relatorio .rel-moldura > tbody > tr').length, quadros: document.querySelectorAll('#relatorio .rel-quadro').length };
      }, t);
      verdade(ok.primeiro === 'rel-capa' && ok.soltos === 1 && ok.quadros >= 1, t + ': ' + JSON.stringify(ok));
    }
  });

  /* ---------- Etapa 7: O impacto na minha vida (contexto próprio, com registo de pedidos e consola) ---------- */
  const c7 = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p7 = await c7.newPage();
  const pedidos7 = [], consola7 = [];
  const ORIGEM = /^https?:/.test(URL_APP) ? new URL(URL_APP).origin + '/' : null;
  p7.on('request', r => { if (!/^(file|data|blob|about):/.test(r.url()) && !(ORIGEM && r.url().startsWith(ORIGEM) && r.resourceType() !== 'xhr' && r.resourceType() !== 'fetch')) pedidos7.push(r.url()); });
  p7.on('console', m => consola7.push(m.type() + ': ' + m.text()));
  p7.on('pageerror', e => erros.push('etapa7 pageerror: ' + e.message));
  await p7.goto(URL_APP + '#inicio'); await p7.waitForSelector('#iniKpis .ini-kpi');
  await p7.evaluate(() => { window.print = () => {}; });
  const SENT = '2345,67';
  const ir7 = n => p7.click(`#navEtapas button[data-etapa="${n}"]`);
  const valores7 = v => p7.evaluate(x => { const E = window.MF_APP.estado(); E.valores = x; }, v);
  const preencher = async (campos) => { for (const [id, v] of Object.entries(campos)) { const el = await p7.$('#' + id); const tag = await el.evaluate(e => e.tagName + (e.type === 'checkbox' ? 'C' : '')); if (tag === 'SELECT') await p7.selectOption('#' + id, String(v)); else if (tag === 'INPUTC') await p7.setChecked('#' + id, !!v); else await p7.fill('#' + id, String(v)); } };
  const pessoa = async (perfil, campos) => { await p7.click('[data-imp-mod="rendimento"]'); await p7.click(`[data-imp-perfil="${perfil}"]`); await preencher(campos); await p7.click('#impFormPessoa button[type=submit]'); };
  const destaques = () => p7.$$eval('#impResultados .imp-destaque', ds => ds.map(d => ({ rot: d.querySelector('.rot').textContent, val: d.querySelector('.val').textContent.replace(/\s/g, ''), cls: d.querySelector('.val').className })));
  const fmtDif = v => { const r = Math.round(v); return r === 0 ? '0€' : (r > 0 ? '+' : '−') + Math.abs(r).toLocaleString('pt-PT').replace(/\s/g, '') + '€'; };
  /* o mesmo cálculo, feito diretamente no motor, para o cenário escolhido */
  const motor = (tipo, perfil, d, id) => p7.evaluate(([tipo, perfil, d, id]) => {
    const o = window.MF_APP.cenariosParaImpacto().opcoes.find(x => x.id === id);
    const v = window.MFImpacto.contadas(o.valores, window.MF_MEDIDAS.medidas, window.MFMotor);
    const r = tipo === 'empresa' ? window.MFImpacto.simularEmpresa(d, window.MF_PARAMETROS, v) : window.MFImpacto.simularPessoa(perfil, d, window.MF_PARAMETROS, v);
    return { dif: r.dif, difMedidas: r.difMedidas, dec: r.decomposicao };
  }, [tipo, perfil, d, id]);
  const D_T = { anual: 21000, pagamentos: 14, estado: 'solteiro', tributacao: 'separada', regiao: 'continente', dependentes: { n: 0, ate3: 0, de4a6: 0 } };

  await teste('Etapa 7: introdução, 2026 contra 2027, escolha do cenário e aviso de privacidade', async () => {
    await ir7(7);
    const t = await p7.textContent('#etapa7');
    verdade(t.includes('Já exploraste as opções para o Orçamento do Estado. Agora podes perceber como as tuas escolhas podem afetar o teu rendimento ou a tua empresa.'), 'introdução');
    verdade(t.includes('entre 2026 e 2027, consoante o Orçamento do Estado que escolheres'), 'mensagem principal');
    verdade(t.includes('Regras em vigor') && t.includes('Proposta do OE 2027 com as medidas do cenário'), '2026 e 2027');
    verdade(t.includes('Os dados que introduzes nesta simulação são utilizados apenas para calcular os resultados no teu dispositivo. Não são guardados nem enviados para servidores. São eliminados quando sais desta etapa ou reinicias a simulação.'), 'privacidade');
    verdade(!t.includes('claude.ai'), 'sem aviso de alojamento fora de moldura');
    const grupos = await p7.$$eval('#impCenario optgroup', gs => gs.map(g => g.label + ':' + g.querySelectorAll('option:not([disabled])').length));
    verdade(grupos.join('|') === 'As minhas escolhas:3|Cenários de exemplo:5|Orçamentos dos partidos:0', 'grupos antes de revelar: ' + grupos.join('|'));
    verdade((await p7.$$eval('#etapa7 input', is => is.filter(i => i.name || i.getAttribute('autocomplete') !== 'off').length)) === 0, 'campos sem name e com autocomplete=off');
    verdade((await p7.$$('#etapa7 input[id*="nif" i], #etapa7 input[id*="iban" i], #etapa7 input[id*="nome" i]')).length === 0, 'não pede identificação');
    await p7.screenshot({ path: path.join(SAIDA, 'etapa7-inicio.png'), fullPage: true });
  });

  await teste('Etapa 7: sem medidas, a diferença 2026 → 2027 é só a da proposta do Governo', async () => {
    await pessoa('conta_outrem', { impAnual: '21000' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    const esp = await motor('pessoa', 'conta_outrem', D_T, 'atual');
    perto(esp.difMedidas.liquido, 0, 'medidas', 1e-9);
    verdade(esp.dif.liquido > 0 && esp.dif.irs < 0, 'a proposta baixa o IRS face a 2026');
    const d = await destaques();
    verdade(d[0].val === fmtDif(esp.dif.liquido) && d[0].cls.includes('pos'), 'rendimento: ' + d[0].val);
    verdade(d[2].val === fmtDif(esp.dif.irs), 'IRS: ' + d[2].val);
    const t = await p7.textContent('#impResultados');
    verdade(t.includes('Proposta do Governo para 2027') && t.includes('O teu impacto em cada cenário'), 'decomposição e tabela de cenários');
    verdade(await p7.isVisible('#impAlterar') && await p7.isVisible('#impExportar'), 'Alterar e Exportar visíveis');
  });

  await teste('Etapa 7: conta de outrem com O meu orçamento e mudança de cenário', async () => {
    await p7.click('#impLimpar');
    await ir7(2); await valores7({ irs16: -1 }); await ir7(7);
    verdade((await p7.inputValue('#impCenario')) === 'atual', 'cenário por omissão: O meu orçamento');
    await pessoa('conta_outrem', { impAnual: '21000', impPagamentos: '14' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    const esp = await motor('pessoa', 'conta_outrem', D_T, 'atual');
    perto(esp.difMedidas.irs, -162.57, 'medida irs16 face à proposta', 0.01);
    perto(esp.dec.liquido.bruto + esp.dec.liquido.proposta + esp.dec.liquido.medidas, esp.dif.liquido, 'decomposição', 1e-9);
    let d = await destaques();
    verdade(d[0].val === fmtDif(esp.dif.liquido), 'total: ' + d[0].val);
    verdade((await p7.$$('#impResultados .imp-graf .dv-l')).length === 3, 'proposta + medida + total');
    const linhas = await p7.$$eval('.imp-tab-cen tbody tr', trs => trs.length);
    verdade(linhas === 8, 'oito cenários na tabela (3 + 5 exemplos): ' + linhas);
    await p7.selectOption('#impCenario', 'referencia');
    d = await destaques();
    const ref = await motor('pessoa', 'conta_outrem', D_T, 'referencia');
    verdade(d[0].val === fmtDif(ref.dif.liquido), 'cenário proposta: ' + d[0].val);
    await p7.click('[data-imp-cen="atual"]');
    verdade((await p7.inputValue('#impCenario')) === 'atual' && (await destaques())[0].val === fmtDif(esp.dif.liquido), 'botão Ver volta a O meu orçamento');
    await p7.screenshot({ path: path.join(SAIDA, 'etapa7-conta-outrem.png'), fullPage: true });
  });

  await teste('Etapa 7: independente e pensionista com rendimento de 2027 diferente', async () => {
    await p7.click('#impLimpar');
    await pessoa('independente', { impAnual: '30000', impAtividade: 'outrosServicos' });
    verdade((await p7.textContent('#impErrosPessoa')).includes('despesas'), 'sem despesas: pede-as (desconhecido não é zero)');
    await preencher({ impDespesas: '2000' }); await p7.click('#impFormPessoa button[type=submit]');
    await p7.waitForSelector('#impResultados .imp-destaque');
    const ind = await motor('pessoa', 'independente', { anual: 30000, regime: 'simplificado', atividade: 'outrosServicos', despesas: 2000, eni: false, estado: 'solteiro', tributacao: 'separada', regiao: 'continente', dependentes: { n: 0, ate3: 0, de4a6: 0 } }, 'atual');
    verdade((await destaques())[0].val === fmtDif(ind.dif.liquido), 'independente = motor');
    await p7.click('#impLimpar');
    await ir7(2); await valores7({ pensX: 2 }); await ir7(7);
    await pessoa('pensionista', { impAnual: '12600', impAnual27: '12900' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    verdade((await p7.$$eval('#impResultados tbody th', ths => ths.filter(x => x.textContent.startsWith('Segurança Social')).length)) === 0, 'sem SS para pensionista');
    const pen = await motor('pessoa', 'pensionista', { anual: 12600, anual2027: 12900, pagamentos: 14, estado: 'solteiro', tributacao: 'separada', regiao: 'continente', dependentes: { n: 0, ate3: 0, de4a6: 0 } }, 'atual');
    perto(pen.dif.bruto, 12900 * 1.02 - 12600, 'bruto 2027 × 1,02 − bruto 2026', 1e-6);
    verdade((await destaques())[3].val === fmtDif(pen.dif.bruto), 'pensão bruta');
    verdade((await p7.textContent('#impResultados .imp-graf')).includes('Variação do teu rendimento bruto'), 'passo do bruto no gráfico');
  });

  await teste('Etapa 7: empresa (IRC 19% → 18% e medidas) e ENI encaminhado para independente', async () => {
    await p7.click('#impLimpar');
    await ir7(2); await valores7({ irc: 16, tsu: -1 }); await ir7(7);
    await p7.click('[data-imp-mod="empresa"]');
    await preencher({ impTipoEnt: 'sociedade', impDimensao: 'pequena', impRAI: '200000', impPessoal: '300000', impInclTSU: 'sim', impDerrama: '1,5' });
    await p7.click('#impFormEmpresa button[type=submit]');
    await p7.waitForSelector('#impResultados .imp-destaque');
    const esp = await motor('empresa', 'empresa', { tipo: 'sociedade', dimensao: 'pequena', volume: null, rai: 200000, despesasPessoal: 300000, incluiTSU: true, trabalhadores: null, derramaMunicipal: 1.5 }, 'atual');
    perto(esp.dec.resultadoLiquido.proposta, 150000 * 0.01 * (1), 'proposta: IRC 19→18 sobre 150 000 € acima do limite PME', 1e-6);
    const d = await destaques();
    verdade(d[0].val === fmtDif(esp.dif.resultadoLiquido) && d[0].cls.includes('pos'), 'resultado líquido: ' + d[0].val);
    verdade((await p7.textContent('#impResultados .imp-graf')).includes('IRC de 19% para 18%'), 'passo da proposta');
    await p7.screenshot({ path: path.join(SAIDA, 'etapa7-empresa.png'), fullPage: true });
    await p7.selectOption('#impTipoEnt', 'eni');
    await p7.click('#impFormEmpresa button[type=submit]');
    verdade((await p7.textContent('#impResultados')).includes('não paga IRC'), 'ENI não paga IRC');
    await p7.click('[data-imp-encaminhar]');
    verdade(await p7.isVisible('#impAnual') && await p7.isChecked('#impENI'), 'encaminhado para independente ENI');
  });

  await teste('Etapa 7: orçamentos dos partidos e seleção de Combinar propostas como cenários', async () => {
    await p7.click('#impLimpar');
    await ir7(2); await p7.evaluate(() => { const E = window.MF_APP.estado(); E.valores = { irs16: -1 }; E.e5.revelar = true; E.e7.sel = { irs16: -0.5, irs79: 1 }; });
    await ir7(7);
    const ops = await p7.$$eval('#impCenario option', os => os.map(o => o.value));
    verdade(ops.includes('sel7') && ops.includes('p:PS') && ops.includes('p:IL') && ops.filter(o => o.startsWith('p:')).length === 8, 'partidos e seleção: ' + ops.join(','));
    await p7.selectOption('#impCenario', 'sel7');
    await pessoa('conta_outrem', { impAnual: '60000' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    const sel = await motor('pessoa', 'conta_outrem', Object.assign({}, D_T, { anual: 60000 }), 'sel7');
    verdade((await destaques())[0].val === fmtDif(sel.dif.liquido), 'seleção = motor');
    for (const p of ['p:PS', 'p:IL', 'p:Chega']) {
      await p7.selectOption('#impCenario', p);
      const e = await motor('pessoa', 'conta_outrem', Object.assign({}, D_T, { anual: 60000 }), p);
      verdade((await destaques())[0].val === fmtDif(e.dif.liquido), p + ' = motor');
    }
    verdade((await p7.$$eval('.imp-tab-cen tbody tr', t => t.length)) === 3 + 5 + 1 + 8, 'todos os cenários na tabela');
  });

  await teste('Etapa 7: só medidas sem impacto direto, e medidas por validar', async () => {
    await p7.click('#impLimpar');
    await ir7(2); await valores7({ sns: 1000, inv: 500 }); await ir7(7);
    await pessoa('conta_outrem', { impAnual: '21000' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    let t = await p7.textContent('#impResultados');
    verdade(t.includes('não alteram diretamente') && t.includes('Sem impacto direto no teu caso'), 'sem impacto');
    const ref = await motor('pessoa', 'conta_outrem', D_T, 'referencia');
    verdade((await destaques())[0].val === fmtDif(ref.dif.liquido), 'igual à proposta');
    await p7.click('#impLimpar');
    const v = await p7.evaluate(() => { const m = window.MF_MEDIDAS.medidas.find(x => x.id === 'pensSup'); return m.controlo.tipo === 'interruptor' ? true : m.controlo.max; });
    await ir7(2); await valores7({ pensSup: v }); await ir7(7);
    await pessoa('pensionista', { impAnual: '9800' });
    await p7.waitForSelector('#impResultados .imp-destaque');
    t = await p7.textContent('#impResultados');
    const esp = await motor('pessoa', 'pensionista', Object.assign({}, D_T, { anual: 9800 }), 'atual');
    verdade(t.includes('Sobreposição por validar') && Math.abs(esp.difMedidas.liquido) < 1e-9, 'por validar, sem €');
  });

  await teste('Etapa 7: validação de dados em falta, negativos e dependentes incoerentes', async () => {
    await p7.click('#impLimpar');
    await pessoa('conta_outrem', { impAnual: '' });
    verdade(await p7.isVisible('#impErrosPessoa') && (await p7.textContent('#impResultados')).trim() === '', 'falta salário');
    await preencher({ impAnual: '-100' });
    await p7.click('#impFormPessoa button[type=submit]');
    verdade(await p7.isVisible('#impErrosPessoa'), 'negativo recusado');
    await preencher({ impAnual: '21000', impAnual27: '-5' });
    await p7.click('#impFormPessoa button[type=submit]');
    verdade((await p7.textContent('#impErrosPessoa')).includes('2027'), 'bruto de 2027 negativo recusado');
    await preencher({ impAnual27: '', impDep: '1' }); await preencher({ impDep3: '2' });
    await p7.click('#impFormPessoa button[type=submit]');
    verdade(await p7.isVisible('#impErrosPessoa'), 'dependentes até 3 anos > total');
  });

  await teste('Etapa 7: PDF do impacto (nome opcional, aviso, capa e cinco capítulos com as medidas do cenário)', async () => {
    await p7.click('#impLimpar');
    await ir7(2); await valores7({ irs16: -1, sns: 1000 }); await ir7(7);
    await pessoa('conta_outrem', { impAnual: '21000' });
    await p7.waitForSelector('#impExportar:not([hidden])');
    await p7.click('[data-imp-rel="impacto"][data-modo="pdf"]');
    verdade(await p7.isVisible('#dlgRel') && (await p7.textContent('#dlgRelPessoal')).includes('inclui os dados') && !(await p7.$eval('#dlgRelNome', i => i.required)), 'diálogo com nome opcional e aviso');
    await p7.click('#dlgRelOk');
    await p7.waitForFunction(() => document.getElementById('relatorio').dataset.tipo === 'impacto', null, { timeout: 5000 });
    const rel = await p7.evaluate(() => { const r = document.getElementById('relatorio'); return { tipo: r.dataset.tipo, primeiro: r.querySelector('.rel-moldura > tbody > tr > td').firstElementChild.className, caps: r.querySelectorAll('.rel-cap').length, texto: r.innerText.replace(/\u00a0/g, ' ') }; });
    verdade(rel.tipo === 'impacto' && rel.primeiro === 'rel-capa' && rel.caps === 5, JSON.stringify({ tipo: rel.tipo, primeiro: rel.primeiro, caps: rel.caps }));
    verdade(rel.texto.includes('Taxas do IRS do 1.º ao 6.º escalão') && rel.texto.includes('Financiamento do Serviço Nacional de Saúde') && rel.texto.includes('Contas do Estado em 2027') && rel.texto.includes('21 000') && rel.texto.includes('Lei n.º 73-A/2025'), 'medidas, contas, dados e fontes');
    verdade(rel.texto.includes('MyOE2027') && rel.texto.includes('Utilizador da app'), 'rodapé e nome por omissão');
  });

  await teste('Análise completa (PDF): perfil, comparador, partidos, combinação e impacto, com numeração seguida', async () => {
    await p7.evaluate(() => { window.MF_APP.estado().e5.revelar = true; });
    await p7.click('[data-imp-rel="completo"]');
    await p7.fill('#dlgRelNome', 'Ana Exemplo'); await p7.click('#dlgRelOk');
    await p7.waitForFunction(() => document.getElementById('relatorio').dataset.tipo === 'completo', null, { timeout: 5000 });
    const rel = await p7.evaluate(() => { const r = document.getElementById('relatorio'); return { tipo: r.dataset.tipo, partes: Array.from(r.querySelectorAll('.rel-parte')).map(p => p.textContent), caps: Array.from(r.querySelectorAll('.rel-cap-n')).map(n => n.textContent), capas: r.querySelectorAll('.rel-capa').length, quadros: Array.from(r.querySelectorAll('.rel-quadro figcaption b')).map(b => b.textContent) }; });
    verdade(rel.tipo === 'completo' && rel.capas === 1, 'uma capa');
    verdade(rel.partes.length === 5 && rel.partes[4].includes('O impacto na minha vida'), 'partes: ' + rel.partes.join(' | '));
    verdade(rel.caps.join(',') === Array.from({ length: rel.caps.length }, (_, i) => String(i + 1)).join(','), 'capítulos 1..N: ' + rel.caps.join(','));
    verdade(new Set(rel.quadros).size === rel.quadros.length, 'quadros sem números repetidos');
    await p7.screenshot({ path: path.join(SAIDA, 'etapa7-relatorio.png') });
  });

  await teste('Privacidade: valor sentinela fora das exportações gerais, do armazenamento e das variáveis globais', async () => {
    await p7.click('#impLimpar');
    await pessoa('conta_outrem', { impAnual: SENT });
    await p7.waitForSelector('#impResultados .imp-destaque');
    const procurar = txt => txt.includes('2345,67') || txt.includes('2345.67') || txt.includes('2 345,67') || txt.includes('2 345,67');
    const exps = {};
    for (const id of ['xJson', 'xCsv', 'e3FichJson', 'e3FichCsv']) {
      const [dl] = await Promise.all([p7.waitForEvent('download'), p7.$eval('#' + id, b => b.click())]);
      exps[id] = fs.readFileSync(await dl.path(), 'utf8');
    }
    const resumo = await p7.evaluate(() => JSON.stringify(window.MF_APP.resumoObjeto()));
    const relat = await p7.evaluate(() => ['perfil', 'comparador', 'partidos', 'combinar', 'impacto', 'completo'].map(t => { try { window.MF_APP.construirRelatorio(t, 'Teste'); return document.getElementById('relatorio').outerHTML; } catch (e) { return ''; } }).join(''));
    const est = await p7.evaluate(() => JSON.stringify(window.MF_APP.estado()));
    Object.entries(exps).forEach(([k, txt]) => verdade(!procurar(txt), 'sentinela em ' + k));
    verdade(!procurar(resumo) && !procurar(relat) && !procurar(est), 'sentinela em resumo, relatórios gerais ou estado');
    const arm = await p7.evaluate(async () => ({ ls: Object.keys(localStorage), ss: sessionStorage.length, ck: document.cookie, idb: indexedDB.databases ? (await indexedDB.databases()).length : 0 }));
    verdade(arm.ls.every(k => k === 'mf-tema') && arm.ss === 0 && arm.ck === '' && arm.idb === 0, 'armazenamento: ' + JSON.stringify(arm));
    const glob = await p7.evaluate(() => { const achados = []; for (const k of Object.keys(window)) { let s = ''; try { const v = window[k]; if (v && typeof v === 'object' && !(v instanceof Node) && v !== window) s = JSON.stringify(v); else if (typeof v === 'string') s = v; } catch (e) { s = ''; } if (s && (s.includes('2345.67') || s.includes('2345,67'))) achados.push(k); } return achados; });
    verdade(glob.length === 0, 'sentinela em window.' + glob.join(', window.'));
  });

  await teste('Privacidade: limpeza ao sair, em Limpar, ao recomeçar e ao recarregar; o PDF pessoal sai da página; escolhas mantidas', async () => {
    const vazio = () => p7.evaluate(() => ({ m: document.getElementById('impAnual').value, r: document.getElementById('impResultados').innerHTML.trim(), f: document.getElementById('impFormPessoa').hidden }));
    verdade((await p7.inputValue('#impAnual')) === SENT, 'pré-condição');
    await p7.click('[data-imp-rel="impacto"][data-modo="pdf"]'); await p7.click('#dlgRelOk');
    await p7.waitForFunction(() => document.getElementById('relatorio').dataset.tipo === 'impacto', null, { timeout: 5000 });
    verdade((await p7.evaluate(() => document.getElementById('relatorio').innerText)).includes('2345,67'), 'o PDF pessoal leva o valor (pedido explícito)');
    await ir7(3);
    let v = await vazio(); verdade(v.m === '' && v.r === '' && v.f, 'sair da etapa: ' + JSON.stringify(v));
    verdade(!(await p7.evaluate(() => document.body.innerHTML.includes('2345,67') || document.body.innerHTML.includes('2345.67'))), 'nada do valor na página depois de sair (incluindo o relatório)');
    verdade((await p7.evaluate(() => JSON.stringify(window.MF_APP.estado().valores))) === JSON.stringify({ irs16: -1, sns: 1000 }), 'escolhas mantidas');
    await ir7(7); await pessoa('conta_outrem', { impAnual: SENT }); await p7.click('#impLimpar');
    v = await vazio(); verdade(v.m === '' && v.r === '' && v.f, 'Limpar os meus dados');
    verdade(Object.keys(await p7.evaluate(() => window.MF_APP.estado().valores)).length === 2, 'Limpar não apaga as escolhas');
    await pessoa('conta_outrem', { impAnual: SENT }); await p7.evaluate(() => window.MF_APP.abrirDoc('metodologia'));
    v = await vazio(); verdade(v.m === '' && v.r === '', 'abrir documentação');
    await ir7(7); await pessoa('conta_outrem', { impAnual: SENT }); await p7.evaluate(() => document.dispatchEvent(new CustomEvent('mf:recomecar')));
    v = await vazio(); verdade(v.m === '' && v.r === '', 'evento de recomeço');
    await pessoa('conta_outrem', { impAnual: SENT }); await p7.click('#impVoltar');
    verdade((await p7.evaluate(() => window.MF_APP.estado().etapa)) === 2, 'Voltar às minhas escolhas → etapa 2');
    v = await vazio(); verdade(v.m === '', 'voltar limpa');
    await ir7(4); await p7.click('#recomecar'); await p7.click('#recomecar');
    verdade(Object.keys(await p7.evaluate(() => window.MF_APP.estado().valores)).length === 0, 'recomeçar apaga as escolhas (comportamento existente)');
    await ir7(7); await pessoa('conta_outrem', { impAnual: SENT });
    await p7.reload(); await p7.waitForFunction(() => window.MF_APP);
    await p7.evaluate(() => window.MF_APP.irPara(7));
    v = await vazio(); verdade(v.m === '' && v.r === '', 'recarregar a página');
  });

  await teste('Privacidade: zero pedidos de rede e nada escrito na consola', async () => {
    verdade(pedidos7.length === 0, 'pedidos: ' + pedidos7.slice(0, 5).join(', '));
    verdade(consola7.length === 0, 'consola: ' + consola7.slice(0, 5).join(' | '));
  });

  if (!/^https?:/.test(URL_APP)) await teste('Etapa 7 em moldura: mostra o aviso sobre o alojamento externo', async () => {
    const moldura = path.join(SAIDA, 'moldura7.html');
    fs.writeFileSync(moldura, `<!doctype html><iframe src="${URL_APP}#etapa7" style="width:1200px;height:800px"></iframe>`);
    const pf = await c7.newPage();
    await pf.goto('file://' + moldura);
    const f = await (await pf.waitForSelector('iframe')).contentFrame();
    await f.waitForSelector('#impPrivacidade p', { state: 'attached' });
    verdade((await f.textContent('#impPrivacidade')).includes('claude.ai'), 'aviso de alojamento');
    await pf.close();
  });
  await c7.close();

  /* Telemóvel */
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pm = await mob.newPage();
  pm.on('pageerror', e => erros.push('mobile pageerror: ' + e.message));
  await pm.goto(URL_APP);
  await pm.evaluate(() => { localStorage.clear(); });
  await pm.reload();
  await pm.waitForSelector('#capa:not([hidden])');
  await teste('Telemóvel: capa sem deslocamento horizontal e com os botões à vista', async () => {
    await pm.waitForTimeout(600);
    const l = await pm.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth, b: document.getElementById('capaAnalise').getBoundingClientRect().bottom, h: window.innerHeight }));
    verdade(l.sw <= l.w + 1, `scrollWidth ${l.sw} > ${l.w}`);
    verdade(l.b <= l.h, 'Botão da análise visível sem deslocar: ' + Math.round(l.b) + ' ≤ ' + l.h);
    await pm.screenshot({ path: path.join(SAIDA, 'telemovel-capa.png'), fullPage: true });
  });
  await pm.evaluate(() => { const E = window.MF_APP.estado(); E.valores = { irs16: -1, ivaFood: 1, sns: 1000 }; E.e5.revelar = true; E.e7.sel = { sns: 500 }; });
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7]) {
    await teste(`Telemóvel: vista ${n} sem deslocamento horizontal`, async () => {
      await pm.evaluate(k => window.MF_APP.irPara(k), n);
      await pm.waitForTimeout(500);
      const l = await pm.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
      verdade(l.sw <= l.w + 1, `scrollWidth ${l.sw} > ${l.w}`);
      await pm.screenshot({ path: path.join(SAIDA, `telemovel-${n}.png`) });
    });
  }

  await teste('Telemóvel: análise sem deslocamento horizontal', async () => {
    await pm.evaluate(() => window.MF_APP.abrirAnalise()); await pm.waitForTimeout(500);
    const l = await pm.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    verdade(l.sw <= l.w + 1, `scrollWidth ${l.sw} > ${l.w}`);
    await pm.screenshot({ path: path.join(SAIDA, 'telemovel-analise.png'), fullPage: true });
  });

  await teste('Telemóvel: etapa 7 com resultados sem deslocamento horizontal', async () => {
    await pm.evaluate(() => window.MF_APP.irPara(7));
    await pm.click('[data-imp-mod="rendimento"]'); await pm.click('[data-imp-perfil="conta_outrem"]');
    await pm.fill('#impAnual', '21000'); await pm.click('#impFormPessoa button[type=submit]');
    await pm.waitForSelector('#impResultados .imp-destaque'); await pm.waitForTimeout(400);
    const l = await pm.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    verdade(l.sw <= l.w + 1, `scrollWidth ${l.sw} > ${l.w}`);
    await pm.screenshot({ path: path.join(SAIDA, 'telemovel-7-resultados.png'), fullPage: true });
  });

  for (const d of ['instrucoes', 'metodologia', 'fontes']) {
    await teste(`Telemóvel: página ${d} sem deslocamento horizontal`, async () => {
      await pm.evaluate(k => window.MF_APP.abrirDoc(k), d);
      await pm.waitForTimeout(300);
      const l = await pm.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
      verdade(l.sw <= l.w + 1, `scrollWidth ${l.sw} > ${l.w}`);
      await pm.screenshot({ path: path.join(SAIDA, `telemovel-doc-${d}.png`) });
    });
  }

  if (!/^https?:/.test(URL_APP)) await teste('Modo em moldura sem capacidade de descargas: botões de ficheiro escondidos', async () => {
    const moldura = path.join(SAIDA, 'moldura.html');
    fs.writeFileSync(moldura, `<!doctype html><iframe src="${URL_APP}" style="width:1200px;height:800px"></iframe>`);
    const pf = await ctx.newPage();
    await pf.goto('file://' + moldura);
    const f = await (await pf.waitForSelector('iframe')).contentFrame();
    await f.waitForSelector('#xCopiar', { state: 'attached' });
    verdade(await f.isHidden('#xJson'), 'JSON escondido');
  });

  await teste('Dados gravados por versões anteriores são apagados ao abrir', async () => {
    const pv = await ctx.newPage();
    await pv.goto(URL_APP);
    await pv.evaluate(() => { localStorage.setItem('mf-por-um-dia-v1', JSON.stringify({ versao: 1, ultima: 6, valores: { sns: 500 }, e5: { revelar: true }, e7: { sel: {} } })); });
    await pv.reload(); await pv.waitForFunction(() => window.MF_APP);
    verdade((await pv.evaluate(() => localStorage.getItem('mf-por-um-dia-v1'))) === null, 'apagados');
    verdade((await pv.evaluate(() => Object.keys(window.MF_APP.estado().valores).length)) === 0 && await pv.isHidden('#iniContinuar'), 'começa limpo');
    await pv.close();
  });

  const esc = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' });
  const pe = await esc.newPage();
  await pe.goto(URL_APP); await pe.waitForTimeout(900);
  await pe.screenshot({ path: path.join(SAIDA, 'escuro-capa.png') });
  await pe.click('#capaSimulador'); await pe.waitForTimeout(1100);
  await pe.screenshot({ path: path.join(SAIDA, 'escuro-inicio.png') });

  await teste('Sem erros de JavaScript durante a utilização', async () => { verdade(erros.length === 0, erros.join(' | ')); });
  if (/^https?:/.test(URL_APP)) await teste('Servidor: nenhuma violação da política de segurança de conteúdo (_headers)', async () => { verdade(csp.length === 0, csp.slice(0, 3).join(' | ')); });

  await browser.close();
  resultados.forEach(r => console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.nome + (r.ok ? '' : '\n      ' + r.erro)));
  const ok = resultados.filter(r => r.ok).length;
  console.log(`\n${ok}/${resultados.length} testes de interface passaram. Capturas em ${SAIDA}`);
  if (ok !== resultados.length) process.exitCode = 1;
})();
