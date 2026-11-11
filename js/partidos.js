/*
 * Pacotes partidários — O meu orçamento de Estado
 * ------------------------------------------------------
 * Constrói, para cada partido, o "orçamento com todas as medidas anunciadas aplicadas",
 * a partir do campo `origem` do catálogo. Funções puras (navegador: MFPartidos; Node: require).
 *
 * Regras (documentadas em docs/METODOLOGIA.md, secção 10):
 *  1. Só entram medidas do catálogo com proposta formal ou anúncio registado para o partido.
 *  2. Ficam fora do pacote (mas visíveis em Combinar propostas): anúncios `alternativa`
 *     ("ISP e/ou IVA") e propostas com `fora` (o simulador não as consegue representar,
 *     ex.: IRC só para grandes empresas, ou medida financiada dentro da própria despesa).
 *  3. Interruptores: a medida é aplicada tal como está no catálogo.
 *  4. Controlos de intervalo: se a proposta indica um valor (`valor`), usa-se esse valor,
 *     limitado ao intervalo do controlo e ao seu passo (podendo ir no sentido de subir
 *     impostos, como o IRC). Sem valor, usa-se uma INTENSIDADE-PADRÃO igual para todos
 *     (25% da amplitude do controlo), no sentido do anúncio: descida nos impostos, aumento
 *     na despesa. É um valor ilustrativo do simulador, não do partido.
 *  5. Medidas temporárias com valor indicado: usa-se o equivalente anual (ex.: 3 meses = 1/4).
 *  6. Incompatibilidades e contagem: aplica-se o mesmo motor de cálculo do resto da aplicação.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./motor.js'));
  else root.MFPartidos = factory(root.MFMotor);
}(typeof self !== 'undefined' ? self : this, function (Motor) {
  'use strict';

  var INTENSIDADE_PADRAO = 0.25;

  function sentidoDe(m) { return m.tipo === 'receita' ? 'menos' : 'mais'; }

  function valorPadrao(m, o) {
    if (m.controlo.tipo === 'interruptor') return 1;
    if (o && typeof o.valor === 'number') return Motor.limitar(m, o.valor);
    var c = m.controlo, sentido = sentidoDe(m);
    var limite = sentido === 'mais' ? c.max : c.min;
    return Motor.limitar(m, c.base + INTENSIDADE_PADRAO * (limite - c.base));
  }

  /* Pacote de um partido */
  function pacote(catalogo, partido) {
    var valores = {}, itens = [], excluidos = [];
    catalogo.forEach(function (m) {
      (m.origem || []).forEach(function (o) {
        if (o.partido !== partido) return;
        var item = {
          id: m.id, nome: m.nome, formulacao: o.formulacao, fonte: o.fonte,
          exato: !!o.exato, alternativa: !!o.alternativa, formal: !!o.formal, nota: o.nota || '', fora: o.fora || '',
          valor: valorPadrao(m, o), valorPartido: typeof o.valor === 'number',
          intensidadePadrao: m.controlo.tipo === 'intervalo' && typeof o.valor !== 'number',
          natureza: m.natureza, tipo: m.tipo
        };
        if (o.alternativa || o.fora) { excluidos.push(item); return; }
        if (valores[m.id] !== undefined) return; /* uma medida conta uma vez */
        valores[m.id] = item.valor;
        itens.push(item);
      });
    });
    return { partido: partido, valores: valores, itens: itens, excluidos: excluidos };
  }

  function todos(catalogo, partidos) {
    var out = {};
    partidos.forEach(function (p) { out[p] = pacote(catalogo, p); });
    return out;
  }

  /* Todas as ofertas de medidas por partido (inclui alternativas), para a etapa 7 */
  function ofertas(catalogo, partido) {
    var p = pacote(catalogo, partido);
    return p.itens.concat(p.excluidos);
  }

  return { INTENSIDADE_PADRAO: INTENSIDADE_PADRAO, valorPadrao: valorPadrao, sentidoDe: sentidoDe, pacote: pacote, todos: todos, ofertas: ofertas };
}));
