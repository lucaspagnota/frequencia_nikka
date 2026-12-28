# Frequência Nikka

App de estudo do Baralho Cigano (Petit Lenormand, 36 cartas): carta do dia, dicionário visual, combinações, tiragens com embaralhar e cortar, treino e diário. Feito para o celular, funciona no computador e sem internet. Tudo fica salvo no próprio aparelho.

## Rodar
```
npm install
npm run dev
npm test
npm run build   # gera dist/, que pode ir para qualquer hospedagem estática
```

## Mudar o conteúdo
- **Textos das cartas:** `src/data/cards/01.json` a `36.json` (formato em `src/types.ts`; `npm test` confere).
- **Cores:** `src/styles/tokens.css`, seis paletas. A pessoa escolhe em Ajustes.
- **Artes:** `public/cards/NN.webp` (800×1160) e `NN-p.webp` (320×464). Sem arquivo, o app desenha uma carta provisória.

Prompt do projeto em `docs/PROMPT.md`; fontes da pesquisa em `docs/FONTES-1-18.md` e `docs/FONTES-19-36.md`.
