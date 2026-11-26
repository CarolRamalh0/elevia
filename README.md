# Elevia — Gestão Inteligente de Ocorrências em Elevadores

MVP desenvolvido para o **Challenge FIAP 2026 – OTIS** (Engenharia de Software, 1º ano).

Ferramenta para **registrar, classificar, priorizar, despachar e analisar** ocorrências em elevadores
(falhas técnicas, interrupções de energia, passageiros presos e solicitações de clientes).

## Integrantes
**Time Elevia**
- Ana Carolina Ramalho de Matos – RM 571219
- Guilherme Cunha Romano – RM 569301
- Marco de Paula Ferreira Junior – RM 574015

**Deploy:** https://SEU-PROJETO.vercel.app
**Vídeo pitch:** https://youtube.com/...

## Funcionalidades

| Perfil | Tela | O que faz |
|---|---|---|
| Central de Atendimento | Nova ocorrência | Registra o chamado; a prioridade (0–100) é calculada na hora, com a explicação dos motivos |
| Central / Gestão | Ocorrências | Lista com busca e filtros, sempre ordenada pela urgência, com alerta de SLA vencido |
| Todos | Detalhe | Dados do equipamento, linha do tempo, histórico do elevador e ações |
| Gestão | Despacho | Fila de ocorrências sem técnico, com **sugestão automática** do melhor técnico (região, especialidade e tamanho da fila) |
| Técnico de Campo | Minha fila | Fila priorizada do técnico, com os botões "Iniciar atendimento" e "Encerrar" |
| Gestão | Painel | Indicadores (KPIs), análise automática com recomendações, gráficos e ranking de elevadores reincidentes |

### Regra de priorização (análise inteligente)
`score = peso do tipo + elevador parado (+15) + tipo de prédio (hospital +15, shopping +10…) + único elevador (+10) + reincidência em 30 dias (até +16)`

- **Crítica** (passageiro preso ou ≥ 70): SLA de 30 min
- **Alta** (≥ 45): SLA de 2 h
- **Média** (≥ 25): SLA de 8 h
- **Baixa**: SLA de 24 h

## Tecnologias
- **React** + **Vite** (front-end)
- **Bootstrap 5** + Bootstrap Icons (layout responsivo)
- **JavaScript** (regras de negócio em `src/data/regras.js`)
- **localStorage** (base de dados estruturada no navegador; já vem com dados de exemplo)
- **Python** (módulo de análise com POO e manipulação de arquivos em `analise-python/`)

## Como rodar localmente
```bash
npm install
npm run dev
```
Abra o endereço que aparecer no terminal (normalmente http://localhost:5173).

## Deploy na Vercel
1. Suba esta pasta para um repositório no GitHub.
2. Em https://vercel.com, clique em **Add New → Project** e importe o repositório.
3. A Vercel detecta o Vite sozinha (build: `npm run build`, saída: `dist`). Clique em **Deploy**.

## Módulo Python (relatório)
1. No Painel de gestão, clique em **Exportar base** (isso baixa o arquivo `ocorrencias.json`).
2. Rode o script:
```bash
cd analise-python
python relatorio.py ocorrencias.json
```
O script gera `relatorio_ocorrencias.txt` e `elevadores_criticos.csv` (este abre no Excel).

## Estrutura
```
src/
  data/regras.js        regras de priorização, SLA e sugestão de técnico
  data/seed.js          elevadores, técnicos e ocorrências de exemplo
  context/              estado global e persistência (localStorage)
  components/           layout, badges, gráficos e ações
  pages/                telas (Início, Nova, Ocorrências, Detalhe, Despacho, Técnico, Painel)
analise-python/         relatório em Python
```
