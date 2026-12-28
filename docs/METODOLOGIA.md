# Metodologia — O meu orçamento de Estado

Esta página descreve o modelo de dados, as fórmulas, as regras contra a dupla contagem, o método da bússola, os pacotes partidários, os gráficos e as limitações. O código que o implementa está em `js/motor.js`, `js/bussola.js`, `js/partidos.js` e `js/graficos.js`, e os testes em `tests/testes.js`.

---

## 1. Modelo de dados

### 1.1 Valores com proveniência
Todos os valores de referência (`data/referencia-2027.js`) são objetos com estes campos:

| Campo | Significado |
|---|---|
| `v` | Valor numérico |
| `u` | Unidade (`M€`, `% PIB`, `%`, `p.p.`) |
| `ano` | Ano de referência |
| `nat` | Natureza: **oficial** (publicado por entidade pública, incluindo as previsões da proposta), **estimado** (estimativa ou projeção de uma entidade identificada: custos de medidas, CFP, sensibilidades), **calculado** (derivado pelo simulador com método explícito) ou **ilustrativo** (sem base; só para simular) |
| `val` | Validação: **verificado** (lido na fonte oficial), **secundario** (valor oficial lido em imprensa ou consultora que o cita) ou **pendente** |
| `fonte` | Identificadores de `data/fontes.js` (URL, entidade, data de publicação, data de consulta) |
| `metodo` | Como foi obtido, se não for leitura direta |
| `otica` | Universo contabilístico |

### 1.2 Cenário de referência
- **Universo:** Administrações Públicas, contabilidade nacional, valores sem PRR. A ótica está **confirmada** no Relatório do OE 2027 (Quadro 3.1).
- **Receita total** R₀ = 143 356 M€. É a soma de seis componentes oficiais do Quadro 3.1 (impostos indiretos, impostos diretos, contribuições, vendas, outra receita corrente, receita de capital).
- **Despesa total** D₀ = 143 081 M€. É a soma de nove componentes oficiais do Quadro 3.1 (prestações em dinheiro e em espécie, pessoal, consumo intermédio, investimento, juros, subsídios, outra despesa corrente e de capital).
- **Saldo** S₀ = R₀ − D₀ = **275 M€**, ou 0,08% do PIB. Corresponde ao valor oficial de 0,1% do PIB, arredondado.
- **PIB nominal** = 340 539 M€, **oficial e verificado** no Relatório. O utilizador pode alterá-lo nos pressupostos.
- **Dívida** = 84,5% do PIB, oficial. Em nível: 0,845 × 340 539 = **287 755 M€** (calculado).
- **Outras óticas** (receita fiscal do subsetor Estado, programas orçamentais, Segurança Social) são mostradas **só como contexto**. Nunca entram no saldo.

### 1.3 Medidas
Cada medida (`data/medidas.js`) tem identificador, nome neutro, descrição, categoria (13 categorias da especificação), tipo, controlo, efeito, duração, natureza, validação, fonte, método, incerteza, destinatário, beneficiários, prejudicados, efeitos indiretos (só qualitativos), pressupostos, o que já está na referência, incompatibilidades, interações, codificação da bússola e origem partidária. A origem está oculta até à Etapa 5.

**Tipos e sinais.** O efeito de uma medida é sempre a variação de **uma** das três grandezas abaixo, nunca do saldo diretamente:

| Tipo | Grandeza | Efeito no saldo |
|---|---|---|
| receita | dR (variação da receita) | + dR |
| despesa | dD (variação da despesa) | − dD |
| poupança | dD < 0 | − dD (melhora) |
| financiamento | dF (encaixe sem dívida: privatizações, depósitos) | **nenhum**; reduz a dívida |

**Controlos**
- Intervalo: efeito = (valor − base) × porUnidade.
- Interruptor: efeito = montante se a medida estiver ativa, 0 se não estiver.
- O passo do controlo está ancorado no valor de base. Assim, a base é sempre exata e não pode haver efeito sem alteração (há um teste para isto).

### 1.4 Cenários
Um cenário é `{ valores: {idMedida: valor}, pressupostos: {pib, partida, risco, prudencia, jurosPb} }`. Os cenários guardados, os carregados de ficheiro e os exemplos têm esta forma, por isso qualquer par pode ser comparado.

**Exemplos (ilustrativos, não representam partidos):** A contenção da despesa · B reforço dos serviços públicos · C alívio fiscal às famílias · D alívio fiscal às empresas · E empresas e investimento público (IRC 16%, TSU do empregador −2 p.p., investimento público +1 500 M€, ambiente e energia +300 M€; sem compensação, o saldo passa de +275 M€ para cerca de −4 133 M€).

**Cenários em ficheiro.** O JSON exportado guarda a lista de medidas com `id` e `valor` e os pressupostos; o CSV guarda as linhas `medida` e `pressuposto` (separador `;`, decimais com vírgula). Ao carregar, `js/cenario-ficheiro.js` valida cada medida contra o catálogo atual (desconhecidas ignoradas, valores ajustados aos limites e ao passo do controlo) e os pressupostos com as mesmas regras do motor. Os resultados gravados no ficheiro nunca são usados: tudo é recalculado.

---

## 2. Fórmulas

Para as medidas ativas i (valor ≠ base) que não foram excluídas por incompatibilidade:

```
dR = Σ dRᵢ · fᵢ          dD = Σ dDᵢ · fᵢ          dF = Σ dFᵢ · fᵢ
fᵢ = fator de prudência (1, salvo pressuposto ativo; ver §4)

Receitas totais   R = R₀ + dR
Despesas totais   D = D₀ + dD
Saldo             S = R − D + A + Sᵣ        (D inclui Jᵣ, os juros adicionais do pressuposto de taxas)
   A  = ajustamento ilustrativo do ponto de partida (0 por omissão)
   Sᵣ = efeito do cenário de risco no saldo = saldoPP × PIB / 100 (0 por omissão)
Saldo em % PIB    S / PIB × 100
Variação face à referência   ΔS = S − S₀
Efeito de cada medida no saldo   dSᵢ = dRᵢ − dDᵢ

Financiamento por dívida (necessidade adicional)
   NF = −ΔS − dF
   Necessidades líquidas de financiamento do Estado = 16 744 + NF   (Quadro 4.27)

Dívida (nível, M€)
   Dívida = 0,845 × PIB_ref − (dR − dD) − A − dF + Jᵣ + dívidaPP × PIB / 100
   (0,845 = rácio da dívida previsto para 2027; PIB_ref = 340 539 M€; ambos do Relatório)
Dívida em % do PIB = Dívida / PIB × 100
```

**Notas**
- Com o ponto de partida oficial e sem cenário de risco, o simulador verifica a identidade **Saldo = Receitas − Despesas** (teste "Identidade contabilística").
- A emissão de dívida **não é receita**: entra em NF e na dívida, nunca em R. Uma privatização deixa o saldo igual e baixa a dívida (teste "Financiamento não é receita").
- O cenário de risco usa os efeitos no saldo e na dívida publicados pelo Ministério das Finanças na análise de sensibilidade do Relatório. Esses efeitos incluem a reação do PIB, por isso não são recalculados aqui.
- **Efeitos plurianuais:** os efeitos são agregados por duração (permanente, temporária ou pontual). A parte permanente repete-se em 2028 e seguintes. A parte pontual não ajuda nos anos seguintes.

---

## 3. Regras contra a dupla contagem

1. **Incrementalidade.** As medidas medem só a diferença face à proposta. O que a proposta já inclui (IRC a 18%, descida do IRS, compromissos de 5 562 M€ em despesa) aparece no campo "já incluído na referência" e não pode ser ativado de novo.
2. **Um parâmetro, um controlo.** Por exemplo, a taxa do IRC tem um único controlo, por isso "descer para 17%" e "subir para 19%" não podem coexistir.
3. **Incompatibilidades.** Duas medidas sobre a mesma base de receita (IVA zero no cabaz e devolução do IVA do cabaz) não podem estar ativas ao mesmo tempo:
   - a interface desativa a anterior e avisa;
   - se o estado guardado tiver as duas, o motor conta só a primeira do catálogo e emite um aviso (testado).
4. **Interações.** Quando duas medidas não são totalmente aditivas (IVA e ISP dos combustíveis), ambas contam pelo efeito direto e é emitido um aviso a explicar que o custo conjunto não é a soma exata.
5. **Separação de grandezas.** Receita, despesa e financiamento são somas separadas. O efeito de uma medida nunca é contado em duas delas.
6. **Escolhas (etapa 1, parte 2).** Poupança + receita + dívida ≤ custo. Quando uma fonte sobe, as outras descem (primeiro a dívida, depois a receita, depois a poupança). O que fica por decidir é tratado como défice. O impacto no saldo é verificado por duas vias (−dívida − por decidir = −custo + poupança + receita).

---

## 4. Pressupostos editáveis

| Pressuposto | Por omissão | Natureza |
|---|---|---|
| PIB nominal | 340 539 M€ | oficial, verificado (Relatório do OE 2027) |
| Subida das taxas de juro | 0 pb | Tabela oficial de sensibilidade (Relatório, Quadro 6.7, IGCP): +25/+50/+75/+100 pb → +127/+254/+380/+505 M€ em juros. Entra na despesa. Não se soma ao cenário de risco "juros", que já inclui esse efeito: se ambos estiverem ativos, conta só o cenário e é emitido um aviso |
| Ponto de partida | Proposta oficial | as alternativas (0, −1 000, −3 000, +1 000 M€) são ilustrativas |
| Cenário de risco | Nenhum | sensibilidades do Ministério das Finanças (estimado, verificado no Relatório, Caixa 6.1) |
| Prudência | Desligada | Fatores ilustrativos: incerteza baixa 100%, média 80%, alta 50%. Aplicam-se só ao que melhora as contas (regras 8 e 9 da especificação) |

---

## 5. Bússola orçamental

### 5.1 O que é e o que não é
A bússola descreve a **orientação** das escolhas feitas no simulador, face à proposta do Governo.
- Não é um teste científico.
- Não mede a personalidade política de quem a usa.
- Não compara com partidos.
- Não recomenda voto.

O centro (0, 0) é a **proposta sem alterações**. É um ponto de referência técnico, não um ponto politicamente neutro.

### 5.2 Eixos
- **X:** −1 = maior prioridade relativa às **famílias**; +1 = maior prioridade relativa às **empresas**.
- **Y:** −1 = maior **contenção da despesa**; +1 = **mais despesa e intervenção pública**.

O eixo vertical é interpretado como orientação sobre a despesa e a intervenção do Estado. **Não mede o saldo.** Uma descida de impostos sem compensação piora o saldo, mas não é "intervenção" nem "contenção da despesa". Por isso o saldo é mostrado à parte. É a separação pedida na secção 6.4 da especificação, entre orientação e impacto.

### 5.3 Codificação das medidas
Cada medida tem, para cada direção ("mais", acima da base, ou "menos", abaixo), um código por eixo:
- valores possíveis: −1, −0,5, 0, +0,5 ou +1;
- **null** quando a medida não diz nada sobre esse eixo (ex.: defesa no eixo X);
- uma justificação escrita, visível na ficha da medida.

Regras de codificação:
- **IVA:** recai sobre o consumidor final, porque as empresas o deduzem. Descer o IVA dá X = −1.
- **Despesa:** mais despesa dá Y = +1; menos despesa dá Y = −1.
- **Impostos e contribuições setoriais:** Y = +0,5 (intervenção) só quando o instrumento tem função reguladora ou redistributiva. Nos restantes impostos, Y = null.
- **Redistribuição entre famílias** (escalões de topo, património): X = null, porque a bússola não mede redistribuição.
- **Assimetria:** subir um imposto sobre famílias vale X = +0,5 e não +1, porque reduz a prioridade às famílias sem beneficiar diretamente as empresas.

### 5.4 Fórmula
```
wᵢ = |valor − base| / |limite − base|         (interruptor ligado: wᵢ = 1)
     limite = máximo se valor > base, mínimo se valor < base

posição_a = Σ wᵢ · cᵢ,a / (Σ wᵢ + K)   para a ∈ {x, y}, só com cᵢ,a ≠ null
K = 1
```
- **Normalização.** A intensidade wᵢ ∈ [0, 1] mede o quanto o utilizador se afastou da proposta, relativamente à amplitude razoável do controlo. **Os euros não entram**, porque medidas de dimensões diferentes não são comparáveis (§6.3 da especificação). Um teste confirma que o IVA veterinário (25 M€) e o IVA do cabaz (800 M€) têm o mesmo peso na orientação.
- **Regularização (K = 1).** Funciona como uma "escolha neutra" fictícia. Evita que uma só medida leve a posição ao extremo e faz com que mais escolhas concordantes afastem progressivamente do centro.
- **Sem dupla contagem.** Medidas ignoradas por incompatibilidade não entram. Cada medida contribui uma vez por eixo.
- **Contributos.** wᵢ · cᵢ,a / (Σ w + K). São listados os maiores contributos de cada eixo.

### 5.5 Consistência (grau de confiança)
Para cada eixo:
- **W** = Σ wᵢ, o peso total das escolhas relevantes;
- **A** = |Σ wᵢcᵢ| / Σ wᵢ|cᵢ|, a concordância (1 = todas no mesmo sentido; 0 = anulam-se).

| Nível | Condição |
|---|---|
| baixa | W < 1,5 ou A < 0,5 |
| elevada | W ≥ 3 e A ≥ 0,8 |
| média | restantes casos |

### 5.6 Casos de teste e análise
Gerados com `js/bussola.js` sobre o catálogo atual:

| Caso | x | y | Consistência x | Consistência y |
|---|---:|---:|---|---|
| T0 sem escolhas | 0,000 | 0,000 | baixa | baixa |
| T1 IRS 1–6 −1 p.p. | −0,333 | 0,000 | baixa | baixa |
| T2 IRS 1–6 −2 p.p. | −0,500 | 0,000 | baixa | baixa |
| T3 T1 + IRC 15% | 0,000 | 0,000 | baixa | baixa |
| T4 IRC 12% | 0,500 | 0,000 | baixa | baixa |
| T5 SNS +1 000 M€ | −0,167 | 0,333 | baixa | baixa |
| T6 poupança no funcionamento 5% | 0,000 | −0,500 | baixa | baixa |
| T7 T5 + T6 | −0,167 | −0,200 | baixa | baixa |
| T8 IVA zero no cabaz | −0,500 | 0,000 | baixa | baixa |
| T9 T8 + IVA veterinário + juros habitação | −0,750 | 0,000 | elevada | baixa |
| T10 defesa +1 000 M€ | 0,000 | 0,333 | baixa | baixa |
| Exemplo A: contenção da despesa | 0,000 | −0,543 | baixa | média |
| Exemplo B: reforço dos serviços públicos | −0,334 | 0,533 | média | elevada |
| Exemplo C: alívio fiscal às famílias | −0,529 | −0,286 | média | baixa |
| Exemplo D: alívio fiscal às empresas | 0,400 | −0,397 | baixa | baixa |
| Exemplo E: empresas e investimento público | 0,400 | 0,467 | média | baixa |

**Análise**
- **Direção.** Descer o IRS desloca para as famílias (T1). Descer o IRC desloca para as empresas (T4). Mais despesa sobe (T5). Poupança desce (T6). Defesa só mexe em Y (T10). Os cinco exemplos caem nos quadrantes esperados; o E é o único no quadrante superior direito (mais peso às empresas e mais despesa pública).
- **Monotonia.** −1 p.p. de IRS dá −0,333; −2 p.p. dá −0,500 (T1 → T2).
- **Simetria e anulação.** IRS −1 p.p. com IRC 15% (mesma intensidade, sentidos opostos) volta a x = 0, com consistência baixa (T3), porque a concordância A = 0.
- **Acumulação.** Três medidas para famílias afastam mais do que uma (T8 → T9) e elevam a consistência.
- **Limitação visível em T7.** A poupança de 5% (no máximo do controlo, w = 1) pesa mais do que +1 000 M€ no SNS (metade do máximo, w = 0,5), apesar de valer menos euros (837 vs. 1 000 M€). É a consequência intencional de medir orientação e não montantes. O impacto em euros aparece separado, no painel "Impacto no orçamento".

### 5.7 Limitações da bússola
- A posição depende das **medidas disponíveis no catálogo**. Há mais medidas dirigidas a famílias do que a empresas.
- A intensidade depende da **amplitude dos controlos**, definida pelo simulador.
- A codificação é uma **classificação qualitativa** documentada, não uma estimativa de incidência económica.
- Não mede a redistribuição entre famílias, a dimensão ambiental, nem efeitos de longo prazo.

---

## 6. Destinatários diretos ("quem ganha e quem paga")
Cada medida tem um destinatário principal. O efeito por grupo é dD − dR das medidas desse grupo (positivo = ganha; negativo = paga). É uma **classificação simplificada do destinatário direto**, não uma análise de incidência. Por exemplo, parte de uma descida do ISP beneficia empresas, mas a medida está classificada em "População em geral e economia".

---

## 7. Efeitos indiretos

O resultado principal mostra **só o efeito direto**. Não há um modelo validado para estimar a reação da economia às medidas.

O simulador anterior (V2) usava multiplicadores e uma semi-elasticidade sem fonte. Foram retirados do resultado principal e substituídos por duas alternativas.

### 7.1 Cenários de risco oficiais
Usam a análise de sensibilidade do Ministério das Finanças:

| Choque | Saldo | Dívida | PIB |
|---|---|---|---|
| Juros de curto prazo +2 p.p. | −0,5 p.p. | +0,6 p.p. | −0,2 p.p. |
| Procura interna −1 p.p. | −0,2 p.p. | +0,7 p.p. | −0,6 p.p. |
| Procura externa −2 p.p. | −0,1 p.p. | +0,4 p.p. | −0,4 p.p. |
| Petróleo +20% | residual | residual | −0,1 p.p. |

Fonte: Relatório do OE 2027, Caixa 6.1 e Gráficos 6.1 a 6.4 (verificado).

### 7.2 Simulação de sensibilidade (Perfil orçamental)
- O próprio utilizador escolhe um multiplicador (por omissão 0) e uma reação do saldo ao PIB (por omissão 0,5).
- É uma simulação **ilustrativa** e **nunca entra nos totais**.
- Fórmulas:
  - ΔPIB ≈ m × (−ΔS_medidas) / PIB;
  - efeito no saldo ≈ s × ΔPIB × PIB.

---

## 8. Limitações gerais
- **Um ano, sem dinâmica.** Não há efeitos de segunda ordem nem juros sobre a dívida adicional do próprio ano.
- **Óticas.** A ótica dos totais é inferida. Os programas orçamentais e a receita do subsetor Estado estão noutra ótica e não somam com os totais.
- **Valores do cenário de referência.** Na versão 4 foram confirmados no Relatório do OE 2027 e no Relatório 08/2026 do CFP (validação "verificado"). Ficam como "secundário" apenas três custos de medidas que não aparecem nesses documentos (ver FONTES.md §8).
- **Custos ilustrativos.** Muitas medidas têm custo ilustrativo. O resultado mostra a parte do efeito que vem de valores ilustrativos.
- **Origem partidária.** Vem das propostas de alteração entregues até 6 de novembro de 2026 e de anúncios anteriores, tal como noticiados pela imprensa. Ainda não foi conferida com os textos publicados pela Assembleia da República.
- **Pacotes partidários.** São construções do simulador a partir dessas propostas, com o valor do partido quando foi indicado e uma intensidade-padrão igual para todos quando não foi (§10). Não são os orçamentos dos partidos.
- **Um ano.** Não há projeção para 2028 e seguintes (ver §11).

---

## 9. Regra europeia da despesa líquida (indicador)

O Relatório (Quadro 3.4) e o CFP (Relatório 08/2026) avaliam o cumprimento da regra de despesa das novas regras orçamentais europeias. O simulador mostra um **indicador simplificado**, não o cálculo oficial.

```
Base oficial: crescimento da despesa líquida 2027 = 2,5% (recomendado: 1,2%)
              desvio acumulado após a cláusula da defesa = 0,5% do PIB; limiar de desvio significativo = 0,6% do PIB

dNet = Σ dDᵢ (despesa e poupança) − Σ dRᵢ (medidas fiscais)
Crescimento simulado = 2,5 + dNet / 124 500 × 100
Desvio simulado      = 0,5 + dNet / PIB × 100
Margem até ao limiar = (0,6 − desvio) / 100 × PIB  (M€)
```

**Excluídos de dNet:** medidas pontuais; despesa de defesa (cláusula de flexibilidade nacional); combate à fraude (o CFP lembra que não pode ser deduzido); receitas que não são medidas fiscais (venda de imóveis, dividendos da CGD); juros (a regra exclui juros).

**Nota.** O CFP projeta um crescimento de 3,5% e um desvio de 2,0% do PIB, mais desfavoráveis do que os do Governo. O indicador parte dos valores do Governo e mostra a leitura do CFP como contexto.

---

## 10. Pacotes partidários (Orçamento dos partidos e Combinar propostas)

Cada pacote é "a proposta do Governo com as propostas desse partido aplicadas" (`js/partidos.js`).

**Origem dos dados (atualização de 10 nov. 2026).** Os partidos entregaram 2 847 propostas de alteração até 6 de novembro de 2026 (Chega 711, PCP 650, Livre 504, BE 368, PS 195, JPP 164, PAN 125, PSD/CDS 81, IL 50). O catálogo regista as que têm medida correspondente, marcadas `formal`, com a formulação e a fonte jornalística. Os anúncios anteriores mantêm-se quando o partido não apresentou proposta formal sobre essa medida. As propostas relevantes sem medida no catálogo estão listadas à parte (`naoMapeadas`) e aparecem no fim da matriz de Orçamento dos partidos. A votação na especialidade começa a 18 de novembro e a votação final global é a 24 de novembro; depois disso, as propostas aprovadas passam a fazer parte do Orçamento e a referência do simulador terá de ser atualizada.

1. **Só entram medidas do catálogo** com proposta formal ou anúncio registado para o partido (campo `origem`).
2. **Ficam fora do pacote**, mas visíveis em Combinar propostas: os anúncios alternativos ("ISP e/ou IVA", marcados `alternativa`, etiqueta "alt.") e as propostas que o simulador não consegue representar (marcadas `fora`, etiqueta "fora"), como o IRC de 21% só para grandes empresas (BE) ou um reforço financiado dentro da própria despesa (JPP).
3. **Interruptores** são aplicados tal como estão no catálogo. Quando a proposta coincide com a medida, está marcada `exato`; quando difere nos limites (por exemplo, a dedução dos juros até 1 200 €), há uma nota a explicar a aproximação.
4. **Controlos de intervalo:** se a proposta indica um valor (`valor`), usa-se esse valor, limitado ao intervalo e ao passo do controlo, mesmo que suba impostos (IRC a 19% no PS, a 21% no PCP). Exemplos: IL −1,8 p.p. nos escalões 1 a 6 (ponto médio de 1,4 a 2,3 p.p.); Chega +1,5% nas pensões (aplicado a todas, o que sobrestima o custo); PCP 900 M€ em habitação. Sem valor, usa-se uma **intensidade-padrão de 25% da amplitude do controlo**, igual para todos, no sentido do anúncio (descida nos impostos, aumento na despesa), arredondada ao passo do controlo, assinalada com * na matriz e "valor do simulador" em Combinar propostas.
5. **Medidas temporárias** com valor indicado entram pelo equivalente anual: a descida do ISP do PS (cerca de 16 cêntimos por litro durante 3 meses, o equivalente à passagem do IVA de 23% para 13%) entra como 4 cêntimos.
6. **Cálculo e bússola:** o pacote passa pelo mesmo motor (incompatibilidades, interações, regra da despesa líquida) e pelo mesmo algoritmo da bússola. Não há nenhuma regra especial por partido.

**Ocultação.** As etapas Orçamento dos partidos e Combinar propostas só mostram partidos depois de o utilizador confirmar que compreende que a origem vem de propostas e anúncios noticiados, ainda não conferidos com os textos oficiais. A confirmação é partilhada com a revelação da etapa 5.

**Combinar propostas (seleção livre).** O utilizador escolhe medidas de vários partidos. As incompatibilidades são resolvidas como em O meu orçamento (a última escolha substitui a incompatível, com aviso). A seleção pode ser **juntada** ao orçamento (as medidas escolhidas sobrepõem-se às da etapa 3) ou **substituí-lo** (pedida confirmação em dois passos).

**Limitações.** Os montantes dos pacotes dependem dos valores indicados pelos partidos, da intensidade-padrão e dos custos ilustrativos do catálogo. Das quase 2 900 propostas, só uma pequena parte tem medida no catálogo; as restantes são pequenas, não têm efeito no saldo ou ainda não estão representadas. A posição na bússola mostra a direção das medidas, não a ideologia do partido.

---

## 11. Página de início e gráficos

- **Início.** Aparece sempre ao abrir a aplicação, que começa sempre do zero. Dentro da mesma visita, o botão "Continuar" volta à última etapa usada. Mostra os quatro totais oficiais da proposta e um mapa da despesa por componente, e avisa que é um exercício académico baseado em informação pública.
- **Indicadores em tempo real** (etapas 2 a 5): receitas, despesas, saldo e dívida, com a variação face à proposta. Os números animam-se até ao novo valor (desligado com "reduzir movimento" no sistema).
- **Gráficos** (SVG gerado em JavaScript, sem bibliotecas):
  - barras de receitas e despesas, proposta vs. o teu orçamento;
  - barras divergentes do efeito de cada medida ou área no saldo;
  - comparação inicial vs. atual (saldo e dívida);
  - evolução do saldo e da dívida (2024/2025–2027: histórico oficial + 2027 simulado);
  - mapa em blocos da despesa por componente (treemap; a despesa adicional aparece num bloco à parte).
- **Horizonte.** Os gráficos de evolução terminam em 2027. Não se projetam 2028 e seguintes: isso exigiria o plano orçamental de médio prazo e um modelo macroeconómico que o simulador não tem, e seria apresentar efeitos sem modelo que os sustente.

---

## 12. Gráficos da etapa 1 (Compreender)

Na versão 5, as perguntas e exercícios foram substituídos por gráficos. Na versão 6, as Escolhas passaram a ser a parte 2 da etapa 1. Nenhum destes gráficos usa valores novos: todos derivam dos dados oficiais já registados (página Fontes).

| Gráfico | O que mostra | Cálculo | Natureza |
|---|---|---|---|
| Em cada 100 € que o Estado gasta | Composição da despesa em 100 quadrados | Parte de cada componente do Quadro 3.1 no total, arredondada pelo método do maior resto para somar exatamente 100. Ficam com cor própria prestações em dinheiro, pessoal, consumo intermédio, investimento e juros; o resto junta-se em "Outras" | calculado |
| Em cada 100 € que o Estado recebe | Composição da receita em 100 quadrados | Igual, com impostos indiretos, contribuições, impostos diretos e vendas | calculado |
| O saldo é de um ano; a dívida acumula | Saldo e dívida em % do PIB, 2024–2027 | Valores do Relatório, em dois gráficos separados (escalas diferentes, nunca no mesmo eixo) | oficial |
| Porque desce a dívida em 2027 | Cascata do rácio da dívida de 87,5% para 84,5% | Contributos do Quadro 3.6: saldo primário, juros, efeito do crescimento do PIB e ajustamento défice-dívida. O eixo começa em 80% e está assinalado | oficial |
| Quanto custam os juros | Juros 2026 e 2027, juros com +100 pb, investimento público | Quadro 3.1; a subida de 100 pb usa a tabela de sensibilidade (Quadro 6.7) | oficial e estimado |
| Crescimento real e efeito dos preços | Crescimento nominal do PIB em 2027 decomposto | Nominal = PIB 2027 / PIB 2026 − 1 = 4,6% (calculado). Efeito dos preços = (1 + nominal) / (1 + real) − 1 = 2,5% (deflator implícito, calculado). A inflação prevista (IHPC, 2,3%) aparece como referência; não é o mesmo índice | oficial e calculado |
| Quatro caminhos lado a lado (etapa 1, parte 2) | Receita, despesa, saldo e dívida para 1 000 M€ pagos com poupanças, receita, dívida ou a combinação do utilizador | Mesmas fórmulas do desafio (§3, regra 6). Custo ilustrativo | ilustrativo |

**Cores.** As categorias dos gráficos de 100 quadrados usam uma paleta categórica validada para daltonismo (separação mínima ΔE ≥ 8 entre cores vizinhas, em modo claro e escuro). Cada cor tem sempre um rótulo com nome e valor, para que a informação não dependa só da cor. Verde e vermelho ficam reservados para "melhora" e "piora" as contas.

---

## 13. Relatórios em PDF (etapas 3 a 6)

Perfil orçamental, Comparador, Orçamento dos partidos e Combinar propostas têm botões **Exportar PDF** e **Imprimir**. Ambos pedem o nome do utilizador, que aparece na capa e no rodapé.

**Estrutura.** Inspirada nos relatórios orçamentais publicados (capa, índice, capítulos numerados, quadros e gráficos numerados por capítulo, fonte por baixo de cada um, cabeçalho corrido e paginação "Página X de Y"). Não reproduz a identidade gráfica, o logótipo nem o nome de nenhuma entidade: a marca é MyOE2027 e a capa diz que não é um documento oficial.

| Relatório | Capítulos |
|---|---|
| Perfil orçamental | 1 Sumário executivo · 2 Contas das Administrações Públicas · 3 Medidas de política orçamental · 4 Riscos e regras orçamentais · 5 Perfil orçamental e destinatários · 6 Pressupostos, limitações e fontes |
| Comparador | 1 Cenários comparados · 2 Medidas e orientação · 3 Notas |
| Orçamento dos partidos | 1 Resultados lado a lado · 2 Medida a medida · 3 Como foram construídos estes orçamentos |
| Combinar propostas | 1 Medidas escolhidas · 2 Resultado · 3 Notas |

**Em todas as páginas**, incluindo a capa: "Resulta de um exercício académico criado com a app MyOE2027", com ligação para o início da aplicação, o nome e a data. A ligação usa o endereço onde a aplicação está aberta; se for aberta a partir do disco ou dentro do visualizador de artefactos, usa o endereço do artefacto publicado.

**Cores.** Os gráficos saem a cores, com as cores do modo claro, mesmo que a aplicação esteja em modo escuro. Na janela de impressão convém ativar "Gráficos de fundo".

**Valores.** Os números dos relatórios são os mesmos do ecrã: vêm do mesmo motor de cálculo. O relatório não acrescenta estimativas.

**Como sai o ficheiro.**
- Aplicação aberta localmente ou num servidor: abre a janela de impressão do navegador ("Guardar como PDF" ou impressora).
- Dentro do visualizador de artefactos, onde a impressão está bloqueada: o relatório é entregue como ficheiro HTML pronto a imprimir (com confirmação de descarga). Ao abri-lo, a janela de impressão aparece sozinha.

## 14. O impacto na minha vida (etapa 7)

**O que estima.** Quanto muda, num ano, o rendimento líquido de uma pessoa ou o resultado líquido de uma sociedade entre 2026 e 2027, consoante o Orçamento do Estado escolhido:
- **2026, regras em vigor:** tabela de IRS, taxa de solidariedade e mínimo de existência da Lei n.º 73-A/2025 (Orçamento do Estado para 2026); IRC de 19%; restantes regras do Código do IRS e da Segurança Social. Usa o rendimento bruto de 2026.
- **2027, cenário escolhido:** regras da Proposta de Lei do OE 2027 mais as medidas do cenário escolhido. Usa o rendimento bruto previsto para 2027 (por omissão, igual ao de 2026).

**Cenários disponíveis.** O utilizador escolhe o Orçamento de 2027 entre:
- O meu orçamento (etapa 2);
- a proposta do Governo sem alterações;
- os cenários que guardou;
- os cinco cenários de exemplo;
- depois de confirmar em Orçamento dos partidos (etapa 5): o orçamento de cada partido e a seleção feita em Combinar propostas (etapa 6).

As medidas ignoradas por incompatibilidade no motor principal também são ignoradas aqui. A tabela "O teu impacto em cada cenário" repete o cálculo, com os mesmos dados, para todos os cenários disponíveis.

**Decomposição.** A diferença 2027 − 2026 divide-se em três partes que somam exatamente o total (verificado nos testes):
1. **Variação do rendimento bruto:** o rendimento de 2027 calculado com as regras de 2026, menos o de 2026.
2. **Proposta do Governo para 2027:** regras de 2027 sem medidas, menos regras de 2026, com o rendimento de 2027.
3. **Medidas do cenário:** cenário escolhido menos proposta sem medidas.

O gráfico "De onde vem a diferença" mostra estas partes e o efeito de cada medida sozinha. Quando as medidas interagem, a diferença aparece numa linha "Interação entre as medidas". Os valores absolutos aparecem como estimativa e são arredondados a 10 €; as diferenças são arredondadas ao euro. O arredondamento é feito só na apresentação.

**Convenção de sinais.** Rendimento líquido e resultado líquido: + significa mais dinheiro. Impostos e contribuições: + significa mais encargos. Custos da empresa: + significa mais custo. Nos destaques, o verde indica uma variação favorável para quem simula e o vermelho uma variação desfavorável.

**Como cada medida chega ao cálculo** (`data/impacto-medidas.js`). Cada uma das 46 medidas tem uma de quatro classes:

| Classe | Significado | Entra nos números? |
|---|---|---|
| Impacto calculado | A medida muda uma regra definida: taxas do IRS (escalões 1–6 e 7–9), aumento das pensões, aumento salarial da Administração Pública, taxa geral do IRC, TSU do empregador | Sim |
| Impacto potencial | Há um mecanismo, mas faltam dados (consumo, juros, verbas globais sem regra individual) | Não; é listada |
| Sobreposição por validar | Não é possível garantir que o efeito não está já na referência ou noutra medida (suplemento de pensões, revisão dos benefícios fiscais) | Não; é listada |
| Sem impacto direto | Serviços públicos, investimento, dívida, economia | Não; efeitos indiretos não estimados |

Uma medida calculada que não se aplica ao perfil escolhido (por exemplo, a taxa de IRC para um trabalhador) passa a "sem impacto direto no teu caso".

**Regras contra a dupla contagem.**
- O que a proposta já prevê (atualização de 3,88% dos limites dos escalões, descida das taxas do 1.º ao 6.º escalão, mínimo de existência de 13 580 €, taxa de solidariedade a partir de 89 995 €, IRC de 18%) conta como "proposta do Governo", nunca como efeito das medidas do cenário.
- As medidas do simulador são definidas como diferenças face à proposta. Por exemplo, IRC a 18% dá B = A.
- A variação da TSU entra uma única vez: reduz ou aumenta o resultado antes de impostos e só depois se calcula o IRC.
- A pensão e o salário indicados devem ser os de 2027 sem aumentos extraordinários. Os aumentos legais e acordados já lá estão.

**IRS (pessoa singular, continente).**
1. **Rendimento bruto:**
   - Em todos os perfis, o utilizador indica o valor bruto **anual** de 2026 (salário com subsídios, pensão com subsídios, ou faturação sem IVA) e, se for diferente, o previsto para 2027.
   - Por conta de outrem e pensões, o número de pagamentos (12 ou 14) não muda o imposto anual: serve só para mostrar o líquido por pagamento e os subsídios.
   - Pensões: × (1 + aumento escolhido).
   - Administração Pública: × (1 + aumento salarial escolhido).
2. **Dedução específica:**
   - Trabalho: 8,54 × IAS, ou as contribuições obrigatórias se forem maiores (art. 25.º).
   - Pensões: o menor entre a pensão e 8,54 × IAS (art. 53.º).
3. **Regime simplificado dos independentes:**
   - Coeficientes de 0,75, 0,35 ou 0,15 (art. 31.º, n.º 1).
   - Dedução das contribuições acima de 10% do rendimento bruto (n.º 2).
   - Regra dos 15% (n.º 13), com as despesas indicadas pelo utilizador. Sem despesas indicadas, o simulador pede-as: desconhecido não é zero.
4. **Mínimo de existência (art. 70.º):**
   - É aplicado como abatimento ao rendimento do trabalho dependente e das pensões, com o valor de referência de 12 880 € em 2026 (em vigor) e 13 580 € em 2027 (proposta), e os coeficientes 2,60, 1,35 e 3,60.
   - Não se aplica acima de 2,2 × 14 × IAS por sujeito passivo.
   - O n.º 3 foi lido como L = referência − limite das despesas gerais ÷ (taxa do 1.º escalão × 3,60) + limite do 1.º escalão ÷ 3,60. É a leitura em que as alíneas b) e c) coincidem no ponto L, o que é verificado nos testes.
5. **Coleta:**
   - Tabela progressiva do art. 68.º, escalão a escalão: a de 2026 em vigor e a de 2027 da proposta. Não é uma taxa média aplicada a todo o rendimento.
   - Taxa adicional de solidariedade: a partir de 80 000 € em 2026 e de 89 995 € em 2027 (proposta).
   - Taxa adicional de solidariedade (art. 68.º-A).
   - Tributação conjunta: quociente conjugal, com a tabela aplicada a metade do coletável e o resultado × 2.
6. **Deduções à coleta:**
   - Só a dedução por dependentes (art. 78.º-A): 600 €, mais 126 € até 3 anos, mais 300 € a partir do segundo dependente até 6 anos. Pressuposto: o primeiro dependente é o mais velho.
   - Na tributação separada de casados, metade da dedução.
   - Despesas de saúde, educação, habitação e gerais, IRS Jovem e benefícios fiscais **não** são calculados. Por isso o IRS absoluto é uma estimativa por excesso. A diferença entre cenários depende sobretudo das taxas.
7. **Rendimento líquido** = bruto − contribuições do próprio − IRS anual. Valores derivados:
   - **Mensal médio:** líquido ÷ 12. **Não é a retenção na fonte.** Uma retenção menor não significa menos imposto no fim do ano.
   - **Por pagamento:** líquido ÷ 14, quando há subsídios.

**Segurança Social.**
- Trabalhador por conta de outrem: 11%.
- Independentes: 21,4% (empresários em nome individual: 25,2%) sobre 70% das prestações de serviços ou 20% das vendas.
  - Mínimo de 20 € por mês e base máxima de 12 × IAS por mês.
  - Cálculo anual simplificado.
  - Não considera a isenção do primeiro ano de atividade.
- Pensionistas: sem contribuições.

**Empresa (sociedade).**
0. **Valores:** os da empresa em 2026 (resultado antes de impostos, despesas com pessoal), usados também em 2027 para isolar o efeito das regras. A diferença inclui a passagem do IRC de 19% para 18% (proposta) e as medidas do cenário.
1. **Massa salarial:** as despesas com pessoal, sem a TSU de 23,75% se o utilizador disser que estão incluídas. A massa é a mesma nos dois cenários.
2. **TSU:** massa × taxa. No cenário B, a variação da TSU altera o resultado antes de impostos.
3. **Lucro tributável:** igual ao resultado antes de impostos, se positivo. Pressuposto: sem correções fiscais, prejuízos fiscais reportáveis ou tributações autónomas.
4. **IRC:**
   - PME (micro, pequena e média): 15% nos primeiros 50 000 € e taxa geral no restante.
   - Grandes empresas: taxa geral sobre tudo.
5. **Derramas:**
   - Derrama estadual por escalões (art. 87.º-A do CIRC).
   - Derrama municipal só com a taxa indicada pelo utilizador. Sem ela fica "por calcular" e o resultado líquido não a inclui.
6. **Volume de negócios:** é só informativo, porque não é lucro.
7. **Empresário em nome individual:** não paga IRC e é encaminhado para o perfil de trabalhador independente.

**Fora do cálculo e por isso marcados "por calcular":**
- **IRS nas regiões autónomas:** as tabelas regionais de 2027 não estão publicadas.
- **IRS dos independentes com contabilidade organizada:** o simulador não pede o lucro apurado.
- **Derrama municipal sem taxa:** quando o utilizador não indica a taxa do seu município.

**Parâmetros.**
- Estão em `data/parametros-2027.js`, separados da interface. Cada valor tem fonte, estado legal (proposta, aprovada, em vigor) e validação.
- IAS: 537,13 € em 2026 e 555,39 € em 2027. O valor de 2027 foi calculado com a inflação definitiva de novembro do INE e está marcado como provisório, porque falta a portaria que o fixa. A dedução específica (8,54 × IAS) passa de 4 587,09 € para 4 743,03 €. Na decomposição, este efeito entra na parcela das regras de 2027, junto com a proposta do Governo, embora resulte da atualização anual do IAS.
- A lista completa está na página Fontes (§10).

**Efeito de cada medida.** O gráfico "De onde vem a diferença" mostra, para cada medida calculada, o efeito dela sozinha (B só com essa medida − A). Quando as medidas interagem (por exemplo, duas mudanças de taxa no mesmo escalão), os efeitos isolados podem não somar exatamente o total.

**Relatórios em PDF.** Na etapa 7 há dois relatórios pedidos pelo utilizador. São os únicos que levam os valores introduzidos.

| Relatório | Conteúdo |
|---|---|
| O impacto na minha vida | 1 Resumo · 2 Os meus dados e o resultado · 3 As medidas do cenário escolhido (escolha, efeito no meu caso, efeito no saldo do Estado) e as contas do Estado nesse cenário · 4 O impacto em cada cenário · 5 Pressupostos, parâmetros e fontes |
| Análise completa | Parte I Perfil orçamental · Parte II Comparador · Parte III Orçamento dos partidos · Parte IV Combinar propostas · Parte V O impacto na minha vida. Capítulos e quadros numerados de seguida. As partes III e IV dizem "não consultado" se a origem partidária não tiver sido revelada. |

O nome na capa é opcional nestes dois relatórios. O conteúdo é entregue ao gerador de relatórios só no momento do pedido e é apagado da página quando o utilizador sai da etapa.

**Privacidade.** Os dados introduzidos:
- vivem numa variável interna de `js/impacto-ui.js`, fora do estado das etapas 1 a 6;
- não entram nas exportações gerais (JSON, CSV, ficheiro de cenário, resumo, relatórios das etapas 3 a 6) nem em armazenamento do navegador; só entram nos dois relatórios PDF da etapa 7, quando o utilizador os pede;
- não geram pedidos de rede nem mensagens na consola;
- são apagados:
  - ao sair da etapa;
  - ao abrir a documentação;
  - ao recomeçar;
  - ao recarregar ou fechar a página;
  - no botão "Limpar os meus dados".

Os campos não têm nome nem preenchimento automático. Quando a aplicação está alojada numa plataforma externa (dentro de uma moldura), aparece um aviso: a aplicação não envia os dados, mas o alojamento está fora do seu controlo. Para máxima privacidade deve usar-se o ficheiro descarregado. Estas garantias são verificadas por testes automáticos.

**Limitações.**
- Estimativa pedagógica com regras da Proposta de Lei; o texto final do Orçamento, promulgado a 23 de dezembro de 2026, ainda não foi conferido. Não é aconselhamento fiscal ou contabilístico.
- Sem retenção na fonte, deduções pessoais, IRS Jovem, benefícios fiscais, tabelas das regiões autónomas e derrama por município.
- Sem efeitos indiretos: preços, emprego, crescimento, ou o efeito do investimento público nas vendas de uma empresa.
- Medidas de IVA, ISP e tabaco dependem do consumo, que o simulador não pede.

---

## 15. Orçamento aprovado em votação final global (análise e cenário do simulador)

### 15.1 Dados
O ficheiro `data/aprovado-2027.js` guarda a versão aprovada a 24 de novembro de 2026: totais da proposta e do aprovado, variações face à proposta, votação, número de alterações por partido, principais alterações aprovadas e rejeitadas, leituras diferentes dos números e limitações. Os totais revistos são os do quadro que o Ministério das Finanças enviou ao Parlamento, citado pela Lusa e por outros órgãos (natureza **oficial**, validação **fonte secundária**). O texto final da lei e os mapas oficiais não foram lidos. O decreto da Assembleia foi publicado a 11 de dezembro de 2026 e promulgado pelo Presidente da República a 23 de dezembro, com o anúncio de um pedido de fiscalização sucessiva de três normas ao Tribunal Constitucional. As fontes não indicam valores novos.

O mesmo ficheiro regista o processo até à lei (`processo`, com passos feitos e previstos) e as normas aprovadas que o Governo diz que não vai aplicar (`execucao`): o IVA zero no cabaz e o fim da taxa de 10% para as rendas moderadas. O saldo "se o IVA zero não for aplicado" (−325 M€, −0,1% do PIB) é **calculado** pelo simulador: o saldo aprovado sem a perda de 200 M€ no IVA do quadro revisto. Não é um valor publicado pelo Governo. O cenário «Orçamento aprovado» do simulador continua a usar o quadro revisto, com o IVA zero incluído.

| | Proposta | Aprovado | Diferença |
|---|---:|---:|---:|
| Receita (M€) | 143 356 | 142 656 | −700 |
| Despesa (M€) | 143 081 | 143 181 | +100 |
| Saldo (M€) | +275 | −525 | −800 |
| Saldo (% do PIB, Governo) | +0,1 | −0,2 | −0,3 p.p. |

A diferença na receita é a soma do ISP (−500 M€: as taxas não podem subir em 2027 sem lei do Parlamento) e do IVA (−200 M€: taxa zero num cabaz alimentar de janeiro a março, renovável). O Governo não discriminou os +100 M€ de despesa nas fontes consultadas.

### 15.2 Referência derivada
`MF_APROVADO.referencia(REF)` devolve uma cópia de `MF_REFERENCIA` (a proposta não é alterada) com:
- impostos indiretos −700 M€ (ISP e IVA);
- uma linha de despesa nova, "Alterações aprovadas no Parlamento (efeito líquido, não discriminado)", de +100 M€;
- receita, despesa e saldo recalculados como soma das componentes: R = 142 656, D = 143 181, S = −525 M€;
- **dívida** (calculado): dívida da proposta (84,5% do PIB) mais o défice adicional de 800 M€ sobre o mesmo PIB, ≈ 84,7%;
- **regra da despesa líquida** (calculado): crescimento e desvio da proposta mais o efeito de 800 M€ (a receita discricionária a menos e a despesa a mais contam ambas), ≈ 3,1% de crescimento e 0,73% do PIB de desvio acumulado.

O PIB nominal é o da proposta (340 539 M€), coerente com os rácios do quadro revisto (receita 41,9% e despesa 42% do PIB). Com este PIB, −525 M€ correspondem a −0,15% do PIB; o Governo publica −0,2% (uma casa decimal). O simulador mostra a percentagem com duas casas nas etapas e a do Governo na análise.

### 15.3 No simulador
O motor de cálculo não muda: recebe a referência derivada em vez da proposta. O Orçamento aprovado não é convertido em medidas do catálogo e não altera nenhum outro cenário.
- **Comparador:** cenário «Orçamento aprovado (24 nov. 2026)» no grupo Principais. O financiamento adicional por dívida conta-se face à proposta; os efeitos permanentes ficam "n.d." porque a repartição das alterações entre permanentes e temporárias não é conhecida.
- **Orçamento dos partidos:** linha própria; variações de receita e despesa face à proposta; fora da bússola (não é uma combinação de medidas).
- **O impacto na minha vida:** cenário selecionável. As alterações aprovadas não mudam as regras de IRS, Segurança Social e IRC que a etapa calcula, por isso o resultado pessoal é igual ao da proposta; as contas do Estado mostradas são as do aprovado.
- **Início do simulador:** uma linha com os totais aprovados e a ligação à análise.

### 15.4 Testes
`tests/testes.js` verifica os totais (142 656, 143 181, −525), que a proposta não é alterada, que as variações somam −700 e +100, que uma medida tem o mesmo efeito sobre as duas bases, e que todas as fontes e medidas citadas existem. `tests/e2e.js` verifica a capa, a análise, a navegação entre análise e simulador e o cenário nas etapas 4, 5 e 7.

## Despesa por residente

A secção «Quanto custa a cada um» da análise (dados em `data/per-capita-2027.js`) mostra a despesa pública dividida pela população, em duas óticas que não se somam:

- **Programas do OE 2027** (classificação orgânica): despesa total consolidada por programa da Administração Central, em contabilidade pública (Quadro 4.32 do Relatório), para os nove programas que o simulador já usa. Juntam-se as dotações da Assembleia da República (transferência do OE de 191,1 M€, segundo o orçamento da Assembleia), da Presidência da República (22,19 M€) e do Tribunal Constitucional (10,7 M€). Os juros da dívida (8 217 M€, contas nacionais) aparecem à parte, por não serem um serviço. "Trabalho, Solidariedade e Segurança Social" está marcado como sobretudo transferências (pensões e prestações). O Orçamento aprovado não alterou os programas nas fontes consultadas.
- **Funções do Estado (COFOG)**: despesa das Administrações Públicas por função, em contas nacionais, de 2015 a 2024 (INE, via PORDATA), comparada com a média da UE em 2024 (Eurostat).

**Divisores.** Por residente: 11 424 031 residentes a 31 de dezembro de 2025 (INE, série revista em junho de 2026). Por agregado que entrega IRS: cerca de 6,3 milhões de declarações (campanha de 2025). Na COFOG, cada ano usa a população média desse ano.

**Cálculos.** Valor por residente = despesa em euros ÷ divisor (natureza **calculado**). Para a UE, a despesa total de 2024 (8 855 mil M€) é repartida pelas funções segundo o peso de cada uma no PIB e dividida pela população média de 2024 (449,85 milhões). O «talão» reparte um montante escrito pela pessoa segundo o peso de cada função na despesa de Portugal em 2024; o valor não é guardado.

**Limitações.** Valores nominais, sem correção da inflação (a evolução em % do PIB compensa isso) nem do nível de preços entre países (sem paridades de poder de compra). A COFOG mais recente é de 2024, provisória. Os valores da UE por residente são calculados, não lidos diretamente na base de dados do Eurostat.
