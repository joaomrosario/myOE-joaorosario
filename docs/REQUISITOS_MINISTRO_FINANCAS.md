MINISTRO DAS FINANÇAS POR UM DIA

# Requisitos funcionais, técnicos e de experiência do utilizador

**Versão:** 1.0  
**Produto:** Simulador interativo de Orçamento do Estado português  
**Idioma:** Português de Portugal (pt-PT)  
**Formato inicial:** Aplicação web autónoma em HTML, CSS e JavaScript  
**Público-alvo:** Cidadãos sem formação específica em economia ou finanças públicas

---

## 1. Visão do produto

### 1.1. Objetivo

Criar uma aplicação interativa que permita a qualquer cidadão assumir simbolicamente o papel de Ministro das Finanças e experimentar decisões sobre receitas, despesas, impostos, investimento público, prestações sociais, défice e dívida pública.

A aplicação deve transformar conceitos de finanças públicas em decisões concretas, permitindo ao utilizador compreender que:

- A despesa pública tem de ser financiada.
- A redução de impostos pode diminuir a receita do Estado.
- O aumento da despesa pode exigir novas receitas, poupanças noutras áreas ou financiamento adicional.
- As decisões orçamentais produzem efeitos económicos e sociais diferentes entre famílias, empresas e grupos da população.
- Um orçamento equilibrado num determinado ano não garante, por si só, sustentabilidade financeira a longo prazo.
- Diferentes combinações de políticas podem conduzir a resultados orçamentais semelhantes, mas com consequências distributivas diferentes.

### 1.2. Princípios fundamentais

1. Neutralidade política: não favorecer qualquer partido, ideologia ou solução política.
2. Aprendizagem pela experimentação: o utilizador aprende através das consequências das suas decisões.
3. Transparência: todos os resultados devem poder ser explicados e rastreados até aos dados e pressupostos utilizados.
4. Rigor financeiro: distinguir valores oficiais, estimativas, pressupostos e simulações.
5. Anonimização durante o exercício: ocultar a origem política das medidas até o utilizador terminar a experiência.
6. Acessibilidade: linguagem simples, sem exigir conhecimentos prévios de economia.
7. Autonomia: permitir testar cenários alternativos sem penalizar o utilizador por escolhas específicas.
8. Não prescrição eleitoral: a aplicação não deve recomendar um partido nem apresentar a bússola como um teste ideológico definitivo.

---

## 2. Arquitetura geral da experiência

A aplicação deve funcionar como uma experiência contínua, dividida em cinco etapas.

| Etapa | Designação | Objetivo |
|---:|---|---|
| 1 | Compreender o orçamento | Aprender conceitos fundamentais |
| 2 | As escolhas têm consequências | Compreender as opções de financiamento |
| 3 | Constrói o teu orçamento | Escolher medidas e gerir o saldo |
| 4 | Descobre o teu perfil orçamental | Analisar resultados e construir a bússola |
| 5 | Compara e aprende | Comparar o perfil com propostas políticas e cenários alternativos |

O utilizador deve poder acompanhar o seu progresso através de uma barra de etapas.

A navegação deve permitir regressar a etapas anteriores sem perder as decisões tomadas.

A experiência deve funcionar como uma aplicação única, e não como um conjunto de páginas HTML independentes.

---

## 3. Etapa 1 — Compreender o orçamento

### 3.1. Objetivo

Explicar os conceitos essenciais antes de apresentar decisões complexas.

### 3.2. Conteúdos

Apresentar explicações breves e exemplos para:

- Receitas do Estado.
- Impostos diretos e indiretos.
- Contribuições sociais.
- Despesa corrente.
- Investimento público.
- Prestações sociais.
- Saldo orçamental.
- Défice e excedente.
- Dívida pública.
- Juros da dívida.
- Crescimento económico.
- Inflação.

### 3.3. Interação

Incluir pequenos exercícios, como:

- Identificar se uma medida aumenta receitas ou despesas.
- Descobrir o efeito de uma redução de impostos.
- Distinguir défice de dívida pública.
- Perceber o que acontece quando a despesa aumenta sem financiamento adicional.

Cada resposta deve ter feedback explicativo, sem limitar o acesso às etapas seguintes.

---

## 4. Etapa 2 — As escolhas têm consequências

### 4.1. Objetivo

Manter e melhorar o HTML existente `ministro_financas_etapa2_escolhas.html`.

Esta etapa deve ensinar o utilizador a financiar uma decisão de despesa pública antes de construir um orçamento completo.

### 4.2. Desafio inicial

Apresentar um cenário pedagógico:

> O Estado pretende reforçar o SNS em 1.000 milhões de euros por ano. Como financiar esta medida?

O valor é ilustrativo e não deve ser apresentado como uma estimativa oficial do custo de uma medida concreta.

### 4.3. Opções de financiamento

O utilizador pode escolher:

1. Reduzir despesas noutras áreas.
2. Aumentar receitas fiscais.
3. Recorrer a financiamento adicional.
4. Combinar as opções anteriores.

Cada opção deve permitir ajustar o montante em milhões de euros.

### 4.4. Resultados

Após a escolha, apresentar:

- Montante financiado.
- Montante por financiar.
- Impacto estimado no saldo anual.
- Vantagens e desvantagens da opção escolhida.
- Beneficiários potenciais.
- Principais riscos e incertezas.

O sistema deve impedir que o mesmo montante seja contabilizado simultaneamente como poupança, receita e financiamento.

### 4.5. Exercício de aprendizagem

No final, incluir uma pergunta de compreensão e uma opção para experimentar outra combinação de financiamento.

Preservar os elementos úteis já existentes no HTML original, melhorando a navegação, a apresentação dos resultados e a clareza das explicações.

---

## 5. Etapa 3 — Constrói o teu orçamento

### 5.1. Objetivo

Manter e melhorar o HTML existente `ministro_financas_etapa3_construir_orcamento.html`.

O utilizador passa a construir o seu próprio cenário orçamental, selecionando medidas de receita e despesa.

### 5.2. Estrutura do ecrã

O ecrã deve incluir quatro áreas:

#### A. Painel de situação orçamental

Apresentar permanentemente:

- Receitas totais.
- Despesas totais.
- Saldo orçamental.
- Défice ou excedente.
- Dívida pública, quando existirem dados e pressupostos suficientes.
- Diferença relativamente ao cenário de referência.

#### B. Catálogo de medidas

Organizar as medidas por categorias:

- IRS e rendimento das famílias.
- IRC e tributação das empresas.
- IVA e outros impostos.
- Combate à fraude e evasão fiscal.
- Saúde.
- Educação.
- Pensões e prestações sociais.
- Habitação.
- Transportes e ferrovia.
- Investimento público.
- Funcionamento da Administração Pública.
- Juros e dívida pública.
- Outras medidas.

#### C. Área de escolhas

Permitir selecionar medidas, alterar parâmetros quando aplicável, retirar medidas e consultar os respetivos efeitos.

#### D. Explicação dos resultados

Mostrar de forma compreensível o que mudou, porquê e quais as principais consequências previsíveis.

### 5.3. Características das medidas

Cada medida deve ter:

- Identificador único.
- Designação neutra.
- Descrição em linguagem simples.
- Categoria.
- Tipo: receita, despesa, poupança ou financiamento.
- Montante anual.
- Unidade e período de referência.
- Impacto no saldo.
- Efeitos distributivos conhecidos ou estimados.
- Beneficiários e grupos potencialmente prejudicados.
- Possíveis efeitos económicos indiretos.
- Pressupostos e incertezas.
- Fonte documental.
- Origem política, quando aplicável, guardada sem ser mostrada durante o exercício.

### 5.4. Ajustes e limites

O utilizador deve poder:

- Ativar ou desativar medidas.
- Alterar montantes quando a medida permitir essa opção.
- Combinar medidas.
- Repor os valores de referência.
- Guardar um cenário localmente.
- Comparar duas versões do seu orçamento.
- Imprimir ou exportar os resultados.

Os limites de cada controlo devem ser definidos de acordo com a natureza da medida, evitando valores arbitrários que produzam cenários impossíveis.

### 5.5. Cálculo automático

Sempre que o utilizador altera uma decisão, atualizar imediatamente os indicadores.

Regra elementar:

> **Saldo orçamental = Receitas totais − Despesas totais.**

Uma redução de despesa melhora o saldo; um aumento de despesa piora-o. Uma redução de receita piora o saldo; um aumento de receita melhora-o.

O sistema deve distinguir financiamento de receita. A emissão de dívida não deve ser tratada como receita fiscal nem como melhoria estrutural do saldo.

O cálculo deve considerar o cenário de referência e o efeito incremental de cada medida, sem duplicar montantes já incorporados na base.

---

## 6. Etapa 4 — Descobre o teu perfil orçamental

### 6.1. Objetivo

Transformar as decisões do utilizador numa explicação clara do seu perfil de preferências orçamentais.

Esta etapa ainda deve ser desenvolvida e integrada com as anteriores.

### 6.2. Resumo dos resultados

Apresentar:

- Saldo final do cenário.
- Variação das receitas.
- Variação das despesas.
- Principais medidas escolhidas.
- Principais grupos beneficiados.
- Principais riscos e compromissos.
- Distância ao equilíbrio orçamental.
- Sustentabilidade indicativa, apenas quando os dados permitem calculá-la.

### 6.3. Bússola orçamental

Construir um gráfico bidimensional com dois eixos:

- **Eixo horizontal:** maior prioridade relativa às famílias ↔ maior prioridade relativa às empresas.
- **Eixo vertical:** maior contenção orçamental ↔ maior despesa e intervenção pública.

O gráfico deve mostrar:

- Posição do utilizador.
- Identificação dos dois eixos.
- Explicação do significado da posição.
- Medidas que mais contribuíram para o resultado.
- Grau de confiança ou limitações da classificação.

A posição deve resultar de uma metodologia explícita, documentada e testável. Não pode ser calculada através de uma simples soma indiscriminada de montantes, pois medidas de dimensões diferentes não são diretamente comparáveis.

O algoritmo deve normalizar os indicadores, considerar a direção do efeito de cada medida e evitar dupla contagem.

A posição na bússola é uma representação simplificada das escolhas efetuadas, não uma classificação científica da personalidade política do utilizador.

### 6.4. Dimensão orçamental e dimensão distributiva

O sistema deve distinguir duas perguntas:

1. Qual é a orientação geral das escolhas do utilizador?
2. Qual é o impacto estimado dessas escolhas no orçamento e na distribuição dos recursos?

Estas perguntas não devem ser confundidas. Uma política pode beneficiar famílias e, simultaneamente, aumentar a despesa pública; outra pode beneficiar empresas e melhorar a receita.

---

## 7. Etapa 5 — Compara e aprende

### 7.1. Objetivo

Permitir ao utilizador comparar o seu cenário com cenários alternativos e, quando existirem dados validados, com propostas políticas reais.

### 7.2. Comparação inicial

Permitir comparar:

- Cenário de referência.
- Cenário criado pelo utilizador.
- Cenário alternativo.
- Cenários exemplificativos com diferentes prioridades orçamentais.

Apresentar as diferenças em receitas, despesas, saldo, medidas e efeitos distributivos.

### 7.3. Comparação com propostas políticas reais

Só ativar esta funcionalidade quando existir uma base de dados validada das medidas e respetiva origem.

Durante as etapas anteriores, a origem política deve permanecer oculta. No final, o utilizador pode optar por revelar a correspondência entre medidas e propostas reais.

A comparação deve:

- Identificar as fontes oficiais.
- Indicar o período e o universo de cada proposta.
- Distinguir propostas de medidas aprovadas.
- Distinguir custos estimados de custos oficiais.
- Explicar quando duas propostas não são diretamente comparáveis.
- Não inferir a intenção política de um partido.
- Não recomendar voto nem apresentar uma classificação eleitoral.

A aplicação não deve afirmar que um conjunto de medidas representa integralmente um partido se apenas estiverem disponíveis algumas medidas.

---

## 8. Modelo de dados e fontes

### 8.1. Cenário de referência

Criar uma base de dados para um ano orçamental selecionado, com:

- Receitas por classificação económica.
- Despesas por classificação económica.
- Despesas por função.
- Saldo orçamental.
- Dívida pública.
- Pressupostos macroeconómicos relevantes.
- Execução orçamental, quando disponível.
- Fontes e datas de atualização.

A base de referência deve distinguir o orçamento aprovado, as previsões e os valores de execução efetiva.

### 8.2. Fontes prioritárias

Usar prioritariamente fontes oficiais portuguesas:

- Entidade Orçamental: https://www.eo.gov.pt/
- Portal do Orçamento do Estado: https://www.oe.gov.pt/
- Assembleia da República: https://www.parlamento.pt/
- Conselho das Finanças Públicas: https://www.cfp.pt/
- PORDATA: https://www.pordata.pt/
- Instituto Nacional de Estatística: https://www.ine.pt/
- Banco de Portugal: https://www.bportugal.pt/

O Conselho das Finanças Públicas deve ser utilizado como fonte independente de análise e avaliação de riscos, sem confundir as suas projeções com os valores oficiais do Governo.

### 8.3. Registo de proveniência

Cada valor relevante deve incluir:

- Fonte.
- URL ou referência documental.
- Página, quadro ou artigo, quando aplicável.
- Data de publicação.
- Data de consulta ou atualização.
- Unidade.
- Ano de referência.
- Natureza do valor: oficial, estimado, calculado ou ilustrativo.
- Método de cálculo.
- Pressupostos e limitações.

Não inventar valores, fontes ou referências documentais.

Quando não for possível verificar um montante, assinalá-lo como pendente de validação ou substituir temporariamente por um valor ilustrativo claramente identificado.

### 8.4. Separação entre dados e interface

Não codificar todos os valores financeiros diretamente no HTML.

Manter os dados num objeto JavaScript estruturado ou num ficheiro de dados separado, de forma a permitir atualizar o ano, as medidas e os pressupostos sem reconstruir a interface.

---

## 9. Regras financeiras e metodológicas

O motor de cálculo deve cumprir as seguintes regras:

1. Distinguir receitas, despesas, poupanças e financiamento.
2. Evitar contar duas vezes o mesmo efeito orçamental.
3. Separar medidas novas de efeitos de medidas aprovadas em anos anteriores.
4. Distinguir orçamento aprovado, previsão e execução.
5. Identificar a ótica contabilística de cada valor.
6. Não confundir saldo em contabilidade pública com saldo em contas nacionais.
7. Não assumir que uma medida produz automaticamente os efeitos económicos pretendidos.
8. Não considerar que todo o aumento de receita é permanente.
9. Não assumir que as poupanças anunciadas são integralmente realizáveis.
10. Identificar efeitos plurianuais e custos recorrentes quando existirem dados.
11. Assinalar incertezas e limitações de estimativa.
12. Impedir que medidas incompatíveis sejam aplicadas simultaneamente sem aviso.
13. Permitir atualizar pressupostos e recalcular cenários.
14. Manter rastreabilidade entre os resultados apresentados e os dados de origem.

Quando não existir um modelo económico validado para estimar efeitos indiretos, mostrar apenas o impacto direto e explicar a limitação.

---

## 10. Design e experiência do utilizador

### 10.1. Identidade visual

Criar uma identidade visual moderna, credível e acessível, inspirada em ferramentas de visualização de dados e simuladores públicos.

Evitar a aparência de um formulário administrativo tradicional ou de uma aplicação partidária.

### 10.2. Elementos de interface

Utilizar:

- Cartões de indicadores.
- Barras de progresso.
- Gráficos de barras.
- Comparações antes/depois.
- Controlos deslizantes quando fizerem sentido.
- Etiquetas para valores oficiais, estimativas e valores ilustrativos.
- Explicações contextuais curtas.
- Cores com significado consistente para receitas, despesas, saldo positivo e saldo negativo.

Não depender exclusivamente da cor para comunicar informação.

### 10.3. Linguagem

Utilizar português de Portugal, frases curtas e explicações acessíveis.

Sempre que surgir um conceito técnico, apresentar uma explicação simples junto ao indicador.

### 10.4. Responsividade e acessibilidade

A aplicação deve:

- Funcionar em telemóveis, tablets e computadores.
- Permitir navegação por teclado.
- Utilizar contraste adequado.
- Apresentar rótulos claros nos controlos.
- Ter gráficos com alternativas textuais.
- Não depender de interações exclusivas de rato.
- Manter os valores e o texto legíveis em ecrãs pequenos.

---

## 11. Requisitos técnicos

### 11.1. Formato inicial

Criar uma aplicação HTML autónoma, com CSS e JavaScript, que possa ser aberta diretamente num navegador.

Privilegiar uma solução sem dependências externas obrigatórias, para permitir utilização local e demonstrações sem instalação.

Se forem usadas bibliotecas externas, explicar a dependência e garantir uma alternativa ou documentar claramente a limitação.

### 11.2. Estrutura de código

Organizar o código em componentes lógicos:

- Navegação e estado da aplicação.
- Motor de cálculo orçamental.
- Catálogo de medidas.
- Dados e fontes.
- Visualizações.
- Bússola orçamental.
- Comparação de cenários.
- Exportação e impressão.

Separar os dados financeiros da lógica de apresentação.

### 11.3. Persistência

Guardar localmente as escolhas do utilizador, quando possível, permitindo continuar uma sessão.

A aplicação deve funcionar sem criar uma conta nem transmitir dados pessoais para um servidor.

Incluir uma opção para limpar as escolhas e reiniciar a experiência.

### 11.4. Exportação

Permitir:

- Imprimir os resultados.
- Guardar em PDF através da impressão do navegador.
- Exportar um resumo do cenário em formato CSV ou JSON, se viável.

O resumo exportado deve incluir o ano de referência, as medidas selecionadas, os resultados e as respetivas limitações.

---

## 12. Critérios de aceitação

A aplicação só deve ser considerada concluída quando:

- [ ] As cinco etapas estão integradas numa única experiência.
- [ ] Os conteúdos úteis dos dois HTML existentes foram preservados ou melhorados.
- [ ] A navegação entre etapas funciona.
- [ ] As escolhas persistem ao regressar a uma etapa anterior.
- [ ] Os totais são recalculados corretamente após cada alteração.
- [ ] As medidas de receita e despesa têm sinais e unidades consistentes.
- [ ] O financiamento por dívida não é confundido com receita.
- [ ] Não há dupla contagem entre medidas.
- [ ] Os valores ilustrativos estão claramente identificados.
- [ ] Os valores oficiais têm fontes verificáveis.
- [ ] A origem política das medidas permanece oculta até à etapa de revelação.
- [ ] A bússola utiliza uma metodologia documentada.
- [ ] Os resultados são explicados em linguagem acessível.
- [ ] A aplicação funciona em ecrãs pequenos.
- [ ] Os botões, filtros, controlos e ações de exportação funcionam.
- [ ] Existem testes para os principais cálculos financeiros.
- [ ] Não existem erros de JavaScript na utilização normal.
- [ ] Existe uma indicação clara das limitações do modelo.

---

## 13. Plano de implementação

Desenvolver por fases, sem tentar implementar tudo de uma só vez.

### Fase A — Auditoria dos HTML existentes

Inspecionar os dois ficheiros, identificar os componentes, os cálculos, as interações e os elementos visuais a preservar.

### Fase B — Integração

Criar uma aplicação única, com navegação e estado partilhado entre as etapas.

### Fase C — Motor orçamental

Implementar os cálculos, as unidades, os sinais e as regras contra dupla contagem.

### Fase D — Dados e proveniência

Criar o modelo de dados e integrar valores oficiais validados, mantendo a identificação explícita dos valores ilustrativos.

### Fase E — Bússola e comparação

Implementar a metodologia dos eixos, explicar os resultados e permitir a comparação de cenários.

### Fase F — Testes e acabamento

Validar os cálculos, testar a experiência em diferentes dimensões de ecrã e corrigir os problemas identificados.

Em cada fase, entregar uma versão funcional antes de avançar para a seguinte.

---

## 14. Entregáveis

O desenvolvimento deve produzir:

1. `index.html` — aplicação integrada.
2. `README.md` — instruções para abrir, testar e atualizar a aplicação.
3. `REQUISITOS_MINISTRO_FINANCAS.md` — esta especificação.
4. `data/` — dados orçamentais e catálogo de medidas, caso sejam separados do HTML.
5. `METODOLOGIA.md` — fórmulas, regras de cálculo, método da bússola e limitações.
6. `FONTES.md` — fontes oficiais, referências e datas de atualização.
7. Testes do motor de cálculo, se a estrutura técnica escolhida o permitir.

O resultado deve ser uma aplicação funcional, demonstrável e fácil de manter, e não apenas um protótipo visual.
