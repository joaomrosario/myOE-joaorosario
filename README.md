# O meu Orçamento do Estado (MyOE2027)

Orçamento do Estado português para 2027: a proposta do Governo e a versão aprovada no Parlamento (24 de novembro de 2026), lado a lado, e um simulador académico onde escolhes impostos e despesas, vês o saldo e a dívida mudarem, comparas com o Orçamento aprovado e com as propostas dos partidos e estimas o impacto no teu rendimento entre 2026 e 2027.

**Site:** https://myoe.joaorosario.pt/

Exercício académico de João Rosário. Não é um documento oficial nem uma recomendação de voto.

## Como está feito

- HTML, CSS e JavaScript simples, sem dependências nem servidor. Abre também com duplo clique em `index.html`.
- Nenhum pedido de rede: os tipos de letra (Inter e Fraunces, SIL OFL 1.1) vão em `fonts/`. Em produção, `_headers` impõe `connect-src 'none'`.
- Nada é guardado no navegador além da preferência de modo claro/escuro. Os dados da etapa 7 vivem só em memória e são apagados ao sair da etapa.

```
index.html, css/, js/, data/, fonts/   a aplicação
favicon.svg, og-image.png              ícone e imagem de partilha
_headers, robots.txt                   cabeçalhos e indexação (Cloudflare Pages)
docs/                                  textos das páginas Como usar, Metodologia e Fontes; guia técnico; registo
scripts/                               gerar-docs.js, gerar-fontes.js, gerar-unico.js, preparar-publicacao.js
tests/                                 testes do motor (node tests/testes.js) e de interface (Playwright)
dist/                                  versão num só ficheiro (gerada)
```

## Publicar no Cloudflare Pages a partir do GitHub

1. Cria um repositório no GitHub (por exemplo `myoe2027`) e envia o conteúdo desta pasta:
   ```
   git init
   git add .
   git commit -m "MyOE2027"
   git branch -M main
   git remote add origin https://github.com/<utilizador>/myoe2027.git
   git push -u origin main
   ```
2. No Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**, escolhe o repositório.
3. Definições de build:
   - Framework preset: **None**
   - Build command: `node scripts/preparar-publicacao.js`
   - Build output directory: `publicar`
4. Depois do primeiro deploy: **Custom domains → Set up a custom domain → `myoe.joaorosario.pt`**. Com o domínio no Cloudflare, o registo DNS é criado automaticamente.
5. Cada `git push` para `main` publica uma nova versão. O comando de build junta `?v=…` aos endereços de CSS e JS, para que quem já visitou o site receba logo os ficheiros novos.

Alternativa sem GitHub: corre `node scripts/preparar-publicacao.js` e arrasta a pasta `publicar/` para **Pages → Create → Upload assets**.

## Atualizar

Depois de alterar dados ou documentação:

```
node scripts/gerar-fontes.js      # página Fontes (a partir de data/)
node scripts/gerar-docs.js        # páginas Como usar, Metodologia e Fontes
node scripts/gerar-unico.js       # dist/o-meu-orcamento-de-estado.html
node tests/testes.js              # testes do motor
```

Testes de interface (precisam do Playwright): `node tests/e2e.js` ou, com um servidor que aplique `_headers`, `APP_URL=http://localhost:8787/ node tests/e2e.js`.

## Licença dos tipos de letra

Inter e Fraunces: SIL Open Font License 1.1 (`fonts/OFL-*.txt`).

## Licença dos ícones

Ícones do projeto Lucide (https://lucide.dev), licença ISC, embutidos em `index.html` como sprite SVG.
