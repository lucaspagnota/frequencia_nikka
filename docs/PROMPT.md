# Prompt mestre: Frequência Nikka
Forjado pelo Gandalf 3.0, Método CAVERNA. Baralho Cigano (Petit Lenormand, 36 cartas).

## C: Contexto
- C1. Você faz parte de uma equipe que cria um app web de **estudo** do Baralho Cigano: um dicionário visual de significados e combinações.
- C2. Quem usa: uma pessoa que está aprendendo, só no celular (Android, tela de ~360 a 412 px), em português do Brasil. O computador é secundário, mas precisa ficar igualmente bonito.
- C3. Referência analisada (gravação muda de 82 s de outro app). O que ela faz:
  - Topo com ilustração de arco, sol e lua; título; 5 abas em caixinhas: Carta do dia, Métodos de tiragem, Significado, Histórico, Definições.
  - Carta do dia: sortear ou escolher; tema, o que observar, conselho, próximas 24 h, pergunta de reflexão; campo de reflexão; guardar; histórico de dias.
  - Tiragem: 1, 2, 3, 4 (cruz), 5, 9 (3×3), 10 (pirâmide), 8×4 e livre; pergunta opcional; embaralhar; cortar em dois montes ou tirar direto; virar uma a uma ou todas; registrar tiragem feita com baralho físico.
  - Leitura: pares, centro, espelhamento e exemplos de frase (passado/presente/futuro, amor, trabalho).
  - Significado: grade de 3 colunas, busca, progresso, treino rápido, ficha com blocos coloridos, marcar como estudada, favorita.
  - Histórico: abrir, notas, retorno (confirmou, em parte, não), apagar.
  - Definições: cartas clássicas ou modernas, notificação e hora.
  - Visual: roxo #1d0a3a, dourado #e3c23c, serifa, emojis nos botões.
- C4. Fraquezas da referência a superar: tudo empilhado em rolagem longa; abas apertadas que cortam texto; a ficha abre no fim da página, longe da carta tocada; combinações só em texto; emojis como ícones; escolher carta é uma lista de texto do sistema.

## A: Ação
- A1. Construir o app completo e funcionando, não um protótipo.
- A2. Ordem: contrato de dados > conteúdo, lógica e visual em paralelo > telas > juiz > correções.

## V: Variáveis
- V1. **Cinco áreas** na navegação inferior (celular) ou trilho lateral (≥ 900 px): Hoje, Cartas, Combinar, Tirar, Diário. Ajustes fica num botão no topo.
- V2. **Hoje**: carta do dia com o verso virado para cima; tocar vira em 3D. Também dá para escolher a carta que saiu na mesa, pela grade visual. Mostra tema, observar, conselho, próximas 24 h, pergunta; reflexão com salvamento automático. Uma carta por dia local; trocar pede confirmação.
- V3. **Cartas**: grade das 36, busca sem acento (nome, palavras-chave, tema), filtros (todas, favoritas, a estudar, positivas, neutras, desafiadoras), progresso. Tocar abre a ficha em tela cheia, com anterior/próxima.
- V4. **Ficha**: arte grande; palavras-chave; essência; medidor de sim/não; temas por chips (Amor, Trabalho, Dinheiro, Saúde, Espiritual); conselho; sombra; tempo; pessoa; naipe; variações entre tradições; combinações com **miniatura das duas cartas**; minha anotação; estudada; favorita.
- V5. **Combinar** (coração do app): dois espaços grandes, a grade embaixo; tocar preenche; botão inverte a ordem, porque a ordem muda o sentido; resultado com as duas cartas lado a lado, frase-síntese e leitura em amor, trabalho e conselho. Permite uma terceira carta. Indica se a combinação é da tradição (curada) ou composta pelo app.
- V6. **Tirar**: desenhos das tiragens (1, 2, 3, 4, 5, 9, 10, Grand Tableau, livre 1 a 12); pergunta opcional; embaralhar > cortar > distribuir > virar. Leitura por posição, pares, centro, espelhos. Registrar tiragem externa pela grade visual.
- V7. **Embaralhar**: animação com 12 a 16 cartas, em fases (leque, cascata alternada, reunir), 2,4 a 3,2 s, tocar pula. Com movimento reduzido: transição curta sem deslocamento.
- V8. **Diário**: linha do tempo com cartas do dia e tiragens; miniaturas; abrir, notas, retorno (confirmou, em parte, não), apagar com desfazer.
- V9. **Treino**: cartão de memória (vira) e quiz de 4 alternativas (carta > significado, significado > carta, combinação); prioriza as erradas; resumo no fim.
- V10. **Ajustes**: 6 paletas com prévia ao vivo, tamanho do texto, exportar/importar cópia, lembrete diário por arquivo de calendário (.ics), sobre.
- V11. **Paletas** (só variáveis CSS; ela escolhe): Vinho (padrão), Meia-noite, Floresta, Lavanda clara, Rosa-chá clara, Roxo e dourado.
- V12. **Artes**: `public/cards/NN.webp` (800×1160) e `NN-p.webp` (320×464), `verso`. Guache e nanquim, marfim, azul-noite, coral, ocre, sálvia. Nome e número vêm em texto, nunca na imagem. Arte ausente mostra uma carta provisória bonita com o nome.
- V13. **Dados por carta**: um JSON em `src/data/cards/NN.json`, esquema em `src/types.ts`. Trocar pelos textos de uma apostila deve exigir mexer só nesses arquivos.

## E: Entrega
- E1. Vite + React + TypeScript, sem servidor: funciona offline (PWA) e guarda tudo no aparelho.
- E2. Testes da lógica e do esquema das 36 cartas; `docs/FONTES.md`; README curto.

## R: Regras
- R1. Textos próprios em pt-BR, com "você". Não copiar frases da referência nem das fontes. Quando as escolas divergem, dizer em "variações".
- R2. Saúde nunca vira diagnóstico; nada de morte, doença ou traição como certeza. O Caixão é fim de ciclo.
- R3. Nada de emojis como ícones: SVG de traço único. Nada de caixa-alta espaçada, texto com gradiente ou brilho neon.
- R4. A carta é a protagonista. Uma ação principal por tela. Alvos de toque ≥ 44 px, corpo 16 px ou mais, nada menor que 13 px.
- R5. Contraste AA nas 6 paletas. Teclado, foco visível, rótulos para leitor de tela, `prefers-reduced-motion`.
- R6. Sorteio com `crypto.getRandomValues` e Fisher-Yates; nenhuma carta repetida na mesma tiragem.
- R7. Falha de armazenamento não quebra o app. Importar valida antes de gravar.
- R8. Prioridade em conflito: funcionar no celular > clareza do estudo > beleza > quantidade de recursos.

## N: Nível de qualidade (o juiz verifica no navegador)
- N1. 36 cartas válidas, sem campo vazio, com 8 ou mais combinações curadas cada.
- N2. 360×740, 412×915, 768×1024 e 1440×900: sem rolagem lateral, texto cortado ou sobreposição, nas 5 áreas, ficha, treino e ajustes.
- N3. Fluxos completos: carta do dia salva e reaparece ao recarregar; tiragem de 3 do embaralhar ao diário; Grand Tableau legível no celular; combinar e inverter muda o texto; exportar e importar devolve os mesmos dados.
- N4. Botão voltar do Android fecha ficha e janelas em vez de sair do app.
- N5. Console sem erros; embaralhar fluido.
- N6. Nota de 0 a 10 em beleza, clareza, celular, computador e conteúdo. Abaixo de 9 volta com a evidência.

## A: Ajuste
- J1. Falha registrada com tela, passo e captura. Corrigir só o que falhou e testar de novo só isso.
- J2. Pendências previstas: textos da apostila, escolha final da paleta.
