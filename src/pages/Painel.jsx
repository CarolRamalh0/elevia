import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../context/DadosContext.jsx'
import { NIVEIS, TIPOS, formatarDuracao, slaVencido } from '../data/regras.js'
import { Barras, BadgeNivel, Kpi, Tipo } from '../components/UI.jsx'

const DIA = 86400000

export default function Painel() {
  const { ocorrencias, elevadores, tecnicos, elevador, restaurar, notificar } = useDados()

  const m = useMemo(() => {
    const agora = Date.now()
    const ativas = ocorrencias.filter((o) => o.status !== 'RESOLVIDA')
    const resolvidas = ocorrencias.filter((o) => o.status === 'RESOLVIDA')
    const tmr = resolvidas.length ? resolvidas.reduce((s, o) => s + (o.resolvidaEm - o.abertaEm), 0) / resolvidas.length : null
    const noSla = resolvidas.filter((o) => !slaVencido(o)).length
    const pctSla = resolvidas.length ? Math.round((noSla / resolvidas.length) * 100) : 0

    const porTipo = Object.entries(TIPOS)
      .map(([k, t]) => ({ rotulo: t.label, valor: ocorrencias.filter((o) => o.tipo === k).length }))
      .sort((a, b) => b.valor - a.valor)

    const porNivel = Object.entries(NIVEIS).map(([k, n]) => ({
      rotulo: n.label, valor: ativas.filter((o) => o.nivel === k).length, cor: `var(--bs-${n.cor})`,
    }))

    const regioes = [...new Set(elevadores.map((e) => e.regiao))]
    const porRegiao = regioes
      .map((r) => ({ rotulo: r, valor: ocorrencias.filter((o) => elevador(o.elevadorId).regiao === r).length }))
      .sort((a, b) => b.valor - a.valor)

    const dias = Array.from({ length: 14 }, (_, i) => {
      const ini = new Date(agora - (13 - i) * DIA).setHours(0, 0, 0, 0)
      return { ini, n: ocorrencias.filter((o) => o.abertaEm >= ini && o.abertaEm < ini + DIA).length }
    })

    const rankingElev = elevadores
      .map((e) => {
        const lista = ocorrencias.filter((o) => o.elevadorId === e.id && o.abertaEm >= agora - 30 * DIA)
        return { e, total: lista.length, criticas: lista.filter((o) => o.nivel === 'CRITICA').length, tipos: lista.map((o) => o.tipo) }
      })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total)

    const carga = tecnicos.map((t) => ({
      rotulo: t.nome.split(' ')[0],
      valor: ativas.filter((o) => o.tecnicoId === t.id).length,
    }))

    // "análise inteligente": insights gerados a partir dos dados
    const insights = []
    rankingElev.filter((r) => r.total >= 4).slice(0, 2).forEach((r) => {
      const freq = Object.entries(r.tipos.reduce((acc, t) => ({ ...acc, [t]: (acc[t] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0]
      insights.push({
        cor: 'danger', icone: 'bi-arrow-repeat',
        texto: `${r.e.id} (${r.e.predio}) teve ${r.total} ocorrências em 30 dias, a maioria de "${TIPOS[freq[0]].label}". Recomenda-se manutenção preventiva.`,
        link: r.e.id,
      })
    })
    const semTecnico = ativas.filter((o) => !o.tecnicoId)
    if (semTecnico.length) insights.push({ cor: 'warning', icone: 'bi-hourglass-split', texto: `${semTecnico.length} ocorrência(s) aguardando despacho.`, acao: '/despacho' })
    const atrasadas = ativas.filter((o) => slaVencido(o))
    if (atrasadas.length) insights.push({ cor: 'danger', icone: 'bi-alarm', texto: `${atrasadas.length} ocorrência(s) em andamento já passaram do prazo de SLA.`, acao: '/ocorrencias' })
    const sobrecarga = carga.filter((c) => c.valor >= 3)
    if (sobrecarga.length) insights.push({ cor: 'info', icone: 'bi-people', texto: `Técnico(s) com fila alta: ${sobrecarga.map((c) => c.rotulo).join(', ')}. Considere redistribuir.` })
    if (pctSla >= 80) insights.push({ cor: 'success', icone: 'bi-hand-thumbs-up', texto: `${pctSla}% das ocorrências resolvidas dentro do SLA.` })

    return { ativas, resolvidas, tmr, pctSla, porTipo, porNivel, porRegiao, dias, rankingElev, carga, insights,
      criticas: ativas.filter((o) => o.nivel === 'CRITICA') }
  }, [ocorrencias, elevadores, tecnicos, elevador])

  const exportar = () => {
    const blob = new Blob([JSON.stringify({ elevadores, tecnicos, ocorrencias }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'ocorrencias.json'
    a.click()
    notificar('Base exportada (ocorrencias.json)')
  }

  const maxDia = Math.max(1, ...m.dias.map((d) => d.n))

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
        <div>
          <h1 className="h3 mb-1">Painel de gestão</h1>
          <p className="text-body-secondary mb-0">Visão consolidada para tomada de decisão — atualizada em tempo real.</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm" onClick={exportar}><i className="bi bi-download me-1" />Exportar base</button>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => { restaurar(); notificar('Dados de exemplo restaurados', 'secondary') }}>
            <i className="bi bi-arrow-counterclockwise me-1" />Restaurar exemplo
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><Kpi titulo="Em andamento" valor={m.ativas.length} icone="bi-activity" detalhe={`${m.ativas.filter((o) => !o.tecnicoId).length} sem técnico`} /></div>
        <div className="col-6 col-lg-3"><Kpi titulo="Críticas abertas" valor={m.criticas.length} icone="bi-exclamation-octagon" destaque={m.criticas.length > 0} detalhe="passageiros presos e risco alto" /></div>
        <div className="col-6 col-lg-3"><Kpi titulo="Tempo médio de resolução" valor={formatarDuracao(m.tmr)} icone="bi-stopwatch" detalhe={`${m.resolvidas.length} resolvidas`} /></div>
        <div className="col-6 col-lg-3"><Kpi titulo="Dentro do SLA" valor={`${m.pctSla}%`} icone="bi-bullseye" detalhe="das ocorrências resolvidas" /></div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card card-body h-100">
            <h2 className="h6 mb-3"><i className="bi bi-lightbulb me-1" />Análise automática</h2>
            {m.insights.map((i, k) => (
              <div key={k} className={`insight insight-${i.cor} mb-2`}>
                <i className={`bi ${i.icone} me-2`} />
                <span className="flex-grow-1">{i.texto}</span>
                {i.acao && <Link to={i.acao} className="small ms-2 text-nowrap">Ver <i className="bi bi-arrow-right" /></Link>}
              </div>
            ))}
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card card-body h-100">
            <h2 className="h6 mb-3">Em andamento por prioridade</h2>
            <Barras itens={m.porNivel} />
          </div>
        </div>
      </div>

      <div className="card card-body mb-4">
        <h2 className="h6 mb-3">Ocorrências por dia (últimos 14 dias)</h2>
        <div className="colunas" role="img" aria-label="Gráfico de ocorrências por dia">
          {m.dias.map((d) => (
            <div className="coluna" key={d.ini} title={`${new Date(d.ini).toLocaleDateString('pt-BR')}: ${d.n}`}>
              <span className="coluna-valor">{d.n || ''}</span>
              <div className="coluna-barra" style={{ height: `${(d.n / maxDia) * 100}%` }} />
              <span className="coluna-rotulo">{new Date(d.ini).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6 col-lg-4"><div className="card card-body h-100"><h2 className="h6 mb-3">Por tipo</h2><Barras itens={m.porTipo} /></div></div>
        <div className="col-md-6 col-lg-4"><div className="card card-body h-100"><h2 className="h6 mb-3">Por região</h2><Barras itens={m.porRegiao} cor="var(--el-secundaria)" /></div></div>
        <div className="col-md-12 col-lg-4"><div className="card card-body h-100"><h2 className="h6 mb-3">Fila atual por técnico</h2><Barras itens={m.carga} cor="#6f42c1" /></div></div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-body pb-0"><h2 className="h6">Elevadores com mais ocorrências (30 dias)</h2></div>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead><tr><th>Equipamento</th><th>Local</th><th className="text-center">Total</th><th className="text-center">Críticas</th><th>Situação</th></tr></thead>
                <tbody>
                  {m.rankingElev.slice(0, 6).map((r) => (
                    <tr key={r.e.id}>
                      <td className="fw-semibold">{r.e.id}</td>
                      <td>{r.e.predio}<div className="small text-body-secondary">{r.e.modelo}</div></td>
                      <td className="text-center">{r.total}</td>
                      <td className="text-center">{r.criticas}</td>
                      <td>{r.total >= 4 ? <span className="badge text-bg-danger">Reincidente</span> : r.total >= 2 ? <span className="badge text-bg-warning">Atenção</span> : <span className="badge text-bg-success">Normal</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card card-body h-100">
            <h2 className="h6 mb-3"><i className="bi bi-exclamation-octagon text-danger me-1" />Críticas em aberto</h2>
            {m.criticas.length === 0 && <p className="text-body-secondary small mb-0">Nenhuma ocorrência crítica em aberto.</p>}
            {m.criticas.map((o) => (
              <Link key={o.id} to={`/ocorrencias/${o.id}`} className="critica-item">
                <div><strong>#{o.id}</strong> <Tipo tipo={o.tipo} /></div>
                <div className="small text-body-secondary">{elevador(o.elevadorId).predio}</div>
                <BadgeNivel nivel={o.nivel} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
