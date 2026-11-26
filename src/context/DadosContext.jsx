import { createContext, useContext, useEffect, useState } from 'react'
import { ELEVADORES, TECNICOS, gerarOcorrencias } from '../data/seed.js'
import { NIVEIS, calcularPrioridade, contarReincidencia } from '../data/regras.js'

const CHAVE = 'elevia:v1'
const DadosContext = createContext(null)

function carregar() {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo) return JSON.parse(salvo)
  } catch {
    /* sem storage: usa dados de exemplo */
  }
  return { ocorrencias: gerarOcorrencias(), perfil: null }
}

export function DadosProvider({ children }) {
  const [estado, setEstado] = useState(carregar)
  const [aviso, setAviso] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado))
    } catch {
      /* ignora */
    }
  }, [estado])

  const notificar = (texto, cor = 'success') => {
    setAviso({ texto, cor, id: Date.now() })
    setTimeout(() => setAviso(null), 3500)
  }

  const atualizar = (id, fn) =>
    setEstado((s) => ({ ...s, ocorrencias: s.ocorrencias.map((o) => (o.id === id ? fn(o) : o)) }))

  const tecnicoNome = (id) => TECNICOS.find((t) => t.id === id)?.nome ?? '—'

  const api = {
    ...estado,
    elevadores: ELEVADORES,
    tecnicos: TECNICOS,
    aviso,
    notificar,
    elevador: (id) => ELEVADORES.find((e) => e.id === id),
    tecnico: (id) => TECNICOS.find((t) => t.id === id),
    setPerfil: (perfil) => setEstado((s) => ({ ...s, perfil })),

    registrar(dados) {
      const elevador = ELEVADORES.find((e) => e.id === dados.elevadorId)
      const agora = Date.now()
      const reincidencias = contarReincidencia(elevador.id, estado.ocorrencias, agora)
      const prio = calcularPrioridade({ ...dados, elevador, reincidencias })
      const id = Math.max(1000, ...estado.ocorrencias.map((o) => o.id)) + 1
      const nova = {
        id,
        ...dados,
        ...prio,
        status: 'ABERTA',
        tecnicoId: null,
        abertaEm: agora,
        iniciadaEm: null,
        resolvidaEm: null,
        solucao: '',
        historico: [{ em: agora, texto: `Ocorrência registrada — prioridade ${NIVEIS[prio.nivel].label} (${prio.score} pts)` }],
      }
      setEstado((s) => ({ ...s, ocorrencias: [...s.ocorrencias, nova] }))
      return nova
    },

    atribuir(id, tecnicoId) {
      atualizar(id, (o) => ({
        ...o,
        tecnicoId,
        status: o.status === 'ABERTA' ? 'ATRIBUIDA' : o.status,
        historico: [...o.historico, { em: Date.now(), texto: `Despachada para ${tecnicoNome(tecnicoId)}` }],
      }))
    },

    iniciar(id) {
      atualizar(id, (o) => ({
        ...o,
        status: 'EM_ATENDIMENTO',
        iniciadaEm: Date.now(),
        historico: [...o.historico, { em: Date.now(), texto: 'Técnico iniciou o atendimento' }],
      }))
    },

    resolver(id, solucao) {
      atualizar(id, (o) => ({
        ...o,
        status: 'RESOLVIDA',
        resolvidaEm: Date.now(),
        solucao,
        historico: [...o.historico, { em: Date.now(), texto: `Resolvida: ${solucao}` }],
      }))
    },

    restaurar() {
      setEstado((s) => ({ ...s, ocorrencias: gerarOcorrencias() }))
    },
  }

  return <DadosContext.Provider value={api}>{children}</DadosContext.Provider>
}

export const useDados = () => useContext(DadosContext)
