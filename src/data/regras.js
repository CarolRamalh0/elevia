// Regras de negócio: tipos de ocorrência, priorização automática e sugestão de técnico.

export const TIPOS = {
  PASSAGEIRO_PRESO: { label: 'Passageiro preso', icone: 'bi-person-exclamation', peso: 60 },
  FALHA_TECNICA: { label: 'Falha técnica', icone: 'bi-gear-wide-connected', peso: 30 },
  ENERGIA: { label: 'Interrupção de energia', icone: 'bi-lightning-charge', peso: 25 },
  RUIDO: { label: 'Ruído / vibração anormal', icone: 'bi-soundwave', peso: 12 },
  PORTA: { label: 'Problema na porta', icone: 'bi-door-open', peso: 20 },
  SOLICITACAO: { label: 'Solicitação do cliente', icone: 'bi-chat-dots', peso: 5 },
}

export const STATUS = {
  ABERTA: { label: 'Aberta', cor: 'secondary' },
  ATRIBUIDA: { label: 'Atribuída', cor: 'info' },
  EM_ATENDIMENTO: { label: 'Em atendimento', cor: 'primary' },
  RESOLVIDA: { label: 'Resolvida', cor: 'success' },
}

export const NIVEIS = {
  CRITICA: { label: 'Crítica', cor: 'danger', slaMin: 30 },
  ALTA: { label: 'Alta', cor: 'warning', slaMin: 120 },
  MEDIA: { label: 'Média', cor: 'primary', slaMin: 480 },
  BAIXA: { label: 'Baixa', cor: 'secondary', slaMin: 1440 },
}

export const TIPOS_PREDIO = {
  HOSPITAL: { label: 'Hospital', peso: 15 },
  RESIDENCIAL: { label: 'Residencial', peso: 5 },
  COMERCIAL: { label: 'Comercial', peso: 8 },
  SHOPPING: { label: 'Shopping', peso: 10 },
}

const DIA = 24 * 60 * 60 * 1000

/** Quantas ocorrências o elevador teve nos últimos 30 dias (antes da data informada). */
export function contarReincidencia(elevadorId, ocorrencias, ate = Date.now(), ignorarId = null) {
  return ocorrencias.filter(
    (o) => o.elevadorId === elevadorId && o.id !== ignorarId && o.abertaEm <= ate && o.abertaEm >= ate - 30 * DIA,
  ).length
}

/**
 * Calcula a prioridade de uma ocorrência (0–100) e explica os motivos.
 * É a "análise inteligente" da solução: combina tipo, impacto e histórico.
 */
export function calcularPrioridade({ tipo, elevadorParado, elevador, reincidencias = 0 }) {
  const motivos = []
  let score = 0

  const t = TIPOS[tipo]
  if (t) {
    score += t.peso
    motivos.push(`${t.label} (+${t.peso})`)
  }
  if (elevadorParado) {
    score += 15
    motivos.push('Elevador parado (+15)')
  }
  if (elevador) {
    const p = TIPOS_PREDIO[elevador.tipoPredio]
    if (p) {
      score += p.peso
      motivos.push(`Prédio: ${p.label} (+${p.peso})`)
    }
    if (elevador.unicoDoPredio) {
      score += 10
      motivos.push('Único elevador do prédio (+10)')
    }
  }
  if (reincidencias >= 2) {
    const pts = Math.min(reincidencias * 4, 16)
    score += pts
    motivos.push(`${reincidencias} ocorrências em 30 dias (+${pts})`)
  }

  score = Math.min(score, 100)
  let nivel = 'BAIXA'
  if (tipo === 'PASSAGEIRO_PRESO' || score >= 70) nivel = 'CRITICA'
  else if (score >= 45) nivel = 'ALTA'
  else if (score >= 25) nivel = 'MEDIA'

  return { score, nivel, motivos }
}

/** Sugere o melhor técnico: disponível, mesma região, especialidade e menor fila. */
export function sugerirTecnico(ocorrencia, elevador, tecnicos, ocorrencias) {
  const ranking = tecnicos
    .filter((t) => t.ativo)
    .map((t) => {
      const fila = ocorrencias.filter((o) => o.tecnicoId === t.id && o.status !== 'RESOLVIDA').length
      let pontos = 0
      const razoes = []
      if (elevador && t.regiao === elevador.regiao) {
        pontos += 50
        razoes.push('mesma região')
      }
      if (t.especialidades.includes(ocorrencia.tipo)) {
        pontos += 25
        razoes.push('especialista no tipo')
      }
      pontos -= fila * 15
      razoes.push(fila === 0 ? 'sem fila' : `${fila} na fila`)
      return { tecnico: t, pontos, fila, razoes }
    })
    .sort((a, b) => b.pontos - a.pontos)
  return ranking
}

export function slaVencido(o, agora = Date.now()) {
  const limite = o.abertaEm + NIVEIS[o.nivel].slaMin * 60000
  const fim = o.resolvidaEm ?? agora
  return fim > limite
}

export function formatarDuracao(ms) {
  if (ms == null || isNaN(ms)) return '—'
  const min = Math.round(ms / 60000)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h < 24) return `${h}h${m ? ` ${m}min` : ''}`
  const d = Math.floor(h / 24)
  return `${d}d ${h % 24}h`
}

export function formatarData(ts) {
  return new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function tempoDesde(ts, agora = Date.now()) {
  return formatarDuracao(agora - ts)
}
