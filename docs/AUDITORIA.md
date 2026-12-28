# Auditoria — O meu orçamento de Estado

**Data:** 28 de outubro de 2026
**Ficheiros auditados**

| Código | Ficheiro | Origem |
|---|---|---|
| **V2** | `simulador-oe2027.html` (versão 2, publicada a 24 out. 2026) | Simulador anterior, com separadores Receitas · Despesa · Financiamento · Resultado |
| **E2** | `ministro_financas_etapa2_escolhas.html` | Anexo do utilizador |
| **E3** | `ministro_financas_etapa3_construir_orcamento.html` | Anexo do utilizador |

---

## 1. Inventário de funcionalidades

### V2 — simulador anterior

| Funcionalidade | Avaliação |
|---|---|
| Painel fixo com saldo, dívida, PIB, Δ receita e Δ despesa, com uma régua do saldo e marca nos −3% | Útil. **Preservar** no painel de situação da Etapa 3. |
| Separadores Receitas / Despesa / Financiamento / Resultado | Útil. Passa para o catálogo por categorias da especificação (§5.2-B). |
| 37 parâmetros com controlos deslizantes em unidades reais (p.p., %, cênt./l, M€), com o valor da proposta marcado | Útil. **Preservar**, mas cada parâmetro passa a ser uma medida com ficha completa (§5.3). |
| Compromissos já assumidos por área (pensões, salários, juros) | Útil. **Preservar** como "já incluído na referência", sem ser contado de novo. |
| Etiquetas Governo / estimativa / ilustrativo | Útil. **Alargar** às quatro naturezas da especificação (oficial, estimado, calculado, ilustrativo) e ao estado de validação. |
| Propostas dos partidos visíveis, com pacotes "Aplicar" | **Contraria a especificação** (§1.2-5 e §7.3). Passa para a revelação da Etapa 5, atrás de um aviso de validação. |
| Efeitos no PIB com multiplicadores e reação do saldo (semi-elasticidade 0,5) | **Contraria a regra 9** (efeitos indiretos sem modelo validado). Ver §2.2. |
| Dívida por decomposição, com uma correção "+0,1 de arredondamento" | Frágil. Substituída por um cálculo em nível (M€). |
| Necessidades de financiamento (emissão líquida) | Útil. **Preservar**, separando financiamento de receita. |
| Quem ganha e quem paga (barras por grupo) | Útil. **Preservar** como "destinatário direto principal", com a limitação explicada. |
| Regras e riscos (3% do Tratado, trajetória da dívida, custos permanentes, receitas pontuais) | Útil. **Preservar** na Etapa 4. |
| Parecer final e resumo para copiar | Útil. **Preservar** na Etapa 4, com exportação para JSON e CSV. |
| Persistência local e separador ativo na âncora do URL | **Preservar**. |
| Tema claro e escuro | **Preservar**. |
| Fontes no rodapé | **Melhorar**: proveniência por valor, num ficheiro de dados e em FONTES.md. |

### E2 — etapa 2, as escolhas têm consequências

| Funcionalidade | Avaliação |
|---|---|
| Desafio: reforçar o SNS em 1 000 M€, com três cartões (medida, custo, decisão) | **Preservar** o texto e a estrutura. |
| Quatro opções de financiamento (poupanças, receitas, défice, combinação), com descrições | **Preservar**. As opções passam a pré-definir montantes que o utilizador ajusta (§4.3). |
| Ecrã de efeito com explicação, trade-off e nota de limitação | **Preservar**, com cálculo real em vez de textos fixos. |
| Resultado: despesa adicional, saldo e dívida potencial, mais uma "lição" | **Preservar** e acrescentar montante financiado, por financiar, beneficiários e riscos (§4.4). |
| Pergunta de compreensão com feedback e botão "Recomeçar" | **Preservar**. |
| Barra de progresso com cinco ecrãs internos | **Generalizar**: a barra passa a ser global, para as cinco etapas da aplicação. Os ecrãs internos tornam-se secções numa só página, para os resultados se verem enquanto se escolhe. |

### E3 — etapa 3, constrói o teu orçamento

| Funcionalidade | Avaliação |
|---|---|
| Nove medidas com caixa de seleção, montante e descrição curta | **Preservar** todas. Entram no catálogo com a categoria certa e natureza "ilustrativo" quando não há fonte. |
| Painel em tempo real: efeito na receita, na despesa e impacto líquido, com barras | **Preservar** no painel de situação. |
| Seletor de saldo inicial ilustrativo (0, −1 000, −3 000, +1 000 M€) | **Substituir** pelo cenário de referência oficial. Mantém-se um "ponto de partida ilustrativo" opcional nos pressupostos (ver §2.3). |
| Mensagem de estado (excedente, défice, equilíbrio) e explicação dinâmica | **Preservar**. |
| Caixa "O que este cálculo não inclui" | **Preservar** e manter atualizada. |
| Limpar escolhas, Carregar exemplo, Imprimir | **Preservar**. "Carregar exemplo" passa a carregar cenários exemplificativos neutros. |
| Nota de rigor | **Preservar**, adaptada aos dados reais. |

---

## 2. Problemas encontrados

### 2.1 Arquitetura
1. Três ficheiros independentes, sem estado partilhado nem navegação comum (contraria §2).
2. Valores financeiros embebidos no HTML (atributos `data-value` em E3, texto fixo em E2, constantes no script em V2), contrariando §8.4.
3. Motor de cálculo misturado com a interface: não há forma de o testar isoladamente (§11.2, critério "existem testes").
4. E2 não calcula nada: os resultados são frases pré-escritas por opção, e o montante não é ajustável (§4.3).
5. E2 e E3 não guardam as escolhas (§11.3).
6. Em E3, a medida "Rever benefícios fiscais" usa o identificador `iva`, que não corresponde ao conteúdo.

### 2.2 Cálculos
1. **Efeitos indiretos sem modelo validado (V2).** Multiplicadores de 0,05 a 1,0 e uma semi-elasticidade de 0,5 alteravam o saldo, a dívida e o PIB apresentados como resultado principal. Isto contraria a regra 9 e as regras desta tarefa.
   - *Alternativa:* o resultado principal mostra só o efeito direto. Um exercício de sensibilidade separado, na Etapa 4, deixa o utilizador escolher o multiplicador (por omissão 0). O exercício está identificado como ilustrativo e não entra nos totais.
2. **Dívida (V2).** Era calculada por decomposição de contributos, mais uma correção de +0,1 p.p. para bater certo com os 84,5%.
   - *Correção:* a dívida de referência em M€ obtém-se do rácio oficial e do PIB nominal. A ela soma-se a necessidade de financiamento adicional (−Δ saldo − financiamento não-dívida).
3. **Universo contabilístico não identificado (V2).** Os totais de receita e despesa (oe.gov.pt), a receita fiscal por imposto (subsetor Estado) e os programas orçamentais (despesa consolidada) estavam lado a lado, como se fossem comparáveis.
   - *Correção:* cada valor tem uma ótica declarada. Só os totais das Administrações Públicas entram no saldo; os restantes são contexto.
4. **Custos sem método documentado (V2).** Por exemplo, 950 M€ por p.p. de IVA, 90 M€ por cêntimo de ISP e 1 250 M€ por p.p. de TSU.
   - *Correção:* cada custo passa a ter um método explícito a partir de valores oficiais (natureza "calculado"), ou fica marcado como "ilustrativo".
5. **Pacotes partidários com montantes escolhidos pelo simulador (V2).** Por exemplo, "PCP: +1 000 M€ no SNS". Isto atribuía a partidos números que estes não apresentaram.
   - *Correção:* a origem passa a registar só o que foi anunciado, sem montantes inventados, e fica oculta até à Etapa 5.
6. **Juros de mercado (V2).** O valor de +200 M€ por p.p. não tinha fonte.
   - *Correção:* passa a pressuposto ilustrativo, desligado por omissão.
7. **Medidas permanentes (V2).** A lista era fixa no código e incluía parâmetros que podiam estar no valor de base.
   - *Correção:* cada medida tem um campo `duracao`.
8. **Combinação (E2).** A opção "combinar" estava fixa em 500 + 500 e não havia forma de impedir que o mesmo montante fosse contado duas vezes.
   - *Correção:* a repartição é feita com restrição (poupança + receita + dívida ≤ custo). O que fica por decidir é tratado como défice.
9. **Escalas das barras (E3).** As barras estavam escaladas a 2 000 M€ de forma arbitrária.
   - *Correção:* as barras passam a usar a mesma escala para receita e despesa, derivada dos valores.

### 2.3 Usabilidade
1. A origem partidária era visível durante as escolhas (V2), o que pode enviesar as decisões.
2. Siglas sem explicação: ISP, TSU, CESE, AIMI, p.p. Passam a ter um glossário e explicações junto ao controlo.
3. Em E2, os resultados ficavam escondidos em ecrãs seguintes, longe da decisão.
4. Em E3 não havia categorias e só existiam caixas de seleção, sem montantes ajustáveis.
5. Em V2, parte da informação dependia só da cor (régua do saldo). Passa a haver sempre um sinal (+/−) e texto.
6. A barra de etapas de E2 era feita de `span` não navegáveis por teclado. Passa a ser feita de botões.
7. Imprimir não funciona dentro do visualizador de artefactos. A aplicação deteta quando corre dentro de uma moldura e oferece "Copiar" em alternativa. Localmente, imprime normalmente.
8. O seletor de saldo inicial de E3 punha ao mesmo nível um ponto de partida fictício e dados reais.
   - *Alternativa:* um pressuposto "ponto de partida", com a opção oficial selecionada por omissão e as opções ilustrativas identificadas como tal. O ajustamento aparece numa linha própria do painel.

---

## 3. Mapeamento para as cinco etapas

| Etapa da especificação | Conteúdo vindo de | Novo |
|---|---|---|
| **1. Compreender o orçamento** | Intro e grandes números de V2 | 12 conceitos com valores do OE 2027 e quatro exercícios com feedback |
| **2. As escolhas têm consequências** | E2 completo | Montantes ajustáveis com restrição, financiado/por financiar, beneficiários, riscos, ligação à Etapa 3 |
| **3. Constrói o teu orçamento** | E3 (medidas, painel, explicação, "não inclui", exemplo, limpar, imprimir) e V2 (parâmetros, compromissos, financiamento, régua) | Catálogo com as 13 categorias, ficha por medida, incompatibilidades, pressupostos editáveis, guardar cenário |
| **4. Descobre o teu perfil orçamental** | V2 (resultado, quem ganha e quem paga, regras e riscos, parecer) | Bússola com metodologia documentada, contributos, consistência, sensibilidade ilustrativa |
| **5. Compara e aprende** | Propostas dos partidos de V2 (agora ocultas até aqui) | Comparação de dois cenários, quatro cenários exemplificativos neutros, revelação com aviso de validação, exportação |

---

## 4. Arquitetura integrada

```
ministro-financas/
├── index.html                 Estrutura das 5 etapas (sem valores financeiros)
├── css/app.css                Estilos (tema claro/escuro, impressão, telemóvel)
├── data/
│   ├── fontes.js              Registo de proveniência (MF_FONTES)
│   ├── referencia-2027.js     Cenário de referência OE 2027 (MF_REFERENCIA)
│   ├── medidas.js             Catálogo de medidas (MF_MEDIDAS)
│   └── cenarios.js            Cenários exemplificativos e conteúdos pedagógicos (MF_CENARIOS, MF_CONCEITOS)
├── js/
│   ├── motor.js               Motor de cálculo puro (navegador + Node)
│   ├── bussola.js             Algoritmo da bússola (navegador + Node)
│   └── app.js                 Estado, navegação, interface, persistência, exportação
├── tests/
│   ├── testes.js              Testes do motor e da bússola (Node ou navegador)
│   ├── testes.html            Executa os testes no navegador, sem instalar nada
│   └── e2e.js                 Testes de interface com Playwright (opcional)
├── README.md · METODOLOGIA.md · FONTES.md · AUDITORIA.md · REQUISITOS_MINISTRO_FINANCAS.md
```

**Princípios**
- **Dados em ficheiros `.js`** que definem um objeto global. Funcionam com `file://`, ao contrário de `fetch()` de JSON. Atualizar o ano ou as medidas não obriga a tocar na interface.
- **Motor e bússola como funções puras** (`calcular(referencia, medidas, estado)` → resultado). São usados pela interface e pelos testes.
- **Um único objeto de estado**, guardado em `localStorage`, partilhado pelas cinco etapas.
- **Navegação por âncora** (`#etapa1` … `#etapa5`), com regresso sem perda de escolhas.
- **Sem dependências externas.** Usam-se fontes do sistema, o que evita pedidos a servidores de terceiros (§11.1, §11.3).

---

## 5. Adenda — versão 4 (28 de outubro de 2026)

### 5.1 O que foi acrescentado
| Pedido | Implementação |
|---|---|
| Página de início sempre visível ao abrir | Vista 0: título-pergunta, o que se pode fazer em 4 passos, totais oficiais com contagem animada, mapa da despesa, aviso de exercício académico. Com progresso guardado aparece "Continuar onde ficaste". |
| Rodapé com contacto | Ligação `mailto:` para o e-mail do autor, botão "Copiar endereço" (para quando não há cliente de e-mail), data de atualização e "Todos os direitos reservados". |
| Comparar com os partidos | Etapa 6: tabela de 10 orçamentos (tu, proposta, 8 partidos), saldo em barras divergentes, bússola com todos os pontos, matriz medida × partido. |
| Escolher medidas por partido | Etapa 7: medidas agrupadas por partido com caixas de seleção, painel e bússola em tempo real, juntar ou substituir o orçamento da etapa 3. |
| Impacto visual | Indicadores de receitas, despesas, saldo e dívida em tempo real; barras de receitas e despesas; mapa em blocos da despesa; comparação inicial vs. atual; evolução do saldo e da dívida; animações subtis (respeitam "reduzir movimento"). |

### 5.2 Funcionalidades alteradas (nenhuma eliminada)
| Antes | Agora | Razão |
|---|---|---|
| Faixa de resultado em texto no topo | Quatro indicadores com variação e animação | Mesma informação, leitura mais rápida; o resultado completo continua no painel. |
| Etapa 4: gráfico de áreas em barras simples | Barras divergentes + mapa em blocos + evolução | Equivalente ou melhor; as barras antigas passaram a divergentes, com a referência visível. |
| Abrir na última etapa visitada | Abrir sempre no início, com botão "Continuar" | Pedido explícito; o progresso não se perde. |

### 5.3 Correções de dados após leitura dos relatórios oficiais
Com o Relatório do OE 2027 e o Relatório 08/2026 do CFP anexados, os valores do cenário de referência passaram de "secundário" ou "pendente" para **verificado**. Diferenças relevantes face à versão 3:

| Valor | Versão 3 | Versão 4 | Fonte |
|---|---|---|---|
| PIB nominal 2027 | 340 600 M€ (calculado, pendente) | **340 539 M€** (oficial) | Relatório |
| Componentes da receita / despesa | 4 / 5 agregados | **6 / 9** componentes do Quadro 3.1 | Relatório, Quadro 3.1 |
| Financiamento | "Emissão líquida" ≈ 16 700 M€ (imprensa) | **Necessidades líquidas 16 744 M€**; brutas 75 489 M€ | Relatório, Quadro 4.27 |
| Contribuição sobre a banca e CESE | 210 M€ e 434 M€ (imprensa) | **Corrigido:** 434 M€ é o total conjunto de CESE + AIMI + contribuição sobre o setor bancário + contribuição solidária temporária. As medidas passaram a "contribuição adicional", com base 0. | Relatório |
| Suplemento extraordinário das pensões | estimativa | **354,5 M€** (Segurança Social; minorante) | Relatório, Quadro 4.17 |
| Venda de imóveis | sem base | **530 M€** de base oficial (medida continua ilustrativa) | Relatório, Quadro 4.3 |
| Juros | só cenário de risco | + tabela oficial de sensibilidade (+25 a +100 pb) | Relatório, Quadro 6.7 |
| Regra europeia | — | Indicador simplificado da despesa líquida | Relatório, Quadro 3.4; CFP |

### 5.4 O que continua por validar
- 34 custos de medidas são **ilustrativos** (sem estimativa oficial publicada) e 3 vêm de fontes secundárias. Estão todos assinalados na aplicação.
- A **origem partidária** vem de anúncios noticiados. Deve ser substituída pelas propostas de alteração entregues na Assembleia da República.
- Os **pacotes partidários** usam uma intensidade-padrão de 25% nas medidas que os partidos não quantificaram.

---

## 6. Adenda — versão 5 (30 de outubro de 2026)

### 6.1 Pedidos e implementação
| Pedido | Implementação |
|---|---|
| Retirar perguntas, exercícios e "Aprendeste?" | Retirados os exercícios rápidos da etapa 1 (classificar receitas, despesas e financiamento; três perguntas de escolha múltipla) e a pergunta "Aprendeste?" da etapa 2. Também saíram dos dados (`data/cenarios.js`) e do estado guardado. |
| Substituir por gráficos que ilustrem o que está explicado | Etapa 1: seis gráficos (composição da despesa e da receita em 100 €, saldo e dívida, cascata da dívida, juros, crescimento real e preços), cada um com os conceitos que ilustra, a fonte e a natureza. Etapa 2: "Quatro caminhos lado a lado". Pormenor na página Metodologia, §12. |
| Documentação como páginas do site | Metodologia, Fontes, Auditoria e Instruções são páginas da aplicação, com o mesmo grafismo, separadores entre elas, índice "Nesta página" e botão "Voltar à página principal". São geradas a partir dos textos em `docs/` por `scripts/gerar-docs.js`, que também regenera a página Fontes a partir dos dados. |
| Título "O meu orçamento de Estado" | Título da página, marca no cabeçalho, assunto do e-mail de contacto, relatório impresso, exportação e documentação. |

### 6.2 Funcionalidades retiradas e alternativa
| Retirado | Razão | Alternativa |
|---|---|---|
| Exercícios da etapa 1 e pergunta da etapa 2 | Pedido explícito do utilizador | Gráficos que mostram os mesmos conceitos com os números reais da proposta (a classificação receita/despesa/financiamento passa a ver-se nos gráficos de 100 € e nos "quatro caminhos") |
| Ligações para ficheiros `.md` | Pedido explícito: a documentação deve ser uma página do site | Páginas de documentação dentro da aplicação; os textos-fonte continuam em `docs/` para edição |

Mantém-se a simulação de sensibilidade da etapa 4 ("E se a economia reagir?"): não é uma pergunta, é uma ferramenta de parâmetros. Passou a chamar-se "simulação ilustrativa" para não se confundir com exercícios.

---

## 7. Adenda — versão 6 (30 de outubro de 2026)

### 7.1 Pedidos e implementação
| Pedido | Implementação |
|---|---|
| Juntar a página "Escolhas" ao fim da etapa 1 e renumerar | A simulação do SNS é agora a parte 2 da etapa 1. Ficam seis etapas: 1 Compreender · 2 O meu orçamento · 3 Perfil orçamental · 4 Comparador · 5 Orçamento dos partidos · 6 Combinar propostas. As escolhas guardadas por versões anteriores são convertidas para a nova numeração. |
| Exportar e imprimir PDF nas páginas 3 a 6 | Botões "Exportar PDF" e "Imprimir" no topo de cada uma (nas etapas 5 e 6, depois da confirmação sobre a origem partidária). |
| Pedir o nome; capa com nome e data | Diálogo com nome obrigatório (lembrado neste navegador). Capa com nome, data e documento de referência. |
| PDF do perfil semelhante ao publicado pelo Governo | Capa, índice, seis capítulos numerados, quadros e gráficos numerados com fonte, cabeçalho corrido e "Página X de Y". Só a estrutura: sem logótipo, nome ou identidade gráfica de nenhuma entidade. |
| Gráficos a cores | Os relatórios incluem gráficos a cores (sempre com as cores do modo claro). |
| "Exercício académico criado com a app MyOE2027" com ligação para o início | No rodapé de todas as páginas do site e de todas as páginas dos relatórios, incluindo a capa. |
| Botão para alternar entre modo escuro e claro | No topo de todas as páginas; a escolha fica neste navegador. |

### 7.2 Funcionalidades alteradas
| Antes | Agora | Razão |
|---|---|---|
| Etapa 2 "Escolhas" separada | Parte 2 da etapa 1 | Pedido explícito; nenhum conteúdo foi retirado. |
| Botão "Imprimir / guardar PDF" (resumo de uma página) | Relatórios completos por etapa | Equivalente ou melhor: o resumo foi substituído pelo relatório do perfil. |
| Dentro do visualizador de artefactos, sem descargas nem impressão | Ficheiros (JSON, CSV e relatório pronto a imprimir) entregues com confirmação | O visualizador passou a oferecer descargas com confirmação; a impressão direta continua bloqueada lá. |

---

## 8. Adenda — versão 7 (31 de outubro de 2026)

| Pedido | Implementação |
|---|---|
| Retirar a página Auditoria; ordem Instruções, Metodologia, Fontes | A Auditoria deixa de ser página do site (este ficheiro fica no projeto como registo de trabalho). Separadores e rodapé pela ordem pedida. |
| Retirar "Copiar endereço" do e-mail | Fica só a ligação de e-mail. |
| Abrir sempre limpo | O estado deixa de ser gravado; dados de versões anteriores são apagados ao abrir. Escolhas, filtros e confirmação dos partidos começam sempre limpos. Só o modo claro/escuro fica guardado. |
| Filtros minimizáveis e "Limpar filtros" | Em O meu orçamento, os filtros abrem minimizados (com a categoria ativa visível no resumo) e há um botão "Limpar filtros". |

**Consequência da abertura limpa:** os cenários guardados no Comparador passam a durar só a visita. Para os conservar, usa a exportação JSON ou o relatório em PDF.

---

## 9. Adenda — versão 8 (31 de outubro de 2026)

| Pedido | Implementação |
|---|---|
| Guardar cenários em JSON ou CSV e carregá-los na aplicação | Em O meu orçamento: "Guardar JSON", "Guardar CSV" e "Carregar JSON ou CSV". O carregamento valida as medidas contra o catálogo, ajusta valores fora dos limites, recalcula tudo e avisa se o saldo mudou face ao gravado. O CSV passou a incluir os pressupostos. |
| Cenário E no quadrante superior direito | "Exemplo E: empresas e investimento público" (IRC 16%, TSU −2 p.p., investimento +1 500 M€, ambiente +300 M€). Posição (0,40; 0,47). Sem compensação: saldo −4 133 M€. |

## 10. Adenda — versão 9 (31 de outubro de 2026)

| Pedido | Implementação |
|---|---|
| Etapa 7 "O impacto na minha vida" | Nova etapa depois de Combinar propostas. Simulador do rendimento (por conta de outrem, independente, pensionista) e da empresa (sociedade; o ENI é encaminhado para independente). Cenário A (referência OE2027) contra Cenário B (com as medidas de O meu orçamento, sem as ignoradas por incompatibilidade). |
| Parâmetros com fonte e estado | `data/parametros-2027.js`: tabela do art. 68.º e taxa de solidariedade da Proposta de Lei (art. 60.º), coeficiente 1,0388 da Portaria n.º 455/2026/1, artigos do CIRS (25.º, 31.º, 53.º, 68.º-A, 69.º, 70.º, 78.º-A, 78.º-B), IRC da Lei n.º 64/2025, derrama estadual (art. 87.º-A CIRC), taxas da Segurança Social. IAS de 2027 provisório (valor de 2026). |
| Classificação das 46 medidas | `data/impacto-medidas.js`: 6 calculadas, 2 por validar (pensSup, benef), 21 potenciais, 17 sem impacto direto. |
| Privacidade | Estado numa closure em `js/impacto-ui.js`; sem armazenamento, rede ou consola; limpeza ao sair da etapa, na documentação, ao recomeçar, ao recarregar ou fechar a página e no botão "Limpar os meus dados". Aviso adicional quando alojada em moldura externa. |
| Navegação | 8 vistas (início e 7 etapas); "Etapa N de 7"; botão no fim de Combinar propostas; item 7 na página de início. |
| Testes | 14 testes novos do motor (74 no total) e 15 testes de interface e privacidade novos. |

## 11. Adenda — versão 10 (1 de novembro de 2026)

| Pedido | Implementação |
|---|---|
| Etapa 7: diferença entre o líquido de 2026 (regras em vigor) e o de 2027 | Cenário de 2026 com a tabela de IRS, a taxa de solidariedade (80 000 €) e o mínimo de existência (12 880 €) da Lei n.º 73-A/2025 e IRC de 19%. Cenário de 2027 com a proposta e as medidas escolhidas. Decomposição exata: variação do bruto + proposta do Governo + medidas. Rendimento bruto de 2027 opcional. |
| Escolher os cenários das etapas anteriores, incluindo os partidos | Seletor com O meu orçamento, proposta, cenários guardados, exemplos A–E, e, depois de confirmar na etapa 5, os 8 orçamentos dos partidos e a seleção de Combinar propostas. Tabela com o impacto em todos os cenários. |
| PDF do impacto e das medidas do cenário | Relatório "O impacto na minha vida" com 5 capítulos (dados, resultado, decomposição, medidas do cenário com efeito no meu caso e no saldo, contas do Estado, comparação entre cenários, parâmetros). Nome opcional; aviso de que leva os dados. |
| PDF de toda a análise | "Análise completa" na etapa 7: cinco partes (etapas 3 a 7), capítulos e quadros numerados de seguida. |
| Privacidade | Os dois PDF pessoais são os únicos com dados da etapa 7; o conteúdo sai da página ao sair da etapa, em Limpar, ao recomeçar e ao fechar. Texto de privacidade atualizado. |
| Testes | 76 testes do motor (tabela de 2026 contra as taxas médias publicadas, decomposição exata) e 51 de interface. |

## 12. Adenda — versão 11 (10 de novembro de 2026)

| Pedido | Implementação |
|---|---|
| Aplicar o design system de joaorosario.pt | Paleta Atlântico (#0b4f8a, profundo #082f4f) com coral (#b8432c) só como acento: um filete curto por baixo do título de cada vista e nos capítulos dos relatórios. Fraunces 500 nos títulos e números-chave; Inter no resto, com algarismos tabulares. Cantos de 4px, filetes de 1px, sem sombras. Navegação com a etapa atual em azul profundo; rodapé em campo azul profundo. Modo escuro com os tokens escuros do design system. Relatórios PDF com capa em bloco azul profundo, tabelas com cabeçalho azul profundo e títulos em Fraunces. |
| Sem pedidos externos | Os tipos de letra (Inter e Fraunces, variáveis, subconjunto latino, licença SIL OFL 1.1) vão em `fonts/` e, na versão num só ficheiro, embutidos como data URI. Nenhum pedido a Google Fonts nem a outro serviço. |
| Alterações publicadas noutra sessão (1 nov) | Integradas: metadados Open Graph para myoe2027.netlify.app, endereço público, página "Como usar" (o guia técnico anterior passou para `docs/GUIA-TECNICO.md`, fora da aplicação). |

## 13. Adenda — versão 12 (10 de novembro de 2026)

| Pedido | Implementação |
|---|---|
| Capa (porta de entrada, opção A) | Ecrã inteiro sem barra de etapas: título em Fraunces, "E se fosses tu a decidir?", «Começar» (etapa 1), «Ver a visão geral» (Início), uma linha de factos e o rodapé académico. Composição da capa do design system (blocos Atlântico, um bloco coral, filetes). Ligações diretas (#etapaN, #inicio, #doc-…) saltam a capa. Imagem de partilha `og-image.png` (1200×630) gerada a partir da capa; `favicon.svg`. |
| Propostas formais dos partidos | 21 correspondências marcadas como proposta de alteração (entregues até 6 nov. 2026), com valor do partido quando indicado (IL −1,8 p.p. no IRS; PS IRC 19%; PCP IRC 21% e 900 M€ em habitação; PS ISP −4 cêntimos equivalentes; Chega pensões +1,5%; PAN 100 M€; PS 200 M€ das rendas moderadas). Propostas que o simulador não representa ficam "fora" do pacote mas visíveis. Dez propostas relevantes sem medida listadas em Orçamento dos partidos. Fontes: ECO, RTP, Sábado, CM, DNoticias (Lusa). Não conferidas com os textos da AR. |
| Publicação em GitHub e Cloudflare Pages | Endereço `https://myoe.joaorosario.pt/` nos metadados, ligação canónica, rodapé e PDF. `scripts/preparar-publicacao.js` gera a pasta `publicar/` (comando de build do Cloudflare Pages). `_headers` com política de segurança de conteúdo que proíbe pedidos de rede (`connect-src 'none'`), `robots.txt`, `README.md` e `.gitignore`. |

## 14. Adenda — versão 13 (12 de novembro de 2026)

Evolução visual e de experiência de utilização segundo a especificação UI/UX, com base visual híbrida: Atlântico e Fraunces mantidos; fundo quente, cantos de 8 a 12px, sombras muito suaves e verde/vermelho semânticos adotados da especificação. Receitas e despesas continuam em azul e ocre.

| Área | Implementação |
|---|---|
| Tokens | Fundo `#f5f4ef`, superfícies brancas, filetes `#e3e2dc`; cantos 8px (cartões 12px); duas sombras suaves; transições de 0,18–0,24 s, desligadas com `prefers-reduced-motion`. Verde `#1f7a4d` e vermelho `#a3202e` para variações. Modo escuro com sombras próprias. |
| Ícones | Subconjunto Lucide (licença ISC) num sprite SVG embutido no `index.html`; sem pedidos externos. Usados em botões de exportar, importar, imprimir, copiar, na página de início e nos módulos da etapa 7. |
| Cabeçalho e navegação | Ligação direta a Metodologia; etapas visitadas com visto verde; barra de progresso de 3px; em ecrãs pequenos, linha "Etapa N de 7 · nome". Correção do excesso de largura a 360px. |
| Página de início | Herói com pergunta, dois botões (Começar a experiência, Explorar os números), linha "7 etapas · 10 a 15 minutos · As escolhas não são guardadas", quadro de indicadores ao lado, faixa de confiança com cinco garantias, cartões das sete etapas com ícone e descrição. Os textos e valores são os mesmos. |
| Bússola | Rótulos dos quadrantes e halo nos rótulos dos pontos. Posições inalteradas. |
| Indicadores | Explicação ao passar o rato (receitas, despesas, saldo, dívida). |
| Combinar propostas | Linha selecionada destacada; propostas fora do pacote atenuadas. |
| O que não mudou | Motor, dados, medidas, cenários, fontes, critérios da bússola, ordem das etapas, gravação, exportação e PDF, regras de privacidade. Comparação automática antes/depois: 11 cenários, 66 comparações, 0 diferenças. |

## 15. Adenda — versão 14 (2 de dezembro de 2026)

| Pedido | Implementação |
|---|---|
| Atualizar o site com o Orçamento aprovado e compará-lo com a proposta | `data/aprovado-2027.js` com o quadro revisto do Ministério das Finanças (24 nov.): receita 142 656 M€ (−700), despesa 143 181 M€ (+100), saldo −525 M€ (−0,2% do PIB, contra +275 M€ e +0,1%). ISP −500 M€ (travão às subidas), IVA −200 M€ (IVA zero no cabaz). Votação, 343 alterações por partido, principais alterações aprovadas e rejeitadas, leituras do Governo, do PS e da Comissão Europeia, 14 fontes novas. |
| Nova capa com a comparação | Capa: "O que mudou no Orçamento", quadro proposta/aprovado/diferença, barras do saldo, votação final global; botões «Ver a análise das duas versões» e «Abrir o simulador». |
| Página de análise das duas propostas | Vista `#analise`: indicadores, cascata do saldo (+275 → −525), tabela com natureza e fonte de cada valor, origem da diferença, alterações por tema com ligação ao catálogo, rejeitadas, votação, leituras, limitações e fontes. Sem a barra de etapas. |
| Simulador como ferramenta secundária, com a proposta aprovada | O simulador mantém-se igual e abre por «Abrir o simulador», pelo cabeçalho ou por #inicio. O Orçamento aprovado é um cenário a mais (referência derivada, sem medidas do catálogo) no Comparador, em Orçamento dos partidos e em O impacto na minha vida, e uma linha no Início do simulador. |
| Correção publicada noutra sessão | Integrada: em Combinar propostas, a caixa de um partido usa o valor desse partido (o mesmo do pacote). |
| Cálculos | Motor, medidas, pacotes e etapa 7 inalterados. Comparação automática com a v13: 5 cenários, 55 comparações, 0 diferenças. Testes do motor 82/82 (4 novos); testes de interface com 3 novos. |

## 16. Adenda — versão 15 (11 de dezembro de 2026)

| Pedido | Implementação |
|---|---|
| Atualizar com a versão aprovada do Orçamento e a análise da diferença para a proposta | Situação atualizada: redação final fixada a 10 dez., decreto da Assembleia publicado no Diário da Assembleia da República a 11 dez., envio para Belém previsto a 15 dez. (prazos do Presidente: 20 dias, ou 8 para fiscalização preventiva). Os totais não mudam: nenhuma fonte indica valores novos e o Governo não publicou outro quadro. |
| Nova secção "Aprovado não quer dizer aplicado" | O Governo diz que não aplica o IVA zero no cabaz (não define a lista) nem o fim da taxa de 10% das rendas moderadas. Reação de Chega, PS, BE e JPP. Saldo calculado sem o IVA zero: −325 M€ (−0,1% do PIB), marcado como **calculado**. |
| Nova secção "Da votação à lei" | Cronologia de 8 out. 2026 a 1 jan. 2027, com passos feitos e previstos e fonte em cada um. |
| Alterações aprovadas | Cinco itens novos: serviços de ama nas despesas de educação, dedução dos bilhetes de cinema, englobamento dos ganhos de jogos online, Chave Sénior, habitação pública para profissionais essenciais. Duas leituras novas (Governo depois da votação; Chega, PS, BE e JPP). |
| Capa e cabeçalho | Linha de situação na capa ("Decreto publicado a 11 dez. 2026 · segue para promulgação", com a nota sobre o IVA zero); estado no cabeçalho; rodapé "atualizado a 11 de dezembro de 2026". |
| Fontes | Sete novas (ECO, Observador, DN ×2, ComparaJá, Forbes Portugal, Simula.pt). O ComparaJá é um comparador comercial que resume notícias e está identificado como tal. |
| Cálculos | Motor, medidas, cenário «Orçamento aprovado» e etapa 7 inalterados. Testes do motor 83/83 (1 novo); testes de interface com verificações novas na capa e na análise. |

## 17. Adenda — versão 16 (12 de dezembro de 2026)

| Pedido | Implementação |
|---|---|
| Análise per capita da despesa por área de atuação do Governo e da Assembleia da República (opção escolhida: programas do OE + COFOG) | Secção «Quanto custa a cada um» na análise, com dados em `data/per-capita-2027.js`: programas do OE 2027 por residente ou por agregado que entrega IRS (seletor), com juros à parte e transferências assinaladas; Assembleia da República, Presidência e Tribunal Constitucional; COFOG de Portugal contra a média da UE em 2024 (€ por residente e % do PIB); evolução 2015–2024 por função (€ correntes por residente e % do PIB); «talão» que reparte um montante pelas funções, sem guardar o valor. |
| Fontes | Nove novas: INE/ECO e PORDATA (população), Governo (declarações de IRS), orçamento da Assembleia da República 2027, Lusa (dotações dos órgãos de soberania), PORDATA (COFOG em M€ e % do PIB), Eurostat (COFOG da UE e população). |
| Cálculos | Motor, cenários e etapa 7 inalterados. Testes do motor 85/85 (2 novos); testes de interface com verificações novas da secção. |

## 18. Adenda — versão 17 (28 de dezembro de 2026)

| Pedido | Implementação |
|---|---|
| Atualizar o site com a promulgação | Situação, capa, cabeçalho, cronologia «Da votação à lei», «Aprovado não quer dizer aplicado» e limitações: promulgação a 23 dez. e fiscalização sucessiva de três normas. A publicação em Diário da República não foi encontrada e fica como passo previsto. Os totais não mudam. |
| IAS de 2027 na etapa 7 | 555,39 € em 2027 e 537,13 € em 2026 (antes: 537,13 € nos dois anos). Marcado como provisório até sair a portaria. A dedução específica de 2027 passa a 4 743,03 €. |
| Por conferir | Tabela de IRS, taxa de solidariedade e mínimo de existência de 2027 com o texto final da lei. |
| Fontes | Cinco novas: Presidência da República, ECO, Idealista/Lusa, Notícias ao Minuto e Observador. |

## 19. Adenda — versão 18 (28 de dezembro de 2026)

| Pedido | Implementação |
|---|---|
| Acrescentar a infografia «Quanto custa o Estado a cada um» ao site e atualizar a página inicial | A infografia já estava em `infografia/`, com o mesmo conteúdo, mas só com uma ligação na análise. A capa passa a ter uma faixa com a despesa por residente de Portugal e da UE (calculada a partir de `data/per-capita-2027.js`) e ligação à infografia; a infografia ganha uma ligação de regresso e a Defesa na legenda do topo (faltava, e as parcelas não somavam o total). No ficheiro único, as ligações apontam para o site. |
| Cálculos | Motor, cenários e etapa 7 inalterados. |
| Correção: faixa sem estilos para quem já tinha visitado o site | O navegador juntava o HTML novo ao CSS e ao JS antigos em cache. `scripts/preparar-publicacao.js` passa a acrescentar aos endereços de CSS e JS um resumo do conteúdo (`?v=…`). |
