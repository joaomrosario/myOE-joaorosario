/*
 * Gera docs/FONTES.md a partir dos ficheiros de dados (evita divergências entre documentação e aplicação).
 *   node scripts/gerar-fontes.js  (normalmente é chamado por scripts/gerar-docs.js)
 */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const F = require('../data/fontes.js');
const REF = require('../data/referencia-2027.js');
const MED = require('../data/medidas.js');
const PAR = require('../data/parametros-2027.js');
const IMP = require('../data/impacto-medidas.js');
const AP = require('../data/aprovado-2027.js');
const RA = AP.referencia(REF);

const n = v => typeof v === 'number' ? v.toLocaleString('pt-PT', { maximumFractionDigits: 2 }) : v;
const lf = ids => (ids || []).map(id => F[id] ? `[${id}](#${id.toLowerCase()})` : id).join(', ') || '—';
const VAL = { verificado: 'verificado na fonte oficial', secundario: 'fonte secundária (oficial citado)', pendente: '**pendente de validação**' };
const linha = (nome, o, ano) => `| ${nome} | ${n(o.v)} | ${o.u || ''} | ${o.ano || ano || REF.ano} | ${o.nat || '—'} | ${VAL[o.val] || o.val || '—'} | ${lf(o.fonte)} | ${(o.metodo || o.ref || '').replace(/\|/g, '/')} |`;
const CAB = '| Valor | Número | Unidade | Ano | Natureza | Validação | Fonte | Método / nota |\n|---|---:|---|---|---|---|---|---|';

let md = `# Fontes e proveniência dos dados

Gerado automaticamente a partir de \`data/\` por \`scripts/gerar-fontes.js\` em ${new Date().toISOString().slice(0, 10)}.

**Legenda da natureza:** oficial (publicado por entidade pública, incluindo as previsões da proposta) · estimado (estimativa ou projeção de uma entidade identificada: custos de medidas, CFP, sensibilidades) · calculado (derivado pelo simulador com método explícito) · ilustrativo (sem base; só para simular).

**Legenda da validação:**
- *verificado*: lido diretamente na fonte oficial.
- *fonte secundária*: valor lido em imprensa ou consultora que cita um documento oficial (usado apenas onde o Relatório do OE 2027 e o Relatório 08/2026 do CFP não trazem o valor).
- *pendente*: não confirmado.

## 1. Estado do documento de referência
${REF.documento}. ${REF.estado}

**Ótica:** ${REF.otica}. ${REF.oticaNota}

### 1.1 Orçamento aprovado em votação final global (${AP.dataTxt})
${AP.situacao}

| Valor | Proposta | Aprovado | Unidade | Natureza | Validação | Fonte |
|---|---:|---:|---|---|---|---|
| Receita total | ${n(AP.totais.receita.proposta)} | ${n(AP.totais.receita.aprovado)} | M€ | oficial | ${VAL.secundario} | ${lf(AP.totais.fonte)} |
| Despesa total | ${n(AP.totais.despesa.proposta)} | ${n(AP.totais.despesa.aprovado)} | M€ | oficial | ${VAL.secundario} | ${lf(AP.totais.fonte)} |
| Saldo | ${n(AP.totais.saldo.proposta)} | ${n(AP.totais.saldo.aprovado)} | M€ | oficial | ${VAL.secundario} | ${lf(AP.totais.fonte)} |
| Saldo | ${n(AP.totais.saldoPct.proposta)} | ${n(AP.totais.saldoPct.aprovado)} | % PIB | oficial | ${VAL.secundario} | ${lf(AP.totais.fonte)} |
| Receita fiscal do Estado (contabilidade pública) | ${n(AP.receitaFiscal.proposta)} | ${n(AP.receitaFiscal.aprovado)} | M€ | oficial | ${VAL.secundario} | ${lf(AP.receitaFiscal.fonte)} |
| Dívida pública 2027 | ${n(REF.divida.pct2027.v)} | ${n(RA.divida.pct2027.v)} | % PIB | calculado (aprovado) | ${VAL.pendente} | ${RA.divida.pct2027.metodo} |
| Despesa líquida: crescimento 2027 | ${n(REF.despesaLiquida.crescimento2027.v)} | ${n(RA.despesaLiquida.crescimento2027.v)} | % | calculado (aprovado) | ${VAL.pendente} | ${RA.despesaLiquida.crescimento2027.metodo} |

**Variações do quadro revisto face à proposta:**
${AP.variacoes.map(x => `- ${x.nome}: ${x.lado} ${n(x.v)} M€. ${x.detalhe} ${x.proponente && x.proponente !== 'Vários' ? 'Proposta do ' + x.proponente + '. ' : ''}${x.votos || ''} Fonte: ${lf(x.fonte)}.`).join('\n')}

**Alterações aprovadas:** ${AP.alteracoes.aprovadas} (${AP.alteracoes.daOposicao} da oposição), de ${AP.alteracoes.apresentadas} apresentadas: ${AP.alteracoes.porPartido.map(x => x.partido + ' ' + x.n).join(', ')} (${lf(AP.alteracoes.fonte)}).

**Votação final global:** a favor ${AP.votacao.favor.join(', ')}; abstenção ${AP.votacao.abstencao.join(', ')}; contra ${AP.votacao.contra.join(', ')} (${lf(AP.votacao.fonte)}).

**Limitações:** ${AP.limitacoes.join(' ')}

## 2. Totais do cenário de referência (entram no cálculo do saldo)
${CAB}
${REF.receita.componentes.map(c => linha('Receita: ' + c.nome, c)).join('\n')}
${linha('Receita total', REF.receita.total)}
${REF.despesa.componentes.map(c => linha('Despesa: ' + c.nome, c)).join('\n')}
${linha('Despesa total', REF.despesa.total)}
${linha('Saldo (M€)', REF.saldo)}
${linha('Saldo (% PIB)', REF.saldoPct)}
${linha('PIB nominal', REF.pib)}
${linha('Dívida 2026', REF.divida.pct2026)}
${linha('Dívida 2027', REF.divida.pct2027)}
${linha('Despesa 2026 (para taxa de crescimento)', REF.despesa2026)}
${Object.keys(REF.agregados).map(k => linha('Agregado: ' + k, REF.agregados[k])).join('\n')}

## 3. Juros, financiamento e macroeconomia
${CAB}
${linha('Juros 2026', REF.juros.v2026)}
${linha('Juros 2027', REF.juros.v2027)}
${linha('Juros 2027 (% PIB)', REF.juros.pct2027)}
${Object.keys(REF.financiamento).map(k => linha('Financiamento do Estado: ' + k, REF.financiamento[k])).join('\n')}

**Sensibilidade dos juros a uma subida das taxas** (${REF.juros.sensibilidadeMeta.nat}, ${VAL[REF.juros.sensibilidadeMeta.val]}, ${lf(REF.juros.sensibilidadeMeta.fonte)}${REF.juros.sensibilidadeMeta.ref ? ', ' + REF.juros.sensibilidadeMeta.ref : ''}): ${REF.juros.sensibilidade.filter(x => x.pb).map(x => '+' + x.pb + ' pb → +' + n(x.v) + ' M€').join('; ')}.

**Leitura do CFP sobre os juros** (${lf(REF.juros.cfp.fonte)}): ${REF.juros.cfp.texto}

**Regra europeia da despesa líquida** (indicador simplificado; ver METODOLOGIA.md):

${CAB}
${Object.keys(REF.despesaLiquida).map(k => linha('Despesa líquida: ' + k, REF.despesaLiquida[k])).join('\n')}

${CAB}
${Object.keys(REF.macro).map(k => linha('Macro: ' + k, REF.macro[k])).join('\n')}

## 4. Compromissos já incluídos na referência
${CAB}
${linha('Despesa já comprometida (QPI)', REF.compromissos.despesaTotal)}
${linha('Impacto no saldo das medidas de política (QPI)', REF.compromissos.impactoSaldo)}
${REF.compromissos.itens.concat(REF.compromissos.efeitosSaldo).map(i => `| ${i.nome} | ${n(i.v)} | ${i.u} | ${REF.ano} | ${i.nat || 'oficial'} | ${VAL[i.val] || VAL.verificado} | ${lf(i.fonte)} | Já na proposta; não é somado de novo |`).join('\n')}

## 5. Cenários de risco (sensibilidade do Ministério das Finanças)
Natureza: ${REF.sensibilidadeMeta.nat}; validação: ${VAL[REF.sensibilidadeMeta.val]}; fonte: ${lf(REF.sensibilidadeMeta.fonte)}. ${REF.sensibilidadeMeta.metodo}

| Choque | Saldo (p.p. PIB) | Dívida (p.p. PIB) | PIB (p.p.) |
|---|---:|---:|---:|
${REF.sensibilidade.filter(s => s.id !== 'nenhum').map(s => `| ${s.nome} | ${n(s.saldoPP)} | ${n(s.dividaPP)} | ${n(s.pibPP)} |`).join('\n')}

## 6. Avaliação independente (CFP) e execução
${CAB}
${linha('CFP: saldo 2027', REF.cfp.saldo2027)}
${linha('CFP: saldo 2026', REF.cfp.saldo2026)}
${linha('CFP: instrumentos de contenção', REF.cfp.contencao)}
${linha('Execução jan.–jul. 2026: saldo AP (contabilidade pública)', REF.execucao.saldo, 2026)}
${linha('Execução jan.–jul. 2026: receita', REF.execucao.receita, 2026)}
${linha('Execução jan.–jul. 2026: despesa', REF.execucao.despesa, 2026)}

## 7. Contexto noutras óticas (não entra no saldo)
- **${REF.contexto.receitaEstado.otica}** (${lf(REF.contexto.receitaEstado.fonte)}, ${VAL[REF.contexto.receitaEstado.val]}): ${REF.contexto.receitaEstado.itens.map(i => i.nome + ' ' + n(i.v) + ' M€').join('; ')}; total ${n(REF.contexto.receitaEstado.total.v)} M€.
- **${REF.contexto.programas.otica}** (${VAL[REF.contexto.programas.val]}): ${REF.contexto.programas.itens.map(i => `${i.nome} ${n(i.v)} M€ (${lf(i.fonte)})`).join('; ')}.
- **${REF.contexto.segurancaSocial.otica}** (${lf(REF.contexto.segurancaSocial.fonte)}): contribuições ${n(REF.contexto.segurancaSocial.contribuicoes)} M€; pensões ${n(REF.contexto.segurancaSocial.pensoes)} M€; excedente ${n(REF.contexto.segurancaSocial.excedente)} M€.
- **Receitas não fiscais previstas:** ${REF.contexto.receitasNaoFiscais.map(i => `${i.nome} ${n(i.v)} M€ (${lf(i.fonte)})`).join('; ')}.

## 8. Custos das medidas
| Medida | Efeito | Natureza | Validação | Fonte | Método |
|---|---|---|---|---|---|
${MED.medidas.map(m => {
  const ef = m.controlo.tipo === 'interruptor' ? `${n(m.efeito.montante)} M€ (ativa)` : `${n(m.efeito.porUnidade)} M€ por ${m.controlo.unidade}`;
  return `| ${m.nome} | ${ef} | ${m.natureza} | ${VAL[m.validacao]} | ${lf(m.fonte)} | ${m.metodo.replace(/\|/g, '/')} |`;
}).join('\n')}

Resumo: ${['oficial', 'estimado', 'calculado', 'ilustrativo'].map(k => `${MED.medidas.filter(m => m.natureza === k).length} ${k}`).join(' · ')} (total ${MED.medidas.length}).

## 9. Origem partidária das medidas (oculta até às etapas 4 a 6)
**Estado:** ${MED.origensMeta.validada ? 'validada' : '**não validada**'}. ${MED.origensMeta.motivo}

**Para validar:** ${MED.origensMeta.atualizar}

| Medida | Partido | Formulação noticiada | Fonte |
|---|---|---|---|
${MED.medidas.flatMap(m => (m.origem || []).map(o => `| ${m.nome} | ${o.partido} | ${o.formulacao} | ${lf([o.fonte])} |`)).join('\n')}

## 10. Parâmetros fiscais e contributivos da etapa 7 (O impacto na minha vida)
${PAR.nota} Data de referência: ${PAR.dataReferencia}.

A etapa 7 compara 2026 (regras em vigor) com 2027 (proposta e medidas do cenário escolhido). Os parâmetros marcados **2026 (em vigor)** são os que mudam de um ano para o outro; os restantes valem para os dois anos.

**Estado legal:** proposta (Proposta de Lei do OE 2027; texto final não conferido) · aprovada (lei publicada) · em vigor · estimado (sem ato oficial que o fixe). **Validação:** verificado (fonte primária) · fonte secundária · provisório (valor de 2027 ainda não fixado oficialmente; usa a melhor estimativa publicada) · pendente.

| Parâmetro | Valor | Unidade | Estado legal | Validação | Fonte | Notas |
|---|---|---|---|---|---|---|
${Object.keys(PAR).filter(k => PAR[k] && PAR[k].descricao).map(k => ['2027', PAR[k]]).concat(Object.keys(PAR.vigor2026 || {}).map(k => ['2026', PAR.vigor2026[k]])).map(([ano, p]) => {
  const fv = Array.isArray(p.v) ? p.v.map(x => x.ate !== undefined && x.de === undefined ? 'até ' + (x.ate === null ? '∞' : n(x.ate)) + ': ' + n(x.taxa) + '%' : n(x.de) + '–' + (x.ate === null ? '∞' : n(x.ate)) + ': ' + n(x.taxa) + '%').join('; ')
    : (typeof p.v === 'object' ? Object.keys(p.v).map(c => c + ' ' + n(p.v[c])).join('; ') : n(p.v));
  const VP = { verificado: 'verificado', secundario: 'fonte secundária', provisorio: '**provisório**', pendente: '**pendente**' };
  return `| ${ano === '2026' ? '**2026 (em vigor):** ' : ''}${p.descricao.replace(/\|/g, '/')} | ${fv} | ${p.u} | ${p.estado} | ${VP[p.val] || p.val} | ${lf(p.fonte)} | ${(p.notas || '').replace(/\|/g, '/')} |`;
}).join('\n')}

**Classificação das medidas para a etapa 7** (${Object.keys(IMP.medidas).length} medidas): ${['calculado', 'porValidar', 'potencial', 'semImpacto'].map(c => ({ calculado: 'impacto calculado', porValidar: 'sobreposição por validar', potencial: 'impacto potencial não quantificado', semImpacto: 'sem impacto direto' })[c] + ' ' + Object.keys(IMP.medidas).filter(k => IMP.medidas[k].classe === c).length).join(' · ')}.

| Medida (impacto calculado) | Perfis | Regra | O que já está na referência |
|---|---|---|---|
${Object.keys(IMP.medidas).filter(k => IMP.medidas[k].classe === 'calculado').map(k => { const m = IMP.medidas[k], c = MED.medidas.find(x => x.id === k); return `| ${c ? c.nome : k} | ${m.perfis.join(', ')} | ${m.regra} | ${m.base} |`; }).join('\n')}

## 11. Lista de fontes
${Object.keys(F).map(id => {
  const f = F[id];
  return `### ${id}\n- **${f.titulo}**. ${f.entidade}.\n- URL: ${f.url ? `<${f.url}>` : 'não verificado'}\n- Tipo: ${f.tipo} · publicação: ${f.publicacao} · consulta: ${f.consulta}\n- ${f.notas}`;
}).join('\n\n')}

## 12. Valores pendentes de validação e próximos passos
${(() => {
  const pend = MED.medidas.filter(m => m.validacao !== 'verificado').map(m => m.nome);
  return `1. **Custos de medidas não verificados** (${pend.length}): ${pend.join('; ') || 'nenhum'}. Substituir por estimativas documentadas (UTAO, Ministério das Finanças, AT, Segurança Social) quando forem publicadas.`;
})()}
2. **Medidas ilustrativas.** Os valores marcados como ilustrativos servem apenas para simular e não têm custo oficial publicado.
3. **Origem partidária.** Substituir os anúncios noticiados pelas propostas de alteração entregues na Assembleia da República na fase de especialidade, e só então marcar a origem como validada.
4. **Pacotes partidários (etapas 5 e 6).** Os controlos de intervalo usam uma intensidade-padrão de ${'25%'} da amplitude, igual para todos. Substituir pelo valor de cada proposta quando os partidos o quantificarem.
5. **Projeção plurianual.** O simulador cobre apenas 2027. Projeções para 2028 e seguintes exigiriam o Plano Orçamental-Estrutural de Médio Prazo e um modelo macroeconómico que não está aqui implementado.
6. **Etapa 7.** IAS de 2027: confirmar 555,39 € quando sair a portaria. Tabela de IRS e mínimo de existência: confirmar com o texto final da lei. Derrama municipal: limite de 1,5% por verificar e tabela por município em falta. Taxas de IRS das regiões autónomas e tabelas de retenção na fonte de 2027 em falta.
`;
fs.writeFileSync(path.join(RAIZ, 'docs', 'FONTES.md'), md);
console.log('docs/FONTES.md gerado (' + md.length + ' caracteres).');
