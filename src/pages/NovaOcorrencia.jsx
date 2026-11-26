import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { NIVEIS, TIPOS, calcularPrioridade, contarReincidencia, formatarDuracao } from '../data/regras.js'
import { BadgeNivel } from '../components/UI.jsx'

const VAZIO = { elevadorId: '', tipo: '', descricao: '', solicitante: '', elevadorParado: false }

export default function NovaOcorrencia() {
  const { elevadores, ocorrencias, registrar, notificar, elevador } = useDados()
  const [form, setForm] = useState(VAZIO)
  const [validado, setValidado] = useState(false)
  const nav = useNavigate()

  const el = elevador(form.elevadorId)
  const reincidencias = el ? contarReincidencia(el.id, ocorrencias) : 0
  const previa = useMemo(
    () => (form.tipo ? calcularPrioridade({ ...form, elevador: el, reincidencias }) : null),
    [form, el, reincidencias],
  )

  const set = (campo) => (e) =>
    setForm((f) => ({ ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const escolherTipo = (tipo) =>
    setForm((f) => ({ ...f, tipo, elevadorParado: tipo === 'PASSAGEIRO_PRESO' || tipo === 'ENERGIA' ? true : f.elevadorParado }))

  const enviar = (e) => {
    e.preventDefault()
    setValidado(true)
    if (!form.elevadorId || !form.tipo || form.descricao.trim().length < 5) return
    const nova = registrar(form)
    notificar(`Ocorrência #${nova.id} registrada com prioridade ${NIVEIS[nova.nivel].label}`)
    nav(`/ocorrencias/${nova.id}`)
  }

  return (
    <div className="row g-4">
      <div className="col-lg-7">
        <h1 className="h3 mb-1">Nova ocorrência</h1>
        <p className="text-body-secondary">Preencha os dados do chamado. A prioridade é calculada automaticamente.</p>

        <form className="card card-body" onSubmit={enviar} noValidate>
          <label className="form-label fw-semibold" htmlFor="elevador">1. Qual elevador?</label>
          <select id="elevador" className={`form-select ${validado && !form.elevadorId ? 'is-invalid' : ''}`} value={form.elevadorId} onChange={set('elevadorId')}>
            <option value="">Selecione o equipamento…</option>
            {elevadores.map((e) => (
              <option key={e.id} value={e.id}>{e.id} — {e.predio} ({e.modelo})</option>
            ))}
          </select>
          <div className="invalid-feedback">Escolha o elevador.</div>
          {el && (
            <div className="small text-body-secondary mt-2">
              <i className="bi bi-geo-alt me-1" />{el.endereco} · Região {el.regiao} · Cliente: {el.cliente}
              {reincidencias >= 2 && (
                <span className="text-danger ms-2"><i className="bi bi-arrow-repeat me-1" />{reincidencias} ocorrências nos últimos 30 dias</span>
              )}
            </div>
          )}

          <span className="form-label fw-semibold mt-4 d-block">2. O que aconteceu?</span>
          <div className="row g-2">
            {Object.entries(TIPOS).map(([chave, t]) => (
              <div className="col-6 col-md-4" key={chave}>
                <button type="button" onClick={() => escolherTipo(chave)}
                  className={`btn tipo-opcao w-100 ${form.tipo === chave ? 'ativa' : ''} ${chave === 'PASSAGEIRO_PRESO' ? 'tipo-emergencia' : ''}`}
                  aria-pressed={form.tipo === chave}>
                  <i className={`bi ${t.icone} d-block fs-4 mb-1`} />{t.label}
                </button>
              </div>
            ))}
          </div>
          {validado && !form.tipo && <div className="text-danger small mt-1">Escolha o tipo da ocorrência.</div>}

          <div className="form-check form-switch mt-3">
            <input className="form-check-input" type="checkbox" id="parado" checked={form.elevadorParado} onChange={set('elevadorParado')} />
            <label className="form-check-label" htmlFor="parado">O elevador está parado / fora de operação</label>
          </div>

          <label className="form-label fw-semibold mt-4" htmlFor="descricao">3. Descreva o problema</label>
          <textarea id="descricao" rows="3" className={`form-control ${validado && form.descricao.trim().length < 5 ? 'is-invalid' : ''}`}
            placeholder="Ex.: Cabine parada entre o 3º e 4º andar com 2 pessoas" value={form.descricao} onChange={set('descricao')} />
          <div className="invalid-feedback">Descreva com pelo menos 5 caracteres.</div>

          <label className="form-label fw-semibold mt-3" htmlFor="solicitante">Quem abriu o chamado?</label>
          <input id="solicitante" className="form-control" placeholder="Ex.: Síndico, portaria, app do cliente" value={form.solicitante} onChange={set('solicitante')} />

          <div className="d-flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary btn-lg flex-grow-1"><i className="bi bi-check2-circle me-2" />Registrar ocorrência</button>
            <button type="button" className="btn btn-outline-secondary btn-lg" onClick={() => { setForm(VAZIO); setValidado(false) }}>Limpar</button>
          </div>
        </form>
      </div>

      <div className="col-lg-5">
        <div className="card card-body previa sticky-lg-top" style={{ top: 90 }}>
          <h2 className="h6 text-uppercase text-body-secondary letra-espacada"><i className="bi bi-cpu me-1" />Análise automática</h2>
          {!previa ? (
            <p className="text-body-secondary mb-0">Escolha o elevador e o tipo para ver a prioridade calculada.</p>
          ) : (
            <>
              <div className="d-flex align-items-center gap-3 my-2">
                <div className={`score-circulo score-${previa.nivel.toLowerCase()}`}>{previa.score}</div>
                <div>
                  <BadgeNivel nivel={previa.nivel} />
                  <div className="small text-body-secondary mt-1">Prazo de atendimento (SLA): {formatarDuracao(NIVEIS[previa.nivel].slaMin * 60000)}</div>
                </div>
              </div>
              <div className="progress mb-3" role="progressbar" aria-valuenow={previa.score} aria-valuemin="0" aria-valuemax="100" style={{ height: 8 }}>
                <div className={`progress-bar bg-${NIVEIS[previa.nivel].cor}`} style={{ width: `${previa.score}%` }} />
              </div>
              <div className="small fw-semibold mb-1">Por que essa prioridade?</div>
              <ul className="small mb-0 ps-3">
                {previa.motivos.map((m) => <li key={m}>{m}</li>)}
              </ul>
              {previa.nivel === 'CRITICA' && (
                <div className="alert alert-danger small mt-3 mb-0"><i className="bi bi-exclamation-octagon me-1" />Ocorrência crítica: vai para o topo da fila de despacho.</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
