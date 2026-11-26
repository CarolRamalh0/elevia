import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { formatarDuracao, slaVencido, tempoDesde } from '../data/regras.js'
import { BadgeNivel, BadgeStatus, Tipo, Vazio } from '../components/UI.jsx'
import { AcoesTecnico } from '../components/Acoes.jsx'

export default function Tecnico() {
  const { tecnicos, ocorrencias, elevador } = useDados()
  const [tecId, setTecId] = useState(() => {
    try { return localStorage.getItem('elevia:tecnico') || 'T1' } catch { return 'T1' }
  })
  const escolher = (id) => {
    setTecId(id)
    try { localStorage.setItem('elevia:tecnico', id) } catch { /* ignora */ }
  }

  const minhas = ocorrencias.filter((o) => o.tecnicoId === tecId)
  const fila = minhas
    .filter((o) => o.status !== 'RESOLVIDA')
    .sort((a, b) => (b.status === 'EM_ATENDIMENTO') - (a.status === 'EM_ATENDIMENTO') || b.score - a.score)
  const hoje = new Date().setHours(0, 0, 0, 0)
  const resolvidasHoje = minhas.filter((o) => o.resolvidaEm && o.resolvidaEm >= hoje).length
  const resolvidas = minhas.filter((o) => o.resolvidaEm)
  const tmr = resolvidas.length ? resolvidas.reduce((s, o) => s + (o.resolvidaEm - o.abertaEm), 0) / resolvidas.length : null

  return (
    <div className="mx-auto" style={{ maxWidth: 760 }}>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Minha fila</h1>
          <p className="text-body-secondary mb-0">Atenda na ordem: o sistema já priorizou para você.</p>
        </div>
        <select className="form-select w-auto" value={tecId} onChange={(e) => escolher(e.target.value)} aria-label="Técnico">
          {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.regiao})</option>)}
        </select>
      </div>

      <div className="row g-2 mb-4 text-center">
        <Mini valor={fila.length} rotulo="Na fila" />
        <Mini valor={resolvidasHoje} rotulo="Resolvidas hoje" />
        <Mini valor={formatarDuracao(tmr)} rotulo="Tempo médio" />
      </div>

      {fila.length === 0 && <div className="card"><Vazio texto="Sua fila está vazia. Bom trabalho!" /></div>}
      {fila.map((o, i) => {
        const e = elevador(o.elevadorId)
        return (
          <div key={o.id} className={`card mb-3 card-tecnico borda-${o.nivel.toLowerCase()} ${o.status === 'EM_ATENDIMENTO' ? 'em-curso' : ''}`}>
            <div className="card-body">
              <div className="d-flex justify-content-between gap-2 mb-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="ordem">{i + 1}</span>
                  <div>
                    <Link to={`/ocorrencias/${o.id}`} className="fw-semibold">#{o.id}</Link> <Tipo tipo={o.tipo} />
                    <div className="small text-body-secondary">há {tempoDesde(o.abertaEm)}{slaVencido(o) && <span className="text-danger ms-2"><i className="bi bi-alarm" /> SLA vencido</span>}</div>
                  </div>
                </div>
                <div className="text-end"><BadgeNivel nivel={o.nivel} /><div className="mt-1"><BadgeStatus status={o.status} /></div></div>
              </div>
              <div className="local mb-2">
                <i className="bi bi-geo-alt-fill text-danger me-1" /><strong>{e.predio}</strong> — {e.endereco}
                <div className="small text-body-secondary">{e.id} · {e.modelo}</div>
              </div>
              <p className="mb-3">{o.descricao}</p>
              <AcoesTecnico o={o} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Mini({ valor, rotulo }) {
  return (
    <div className="col-4">
      <div className="card card-body py-2">
        <div className="fs-4 fw-bold">{valor}</div>
        <div className="small text-body-secondary">{rotulo}</div>
      </div>
    </div>
  )
}
