import { NIVEIS, STATUS, TIPOS } from '../data/regras.js'

export function BadgeNivel({ nivel }) {
  const n = NIVEIS[nivel]
  return <span className={`badge rounded-pill text-bg-${n.cor} badge-nivel`}>{n.label}</span>
}

export function BadgeStatus({ status }) {
  const s = STATUS[status]
  return <span className={`badge rounded-pill status-${status.toLowerCase()}`}>{s.label}</span>
}

export function Tipo({ tipo }) {
  const t = TIPOS[tipo]
  return (
    <span className="text-nowrap">
      <i className={`bi ${t.icone} me-1`} aria-hidden="true" />
      {t.label}
    </span>
  )
}

export function Kpi({ titulo, valor, detalhe, icone, destaque }) {
  return (
    <div className={`card kpi h-100 ${destaque ? 'kpi-destaque' : ''}`}>
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start">
          <span className="kpi-titulo">{titulo}</span>
          <i className={`bi ${icone} kpi-icone`} aria-hidden="true" />
        </div>
        <div className="kpi-valor">{valor}</div>
        {detalhe && <div className="kpi-detalhe">{detalhe}</div>}
      </div>
    </div>
  )
}

/** Gráfico de barras horizontais simples, feito só com HTML/CSS. */
export function Barras({ itens, cor = 'var(--el-primaria)' }) {
  const max = Math.max(1, ...itens.map((i) => i.valor))
  return (
    <div className="barras">
      {itens.map((i) => (
        <div className="barra-linha" key={i.rotulo}>
          <span className="barra-rotulo" title={i.rotulo}>{i.rotulo}</span>
          <div className="barra-trilho">
            <div className="barra" style={{ width: `${(i.valor / max) * 100}%`, background: i.cor ?? cor }} />
          </div>
          <span className="barra-valor">{i.valor}</span>
        </div>
      ))}
    </div>
  )
}

export function Vazio({ texto, icone = 'bi-check2-circle' }) {
  return (
    <div className="text-center text-body-secondary py-5">
      <i className={`bi ${icone} fs-1 d-block mb-2`} aria-hidden="true" />
      {texto}
    </div>
  )
}
