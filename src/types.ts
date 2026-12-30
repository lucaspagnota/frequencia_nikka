/** Contrato de dados do app. Conteúdo: src/data/cards/NN.json (um por carta). */
export type Polaridade = 'positiva' | 'neutra' | 'desafiadora'
export type SimNao = 'sim' | 'talvez' | 'nao'
export type Tema = 'amor' | 'trabalho' | 'dinheiro' | 'saude' | 'espiritual'

export interface ComboCurado {
  /** número da segunda carta (1 a 36); esta carta é sempre a primeira */
  com: number
  /** título curto, 2 a 5 palavras */
  titulo: string
  /** uma ou duas frases */
  texto: string
}

export interface Carta {
  id: number
  /** com artigo: "O Cavaleiro" */
  nome: string
  /** sem artigo: "Cavaleiro" */
  nomeCurto: string
  outrosNomes: string[]
  naipe: { valor: string; simbolo: 'copas' | 'ouros' | 'paus' | 'espadas' }
  polaridade: Polaridade
  simNao: SimNao
  simNaoTexto: string
  /** 4 a 6 */
  palavrasChave: string[]
  /** 2 a 3 frases: o coração do significado */
  essencia: string
  /** 1 a 2 frases: o que a imagem ensina, para memorizar */
  simbolo: string
  temas: Record<Tema, string>
  conselho: string
  sombra: string
  tempo: string
  pessoa: string
  /** diferenças entre escolas (brasileira, europeia) */
  variacoes: string
  /**
   * peças para compor combinações; minúsculas, sem ponto final.
   * A primeira carta entra com `sujeito`; a segunda, com `qualidade` e `desfecho`.
   */
  compor: {
    /** o assunto, curto e singular; completa "O assunto é ...": "uma notícia" */
    sujeito: string
    /** no título, qualifica o sujeito de outra carta; serve a qualquer gênero: "com pressa" */
    qualidade: string
    /** o que a carta faz com o assunto; completa "O Cavaleiro ...", no número do nome: "acelera tudo e pede uma resposta" */
    desfecho: string
    /** expressão nominal: completa "O tema é ..." e "O Cavaleiro dá o tom: ..." */
    amor: string
    /** expressão nominal: completa "A pauta é ..." e "O Cavaleiro dá o tom: ..." */
    trabalho: string
    /** verbo no imperativo, uma só ação: "responda sem demora" */
    conselho: string
  }
  dia: { tema: string; observar: string; conselho: string; proximas24h: string; pergunta: string }
  /** 8 ou mais, incluindo as mais citadas na tradição */
  combinacoes: ComboCurado[]
}

export interface PosicaoTiragem { nome: string; dica: string }
export type TiragemId = 'uma' | 'duas' | 'tres' | 'cruz' | 'cinco' | 'nove' | 'piramide' | 'tableau' | 'livre'
export interface Tiragem {
  id: TiragemId; nome: string; descricao: string
  /** fileiras com índices de posição; null = vazio na grade */
  desenho: (number | null)[][]
  posicoes: PosicaoTiragem[]
}

export type Retorno = 'confirmou' | 'parte' | 'nao'
export interface RegistroDia { tipo: 'dia'; id: string; data: string /* AAAA-MM-DD local */; carta: number; reflexao: string; criadoEm: number }
export interface RegistroTiragem {
  tipo: 'tiragem'; id: string; tiragem: TiragemId; pergunta: string; cartas: number[]
  externa: boolean; notas: string; retorno: Retorno | null; retornoTexto: string; criadoEm: number
  /** AAAA-MM-DD em que ela tirou, quando não foi no dia do registro */
  data?: string
  /** cópia do método usado: apagar ou mudar o método não mexe nas tiragens antigas */
  metodo?: { nome: string; posicoes: string[] }
}
export type Registro = RegistroDia | RegistroTiragem

export type PaletaId = 'mistica' | 'vinho' | 'meia-noite' | 'floresta' | 'lavanda' | 'rosa-cha' | 'roxo-dourado'
export interface Ajustes { paleta: PaletaId; texto: 'normal' | 'grande' | 'maior'; horaLembrete: string; /** layout do app, enquanto a definitiva não é escolhida */ visual: 1 | 2 | 3 }
/** Os espaços que ela preenche em cada carta. `nota` é o significado geral. */
export type CampoCarta = 'nota' | 'amor' | 'trabalho' | 'dinheiro'
export interface ProgressoCarta extends Partial<Record<Exclude<CampoCarta, 'nota'>, string>> { estudada: boolean; favorita: boolean; nota: string; acertos: number; erros: number }
/** O que ela anotou de duas cartas juntas, na ordem. A mesma dupla pode ter uma anotação por categoria. */
export interface Dupla { id: string; a: number; b: number; texto: string; /** '' = sem categoria */ categoria: string; criadoEm: number }
/** Um jeito de tirar as cartas. `posicoes` tem uma entrada por carta, com ou sem nome. */
export interface Metodo { id: string; nome: string; posicoes: string[]; como: string; criadoEm: number }
export interface Estado { versao: 1; ajustes: Ajustes; progresso: Record<number, ProgressoCarta>; diario: Registro[]; duplas: Dupla[]; metodos: Metodo[] }

export interface LeituraPar {
  a: number; b: number
  titulo: string
  sintese: string
  amor: string; trabalho: string; conselho: string
  origem: 'tradicao' | 'composta'
}
