// Dados de exemplo para o MVP já abrir "vivo".
import { calcularPrioridade, contarReincidencia } from './regras.js'

export const ELEVADORES = [
  { id: 'EL-101', predio: 'Hospital Santa Clara', endereco: 'Av. Paulista, 1200', regiao: 'Centro', tipoPredio: 'HOSPITAL', cliente: 'Rede Santa Clara', modelo: 'Gen2 Comfort', unicoDoPredio: false },
  { id: 'EL-102', predio: 'Hospital Santa Clara', endereco: 'Av. Paulista, 1200', regiao: 'Centro', tipoPredio: 'HOSPITAL', cliente: 'Rede Santa Clara', modelo: 'Gen2 Life', unicoDoPredio: false },
  { id: 'EL-205', predio: 'Edifício Aurora', endereco: 'R. Augusta, 455', regiao: 'Centro', tipoPredio: 'RESIDENCIAL', cliente: 'Condomínio Aurora', modelo: 'Gen2 Flex', unicoDoPredio: true },
  { id: 'EL-310', predio: 'Torre Faria Lima', endereco: 'Av. Faria Lima, 3000', regiao: 'Oeste', tipoPredio: 'COMERCIAL', cliente: 'FL Empreendimentos', modelo: 'SkyRise', unicoDoPredio: false },
  { id: 'EL-311', predio: 'Torre Faria Lima', endereco: 'Av. Faria Lima, 3000', regiao: 'Oeste', tipoPredio: 'COMERCIAL', cliente: 'FL Empreendimentos', modelo: 'SkyRise', unicoDoPredio: false },
  { id: 'EL-420', predio: 'Shopping Vila Sul', endereco: 'Av. Interlagos, 800', regiao: 'Sul', tipoPredio: 'SHOPPING', cliente: 'Vila Sul Malls', modelo: 'Gen2 Comfort', unicoDoPredio: false },
  { id: 'EL-421', predio: 'Shopping Vila Sul', endereco: 'Av. Interlagos, 800', regiao: 'Sul', tipoPredio: 'SHOPPING', cliente: 'Vila Sul Malls', modelo: 'Escada Rolante NCE', unicoDoPredio: false },
  { id: 'EL-530', predio: 'Residencial Jardins', endereco: 'R. Oscar Freire, 90', regiao: 'Oeste', tipoPredio: 'RESIDENCIAL', cliente: 'Cond. Jardins', modelo: 'Gen2 Flex', unicoDoPredio: true },
  { id: 'EL-640', predio: 'Centro Empresarial Leste', endereco: 'Av. Aricanduva, 5000', regiao: 'Leste', tipoPredio: 'COMERCIAL', cliente: 'CEL Participações', modelo: 'Gen2 Life', unicoDoPredio: false },
  { id: 'EL-750', predio: 'Edifício Horizonte', endereco: 'R. Vergueiro, 2100', regiao: 'Sul', tipoPredio: 'RESIDENCIAL', cliente: 'Cond. Horizonte', modelo: 'Gen2 Flex', unicoDoPredio: true },
]

export const TECNICOS = [
  { id: 'T1', nome: 'Carlos Mendes', regiao: 'Centro', especialidades: ['PASSAGEIRO_PRESO', 'FALHA_TECNICA', 'PORTA'], ativo: true },
  { id: 'T2', nome: 'Juliana Rocha', regiao: 'Oeste', especialidades: ['FALHA_TECNICA', 'ENERGIA', 'RUIDO'], ativo: true },
  { id: 'T3', nome: 'Rafael Souza', regiao: 'Sul', especialidades: ['PASSAGEIRO_PRESO', 'PORTA', 'SOLICITACAO'], ativo: true },
  { id: 'T4', nome: 'Fernanda Lima', regiao: 'Leste', especialidades: ['ENERGIA', 'FALHA_TECNICA', 'RUIDO'], ativo: true },
  { id: 'T5', nome: 'Bruno Alves', regiao: 'Centro', especialidades: ['RUIDO', 'SOLICITACAO', 'ENERGIA'], ativo: true },
]

const DESCRICOES = {
  PASSAGEIRO_PRESO: ['2 pessoas presas entre o 4º e 5º andar', 'Passageira presa, cabine parada no térreo', 'Criança e responsável presos na cabine'],
  FALHA_TECNICA: ['Elevador parou com erro no painel', 'Cabine não nivela no andar', 'Desligamento repentino durante a subida'],
  ENERGIA: ['Queda de energia no prédio, elevador inoperante', 'Oscilação de energia, elevador reiniciando'],
  RUIDO: ['Ruído metálico ao passar pelo 3º andar', 'Vibração forte na descida'],
  PORTA: ['Porta não fecha completamente', 'Porta reabrindo sozinha'],
  SOLICITACAO: ['Cliente solicita revisão preventiva', 'Pedido de orçamento de modernização'],
}

const SOLUCOES = {
  PASSAGEIRO_PRESO: 'Resgate realizado com segurança; freio de emergência reajustado.',
  FALHA_TECNICA: 'Placa de controle reiniciada e sensor de nivelamento substituído.',
  ENERGIA: 'Energia restabelecida pela concessionária; testes de segurança ok.',
  RUIDO: 'Guias lubrificadas e rolete desgastado trocado.',
  PORTA: 'Sensor de porta calibrado e trilho limpo.',
  SOLICITACAO: 'Visita técnica realizada e relatório enviado ao cliente.',
}

const SOLICITANTES = ['Síndico', 'Portaria', 'Zelador', 'Gerente predial', 'Central 0800', 'App do cliente']

// gerador pseudoaleatório determinístico (mesmos dados sempre)
function rng(seed) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

export function gerarOcorrencias(agora = Date.now()) {
  const r = rng(42)
  const pick = (arr) => arr[Math.floor(r() * arr.length)]
  const tiposPeso = ['FALHA_TECNICA', 'FALHA_TECNICA', 'FALHA_TECNICA', 'PORTA', 'PORTA', 'ENERGIA', 'RUIDO', 'RUIDO', 'PASSAGEIRO_PRESO', 'SOLICITACAO']
  const lista = []
  const MIN = 60000
  // EL-205 e EL-310 aparecem mais (reincidência)
  const elevPeso = [...ELEVADORES.map((e) => e.id), 'EL-205', 'EL-310', 'EL-420']

  for (let i = 0; i < 40; i++) {
    const diasAtras = i < 8 ? r() * 0.4 : r() * 30
    const abertaEm = Math.round(agora - diasAtras * 24 * 60 * MIN)
    const tipo = pick(tiposPeso)
    const elevadorId = pick(elevPeso)
    const elevador = ELEVADORES.find((e) => e.id === elevadorId)
    const elevadorParado = tipo === 'PASSAGEIRO_PRESO' || tipo === 'ENERGIA' || r() < 0.4
    const reinc = contarReincidencia(elevador.id, lista, abertaEm)
    const { score, nivel, motivos } = calcularPrioridade({ tipo, elevadorParado, elevador, reincidencias: reinc })

    let status = 'RESOLVIDA'
    if (i < 8) status = ['ABERTA', 'ABERTA', 'ABERTA', 'ATRIBUIDA', 'EM_ATENDIMENTO', 'ATRIBUIDA', 'ABERTA', 'EM_ATENDIMENTO'][i]

    const daRegiao = TECNICOS.filter((t) => t.regiao === elevador.regiao)
    const tecnico = daRegiao.length ? pick(daRegiao) : pick(TECNICOS)
    const o = {
      id: 0,
      elevadorId: elevador.id,
      tipo,
      descricao: pick(DESCRICOES[tipo]),
      solicitante: pick(SOLICITANTES),
      elevadorParado,
      score,
      nivel,
      motivos,
      status,
      tecnicoId: status === 'ABERTA' ? null : tecnico.id,
      abertaEm,
      iniciadaEm: null,
      resolvidaEm: null,
      solucao: '',
      historico: [{ em: abertaEm, texto: 'Ocorrência registrada' }],
    }
    if (status !== 'ABERTA') {
      o.historico.push({ em: abertaEm + 3 * MIN, texto: `Atribuída a ${tecnico.nome}` })
    }
    if (status === 'EM_ATENDIMENTO' || status === 'RESOLVIDA') {
      o.iniciadaEm = abertaEm + Math.round((5 + r() * 60) * MIN)
      o.historico.push({ em: o.iniciadaEm, texto: 'Técnico iniciou o atendimento' })
    }
    if (status === 'RESOLVIDA') {
      const fator = nivel === 'CRITICA' ? 0.5 : nivel === 'ALTA' ? 1.5 : 4
      o.resolvidaEm = o.iniciadaEm + Math.round((10 + r() * 90 * fator) * MIN)
      o.solucao = SOLUCOES[tipo]
      o.historico.push({ em: o.resolvidaEm, texto: 'Ocorrência resolvida' })
    }
    lista.push(o)
  }
  lista.sort((a, b) => a.abertaEm - b.abertaEm)
  lista.forEach((o, idx) => (o.id = 1001 + idx))
  return lista
}
