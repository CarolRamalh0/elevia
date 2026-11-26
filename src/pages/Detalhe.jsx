import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { NIVEIS, TIPOS_PREDIO, contarReincidencia, formatarData, formatarDuracao, slaVencido } from '../data/regras.js'
import { BadgeNivel, BadgeStatus, Tipo } from '../components/UI.jsx'
import { AcoesTecnico, Despachar } from '../components/Acoes.jsx'

export default function Detalhe() {
  const { id } = useParams()
  const { ocorrencias, elevador, tecnico } = useDados()
  const nav = useNavigate()
  const o = ocorrencias.find((x) => x.id === Number(id))

  if (!o) {
    return (
      <div className="text-center py-5">
        <p>Ocorrência não encontrada.</p>
        <Link to="/ocorrencias" className="btn btn-primary">Voltar à lista</Link>
      </div>
    )
  }

  const e = elevador(o.elevadorId)
  const t = o.tecnicoId ? tecnico(o.tecnicoId) : null
  const reinc = contarReincidencia(e.id, ocorrencias, o.abertaEm, o.id)
  const historicoElev = ocorrencias.filter((x) => x.elevadorId === e.id && x.id !== o.id).sort((a, b) => b.abertaEm - a.abertaEm).slice(0, 5)
  const atrasada = slaVencido(o)

  return (
    <>
      <button className="btn btn-link px-0 mb-2" onClick={() => nav(-1)}><i className="bi bi-arrow-left me-1" />Voltar</button>
      <div className={`card card-body mb-4 cabecalho-detalhe borda-${o.nivel.toLowerCase()}`}>
        <div className="d-flex flex-wrap justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h1 className="h3 mb-0">Ocorrência #{o.id}</h1>
              <BadgeStatus status={o.status} />
            </div>
            <div className="fs-5"><Tipo tipo={o.tipo} /></div>
            <p className="mb-0 mt-2">{o.descricao}</p>
          </div>
          <div className="text-md-end">
            <div className={`score-circulo score-${o.nivel.toLowerCase()} ms-md-auto`}>{o.score}</div>
            <div className="mt-2"><BadgeNivel nivel={o.nivel} /></div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="row g-3 mb-4">
            <Info rotulo="Equipamento" valor={`${e.id} · ${e.modelo}`} />
            <Info rotulo="Local" valor={`${e.predio}`} sub={`${e.endereco} · ${TIPOS_PREDIO[e.tipoPredio].label} · Região ${e.regiao}`} />
            <Info rotulo="Cliente" valor={e.cliente} sub={o.solicitante ? `Aberto por: ${o.solicitante}` : null} />
            <Info rotulo="Aberta em" valor={formatarData(o.abertaEm)} sub={`SLA: ${formatarDuracao(NIVEIS[o.nivel].slaMin * 60000)}`} />
            <Info rotulo="Técnico" valor={t?.nome ?? 'Aguardando despacho'} sub={t ? `Região ${t.regiao}` : null} />
            <Info rotulo="Tempo total" valor={formatarDuracao((o.resolvidaEm ?? Date.now()) - o.abertaEm)}
              sub={atrasada ? 'Fora do SLA' : 'Dentro do SLA'} alerta={atrasada} />
          </div>

          <div className="card card-body mb-4">
            <h2 className="h6 text-uppercase text-body-secondary letra-espacada"><i className="bi bi-cpu me-1" />Por que essa prioridade</h2>
            <ul className="mb-0 small">{o.motivos.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>

          <div className="card card-body">
            <h2 className="h6 text-uppercase text-body-secondary letra-espacada"><i className="bi bi-clock-history me-1" />Linha do tempo</h2>
            <ul className="timeline">
              {o.historico.map((h, i) => (
                <li key={i}><span className="small text-body-secondary">{formatarData(h.em)}</span><div>{h.texto}</div></li>
              ))}
            </ul>
            {o.solucao && <div className="alert alert-success mb-0 small"><strong>Solução:</strong> {o.solucao}</div>}
          </div>
        </div>

        <div className="col-lg-4">
          {o.status !== 'RESOLVIDA' && (
            <div className="card card-body mb-4">
              <h2 className="h6 mb-3">Ações</h2>
              {o.status !== 'EM_ATENDIMENTO' && (
                <>
                  <div className="small fw-semibold mb-1">Despacho</div>
                  <Despachar o={o} />
                </>
              )}
              {o.tecnicoId && <div className="mt-3"><AcoesTecnico o={o} /></div>}
            </div>
          )}
          <div className="card card-body">
            <h2 className="h6 mb-1">Histórico do elevador {e.id}</h2>
            <p className={`small ${reinc >= 2 ? 'text-danger' : 'text-body-secondary'}`}>
              {reinc} outra(s) ocorrência(s) nos 30 dias anteriores{reinc >= 2 ? ' — reincidente' : ''}
            </p>
            <ul className="list-unstyled small mb-0">
              {historicoElev.map((h) => (
                <li key={h.id} className="mb-2">
                  <Link to={`/ocorrencias/${h.id}`}>#{h.id}</Link> <Tipo tipo={h.tipo} />
                  <div className="text-body-secondary">{formatarData(h.abertaEm)}</div>
                </li>
              ))}
              {historicoElev.length === 0 && <li className="text-body-secondary">Sem outras ocorrências.</li>}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}

function Info({ rotulo, valor, sub, alerta }) {
  return (
    <div className="col-sm-6 col-md-4">
      <div className="info-bloco">
        <div className="info-rotulo">{rotulo}</div>
        <div className="fw-semibold">{valor}</div>
        {sub && <div className={`small ${alerta ? 'text-danger' : 'text-body-secondary'}`}>{sub}</div>}
      </div>
    </div>
  )
}
