import { useNavigate } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { PERFIS } from '../components/Layout.jsx'

export default function Inicio() {
  const { setPerfil, ocorrencias } = useDados()
  const nav = useNavigate()
  const abertas = ocorrencias.filter((o) => o.status !== 'RESOLVIDA').length

  const entrar = (chave) => {
    setPerfil(chave)
    nav(PERFIS[chave].inicio)
  }

  return (
    <div className="inicio">
      <section className="hero text-center mx-auto">
        <span className="logo-marca logo-grande mb-3" aria-hidden="true"><i className="bi bi-arrow-down-up" /></span>
        <h1 className="display-6 fw-bold">Gestão inteligente de ocorrências em elevadores</h1>
        <p className="lead text-body-secondary">
          Registre, priorize automaticamente, despache para o técnico certo e acompanhe tudo em tempo real.
        </p>
        <p className="small text-body-secondary mb-0">
          <i className="bi bi-circle-fill text-success me-1" style={{ fontSize: 8 }} />
          {abertas} ocorrências em andamento agora
        </p>
      </section>

      <h2 className="h6 text-uppercase text-body-secondary text-center mt-5 mb-3 letra-espacada">Escolha seu perfil para entrar</h2>
      <div className="row g-3 justify-content-center">
        {Object.entries(PERFIS).map(([chave, p]) => (
          <div className="col-12 col-md-4" key={chave}>
            <button className="card perfil-card h-100 w-100 text-start" onClick={() => entrar(chave)}>
              <div className="card-body">
                <i className={`bi ${p.icone} perfil-icone`} aria-hidden="true" />
                <h3 className="h5 mt-3">{p.label}</h3>
                <p className="text-body-secondary small mb-3">{p.descricao}</p>
                <span className="link-entrar">Entrar <i className="bi bi-arrow-right" /></span>
              </div>
            </button>
          </div>
        ))}
      </div>

      <div className="row g-3 mt-5 text-center fluxo">
        {[
          ['bi-telephone-inbound', 'Registro', 'Chamado entra pela central'],
          ['bi-cpu', 'Priorização', 'Score automático de 0 a 100'],
          ['bi-send', 'Despacho', 'Técnico sugerido por região e fila'],
          ['bi-bar-chart', 'Análise', 'Indicadores para a liderança'],
        ].map(([ic, t, d], i) => (
          <div className="col-6 col-md-3" key={t}>
            <div className="fluxo-passo"><span className="fluxo-num">{i + 1}</span><i className={`bi ${ic}`} /></div>
            <div className="fw-semibold mt-2">{t}</div>
            <div className="small text-body-secondary">{d}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
