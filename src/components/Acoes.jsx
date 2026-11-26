import { useState } from 'react'
import { useDados } from '../context/DadosContext.jsx'
import { sugerirTecnico } from '../data/regras.js'

/** Seleção de técnico com sugestão automática. */
export function Despachar({ o, compacto = false }) {
  const { tecnicos, ocorrencias, elevador, atribuir, notificar } = useDados()
  const ranking = sugerirTecnico(o, elevador(o.elevadorId), tecnicos, ocorrencias)
  const [escolhido, setEscolhido] = useState(o.tecnicoId ?? ranking[0]?.tecnico.id)
  const melhor = ranking[0]

  const confirmar = () => {
    atribuir(o.id, escolhido)
    notificar(`#${o.id} despachada para ${tecnicos.find((t) => t.id === escolhido).nome}`)
  }

  return (
    <div>
      {!compacto && melhor && (
        <div className="sugestao small mb-2">
          <i className="bi bi-stars me-1" />Sugestão: <strong>{melhor.tecnico.nome}</strong> — {melhor.razoes.join(', ')}
        </div>
      )}
      <div className="input-group">
        <select className="form-select" value={escolhido} onChange={(e) => setEscolhido(e.target.value)} aria-label="Técnico">
          {ranking.map((r, i) => (
            <option key={r.tecnico.id} value={r.tecnico.id}>
              {i === 0 ? '★ ' : ''}{r.tecnico.nome} · {r.tecnico.regiao} · {r.fila === 0 ? 'livre' : `${r.fila} na fila`}
            </option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={confirmar} disabled={o.tecnicoId === escolhido}>
          <i className="bi bi-send me-1" />{o.tecnicoId ? 'Reatribuir' : 'Despachar'}
        </button>
      </div>
    </div>
  )
}

/** Ações do técnico: iniciar e resolver. */
export function AcoesTecnico({ o }) {
  const { iniciar, resolver, notificar } = useDados()
  const [solucao, setSolucao] = useState('')
  const [erro, setErro] = useState(false)

  if (o.status === 'ATRIBUIDA') {
    return (
      <button className="btn btn-primary w-100" onClick={() => { iniciar(o.id); notificar(`Atendimento da #${o.id} iniciado`, 'primary') }}>
        <i className="bi bi-play-circle me-1" />Iniciar atendimento
      </button>
    )
  }
  if (o.status === 'EM_ATENDIMENTO') {
    return (
      <div>
        <label className="form-label small fw-semibold" htmlFor={`sol-${o.id}`}>O que foi feito?</label>
        <textarea id={`sol-${o.id}`} rows="2" className={`form-control mb-2 ${erro ? 'is-invalid' : ''}`} value={solucao}
          placeholder="Ex.: Sensor de porta substituído e testado" onChange={(e) => { setSolucao(e.target.value); setErro(false) }} />
        <button className="btn btn-success w-100" onClick={() => {
          if (solucao.trim().length < 5) return setErro(true)
          resolver(o.id, solucao.trim())
          notificar(`#${o.id} resolvida`)
        }}>
          <i className="bi bi-check2-all me-1" />Encerrar como resolvida
        </button>
      </div>
    )
  }
  return null
}
