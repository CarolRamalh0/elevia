import { Link } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { slaVencido, tempoDesde } from '../data/regras.js'
import { BadgeNivel, Tipo, Vazio } from '../components/UI.jsx'
import { Despachar } from '../components/Acoes.jsx'

export default function Despacho() {
  const { ocorrencias, elevador, tecnicos } = useDados()
  const pendentes = ocorrencias.filter((o) => o.status === 'ABERTA').sort((a, b) => b.score - a.score || a.abertaEm - b.abertaEm)
  const carga = tecnicos.map((t) => ({
    t,
    fila: ocorrencias.filter((o) => o.tecnicoId === t.id && o.status !== 'RESOLVIDA'),
  }))

  return (
    <div className="row g-4">
      <div className="col-lg-8">
        <h1 className="h3 mb-1">Despacho</h1>
        <p className="text-body-secondary">Ocorrências aguardando técnico, da mais urgente para a menos urgente.</p>
        {pendentes.length === 0 && <div className="card"><Vazio texto="Tudo despachado! Nenhuma ocorrência aguardando técnico." /></div>}
        {pendentes.map((o, i) => {
          const e = elevador(o.elevadorId)
          return (
            <div key={o.id} className={`card card-body mb-3 card-despacho borda-${o.nivel.toLowerCase()}`}>
              <div className="d-flex justify-content-between flex-wrap gap-2 mb-2">
                <div>
                  <span className="text-body-secondary me-2">{i + 1}º</span>
                  <Link to={`/ocorrencias/${o.id}`} className="fw-semibold">#{o.id}</Link>
                  <span className="ms-2"><Tipo tipo={o.tipo} /></span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  {slaVencido(o) && <span className="badge text-bg-danger"><i className="bi bi-alarm me-1" />SLA vencido</span>}
                  <span className="small text-body-secondary">há {tempoDesde(o.abertaEm)}</span>
                  <BadgeNivel nivel={o.nivel} />
                </div>
              </div>
              <div className="small mb-3">{e.predio} · {e.id} · Região {e.regiao} — <span className="text-body-secondary">{o.descricao}</span></div>
              <Despachar o={o} />
            </div>
          )
        })}
      </div>
      <div className="col-lg-4">
        <div className="card card-body sticky-lg-top" style={{ top: 90 }}>
          <h2 className="h6 mb-3"><i className="bi bi-people me-1" />Equipe de campo</h2>
          {carga.map(({ t, fila }) => (
            <div key={t.id} className="d-flex justify-content-between align-items-center py-2 border-bottom">
              <div>
                <div className="fw-semibold">{t.nome}</div>
                <div className="small text-body-secondary">Região {t.regiao}</div>
              </div>
              <span className={`badge rounded-pill ${fila.length === 0 ? 'text-bg-success' : fila.length > 2 ? 'text-bg-danger' : 'text-bg-warning'}`}>
                {fila.length === 0 ? 'Livre' : `${fila.length} na fila`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
