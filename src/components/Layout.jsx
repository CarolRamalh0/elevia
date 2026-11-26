import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'

export const PERFIS = {
  ATENDENTE: {
    label: 'Central de Atendimento',
    icone: 'bi-headset',
    descricao: 'Registra as ocorrências que chegam dos clientes e acompanha o andamento.',
    inicio: '/nova',
    menu: [
      { to: '/nova', label: 'Nova ocorrência', icone: 'bi-plus-circle' },
      { to: '/ocorrencias', label: 'Ocorrências', icone: 'bi-list-ul' },
    ],
  },
  TECNICO: {
    label: 'Técnico de Campo',
    icone: 'bi-tools',
    descricao: 'Vê sua fila priorizada, inicia e encerra atendimentos.',
    inicio: '/tecnico',
    menu: [{ to: '/tecnico', label: 'Minha fila', icone: 'bi-clipboard-check' }],
  },
  GESTOR: {
    label: 'Gestão / Liderança',
    icone: 'bi-graph-up-arrow',
    descricao: 'Acompanha indicadores, despacha ocorrências e identifica elevadores críticos.',
    inicio: '/painel',
    menu: [
      { to: '/painel', label: 'Painel', icone: 'bi-speedometer2' },
      { to: '/despacho', label: 'Despacho', icone: 'bi-send' },
      { to: '/ocorrencias', label: 'Ocorrências', icone: 'bi-list-ul' },
    ],
  },
}

export default function Layout() {
  const { perfil, setPerfil, aviso, ocorrencias } = useDados()
  const nav = useNavigate()
  const p = PERFIS[perfil]
  const criticasAbertas = ocorrencias.filter((o) => o.nivel === 'CRITICA' && o.status !== 'RESOLVIDA').length

  return (
    <>
      <nav className="navbar navbar-expand-md navbar-dark el-navbar sticky-top">
        <div className="container-xl">
          <NavLink className="navbar-brand d-flex align-items-center gap-2" to={p?.inicio ?? '/'}>
            <span className="logo-marca" aria-hidden="true"><i className="bi bi-arrow-down-up" /></span>
            <span><strong>Elevia</strong> <span className="opacity-75 fw-light d-none d-sm-inline">Ocorrências</span></span>
          </NavLink>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Abrir menu"
            onClick={() => document.getElementById('menu').classList.toggle('show')}>
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="menu">
            <ul className="navbar-nav me-auto">
              {p?.menu.map((m) => (
                <li className="nav-item" key={m.to}>
                  <NavLink className="nav-link" to={m.to} onClick={() => document.getElementById('menu').classList.remove('show')}>
                    <i className={`bi ${m.icone} me-1`} aria-hidden="true" />{m.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {criticasAbertas > 0 && (
              <span className="badge text-bg-danger me-3 pulso" title="Ocorrências críticas em aberto">
                <i className="bi bi-exclamation-octagon me-1" />{criticasAbertas} crítica{criticasAbertas > 1 ? 's' : ''}
              </span>
            )}
            {p && (
              <button className="btn btn-sm btn-outline-light" onClick={() => { setPerfil(null); nav('/') }}>
                <i className={`bi ${p.icone} me-1`} />{p.label} · trocar
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="container-xl py-4">
        <Outlet />
      </main>

      <footer className="text-center small text-body-secondary py-4 border-top bg-white">
        Elevia · Challenge FIAP 2026 × OTIS · Time Elevia — Ana Carolina R. de Matos, Guilherme C. Romano e Marco de P. Ferreira Jr.
      </footer>

      {aviso && (
        <div className="toast-container position-fixed bottom-0 end-0 p-3">
          <div key={aviso.id} className={`toast show align-items-center text-bg-${aviso.cor} border-0`} role="status">
            <div className="d-flex">
              <div className="toast-body"><i className="bi bi-check-circle me-2" />{aviso.texto}</div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
