import type { ReactNode } from 'react'

/** Traço único, grade 24. */
const DESENHOS = {
  hoje: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" /></>,
  cartas: <><rect x="8.5" y="3" width="11" height="15.5" rx="2" /><path d="M5.6 6.6A2 2 0 0 0 4.5 8.4V19a2 2 0 0 0 2 2h7.6a2 2 0 0 0 1.7-1" /><path d="M14 7.6c1.8 1.5 1.8 4.6 0 6.2-1.8-1.6-1.8-4.7 0-6.2Z" /></>,
  combinar: <><rect x="2.6" y="5.4" width="8.6" height="12.6" rx="1.7" transform="rotate(-9 6.9 11.7)" /><rect x="12.8" y="5.4" width="8.6" height="12.6" rx="1.7" transform="rotate(9 17.1 11.7)" /><path d="M12 19v3M10.5 20.5h3" /></>,
  tirar: <><rect x="8" y="3" width="8" height="12" rx="1.6" /><path d="m8 6-3.2 1.2a1.6 1.6 0 0 0-1 2l2.8 7.6a1.6 1.6 0 0 0 2 1l2.4-.9M16 6l3.2 1.2a1.6 1.6 0 0 1 1 2l-2.8 7.6a1.6 1.6 0 0 1-2 1l-2.4-.9" /><path d="M12 18v3.2" /></>,
  diario: <><path d="M12 6.6C10 5 6.7 4.6 3.5 5v13.4c3.2-.4 6.5 0 8.5 1.6 2-1.6 5.3-2 8.5-1.6V5c-3.2-.4-6.5 0-8.5 1.6Z" /><path d="M12 6.6V20" /></>,
  caderno: <><rect x="5" y="3" width="14.5" height="18" rx="2" /><path d="M9 3v18M3 7.5h3.5M3 12h3.5M3 16.5h3.5M12.5 8h3.8M12.5 12h3.8" /></>,
  ajustes: <><path d="M3.5 7.5h9M18.5 7.5h2M3.5 16.5h2M11.5 16.5h9" /><circle cx="15.5" cy="7.5" r="2.8" /><circle cx="8.5" cy="16.5" r="2.8" /></>,
  busca: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.8 4.8" /></>,
  estrela: <path d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />,
  estrelaCheia: <path fill="currentColor" d="m12 3.2 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />,
  voltar: <path d="M14.8 4.8 7.6 12l7.2 7.2" />,
  avancar: <path d="M9.2 4.8 16.4 12l-7.2 7.2" />,
  fechar: <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />,
  trocar: <path d="M4 8.5h15.5M15.5 4.5l4 4-4 4M20 15.5H4.5M8.5 11.5l-4 4 4 4" />,
  embaralhar: <path d="M3 7h3.2c2 0 3.2 1 4.3 2.7l3 4.6C14.6 16 15.8 17 17.8 17H21M18 14l3 3-3 3M3 17h3.2c1.5 0 2.6-.6 3.5-1.6M14.3 8.6c.9-1 2-1.6 3.5-1.6H21M18 4l3 3-3 3" />,
  cortar: <><rect x="6" y="12.6" width="12" height="8" rx="1.6" /><path d="M9 8.8V5a1.6 1.6 0 0 1 1.6-1.6h8.8A1.6 1.6 0 0 1 21 5v4.8a1.6 1.6 0 0 1-1.6 1.6M2.5 8.8H14" /></>,
  virar: <><path d="M12 3v18" strokeDasharray="2.2 2.6" /><path d="M8.5 5.5 4.6 7.4A2 2 0 0 0 3.5 9.2v5.6a2 2 0 0 0 1.1 1.8l3.9 1.9ZM15.5 5.5l3.9 1.9a2 2 0 0 1 1.1 1.8v5.6a2 2 0 0 1-1.1 1.8l-3.9 1.9Z" /></>,
  lapis: <path d="M4 20l1-4.5L16.2 4.3a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19ZM14 6.5l3.5 3.5" />,
  lixeira: <path d="M4 6.5h16M9 6.5V4.8A1.3 1.3 0 0 1 10.3 3.5h3.4A1.3 1.3 0 0 1 15 4.8v1.7M6 6.5l.9 12.2a2 2 0 0 0 2 1.8h6.2a2 2 0 0 0 2-1.8L18 6.5M10.2 10.5v6M13.8 10.5v6" />,
  certo: <path d="m4.5 12.8 4.8 4.7L19.5 6.8" />,
  parcial: <path d="M4 14.5c2.6-4.5 5.4-4.5 8-2.5s5.4 2 8-2.5" />,
  errado: <><circle cx="12" cy="12" r="8.8" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  amor: <path d="M12 20C6.5 16 3.3 12.8 3.3 9.1A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 8.7 2.2C20.7 12.8 17.5 16 12 20Z" />,
  trabalho: <><rect x="3.2" y="7.5" width="17.6" height="12" rx="2" /><path d="M8.5 7.5V5.8a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7M3.2 12.5c5.6 2.3 12 2.3 17.6 0M12 13v2.3" /></>,
  dinheiro: <><ellipse cx="9.5" cy="7" rx="6" ry="2.8" /><path d="M3.5 7v4.5c0 1.5 2.7 2.8 6 2.8M3.5 11.5V16c0 1.5 2.5 2.7 5.5 2.8M15.5 7v2.2" /><ellipse cx="15" cy="13" rx="5.5" ry="2.6" /><path d="M9.5 13v4.7c0 1.5 2.5 2.7 5.5 2.7s5.5-1.2 5.5-2.7V13" /></>,
  saude: <path d="M12 21V10M12 14.5c-4.5.3-7-2-7.3-6.3 4.3 0 7 2 7.3 6.3ZM12 11.5c-.2-4.3 2.3-7.3 7.3-8 .5 4.8-2.3 7.8-7.3 8Z" />,
  espiritual: <><path d="M19.8 14.6A8.5 8.5 0 1 1 9.6 4.1a6.8 6.8 0 0 0 10.2 10.5Z" /><path d="M17 3.5c.2 1.9 1 2.7 2.9 2.9-1.9.2-2.7 1-2.9 2.9-.2-1.9-1-2.7-2.9-2.9 1.9-.2 2.7-1 2.9-2.9Z" /></>,
  tempo: <path d="M6 3h12M6 21h12M7.5 3v3.2c0 2.6 4.5 3.6 4.5 5.8s-4.5 3.2-4.5 5.8V21M16.5 3v3.2c0 2.6-4.5 3.6-4.5 5.8s4.5 3.2 4.5 5.8V21" />,
  pessoa: <><circle cx="12" cy="7.8" r="4.2" /><path d="M4 20.5c.6-4.6 3.7-7 8-7s7.4 2.4 8 7" /></>,
  sombra: <><circle cx="12" cy="12" r="8.8" /><path d="M12 3.2v17.6M12 7h4.9M12 11h8.7M12 15h8.2M12 19h5" /></>,
  conselho: <><path d="M12 9.5c-2-1.5-2-3.9 0-6.5 2 2.6 2 5 0 6.5ZM12 9.5V12M8.5 12h7v7h-7Z" /><path d="M5 19h14M15.5 14.5h1.3a1.8 1.8 0 0 1 0 3.6h-1.3" /></>,
  baixar: <path d="M12 3.5v11.5M7.5 10.8 12 15.3l4.5-4.5M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17" />,
  enviar: <path d="M12 15.3V3.8M7.5 8 12 3.5 16.5 8M4 17v1.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V17" />,
  sino: <path d="M5 17c1.4-1.5 1.7-3.2 1.7-6.3a5.3 5.3 0 0 1 10.6 0c0 3.1.3 4.8 1.7 6.3ZM10 20.3c1.1.9 2.9.9 4 0M12 5.4V3.3" />,
  treino: <><path d="M12 4 2.5 8.5 12 13l9.5-4.5Z" /><path d="M6.5 10.6v5c1.6 1.5 3.4 2.2 5.5 2.2s3.9-.7 5.5-2.2v-5M21.5 8.5v5.8" /></>,
  mais: <path d="M12 4.5v15M4.5 12h15" />,
} satisfies Record<string, ReactNode>

export type NomeIcone = keyof typeof DESENHOS
export const NOMES_ICONES = Object.keys(DESENHOS) as NomeIcone[]

export function Icone({ nome, tamanho = 24, rotulo }: { nome: NomeIcone; tamanho?: number; rotulo?: string }) {
  return (
    <svg
      width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}
      role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} focusable="false"
    >
      {DESENHOS[nome]}
    </svg>
  )
}
