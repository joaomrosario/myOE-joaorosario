/*
 * Etapa 7 — O impacto na minha vida: interface e estado temporário (MyOE2027)
 * --------------------------------------------------------------------------
 * Compara o rendimento líquido (ou o resultado da empresa) de 2026, com as regras em vigor,
 * com o de 2027, com a proposta do OE e as medidas do cenário escolhido (O meu orçamento,
 * cenários guardados, exemplos, orçamentos dos partidos ou a seleção de Combinar propostas).
 *
 * PRIVACIDADE
 *  - Os dados pessoais e empresariais vivem só dentro deste módulo (variável `sessao`), sem
 *    referência a partir de window, de MF_APP ou do estado das outras etapas. As exportações
 *    gerais (JSON, CSV, ficheiro de cenário, resumo, relatórios das etapas 3 a 6) não os leem.
 *  - Só os relatórios "O impacto na minha vida" e "Análise completa", pedidos pelo utilizador
 *    nesta etapa, levam esses valores: o conteúdo é entregue ao gerador de relatórios no momento
 *    do pedido e apagado da página ao sair da etapa.
 *  - Não se usa localStorage, sessionStorage, IndexedDB, cookies, pedidos de rede nem a consola.
 *  - Os campos não têm `name` e têm autocomplete="off"; os formulários não são submetidos.
 *  - Limpeza: ao sair da etapa (mf:etapa), ao recomeçar (mf:recomecar), em "Limpar os meus dados",
 *    ao fechar ou atualizar a página (pagehide) e ao voltar da cache (pageshow).
 * As escolhas das etapas anteriores só são LIDAS (cópias) e nunca alteradas.
 */
(function () {
  'use strict';
  var Imp = window.MFImpacto, P = window.MF_PARAMETROS, MAPA = window.MF_IMPACTO_MEDIDAS, FONTES = window.MF_FONTES || {};
  var CATALOGO = (window.MF_MEDIDAS || {}).medidas || [], Motor = window.MFMotor, G = window.MFGraficos;
  if (!Imp || !P || !MAPA || !window.MF_APP || !document.getElementById('etapa7')) return;
  Imp.usarMapa(MAPA.medidas);
  var APP = window.MF_APP;

  var $ = function (id) { return document.getElementById(id); };
  var POR_ID = {}; CATALOGO.forEach(function (m) { POR_ID[m.id] = m; });
  var EM_MOLDURA = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();

  /* Estado temporário: só aqui */
  var sessao = null;
  function novaSessao() { return { modulo: null, perfil: null, cenario: 'atual', ultimo: null }; }
  var cenarios = { opcoes: [], partidosRevelados: false };

  /* ---------- Formatação (arredonda só na apresentação) ---------- */
  var NB = ' ';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function agrupar(n, casas) { return Number(n).toLocaleString('pt-PT', { minimumFractionDigits: casas, maximumFractionDigits: casas }).replace(/\s/g, NB); }
  /* absolutos arredondados a 10 € (precisão que os pressupostos permitem); diferenças ao euro */
  function eur(x, opc) {
    opc = opc || {};
    if (!Imp.val(x)) return '<span class="imp-nd" title="' + esc(x && x.porCalcular || 'Por calcular') + '">por calcular</span>';
    var v = opc.dif ? Math.round(x) : Math.round(x / 10) * 10;
    if (v === 0) return '0' + NB + '€';
    var sinal = opc.dif ? (v > 0 ? '+' : '−') : (v < 0 ? '−' : '');
    return sinal + agrupar(Math.abs(v), 0) + NB + '€';
  }
  function difEur(v) { return eur(v, { dif: true }); }
  function pct(x) { return Imp.val(x) ? (x > 0 ? '+' : x < 0 ? '−' : '') + agrupar(Math.abs(x), 1) + '%' : '<span class="imp-nd">por calcular</span>'; }
  function mEur(v, sinal) { var r = Math.round(v); return (sinal ? (r > 0 ? '+' : r < 0 ? '−' : '') : (r < 0 ? '−' : '')) + agrupar(Math.abs(r), 0) + NB + 'M€'; }
  function num(id) {
    var el = $(id); if (!el) return null;
    var t = String(el.value || '').trim().replace(/\s/g, '').replace(/−/g, '-');
    if (!t) return null;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    var v = Number(t);
    return isFinite(v) ? v : NaN;
  }
  function inteiro(id) { var v = num(id); return v === null ? 0 : (isFinite(v) ? Math.max(0, Math.round(v)) : NaN); }
  function cls(v, bom) { return !Imp.val(v) || Math.round(v) === 0 ? '' : ((v > 0) === bom ? 'pos' : 'neg'); }

  /* ---------- Cenários das etapas anteriores (só leitura) ---------- */
  var GRUPOS = [['meu', 'As minhas escolhas'], ['guardado', 'Cenários que guardei'], ['exemplo', 'Cenários de exemplo'], ['partidos', 'Orçamentos dos partidos']];
  function carregarCenarios() {
    cenarios = APP.cenariosParaImpacto();
    var pedido = APP.cenarioPedido ? APP.cenarioPedido() : null;
    if (pedido && cenarios.opcoes.some(function (o) { return o.id === pedido; })) sessao.cenario = pedido;
    if (!cenarios.opcoes.some(function (o) { return o.id === sessao.cenario; })) sessao.cenario = 'atual';
    $('impCenario').innerHTML = GRUPOS.map(function (g) {
      var ops = cenarios.opcoes.filter(function (o) { return o.grupo === g[0]; });
      if (g[0] === 'partidos' && !cenarios.partidosRevelados) return '<optgroup label="' + esc(g[1]) + '"><option value="" disabled>Confirma primeiro em Orçamento dos partidos (etapa 5)</option></optgroup>';
      return ops.length ? '<optgroup label="' + esc(g[1]) + '">' + ops.map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === sessao.cenario ? ' selected' : '') + '>' + esc(o.nome) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('');
  }
  function opcao(id) { return cenarios.opcoes.filter(function (o) { return o.id === id; })[0] || cenarios.opcoes[0]; }
  function medidasDe(id) { var o = opcao(id); return Motor ? Imp.contadas(o.valores, CATALOGO, Motor) : o.valores; }
  function nomeMedida(id) { return POR_ID[id] ? POR_ID[id].nome : id; }
  function valorMedida(id, v) { return POR_ID[id] ? APP.fValor(id, v) : String(v); }

  function resumoMedidas() {
    var o = opcao(sessao.cenario), v = medidasDe(sessao.cenario), ids = Object.keys(o.valores), n = ids.length;
    var calc = Object.keys(v).filter(function (k) { return MAPA.medidas[k] && MAPA.medidas[k].classe === 'calculado'; });
    var c = APP.contasDe(o.valores, o.ref);
    var ign = ids.length - Object.keys(v).length;
    $('impMedidasResumo').innerHTML = (o.ref ? '<b>' + esc(o.nome) + '</b>: nas regras que esta etapa calcula, igual à proposta do Governo.'
      : n === 0
      ? '<b>' + esc(o.nome) + '</b>: sem medidas além da proposta do Governo. A diferença entre 2026 e 2027 resulta só das regras de 2027 (proposta do Governo e IAS)' + (o.id === 'atual' ? '. <button type="button" class="btn sec-btn peq-btn" data-imp-ir="2">Escolher medidas</button>' : '.')
      : '<b>' + esc(o.nome) + '</b>: ' + n + ' medida' + (n > 1 ? 's' : '') + (ign ? ' (' + ign + ' ignorada' + (ign > 1 ? 's' : '') + ' por incompatibilidade)' : '') + '. ' +
        (calc.length ? calc.length + ' muda' + (calc.length > 1 ? 'm' : '') + ' regras com efeito calculável em euros: ' + calc.map(function (k) { return esc(nomeMedida(k)); }).join(', ') + '.' : 'Nenhuma muda uma regra com efeito calculável em euros para uma pessoa ou empresa.')) +
      ' <span class="mut">Saldo orçamental de 2027 neste cenário: ' + mEur(c.S, true) + ' (' + (c.Spct >= 0 ? '+' : '−') + agrupar(Math.abs(c.Spct), 2) + '% do PIB).</span>' +
      (o.nota ? '<span class="imp-nota-ap">' + esc(o.nota) + ' <a href="#analise">Ver a análise</a></span>' : '');
  }
  function privacidade() {
    $('impPrivacidade').innerHTML = '<p><strong>Os teus dados.</strong> Os dados que introduzes nesta simulação são utilizados apenas para calcular os resultados no teu dispositivo. Não são guardados nem enviados para servidores. São eliminados quando sais desta etapa ou reinicias a simulação. Só ficam num ficheiro se tu exportares o PDF do impacto ou da análise completa.</p>' +
      (EM_MOLDURA ? '<p class="peq">Esta página está alojada numa plataforma externa (claude.ai): a aplicação não envia os dados, mas o alojamento está fora do seu controlo, e aqui os PDF são entregues através dessa plataforma. Para máxima privacidade, usa o ficheiro descarregado no teu computador.</p>' : '') +
      '<p class="peq mut">Não pedimos nome, NIF, morada, IBAN, número de Segurança Social nem identificação da empresa.</p>';
  }

  /* ---------- Formulários ---------- */
  function limparResultados() {
    $('impResultados').innerHTML = '';
    $('impAlterar').hidden = true;
    $('impExportar').hidden = true;
    sessao.ultimo = null;
  }
  function mostrarModulo(mod) {
    sessao.modulo = mod;
    document.querySelectorAll('[data-imp-mod]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.impMod === mod ? 'true' : 'false'); });
    $('impRendimento').hidden = mod !== 'rendimento';
    $('impEmpresa').hidden = mod !== 'empresa';
    limparResultados();
    if (mod === 'empresa') ajustarEmpresa();
  }
  var ROTULOS = {
    conta_outrem: ['Salário bruto anual em 2026 (€)', 'ex.: 21 000', 'Total de 2026, antes de impostos e descontos, incluindo subsídios de férias e Natal.', 'Salário bruto previsto para 2027 (€, opcional)'],
    pensionista: ['Pensão bruta anual em 2026 (€)', 'ex.: 12 600', 'Total de 2026, antes de impostos, incluindo os subsídios.', 'Pensão bruta prevista para 2027 (€, opcional)'],
    independente: ['Rendimento bruto anual em 2026 (€)', 'ex.: 30 000', 'Total faturado em 2026, sem IVA.', 'Rendimento bruto previsto para 2027 (€, opcional)']
  };
  function mostrarPerfil(perfil) {
    sessao.perfil = perfil;
    document.querySelectorAll('[data-imp-perfil]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.impPerfil === perfil ? 'true' : 'false'); });
    $('impFormPessoa').hidden = false;
    var R = ROTULOS[perfil];
    $('impAnualRot').textContent = R[0]; $('impAnual').placeholder = R[1]; $('impAnualAjuda').textContent = R[2]; $('impAnual27Rot').textContent = R[3];
    limparResultados();
    ajustarPessoa();
  }
  function ajustarPessoa() {
    var perfil = sessao && sessao.perfil;
    document.querySelectorAll('#impFormPessoa [data-perfis]').forEach(function (el) { el.hidden = el.dataset.perfis.split(' ').indexOf(perfil) < 0; });
    var casado = $('impEstado').value === 'casado', conj = casado && $('impTributacao').value === 'conjunta';
    document.querySelectorAll('#impFormPessoa [data-casado]').forEach(function (el) { el.hidden = !casado; });
    document.querySelectorAll('#impFormPessoa [data-conjunta]').forEach(function (el) { el.hidden = !conj; });
    var nDep = inteiro('impDep');
    document.querySelectorAll('#impFormPessoa [data-dependentes]').forEach(function (el) { el.hidden = !(nDep > 0); });
    var servicos = $('impAtividade').value !== 'vendas' && $('impRegime').value === 'simplificado';
    document.querySelectorAll('#impFormPessoa [data-so-servicos]').forEach(function (el) { el.hidden = perfil !== 'independente' || !servicos; });
  }
  function ajustarEmpresa() {
    var soc = $('impTipoEnt').value === 'sociedade';
    document.querySelectorAll('#impFormEmpresa [data-sociedade]').forEach(function (el) { el.hidden = !soc; });
  }
  function erros(id, lista) {
    var el = $(id);
    el.hidden = !lista.length;
    el.innerHTML = lista.length ? '<strong>Falta corrigir:</strong> ' + lista.map(esc).join(' ') : '';
  }
  function dadosPessoa() {
    var perfil = sessao.perfil;
    var d = {
      estado: $('impEstado').value, tributacao: $('impTributacao').value, regiao: $('impRegiao').value,
      dependentes: { n: inteiro('impDep'), ate3: inteiro('impDep3'), de4a6: inteiro('impDep6') }
    };
    if (d.estado === 'casado' && d.tributacao === 'conjunta') { d.conjugeAnual = num('impConjuge') === null ? 0 : num('impConjuge'); d.conjugeTipo = $('impConjugeTipo').value; }
    d.anual = num('impAnual');
    var a27 = num('impAnual27'); if (a27 !== null) d.anual2027 = a27;
    var outros = num('impOutros');
    if (outros !== null) { d.outrosAnual = outros; d.outrosEnglobados = $('impOutrosTipo').value === 'englobados'; }
    if (perfil === 'independente') {
      d.regime = $('impRegime').value; d.atividade = $('impAtividade').value;
      d.despesas = num('impDespesas'); d.eni = $('impENI').checked;
      if (d.atividade === 'vendas' || d.regime !== 'simplificado') delete d.despesas;
    } else {
      d.pagamentos = Number($('impPagamentos').value);
      if (perfil === 'conta_outrem') d.ap = $('impAP').checked;
    }
    [d.dependentes.n, d.dependentes.ate3, d.dependentes.de4a6].forEach(function (x) { if (!isFinite(x)) d.dependentes.n = NaN; });
    return d;
  }
  function dadosEmpresa() {
    var der = num('impDerrama');
    return {
      tipo: $('impTipoEnt').value, dimensao: $('impDimensao').value, volume: num('impVolume'),
      rai: num('impRAI'), despesasPessoal: num('impPessoal'), incluiTSU: $('impInclTSU').value === 'sim',
      trabalhadores: num('impTrab'), derramaMunicipal: der === null ? null : der
    };
  }

  /* ---------- Cálculo ---------- */
  function simular(tipo, perfil, d, idCenario) {
    var v = medidasDe(idCenario);
    return tipo === 'empresa' ? Imp.simularEmpresa(d, P, v) : Imp.simularPessoa(perfil, d, P, v);
  }
  /* O mesmo cálculo em todos os cenários disponíveis */
  function porCenario(u) {
    return cenarios.opcoes.map(function (o) {
      var r = simular(u.tipo, u.perfil, u.d, o.id);
      var chave = u.tipo === 'empresa' ? 'resultadoLiquido' : 'liquido';
      return { id: o.id, nome: o.nome, grupo: o.grupo, total: r.dif[chave], medidas: r.difMedidas[chave], nMedidas: Object.keys(o.valores).length };
    });
  }

  /* ---------- Blocos de resultados (ecrã e relatório) ---------- */
  var NOMES_IND = {
    bruto: 'Rendimento bruto anual', ss: 'Segurança Social', irs: 'IRS anual estimado', liquido: 'Rendimento líquido anual',
    liquidoMensal: 'Rendimento líquido mensal médio', porPagamento: 'Líquido por pagamento', subsidios: 'Subsídios de férias e Natal (brutos)'
  };
  function linhasPessoa(r, perfil) {
    var A = r.A, B = r.B, D = r.dif;
    return ['bruto', 'ss', 'irs', 'liquido', 'liquidoMensal', 'porPagamento', 'subsidios'].filter(function (k) {
      if (k === 'ss' && perfil === 'pensionista') return false;
      if ((k === 'porPagamento' || k === 'subsidios') && !(A.pagamentos === 14)) return false;
      return A[k] !== undefined && A[k] !== null;
    }).map(function (k) {
      var nota = k === 'liquidoMensal' ? 'líquido anual ÷ 12; não é a retenção na fonte' : k === 'irs' ? (A.irsAgregado !== undefined ? 'do agregado (tributação conjunta)' : 'imposto anual, não a retenção mensal') : k === 'porPagamento' ? 'líquido anual ÷ 14 (12 salários + 2 subsídios)' : k === 'ss' ? 'contribuições do próprio' : '';
      return [NOMES_IND[k], nota, eur(A[k]), eur(B[k]), difEur(D[k])];
    });
  }
  function linhasEmpresa(r) {
    var A = r.A, B = r.B, D = r.dif;
    var nomes = [['tsu', 'TSU do empregador', 'custo; + = mais custo'], ['rai', 'Resultado antes de impostos', 'depois da variação da TSU'], ['lucroTributavel', 'Lucro tributável', 'pressuposto: igual ao resultado antes de impostos'], ['irc', 'IRC estimado', ''], ['derramaEstadual', 'Derrama estadual', ''], ['derramaMunicipal', 'Derrama municipal', ''], ['resultadoLiquido', 'Resultado líquido', A.semDerramaMunicipal ? 'sem derrama municipal (taxa não indicada)' : '']];
    var l = nomes.map(function (n) { var d = D[n[0]] !== undefined ? D[n[0]] : Imp.val(B[n[0]]) && Imp.val(A[n[0]]) ? B[n[0]] - A[n[0]] : B[n[0]]; return [n[1], n[2], eur(A[n[0]]), eur(B[n[0]]), difEur(d)]; });
    l.push(['Variação percentual do resultado líquido', '', '', '', pct(D.resultadoLiquidoPct)]);
    return l;
  }
  function tabelaEcra(linhas) {
    return '<div class="tabela-env"><table class="tabela imp-tabela"><thead><tr><th scope="col">Indicador</th><th scope="col" class="n"><span class="imp-tag imp-tag-a">2026</span> Regras em vigor</th><th scope="col" class="n"><span class="imp-tag imp-tag-b">2027</span> Cenário escolhido</th><th scope="col" class="n">Diferença</th></tr></thead><tbody>' +
      linhas.map(function (l) { return '<tr><th scope="row">' + l[0] + (l[1] ? '<small>' + l[1] + '</small>' : '') + '</th><td class="n" data-rot="2026">' + l[2] + '</td><td class="n" data-rot="2027">' + l[3] + '</td><td class="n imp-dif" data-rot="Diferença">' + l[4] + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  /* Passos da diferença: bruto, proposta, cada medida (efeito isolado), interação */
  function passos(r, empresa) {
    var dec = empresa ? r.decomposicao.resultadoLiquido : r.decomposicao.liquido, out = [];
    if (!empresa && Imp.val(dec.bruto) && Math.round(dec.bruto) !== 0) out.push({ rotulo: 'Variação do teu rendimento bruto', v: dec.bruto });
    if (Imp.val(dec.proposta)) out.push({ rotulo: empresa ? 'Proposta do Governo para 2027 (IRC de 19% para 18%)' : 'Proposta do Governo para 2027 (tabela de IRS, mínimo de existência, taxa de solidariedade) e IAS de 2027', v: dec.proposta });
    var soma = 0;
    (r.efeitos || []).forEach(function (e) { if (Imp.val(e.efeito)) { out.push({ rotulo: nomeMedida(e.id), v: e.efeito, medida: e.id }); soma += e.efeito; } });
    if (Imp.val(dec.medidas) && Math.abs(dec.medidas - soma) >= 0.5) out.push({ rotulo: 'Interação entre as medidas', v: dec.medidas - soma });
    return out;
  }
  function graficoPassos(r, empresa) {
    var ls = passos(r, empresa);
    var total = empresa ? r.dif.resultadoLiquido : r.dif.liquido;
    if (!ls.length || !Imp.val(total)) return '';
    var F = { esc: esc, M: difEur, Pct: pct };
    return G.divergentes(ls.map(function (l) { return { rotulo: l.rotulo, v: l.v, fmt: difEur }; }).concat([{ rotulo: 'Total: 2027 − 2026', v: total, destaque: true, fmt: difEur }]), F, { minimo: 50 });
  }
  function listaClassificacao(r, valores, perfil) {
    var c = r.classificacao, porId = {}; (r.efeitos || []).forEach(function (e) { porId[e.id] = e.efeito; });
    var bloco = function (titulo, ids, explic, mostrarEfeito) {
      if (!ids.length) return '';
      return '<div class="imp-classe"><h4>' + titulo + ' <span class="mut">(' + ids.length + ')</span></h4><p class="peq mut">' + explic + '</p><ul>' + ids.map(function (id) {
        var m = MAPA.medidas[id] || {}, ef = porId[id];
        return '<li><span class="imp-med">' + esc(nomeMedida(id)) + ' <span class="mut">· ' + esc(valorMedida(id, valores[id])) + '</span></span>' +
          (mostrarEfeito && ef !== undefined ? '<b class="num">' + difEur(ef) + '</b>' : '') +
          (m.regra && !mostrarEfeito ? '<small>' + esc(m.regra) + '</small>' : '') + '</li>';
      }).join('') + '</ul></div>';
    };
    var alvo = perfil === 'empresa' ? 'no resultado líquido' : 'no rendimento líquido anual';
    return bloco('Impacto calculado', c.calculado, 'Efeito de cada medida, sozinha, ' + alvo + ' face à proposta do Governo.', true) +
      bloco('Impacto potencial, não quantificado', c.potencial, 'Há um mecanismo de efeito, mas faltam dados para o quantificar. Não entra nos números.', false) +
      bloco('Sobreposição por validar', c.porValidar, 'Não é possível garantir que o efeito não está já incluído noutra regra ou medida. Não entra nos números.', false) +
      bloco('Sem impacto direto no teu caso', c.semImpacto, 'Estas medidas não mudam diretamente o teu rendimento ou os teus impostos.', false);
  }
  function oQueMuda(empresa) {
    var V = P.vigor2026;
    return empresa
      ? ['Taxa geral de IRC: ' + V.ircGeral.v + '% em 2026, ' + P.ircGeral.v + '% em 2027 (Lei n.º 64/2025). Taxa das PME de 15% nos primeiros 50 000 € nos dois anos.', 'TSU do empregador (23,75%) e derrama estadual iguais nos dois anos.']
      : ['Tabela de IRS: limites dos escalões atualizados em 3,88% e taxas dos escalões 1 a 6 mais baixas (por exemplo, 1.º escalão de ' + agrupar(V.irsEscaloes.v[0].taxa, 1) + '% para ' + agrupar(P.irsEscaloes.v[0].taxa, 1) + '%).',
        'Mínimo de existência: de ' + agrupar(V.irsMinimoReferencia.v, 0) + ' € para ' + agrupar(P.irsMinimoReferencia.v, 0) + ' €.',
        'Taxa adicional de solidariedade: começa em ' + agrupar(V.irsSolidariedade.v[0].de, 0) + ' € em 2026 e em ' + agrupar(P.irsSolidariedade.v[0].de, 0) + ' € em 2027.',
        'IAS: de ' + agrupar(V.ias.v, 2) + ' € para ' + agrupar(P.ias.v, 2) + ' € (provisório: falta a portaria). A dedução específica passa de ' + agrupar(P.irsDeducaoEspecificaIAS.v * V.ias.v, 2) + ' € para ' + agrupar(P.irsDeducaoEspecificaIAS.v * P.ias.v, 2) + ' €. Esta mudança não vem da proposta do Governo: resulta da atualização anual do IAS.',
        'Iguais nos dois anos: deduções por dependentes, coeficientes do regime simplificado e taxas da Segurança Social.'];
  }
  var EST = { proposta: 'proposta (texto final por conferir)', estimado: 'estimado', aprovada: 'lei aprovada', 'em vigor': 'em vigor' };
  var VAL = { verificado: 'verificado na fonte', secundario: 'fonte secundária', provisorio: 'provisório', pendente: 'por validar' };
  function parametrosUsados(perfil) {
    var V = P.vigor2026, l = [];
    var ad = function (p, ano) { if (p) l.push({ p: p, ano: ano }); };
    if (perfil === 'empresa') { ad(V.ircGeral, '2026'); ad(P.ircGeral, '2027'); ad(P.ircPME, '2026 e 2027'); ad(P.ssEmpregador, '2026 e 2027'); ad(P.derramaEstadual, '2026 e 2027'); ad(P.derramaMunicipalMax, '2026 e 2027'); }
    else {
      ad(V.irsEscaloes, '2026'); ad(P.irsEscaloes, '2027'); ad(V.irsSolidariedade, '2026'); ad(P.irsSolidariedade, '2027');
      if (perfil !== 'independente') { ad(V.irsMinimoReferencia, '2026'); ad(P.irsMinimoReferencia, '2027'); ad(P.irsDeducaoEspecificaIAS, '2026 e 2027'); }
      else { ad(P.irsSimplificadoCoef, '2026 e 2027'); ad(P.ssIndependente, '2026 e 2027'); }
      ad(P.irsDependente, '2026 e 2027'); if (perfil === 'conta_outrem') ad(P.ssTrabalhador, '2026 e 2027'); ad(V.ias, '2026'); ad(P.ias, '2027');
    }
    return l;
  }
  function limitacoes(perfil) {
    return perfil === 'empresa'
      ? ['Os valores da empresa (resultado, despesas com pessoal) são os mesmos em 2026 e 2027, para isolar o efeito das regras.', 'O lucro tributável é assumido igual ao resultado antes de impostos (sem correções fiscais, prejuízos reportáveis nem tributações autónomas).', 'Não se estimam efeitos indiretos do Orçamento nas vendas ou na produtividade.']
      : ['Não considera deduções de despesas (saúde, educação, habitação, despesas gerais), IRS Jovem nem benefícios fiscais pessoais: o IRS absoluto é uma estimativa por excesso; a diferença entre anos depende sobretudo das taxas.', 'O valor mensal é a média do imposto anual. Não é a retenção na fonte: uma retenção menor não significa menos imposto no fim do ano.', 'O IAS de 2027 (' + agrupar(P.ias.v, 2) + ' €) é provisório: foi calculado com a inflação publicada pelo INE e falta a portaria que o fixa.', 'As regras de IRS de 2027 são as da Proposta de Lei. O Orçamento foi promulgado a 23 de dezembro de 2026, mas o texto final ainda não foi conferido.'];
  }
  function blocoPressupostos(notas, perfil) {
    var ps = parametrosUsados(perfil).map(function (x) {
      var p = x.p;
      return '<li><b>' + esc(x.ano) + ' · ' + esc(p.descricao) + '</b> <span class="imp-estado">' + EST[p.estado] + ' · ' + VAL[p.val] + '</span>' + (p.fonte.length ? ' <span class="mut peq">' + p.fonte.map(function (f) { return esc((FONTES[f] || {}).titulo || f); }).join('; ') + '</span>' : '') + (p.notas ? '<small>' + esc(p.notas) + '</small>' : '') + '</li>';
    });
    return '<details class="imp-ref" open><summary>Pressupostos, fontes e limitações</summary>' +
      (notas && notas.length ? '<ul class="imp-notas">' + notas.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<ul class="imp-notas">' + limitacoes(perfil).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
      '<h4>Parâmetros usados</h4><ul class="imp-params">' + ps.join('') + '</ul></details>';
  }
  function notasDe(r) { return (r.A.notas || []).concat(r.B.notas || []).filter(function (n, i, a) { return a.indexOf(n) === i; }); }
  function tabelaCenarios(lista, atual) {
    return '<div class="tabela-env"><table class="tabela imp-tabela imp-tab-cen"><thead><tr><th scope="col">Cenário</th><th scope="col" class="n">Medidas</th><th scope="col" class="n">2027 − 2026</th><th scope="col" class="n">Das quais: medidas</th><th></th></tr></thead><tbody>' +
      lista.map(function (c) {
        return '<tr' + (c.id === atual ? ' class="linha-tu"' : '') + '><th scope="row">' + esc(c.nome) + '</th><td class="n" data-rot="Medidas">' + c.nMedidas + '</td><td class="n imp-dif" data-rot="2027 − 2026">' + difEur(c.total) + '</td><td class="n" data-rot="Das medidas">' + difEur(c.medidas) + '</td><td>' +
          (c.id === atual ? '<span class="peq mut">escolhido</span>' : '<button type="button" class="btn sec-btn peq-btn" data-imp-cen="' + esc(c.id) + '">Ver</button>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function destaque(rot, v, sub, bom) {
    return '<div class="numero imp-destaque"><span class="rot">' + rot + '</span><span class="val num ' + cls(v, bom) + '">' + difEur(v) + '</span><span class="peq mut">' + sub + '</span></div>';
  }

  function mostrar() {
    var u = sessao.ultimo; if (!u) return;
    var r = u.r, o = opcao(sessao.cenario), valores = o.valores, empresa = u.tipo === 'empresa', D = r.dif;
    var lista = porCenario(u);
    var semMedidas = r.classificacao.calculado.length === 0;
    var html = '<h2 class="sec">' + (empresa ? 'Resultado: a minha empresa' : 'Resultado: o meu rendimento') + ', de 2026 para 2027</h2>' +
      '<p class="imp-cen-atual">Cenário de 2027: <b>' + esc(o.nome) + '</b></p>' +
      (semMedidas ? '<div class="destaque">As medidas deste cenário não alteram diretamente ' + (empresa ? 'os impostos nem a TSU da empresa' : 'o teu rendimento') + ': a diferença entre 2026 e 2027 vem ' + (empresa ? 'da proposta do Governo.' : (r.brutoIgual ? 'da proposta do Governo e da atualização do IAS.' : 'da proposta do Governo, da atualização do IAS e da variação do teu rendimento bruto.')) + '</div>' : '') +
      '<div class="grelha4 imp-destaques">' +
      (empresa
        ? destaque('Variação do resultado líquido', D.resultadoLiquido, '2027 − 2026, por ano; + = mais lucro', true) + destaque('Variação do IRC', D.irc, '+ = paga mais imposto', false) + destaque('Variação da TSU', D.tsu, '+ = mais custo', false) +
          '<div class="numero imp-destaque"><span class="rot">Variação percentual</span><span class="val num">' + pct(D.resultadoLiquidoPct) + '</span><span class="peq mut">face ao resultado líquido de 2026</span></div>'
        : destaque('Variação anual do rendimento líquido', D.liquido, '2027 − 2026', true) + destaque('Variação mensal média', D.liquidoMensal, 'diferença anual ÷ 12', true) + destaque('Variação do IRS anual', D.irs, '+ = pagas mais imposto', false) +
          (u.perfil !== 'pensionista' ? destaque('Variação da Segurança Social', D.ss, '+ = descontas mais', false) : destaque('Variação da pensão bruta anual', D.bruto, '2027 − 2026', true))) +
      '</div>' + tabelaEcra(empresa ? linhasEmpresa(r) : linhasPessoa(r, u.perfil));
    var g = graficoPassos(r, empresa);
    if (g) html += '<figure class="cartao imp-graf"><figcaption><h3>De onde vem a diferença</h3><span class="peq mut">€ por ano. Verde: mais dinheiro para ti; vermelho: menos. Cada medida mostra o seu efeito sozinha, face à proposta do Governo.</span></figcaption>' + g + '</figure>';
    html += '<section class="imp-bloco-cen"><h3>O teu impacto em cada cenário</h3><p class="peq mut">Os mesmos dados, calculados com cada cenário das etapas anteriores. "Das quais: medidas" é a parte que vem das medidas do cenário, além da proposta do Governo.</p>' + tabelaCenarios(lista, o.id) +
      (!cenarios.partidosRevelados ? '<p class="peq mut">Os orçamentos dos partidos aparecem aqui depois de confirmares em Orçamento dos partidos (etapa 5).</p>' : '') + '</section>';
    html += '<div class="imp-classes">' + listaClassificacao(r, valores, empresa ? 'empresa' : u.perfil) + '</div>' +
      '<details class="imp-ref"><summary>O que muda de 2026 para 2027 (sem as medidas do cenário)</summary><ul>' + oQueMuda(empresa).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>' +
      blocoPressupostos(empresa ? (r.A.semDerramaMunicipal ? ['A derrama municipal não foi indicada: o resultado líquido não a inclui.'] : []) : notasDe(r).concat(r.brutoIgual ? ['Rendimento bruto de 2027 igual ao de 2026 (não indicaste outro valor).'] : []), empresa ? 'empresa' : u.perfil);
    $('impResultados').innerHTML = html;
    $('impAlterar').hidden = false;
    $('impExportar').hidden = false;
  }

  function calcular(tipo) {
    var perfil = sessao.perfil, d = tipo === 'empresa' ? dadosEmpresa() : dadosPessoa();
    var r = simular(tipo, perfil, d, sessao.cenario);
    var idErr = tipo === 'empresa' ? 'impErrosEmpresa' : 'impErrosPessoa';
    erros(idErr, r.erros || []);
    if (r.erros && r.erros.length) { limparResultados(); return false; }
    if (r.encaminhar) {
      limparResultados();
      $('impResultados').innerHTML = '<div class="destaque"><strong>Empresário em nome individual:</strong> não paga IRC. O lucro é tributado em IRS (categoria B). Usa o simulador "O meu rendimento" com o perfil de trabalhador independente. <button type="button" class="btn sec-btn peq-btn" data-imp-encaminhar>Ir para trabalhador independente</button></div>';
      return false;
    }
    sessao.ultimo = { tipo: tipo, perfil: tipo === 'empresa' ? 'empresa' : perfil, d: d, r: r };
    mostrar();
    return true;
  }
  function recalcular() {
    var u = sessao.ultimo; if (!u) return;
    u.r = simular(u.tipo, u.perfil, u.d, sessao.cenario);
    mostrar();
  }

  /* ---------- Relatório PDF (conteúdo entregue ao gerador só no momento do pedido) ---------- */
  var NOMES_PERFIL = { conta_outrem: 'Trabalhador por conta de outrem', independente: 'Trabalhador independente', pensionista: 'Pensionista', empresa: 'Empresa (sociedade)' };
  function dadosIntroduzidos(u) {
    var d = u.d, l = [['Perfil', esc(NOMES_PERFIL[u.perfil])]];
    var e = function (v) { return Imp.val(v) ? agrupar(v, v % 1 ? 2 : 0) + NB + '€' : '—'; };
    if (u.tipo === 'empresa') {
      l.push(['Dimensão', esc(d.dimensao)], ['Resultado antes de impostos', e(d.rai)], ['Despesas com pessoal', e(d.despesasPessoal) + (d.incluiTSU ? ' (com TSU)' : ' (sem TSU)')], ['Derrama municipal', Imp.val(d.derramaMunicipal) ? agrupar(d.derramaMunicipal, 2) + '%' : 'não indicada']);
      if (Imp.val(d.volume)) l.push(['Volume de negócios (informativo)', e(d.volume)]);
    } else {
      l.push(['Rendimento bruto anual em 2026', e(d.anual)], ['Rendimento bruto anual em 2027', Imp.val(d.anual2027) ? e(d.anual2027) : 'igual ao de 2026']);
      if (d.pagamentos) l.push(['Pagamentos por ano', String(d.pagamentos)]);
      if (u.perfil === 'independente') l.push(['Regime', d.regime === 'simplificado' ? 'simplificado' : 'contabilidade organizada'], ['Atividade', esc(d.atividade)]);
      if (d.ap) l.push(['Administração Pública', 'sim']);
      l.push(['Estado civil e tributação', d.estado === 'casado' ? 'casado, tributação ' + d.tributacao : 'não casado'], ['Dependentes', String(d.dependentes.n || 0)], ['Região', esc(d.regiao)]);
      if (Imp.val(d.conjugeAnual)) l.push(['Rendimento do cônjuge', e(d.conjugeAnual)]);
      if (Imp.val(d.outrosAnual)) l.push(['Outros rendimentos', e(d.outrosAnual) + (d.outrosEnglobados ? ' (englobados)' : ' (à parte)')]);
    }
    return l;
  }
  function classeMedida(r, id) {
    var c = r.classificacao;
    return c.calculado.indexOf(id) >= 0 ? 'calculado' : c.potencial.indexOf(id) >= 0 ? 'potencial, não quantificado' : c.porValidar.indexOf(id) >= 0 ? 'por validar' : 'sem impacto direto';
  }
  function construtorRelatorio() {
    var u = sessao.ultimo; if (!u) return null;
    /* cópia do momento do pedido: não fica ligada à sessão */
    var snap = JSON.parse(JSON.stringify({ tipo: u.tipo, perfil: u.perfil, d: u.d }));
    var r = u.r, o = opcao(sessao.cenario), lista = porCenario(u), contas = APP.contasDe(o.valores, o.ref), empresa = u.tipo === 'empresa';
    return function (N, H) {
      var D = r.dif, chave = empresa ? 'resultadoLiquido' : 'liquido';
      var caps = ['Resumo do impacto', 'Os meus dados e o resultado', 'As medidas do cenário escolhido', 'O impacto em cada cenário', 'Pressupostos, parâmetros e fontes'];
      var frase = (empresa ? 'O resultado líquido da empresa ' : 'O teu rendimento líquido anual ') + (Imp.val(D[chave]) ? (Math.round(D[chave]) === 0 ? 'fica igual' : (D[chave] > 0 ? 'aumenta ' : 'diminui ') + difEur(Math.abs(D[chave])).replace('+', '')) : 'não pode ser calculado') + ' de 2026 para 2027 com o cenário <b>' + esc(o.nome) + '</b>.';
      var c1 = '<p class="rel-frase">' + frase + '</p>' +
        N.q(1, 'Principais variações de 2026 para 2027', H.tabela(['Indicador', 'Variação'], (empresa
          ? [['Resultado líquido', difEur(D.resultadoLiquido)], ['IRC', difEur(D.irc)], ['TSU do empregador', difEur(D.tsu)], ['Variação percentual do resultado líquido', pct(D.resultadoLiquidoPct)]]
          : [['Rendimento líquido anual', difEur(D.liquido)], ['Rendimento líquido mensal médio', difEur(D.liquidoMensal)], ['IRS anual', difEur(D.irs)]].concat(u.perfil !== 'pensionista' ? [['Segurança Social', difEur(D.ss)]] : [['Pensão bruta anual', difEur(D.bruto)]])), ['', 'n']),
          'cálculos MyOE2027 com as regras em vigor em 2026 e a Proposta de Lei do OE 2027. Sinais: + no rendimento ou resultado = mais dinheiro; + em impostos ou contribuições = mais encargo.') +
        '<p>Valores anuais estimados. Os valores absolutos estão arredondados a 10 €, as diferenças ao euro. Estimativa pedagógica: não é aconselhamento fiscal ou contabilístico.</p>';
      var g = graficoPassos(r, empresa);
      var c2 = N.q(2, 'Dados introduzidos', H.tabela(['Dado', 'Valor'], dadosIntroduzidos(snap)), 'introduzidos pelo utilizador.') +
        N.q(2, empresa ? 'A empresa em 2026 e em 2027' : 'O meu rendimento em 2026 e em 2027', H.tabela(['Indicador', '2026 (regras em vigor)', '2027 (cenário escolhido)', 'Diferença'],
          (empresa ? linhasEmpresa(r) : linhasPessoa(r, u.perfil)).map(function (l) { return [l[0] + (l[1] ? '<br><small>' + l[1] + '</small>' : ''), l[2], l[3], '<b>' + l[4] + '</b>']; }), ['', 'n', 'n', 'n']),
          'Código do IRS em vigor em 2026 (Lei n.º 73-A/2025); Proposta de Lei do OE 2027; cálculos MyOE2027.') +
        (g ? N.g(2, 'De onde vem a diferença (€ por ano)', g, 'cálculos MyOE2027. Cada medida mostra o seu efeito sozinha, face à proposta do Governo.') : '');
      var ids = Object.keys(o.valores), porId = {}; (r.efeitos || []).forEach(function (e) { porId[e.id] = e.efeito; });
      var linhasSaldo = {}; contas.linhas.forEach(function (l) { linhasSaldo[l.id] = l; });
      var c3 = '<p>Cenário: <b>' + esc(o.nome) + '</b>. ' + (ids.length ? ids.length + ' medida' + (ids.length > 1 ? 's' : '') + ' além da proposta do Governo.' : 'Sem medidas além da proposta do Governo.') + (o.nota ? ' ' + esc(o.nota) : '') + '</p>' +
        (ids.length ? N.q(3, 'Medidas do cenário e efeito no meu caso', H.tabela(['Medida', 'Escolha', 'No meu caso', empresa ? 'Efeito no resultado (€)' : 'Efeito no rendimento (€)', 'Efeito no saldo do Estado (M€)'],
          ids.map(function (id) { var ls = linhasSaldo[id]; return [esc(nomeMedida(id)), esc(valorMedida(id, o.valores[id])), classeMedida(r, id) + (ls && ls.ignorada ? ' (ignorada: incompatível)' : ''), porId[id] !== undefined ? difEur(porId[id]) : '—', ls ? (ls.ignorada ? '—' : mEur(ls.dS, true)) : '—']; }), ['', 'n', '', 'n', 'n']),
          'catálogo de medidas MyOE2027 (cada medida tem fonte e método na página Fontes); cálculos MyOE2027.') : '') +
        N.q(3, 'Contas do Estado em 2027 neste cenário', H.tabela(['Indicador', 'Valor'], [['Saldo orçamental', mEur(contas.S, true)], ['Saldo (% do PIB)', (contas.Spct >= 0 ? '+' : '−') + agrupar(Math.abs(contas.Spct), 2) + '%'], ['Variação do saldo face à proposta', mEur(contas.dS, true)], ['Dívida pública (% do PIB)', agrupar(contas.dividaPct, 1) + '%']], ['', 'n']), 'Relatório da Proposta de OE 2027; cálculos MyOE2027 (efeito direto, um ano).');
      var c4 = N.q(4, 'Os mesmos dados em cada cenário (€ por ano)', H.tabela(['Cenário', 'Medidas', '2027 − 2026', 'Das quais: medidas'],
        lista.map(function (c) { var t = [esc(c.nome) + (c.id === o.id ? ' <b>(escolhido)</b>' : ''), String(c.nMedidas), difEur(c.total), difEur(c.medidas)]; return c.id === o.id ? { c: t, classe: 'rel-destaque' } : t; }), ['', 'n', 'n', 'n']),
        'cálculos MyOE2027. Orçamentos dos partidos construídos a partir de propostas de alteração e anúncios noticiados, não validados.') +
        (!cenarios.partidosRevelados ? '<p>Os orçamentos dos partidos não entram nesta comparação porque a sua origem não foi revelada na etapa 5.</p>' : '');
      var ps = parametrosUsados(empresa ? 'empresa' : u.perfil);
      var c5 = '<h3>O que muda de 2026 para 2027</h3><ul>' + oQueMuda(empresa).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        '<h3>Pressupostos e limitações</h3><ul>' + (empresa ? [] : notasDe(r)).concat(limitacoes(empresa ? 'empresa' : u.perfil)).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        N.q(5, 'Parâmetros usados', H.tabela(['Ano', 'Parâmetro', 'Estado', 'Fonte'], ps.map(function (x) { return [esc(x.ano), esc(x.p.descricao), EST[x.p.estado] + ' · ' + VAL[x.p.val], esc(x.p.fonte.map(function (f) { return (FONTES[f] || {}).titulo || f; }).join('; ') || '—')]; })), 'data/parametros-2027.js (MyOE2027).');
      return { caps: caps, cs: [c1, c2, c3, c4, c5], nova: function (i) { return i === 0 || i === 3; } };
    };
  }
  function pedirRelatorio(tipo, modo) {
    var f = construtorRelatorio();
    if (!f) return;
    APP.pedirRelatorio(tipo, modo, f);
  }

  /* ---------- Limpeza ---------- */
  function limpar(foco) {
    sessao = novaSessao();
    ['impFormPessoa', 'impFormEmpresa'].forEach(function (id) { var f = $(id); if (f) f.reset(); });
    document.querySelectorAll('#etapa7 input[type=text]').forEach(function (i) { i.value = i.id === 'impDep' || i.id === 'impDep3' || i.id === 'impDep6' ? '0' : ''; });
    document.querySelectorAll('#etapa7 details.imp-opcional').forEach(function (d) { d.open = false; });
    $('impResultados').innerHTML = '';
    $('impErrosPessoa').hidden = true; $('impErrosPessoa').innerHTML = '';
    $('impErrosEmpresa').hidden = true; $('impErrosEmpresa').innerHTML = '';
    document.querySelectorAll('[data-imp-mod], [data-imp-perfil]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    $('impRendimento').hidden = true; $('impEmpresa').hidden = true; $('impFormPessoa').hidden = true;
    $('impAlterar').hidden = true; $('impExportar').hidden = true;
    try { document.dispatchEvent(new CustomEvent('mf:limpar-etapa7')); } catch (e) { /* sem CustomEvent */ }
    if (foco) { var b = document.querySelector('[data-imp-mod]'); if (b) b.focus(); }
  }

  /* ---------- Eventos ---------- */
  var sec = $('etapa7');
  sec.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t || !sec.contains(t)) return;
    if (t.dataset.impMod) mostrarModulo(t.dataset.impMod);
    else if (t.dataset.impPerfil) mostrarPerfil(t.dataset.impPerfil);
    else if (t.hasAttribute('data-imp-encaminhar')) { mostrarModulo('rendimento'); mostrarPerfil('independente'); $('impENI').checked = true; $('impAnual').focus(); }
    else if (t.dataset.impIr) APP.irPara(Number(t.dataset.impIr), { foco: true });
    else if (t.dataset.impCen) { sessao.cenario = t.dataset.impCen; $('impCenario').value = sessao.cenario; resumoMedidas(); recalcular(); }
    else if (t.dataset.impRel) pedirRelatorio(t.dataset.impRel, t.dataset.modo || 'pdf');
  });
  $('impCenario').addEventListener('change', function () { sessao.cenario = $('impCenario').value || 'atual'; resumoMedidas(); recalcular(); });
  $('impFormPessoa').addEventListener('input', ajustarPessoa);
  $('impFormPessoa').addEventListener('change', ajustarPessoa);
  $('impFormEmpresa').addEventListener('change', ajustarEmpresa);
  $('impFormPessoa').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!sessao.perfil) return;
    if (calcular('pessoa')) $('impResultados').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  $('impFormEmpresa').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (calcular('empresa')) $('impResultados').scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  $('impAlterar').addEventListener('click', function () {
    var f = sessao.modulo === 'empresa' ? $('impFormEmpresa') : $('impFormPessoa');
    f.scrollIntoView({ block: 'start', behavior: 'smooth' });
    var i = f.querySelector('input:not([type=checkbox]), select'); if (i) i.focus({ preventScroll: true });
  });
  $('impLimpar').addEventListener('click', function () { limpar(true); carregarCenarios(); resumoMedidas(); });
  $('impVoltar').addEventListener('click', function () { APP.irPara(2, { foco: true }); });

  document.addEventListener('mf:etapa', function (ev) {
    var d = ev.detail || {};
    if (d.para === 7) { if (!sessao) sessao = novaSessao(); carregarCenarios(); resumoMedidas(); privacidade(); }
    else if (d.de === 7) limpar(false);
  });
  document.addEventListener('mf:recomecar', function () { limpar(false); });
  window.addEventListener('pagehide', function () { limpar(false); });
  window.addEventListener('pageshow', function (ev) { if (ev.persisted) limpar(false); });

  sessao = novaSessao();
  privacidade();
}());
