# O meu orçamento de Estado — guia técnico

Simulador interativo do Orçamento do Estado português para 2027. É um exercício académico baseado em informação pública.

A aplicação (MyOE2027) abre sempre numa **página de início** que explica o conceito. Seguem-se sete etapas ligadas entre si:

1. **Compreender:** doze conceitos e seis gráficos com os números da proposta; na parte 2, as escolhas têm consequências (como pagar 1 000 M€ a mais para o SNS, com quatro caminhos lado a lado).
2. **O meu orçamento:** 46 medidas, com indicadores de receitas, despesas, saldo e dívida em tempo real; cinco cenários de exemplo (A a E); guardar o cenário num ficheiro JSON ou CSV e carregá-lo noutra visita.
3. **Perfil orçamental:** gráficos, riscos, regras europeias e bússola.
4. **Comparador:** dois cenários lado a lado, cenários guardados, revelação da origem das medidas e exportação.
5. **Orçamento dos partidos:** o teu orçamento ao lado do orçamento de cada partido (proposta do Governo + todas as medidas anunciadas pelo partido), em medidas, saldo e bússola.
6. **Combinar propostas:** escolhe medidas partido a partido e vê o resultado no cálculo e na bússola. Podes juntar a seleção ao teu orçamento.
7. **O impacto na minha vida:** compara o teu rendimento líquido de 2026 (regras em vigor) com o de 2027 (proposta e medidas do cenário que escolheres: O meu orçamento, cenários guardados, exemplos, orçamentos dos partidos ou a seleção de Combinar propostas). Funciona para trabalho por conta de outrem, trabalho independente, pensão ou uma sociedade. Exporta o PDF do impacto e a análise completa de todas as etapas. Os dados que introduzes não são guardados e são apagados quando sais da etapa.

As etapas 3 a 7 exportam e imprimem um **relatório em PDF**. Na etapa 7 há também a **análise completa**, com todas as etapas num só PDF. Os relatórios têm capa, o nome do utilizador (opcional na etapa 7), gráficos a cores e rodapé MyOE2027 em todas as páginas. O botão no topo alterna entre modo claro e escuro.

A documentação (estas Instruções, a Metodologia e as Fontes) faz parte do site: as ligações estão no rodapé de todas as páginas.

Cada visita começa do zero: ao abrir de novo o ficheiro ou o artefacto, as escolhas, os filtros e a confirmação sobre a origem das medidas dos partidos aparecem limpos.

A aplicação usa HTML, CSS e JavaScript simples, sem dependências nem servidor. As escolhas ficam apenas na memória do navegador durante a visita.

---

## 1. Abrir a aplicação

**Opção A — diretamente (mais simples)**
Abre `index.html` com duplo clique. Funciona no Chrome, Edge, Firefox e Safari a partir do disco (`file://`). Os dados estão em ficheiros `.js`, por isso não é preciso servidor.

**Opção C — um único ficheiro**
`dist/o-meu-orcamento-de-estado.html` contém a aplicação inteira (estilos, dados, código e documentação) num só ficheiro. Pode ser enviado por e-mail, copiado para uma pen ou alojado em qualquer servidor de páginas estáticas, sem pastas. Para o regenerar depois de alterar dados, textos ou código:
```bash
node scripts/gerar-unico.js
```
A versão em pastas continua a ser a que se edita; o ficheiro único é gerado a partir dela.

**Opção B — com um servidor local** (recomendado para partilhar na rede ou testar no telemóvel)
```bash
cd ministro-financas-v4
python3 -m http.server 8000
# abrir http://localhost:8000
```

A aplicação não faz pedidos a servidores externos: usa as fontes de letra do sistema.

---

## 2. Testar

**Testes do motor de cálculo, da bússola e dos pacotes partidários**
- Sem instalar nada: abre `tests/testes.html` no navegador.
- Com Node.js: `node tests/testes.js`

Cobrem:
- dados e proveniência;
- saldo positivo e negativo;
- alterações de receita e de despesa;
- financiamento por dívida e financiamento que não é receita;
- identidade Saldo = Receitas − Despesas;
- incrementalidade, não dupla contagem e incompatibilidades;
- limites dos controlos e pressupostos;
- escolhas da etapa 1 (financiamento do SNS);
- direção, monotonia, simetria e limites da bússola;
- somas dos componentes oficiais, PIB, juros (+100 pb = +505 M€) sem dupla contagem com o cenário de risco;
- regra da despesa líquida (base e exclusões);
- pacotes partidários (validade, intensidade-padrão, exclusão de alternativas, identidade do saldo);
- documentação (as páginas existem, têm índice e não têm ligações para ficheiros `.md`);
- etapa 7: parâmetros com fonte e estado, mapeamento das 46 medidas, tabela progressiva contra taxa média, continuidade do mínimo de existência, identidade sem medidas (A = B), dupla contagem (IRC 18%, IRS, TSU → IRC, medidas por validar e incompatíveis), perfis, 12 contra 14 pagamentos, casados e dependentes, regiões autónomas, contabilidade organizada, dados em falta, ENI, sinais e determinismo.

**Testes de interface (opcional)**
```bash
npm install playwright
npx playwright install chromium
node tests/e2e.js           # capturas e PDF em tests/capturas/
APP=dist/o-meu-orcamento-de-estado.html node tests/e2e.js   # os mesmos testes sobre o ficheiro único
```

Cobrem:
- página de início (aparece sempre, indicadores animados, botão "Continuar");
- rodapé com contacto e ligações para a documentação;
- páginas de documentação (separadores, índice, âncoras, botão de voltar);
- navegação pelas 8 vistas (início e 7 etapas);
- gráficos e caminhos da etapa 1 (sem perguntas nem exercícios);
- botão claro/escuro e rodapé MyOE2027;
- relatórios em PDF (nome obrigatório, capa, quadros e gráficos, ligação em todas as páginas);
- guardar o cenário em JSON e CSV e voltar a carregá-lo (mesmo saldo, mesmas escolhas, ficheiro inválido sem efeito);
- exemplo E no quadrante superior direito da bússola;
- cada abertura começa limpa (escolhas, filtros e confirmação dos partidos);
- filtros de O meu orçamento minimizados ao abrir e botão "Limpar filtros";
- controlos, painel e incompatibilidades;
- exemplos, bússola, cenários guardados e revelação da origem;
- Orçamento dos partidos e Combinar propostas;
- exportação JSON e CSV, impressão em PDF;
- telemóvel a 390 px sem deslocamento horizontal;
- etapa 7: escolha do cenário (O meu orçamento, proposta, exemplos, partidos e seleção de Combinar propostas), comparação 2026 → 2027 contra o motor, PDF do impacto e análise completa (cinco partes, numeração seguida); os três perfis e a empresa contra o motor, sem medidas (diferença zero), só medidas sem impacto direto, medidas por validar, ENI encaminhado para independente, validação de dados;
- privacidade da etapa 7: valor sentinela ausente das exportações JSON e CSV, dos ficheiros de cenário, do resumo, dos relatórios, do estado e das variáveis globais; nada em localStorage (além do tema), sessionStorage, IndexedDB ou cookies; zero pedidos de rede; nada na consola; limpeza ao sair da etapa, ao abrir a documentação, em "Limpar os meus dados", ao recomeçar e ao recarregar, sem apagar as escolhas;
- funcionamento dentro de uma moldura (iframe), incluindo o aviso de alojamento da etapa 7;
- ausência de erros de JavaScript.

---

## 3. Estrutura

```
fonts/                     Inter e Fraunces (woff2 variáveis, subconjunto latino) e licenças SIL OFL 1.1
index.html                 Início, 7 etapas, páginas de documentação, diálogo do relatório e rodapé
css/app.css                Estilos: tema claro e escuro, telemóvel, impressão, gráficos
data/fontes.js             Registo de proveniência (URL, entidade, datas, tipo)
data/referencia-2027.js    Cenário de referência OE 2027, cada valor com natureza e validação
data/aprovado-2027.js      Orçamento aprovado (24 nov. 2026): totais, variações, alterações, votação; referencia(REF) para o motor
data/medidas.js            Catálogo de 46 medidas em 13 categorias, origem partidária oculta (8 partidos)
data/cenarios.js           Conceitos, simulação das escolhas e cenários exemplificativos
data/documentacao.js       Páginas de documentação (gerado a partir de docs/)
data/parametros-2027.js    Etapa 7: escalões, taxas, deduções e contribuições de 2027, cada um com fonte, estado legal e validação
data/impacto-medidas.js    Etapa 7: como cada uma das 46 medidas chega a uma pessoa ou empresa (classe, perfis, regra, base)
js/motor.js                Motor de cálculo (funções puras; navegador e Node)
js/bussola.js              Algoritmo da bússola (funções puras; navegador e Node)
js/partidos.js             Pacotes partidários (funções puras; navegador e Node)
js/cenario-ficheiro.js     Leitura dos cenários guardados em JSON ou CSV (funções puras; navegador e Node)
js/impacto.js              Etapa 7: cálculo de IRS, Segurança Social, IRC e derramas, cenários A e B (funções puras; navegador e Node)
js/graficos.js             Gráficos em HTML/SVG: 100 quadrados, colunas, cascata, barras, mapa em blocos, bússola
js/app.js                  Estado, navegação, interface, documentação, relatórios, exportação, impressão
js/impacto-ui.js           Etapa 7: formulários, resultados e limpeza; os dados vivem só dentro do módulo
docs/                      Textos-fonte das páginas (INSTRUCOES, METODOLOGIA, FONTES), registo de trabalho (AUDITORIA, não publicado) e a especificação
scripts/gerar-fontes.js    Gera docs/FONTES.md a partir de data/
scripts/gerar-docs.js      Gera data/documentacao.js a partir de docs/ (chama gerar-fontes.js)
scripts/gerar-unico.js     Gera dist/o-meu-orcamento-de-estado.html, a aplicação num só ficheiro
dist/                      Versão num único ficheiro HTML (gerada)
tests/                     testes.js, testes.html, e2e.js
```

---

## 4. Atualizar dados e documentação

- **Valores de referência:** edita `data/referencia-2027.js`.
  - Cada valor tem `v`, `u`, `nat`, `val`, `fonte` e `ref` ou `metodo`.
  - Para mudar de ano, copia o ficheiro, altera valores e fontes, e muda o `<script>` em `index.html`.
- **Medidas:** edita `data/medidas.js`.
  - O efeito é sempre incremental face à proposta.
  - O sinal refere-se à receita, à despesa ou ao financiamento, nunca ao saldo.
  - Preenche `incompativel` quando duas medidas tocam na mesma base.
  - Corre `node tests/testes.js`: os testes de dados verificam campos, categorias, fontes e simetria das incompatibilidades.
- **Parâmetros da etapa 7:** edita `data/parametros-2027.js` (por exemplo, quando sair a portaria do IAS de 2027 ou o texto final do Orçamento). Atualiza `estado` e `val` e corre os testes.
- **Documentação:** edita os textos em `docs/` e corre `node scripts/gerar-docs.js`. O script regenera a página Fontes a partir de `data/` e converte as quatro páginas para `data/documentacao.js`. Não é preciso editar HTML.
- **Origem partidária:**
  - Quando as propostas de alteração forem publicadas no Parlamento, substitui as entradas `origem` pelas propostas formais.
  - Põe `origensMeta.validada = true` em `data/medidas.js`.

---

## 5. Cada visita começa do zero

- As escolhas (medidas, pressupostos, simulação do SNS, cenários guardados, seleção de propostas), os filtros e a confirmação sobre a origem das medidas dos partidos ficam apenas em memória durante a visita. Ao fechar e abrir de novo, tudo começa limpo.
- O nome pedido para os relatórios é lembrado só durante a visita.
- Dados guardados por versões anteriores da aplicação são apagados do navegador ao abrir.
- Fica guardada apenas a preferência de modo claro ou escuro, que não é uma escolha do exercício.
- Nada é enviado para servidores.
- **Etapa 7:** os dados pessoais ou da empresa ficam numa variável interna do módulo `js/impacto-ui.js`, fora do estado das outras etapas, e não entram nas exportações gerais. Só entram nos PDF do impacto e da análise completa, quando os pedes; esse conteúdo sai da página quando sais da etapa. São apagados ao sair da etapa, ao abrir a documentação, ao recomeçar, ao recarregar ou fechar a página e no botão "Limpar os meus dados". Não se pede nome, NIF, morada, IBAN, número de Segurança Social nem identificação da empresa.
- "Recomeçar a experiência" (Comparador) limpa tudo sem fechar a página.

**Guardar e carregar cenários em ficheiro.** Em O meu orçamento, "Guardar JSON" ou "Guardar CSV" grava as escolhas e os pressupostos num ficheiro no computador de quem usa a aplicação. "Carregar JSON ou CSV" lê esse ficheiro noutra visita:
- aplica as medidas e os pressupostos e acrescenta o cenário à lista do Comparador;
- ignora medidas que já não existam no catálogo e ajusta valores fora dos limites dos controlos, dizendo quantas foram;
- recalcula sempre os resultados com os dados atuais; se o saldo for diferente do que ficou gravado no ficheiro, avisa;
- um ficheiro inválido não altera nada.

Os ficheiros exportados no Comparador ("Descarregar JSON" e "Descarregar CSV") têm o mesmo formato e também podem ser carregados.

---

## 6. Limitações principais

Ver a página Metodologia (§8 e §14) e a página Fontes (§10 e §12). Em resumo:
- **Efeito direto, num ano.** A aplicação não estima efeitos na economia.
- **Só 2027.** Não há projeção para os anos seguintes (seria preciso um modelo que o simulador não tem).
- **Custos ilustrativos.** Muitas medidas têm custo ilustrativo, sempre assinalado.
- **Origem partidária por validar.** Vem de anúncios noticiados. Só é mostrada nas etapas 4 a 6, depois de o utilizador confirmar que compreende isto.
- **Pacotes partidários ilustrativos.** Nas medidas que os partidos não quantificaram usa-se uma intensidade-padrão de 25% da amplitude do controlo, igual para todos. Não são os orçamentos dos partidos.
- **Etapa 7 é uma estimativa pedagógica.** Compara as regras de 2026 com as da Proposta de Lei para 2027 (texto final por conferir), usa um IAS de 2027 provisório e não considera deduções pessoais, IRS Jovem, retenção na fonte, tabelas das regiões autónomas nem a derrama de cada município. Não é aconselhamento fiscal.
- **Impressão e descargas.** Dentro de visualizadores que bloqueiam impressão e descargas (por exemplo, quando publicada como artefacto), a aplicação esconde esses botões e oferece "Copiar resumo". Localmente, funcionam.

---

## 7. Autor e contacto

O rodapé mostra o contacto (`joao.m.rosario@gmail.com`), a data de atualização e "Todos os direitos reservados". Para alterar, edita o bloco `<div class="autor">` no fim de `index.html`.
