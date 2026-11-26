import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './estilo.css'
import { DadosProvider, useDados } from './context/DadosContext.jsx'
import Layout from './components/Layout.jsx'
import Inicio from './pages/Inicio.jsx'
import NovaOcorrencia from './pages/NovaOcorrencia.jsx'
import Ocorrencias from './pages/Ocorrencias.jsx'
import Detalhe from './pages/Detalhe.jsx'
import Despacho from './pages/Despacho.jsx'
import Tecnico from './pages/Tecnico.jsx'
import Painel from './pages/Painel.jsx'

function Protegida({ children }) {
  const { perfil } = useDados()
  return perfil ? children : <Navigate to="/" replace />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DadosProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="nova" element={<Protegida><NovaOcorrencia /></Protegida>} />
            <Route path="ocorrencias" element={<Protegida><Ocorrencias /></Protegida>} />
            <Route path="ocorrencias/:id" element={<Protegida><Detalhe /></Protegida>} />
            <Route path="despacho" element={<Protegida><Despacho /></Protegida>} />
            <Route path="tecnico" element={<Protegida><Tecnico /></Protegida>} />
            <Route path="painel" element={<Protegida><Painel /></Protegida>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </DadosProvider>
  </StrictMode>,
)
