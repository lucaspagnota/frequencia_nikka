# Contrato entre os agentes
Tipos: `src/types.ts` (só o CEO altera). Cada agente mexe apenas nos seus arquivos.

## Lógica (`src/lib/`)
- `cartas.ts`: `CARTAS: Carta[]` (ordem 1..36, import.meta.glob dos JSON), `carta(id)`, `arte(id, 'p'|'g'): string` e `verso('p'|'g')` (respeitam `import.meta.env.BASE_URL`), `buscar(texto, cartas?)`
- `sorteio.ts`: `embaralhar<T>(xs)`, `sortear(n, baralho?)`, `cortar(baralho, indice, montePorCima: 'esquerda'|'direita')`
- `tiragens.ts`: `TIRAGENS: Tiragem[]`, `tiragem(id, n?)` (n só para 'livre'); `centro(t)`: índice(s) centrais; `espelhos(t)`: pares de índices; `paresVizinhos(t)`: pares em sequência de leitura
- `leitura.ts`: `lerPar(a,b): LeituraPar`, `lerTrio(a,b,c): {sintese, amor, trabalho, conselho}`, `lerTiragem(t, cartas)`: `{pares: LeituraPar[], centro: number|null, espelhos: LeituraPar[], frase: string|null}` (tableau: só linhas-chave, não 35 pares)
- `quiz.ts`: `gerarPergunta(progresso, modo?)`: `{modo:'carta'|'significado'|'combinacao', enunciado, cartas:number[], opcoes:{id:number,texto:string}[], certa:number, explicacao}`
- `estado.ts`: `useEstado(seletor)`, `acoes` (`ajustar`, `marcarEstudada`, `favoritar`, `anotar`, `responderQuiz`, `salvarDia`, `atualizarDia`, `salvarTiragem`, `atualizarTiragem`, `apagarRegistro` devolve função desfazer), `exportar(): string`, `importar(json): {ok:true}|{ok:false,erro}`, `hoje(): 'AAAA-MM-DD'` local
- `lembrete.ts`: `gerarIcs(hora 'HH:MM', url): string`
- `rota.ts`: `useRota(): string`, `ir(rota)`, `voltar()`. Hash simples, só letras/números/hífen: `#hoje #cartas #carta-12 #combinar #combinar-12-24 #tirar #diario #registro-<id> #treino #ajustes`

## Visual (`src/ui/`, `src/styles/`)
- `styles/tokens.css` (6 paletas em `:root[data-paleta=...]`), `styles/base.css`
- `Icone.tsx`: `<Icone nome tamanho? />`, união de nomes exportada (hoje, cartas, combinar, tirar, diario, ajustes, busca, estrela, estrelaCheia, voltar, avancar, fechar, trocar, embaralhar, cortar, virar, lapis, lixeira, certo, parcial, errado, amor, trabalho, dinheiro, saude, espiritual, tempo, pessoa, sombra, conselho, baixar, enviar, sino, treino, mais)
- `Carta.tsx`: `<CartaVisual id tamanho='p'|'g' virada? legenda? selecionada? onClick? />` (arte + número + nome em HTML, giro 3D, carta provisória se faltar a arte), `<Verso tamanho />`
- `Embaralhar.tsx`: `<Embaralhar aoTerminar={fn} />`; `Corte.tsx`: `<Corte aoEscolher={(lado|null)=>void} />`
- `Botao.tsx` (`variante='principal'|'suave'|'texto'`, `icone?`), `Chip.tsx`, `Folha.tsx` (`<Folha aberta aoFechar titulo>` sobre `<dialog>`), `Aviso.tsx` (`avisar(texto, {desfazer?})` + `<Avisos/>`), `Progresso.tsx`, `SimNao.tsx`, `Estrutura.tsx` (navegação inferior e trilho lateral), `MiniTiragem.tsx` (`desenho`)

## Telas (`src/screens/`)
Montadas pelo agente de front depois que lógica e visual existirem.
