# Frequência Nikka

App de estudo do Baralho Cigano (Petit Lenormand, 36 cartas): caderno de estudo (significados, combinações, métodos e tiragens que ela anota), dicionário visual, combinações, tiragens com embaralhar e cortar, treino com as anotações dela e diário. Feito para o celular, funciona no computador e sem internet. Tudo fica salvo no próprio aparelho.

## Rodar
```
npm install
npm run dev
npm test
npm run build   # gera dist/, que pode ir para qualquer hospedagem estática
```

## Mudar o conteúdo
- **Textos das cartas:** `src/data/cards/01.json` a `36.json` (formato em `src/types.ts`; `npm test` confere).
- **Cores:** `src/styles/tokens.css`, sete paletas (a `mistica` é a que abre). A pessoa escolhe em Ajustes.
- **Layout:** moldura, página da carta, roda e Hoje em `src/v2` (a versão escolhida em 30/12/2026; a V1 e a V3 estão no histórico, commit `b76ef28`); as outras telas em `src/screens`. A anotação dela, a troca de carta arrastando e o botão do significado pronto ficam em `src/estudo`.
- **Artes:** `public/cards/NN.webp` (800×1160) e `NN-p.webp` (320×464). Sem arquivo, o app desenha uma carta provisória.
- **Ícone do app:** desenho em `docs/icone/lua-pintada.jpg`; cópias em `public/lua-pintada-*.png` e `android/res`.

Prompt do projeto em `docs/PROMPT.md`; fontes da pesquisa em `docs/FONTES-1-18.md` e `docs/FONTES-19-36.md`.

## Publicação e aplicativo

- Todo envio para o GitHub roda `.github/workflows/publicar.yml`, que testa, monta e publica em https://lucaspagnota.github.io/frequencia_nikka/ (exige Settings > Pages > Source: GitHub Actions).
- iPhone: instalar pelo Safari, em Compartilhar > Adicionar à Tela de Início.
- Android: `public/frequencia-nikka.apk` é uma casca (`android/`) que abre esse mesmo endereço. As novidades chegam sozinhas; só é preciso gerar outro APK se algo em `android/` mudar.
- A chave de assinatura do APK não fica no repositório. Sem ela, um APK novo não instala por cima do antigo.
