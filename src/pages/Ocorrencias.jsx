import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { NIVEIS, STATUS, TIPOS, slaVencido, tempoDesde } from '../data/regras.js'
import { BadgeNivel, BadgeStatus, Tipo, Vazio } from '../components/UI.jsx'

const ORDEM_NIVEL = { CRITICA: 0, ALTA: 1, MEDIA: 2, BAIXA: 3 }

export default function Ocorrencias() {
  const { ocorrencias, elevador, tecnico, perfil } = useDados()
  const [f, setF] = useState({ busca: '', status: 'ATIVAS', tipo: '', nivel: '' })
  const nav = useNavigate()

  const lista = useMemo(() => {
    const b = f.busca.toLowerCase()
    return ocorrencias
      .filter((o) => (f.status === 'ATIVAS' ? o.status !== 'RESOLVIDA' : !f.status || o.status === f.status))
      .filter((o) => !f.tipo || o.tipo === f.tipo)
      .filter((o) => !f.nivel || o.nivel === f.nivel)
      .filter((o) => {
        if (!b) return true
        const e = elevador(o.elevadorId)
        return `${o.id} ${o.descricao} ${e.predio} ${e.id} ${e.cliente}`.toLowerCase().includes(b)
      })
      .sort((a, b2) =>
        a.status === 'RESOLVIDA' && b2.status === 'RESOLVIDA'
          ? b2.abertaEm - a.abertaEm
          : ORDEM_NIVEL[a.nivel] - ORDEM_NIVEL[b2.nivel] || b2.score - a.score || a.abertaEm - b2.abertaEm,
      )
  }, [ocorrencias, f, elevador])

  const set = (c) => (e) => setF((x) => ({ ...x, [c]: e.target.value }))

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h1 className="h3 mb-1">Ocorrências</h1>
          <p className="text-body-secondary mb-0">Ordenadas por prioridade: o mais urgente sempre no topo.</p>
        </div>
        {perfil === 'ATENDENTE' && <Link to="/nova" className="btn btn-primary"><i className="bi bi-plus-lg me-1" />Nova ocorrência</Link>}
      </div>

      <div className="card card-body mb-3 filtros">
        <div className="row g-2">
          <div className="col-12 col-md-4">
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-search" /></span>
              <input className="form-control" placeholder="Buscar nº, prédio, cliente…" value={f.busca} onChange={set('busca')} aria-label="Buscar" />
            </div>
          </div>
          <div className="col-4 col-md-3">
            <select className="form-select" value={f.status} onChange={set('status')} aria-label="Status">
              <option value="ATIVAS">Em andamento</option>
              <option value="">Todos os status</option>
              {Object.entries(STATUS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
          <div className="col-4 col-md-3">
            <select className="form-select" value={f.tipo} onChange={set('tipo')} aria-label="Tipo">
              <option value="">Todos os tipos</option>
              {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
            </select>
          </div>
          <div className="col-4 col-md-2">
            <select className="form-select" value={f.nivel} onChange={set('nivel')} aria-label="Prioridade">
              <option value="">Prioridade</option>
              {Object.entries(NIVEIS).map(([k, n]) => <option key={k} value={k}>{n.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        {lista.length === 0 ? (
          <Vazio texto="Nenhuma ocorrência com esses filtros." icone="bi-funnel" />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 tabela-ocorrencias">
              <thead>
                <tr>
                  <th>Nº</th><th>Prioridade</th><th>Tipo</th><th>Local</th><th>Status</th><th>Técnico</th><th className="text-end">Aberta há</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((o) => {
                  const e = elevador(o.elevadorId)
                  const atrasada = o.status !== 'RESOLVIDA' && slaVencido(o)
                  return (
                    <tr key={o.id} onClick={() => nav(`/ocorrencias/${o.id}`)} className={`linha-${o.nivel.toLowerCase()}`} role="button">
                      <td className="fw-semibold">#{o.id}</td>
                      <td><BadgeNivel nivel={o.nivel} /> <span className="small text-body-secondary ms-1">{o.score}</span></td>
                      <td><Tipo tipo={o.tipo} /></td>
                      <td><div>{e.predio}</div><div className="small text-body-secondary">{e.id} · {e.regiao}</div></td>
                      <td><BadgeStatus status={o.status} /></td>
                      <td className="small">{o.tecnicoId ? tecnico(o.tecnicoId).nome : <span className="text-warning-emphasis">Aguardando</span>}</td>
                      <td className="text-end small text-nowrap">
                        {tempoDesde(o.abertaEm)}
                        {atrasada && <div className="text-danger"><i className="bi bi-alarm me-1" />SLA vencido</div>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="small text-body-secondary mt-2">{lista.length} ocorrência(s)</p>
    </>
  )
}
