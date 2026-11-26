"""
Elevia - Módulo de análise de ocorrências (Python)

Lê a base exportada pelo sistema web (botão "Exportar base" no Painel de gestão),
analisa as ocorrências e gera um relatório para a liderança.

Conceitos usados: Programação Orientada a Objetos, manipulação de arquivos (JSON, TXT, CSV),
listas, dicionários e funções.

Como usar:
    python relatorio.py ocorrencias.json
Saída:
    relatorio_ocorrencias.txt   -> relatório em texto
    elevadores_criticos.csv     -> ranking de elevadores (abre no Excel)
"""

import csv
import json
import sys
from datetime import datetime

NIVEIS = {"CRITICA": "Crítica", "ALTA": "Alta", "MEDIA": "Média", "BAIXA": "Baixa"}
SLA_MIN = {"CRITICA": 30, "ALTA": 120, "MEDIA": 480, "BAIXA": 1440}
TIPOS = {
    "PASSAGEIRO_PRESO": "Passageiro preso",
    "FALHA_TECNICA": "Falha técnica",
    "ENERGIA": "Interrupção de energia",
    "RUIDO": "Ruído / vibração anormal",
    "PORTA": "Problema na porta",
    "SOLICITACAO": "Solicitação do cliente",
}


class Ocorrencia:
    """Representa uma ocorrência registrada no sistema."""

    def __init__(self, dados):
        self.id = dados["id"]
        self.elevador_id = dados["elevadorId"]
        self.tipo = dados["tipo"]
        self.nivel = dados["nivel"]
        self.score = dados["score"]
        self.status = dados["status"]
        self.tecnico_id = dados.get("tecnicoId")
        self.aberta_em = dados["abertaEm"]
        self.resolvida_em = dados.get("resolvidaEm")

    def esta_resolvida(self):
        return self.status == "RESOLVIDA" and self.resolvida_em is not None

    def tempo_resolucao_min(self):
        if not self.esta_resolvida():
            return None
        return (self.resolvida_em - self.aberta_em) / 60000

    def dentro_do_sla(self):
        tempo = self.tempo_resolucao_min()
        return tempo is not None and tempo <= SLA_MIN[self.nivel]


class Elevador:
    """Equipamento atendido, com o histórico de ocorrências."""

    def __init__(self, dados):
        self.id = dados["id"]
        self.predio = dados["predio"]
        self.regiao = dados["regiao"]
        self.modelo = dados["modelo"]
        self.ocorrencias = []

    def total(self):
        return len(self.ocorrencias)

    def criticas(self):
        return len([o for o in self.ocorrencias if o.nivel == "CRITICA"])

    def tipo_mais_comum(self):
        contagem = {}
        for o in self.ocorrencias:
            contagem[o.tipo] = contagem.get(o.tipo, 0) + 1
        if not contagem:
            return "-"
        return TIPOS[max(contagem, key=contagem.get)]

    def situacao(self):
        if self.total() >= 4:
            return "REINCIDENTE - agendar manutenção preventiva"
        if self.total() >= 2:
            return "Atenção"
        return "Normal"


class AnalisadorOcorrencias:
    """Carrega a base, calcula indicadores e gera os arquivos de saída."""

    def __init__(self, caminho):
        with open(caminho, encoding="utf-8") as arquivo:
            base = json.load(arquivo)
        self.tecnicos = {t["id"]: t["nome"] for t in base["tecnicos"]}
        self.elevadores = {e["id"]: Elevador(e) for e in base["elevadores"]}
        self.ocorrencias = [Ocorrencia(o) for o in base["ocorrencias"]]
        for o in self.ocorrencias:
            if o.elevador_id in self.elevadores:
                self.elevadores[o.elevador_id].ocorrencias.append(o)

    def resolvidas(self):
        return [o for o in self.ocorrencias if o.esta_resolvida()]

    def em_andamento(self):
        return [o for o in self.ocorrencias if not o.esta_resolvida()]

    def tempo_medio_min(self):
        tempos = [o.tempo_resolucao_min() for o in self.resolvidas()]
        return sum(tempos) / len(tempos) if tempos else 0

    def percentual_sla(self):
        resolvidas = self.resolvidas()
        if not resolvidas:
            return 0
        return 100 * len([o for o in resolvidas if o.dentro_do_sla()]) / len(resolvidas)

    def contagem_por(self, atributo, rotulos):
        contagem = {}
        for o in self.ocorrencias:
            chave = rotulos.get(getattr(o, atributo), getattr(o, atributo))
            contagem[chave] = contagem.get(chave, 0) + 1
        return sorted(contagem.items(), key=lambda item: item[1], reverse=True)

    def ranking_elevadores(self):
        return sorted(self.elevadores.values(), key=lambda e: (e.total(), e.criticas()), reverse=True)

    def produtividade_tecnicos(self):
        resultado = []
        for tec_id, nome in self.tecnicos.items():
            feitas = [o for o in self.resolvidas() if o.tecnico_id == tec_id]
            fila = [o for o in self.em_andamento() if o.tecnico_id == tec_id]
            tempos = [o.tempo_resolucao_min() for o in feitas]
            media = sum(tempos) / len(tempos) if tempos else 0
            resultado.append((nome, len(feitas), len(fila), media))
        return resultado

    @staticmethod
    def formatar_min(minutos):
        horas, resto = divmod(int(round(minutos)), 60)
        return f"{horas}h {resto:02d}min" if horas else f"{resto} min"

    def gerar_txt(self, caminho):
        linhas = []
        linhas.append("=" * 60)
        linhas.append("ELEVIA - RELATÓRIO DE OCORRÊNCIAS")
        linhas.append(f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}")
        linhas.append("=" * 60)
        linhas.append("")
        linhas.append("INDICADORES GERAIS")
        linhas.append(f"  Total de ocorrências ......... {len(self.ocorrencias)}")
        linhas.append(f"  Em andamento ................. {len(self.em_andamento())}")
        linhas.append(f"  Resolvidas ................... {len(self.resolvidas())}")
        linhas.append(f"  Tempo médio de resolução ..... {self.formatar_min(self.tempo_medio_min())}")
        linhas.append(f"  Resolvidas dentro do SLA ..... {self.percentual_sla():.0f}%")
        linhas.append("")
        linhas.append("OCORRÊNCIAS POR TIPO")
        for nome, qtd in self.contagem_por("tipo", TIPOS):
            linhas.append(f"  {nome:<28} {qtd:>3}  {'#' * qtd}")
        linhas.append("")
        linhas.append("OCORRÊNCIAS POR PRIORIDADE")
        for nome, qtd in self.contagem_por("nivel", NIVEIS):
            linhas.append(f"  {nome:<28} {qtd:>3}  {'#' * qtd}")
        linhas.append("")
        linhas.append("ELEVADORES QUE MAIS DEMANDAM ATENÇÃO")
        for e in self.ranking_elevadores()[:5]:
            linhas.append(f"  {e.id} - {e.predio}: {e.total()} ocorrências "
                          f"({e.criticas()} críticas). Mais comum: {e.tipo_mais_comum()}. {e.situacao()}")
        linhas.append("")
        linhas.append("PRODUTIVIDADE DOS TÉCNICOS")
        for nome, feitas, fila, media in self.produtividade_tecnicos():
            linhas.append(f"  {nome:<16} resolvidas: {feitas:>2} | na fila: {fila} | tempo médio: {self.formatar_min(media)}")
        linhas.append("")
        linhas.append("RECOMENDAÇÕES")
        for e in self.ranking_elevadores():
            if e.total() >= 4:
                linhas.append(f"  - Programar manutenção preventiva no {e.id} ({e.predio}), foco em: {e.tipo_mais_comum()}.")
        if self.percentual_sla() < 80:
            linhas.append("  - SLA abaixo de 80%: revisar distribuição de técnicos por região.")
        sem_tecnico = [o for o in self.em_andamento() if not o.tecnico_id]
        if sem_tecnico:
            linhas.append(f"  - {len(sem_tecnico)} ocorrência(s) aguardando despacho.")

        with open(caminho, "w", encoding="utf-8") as arquivo:
            arquivo.write("\n".join(linhas))
        return "\n".join(linhas)

    def gerar_csv(self, caminho):
        with open(caminho, "w", encoding="utf-8-sig", newline="") as arquivo:
            escritor = csv.writer(arquivo, delimiter=";")
            escritor.writerow(["Elevador", "Prédio", "Região", "Modelo", "Total", "Críticas", "Tipo mais comum", "Situação"])
            for e in self.ranking_elevadores():
                escritor.writerow([e.id, e.predio, e.regiao, e.modelo, e.total(), e.criticas(), e.tipo_mais_comum(), e.situacao()])


def main():
    caminho = sys.argv[1] if len(sys.argv) > 1 else "ocorrencias.json"
    try:
        analisador = AnalisadorOcorrencias(caminho)
    except FileNotFoundError:
        print(f"Arquivo '{caminho}' não encontrado. Exporte a base pelo Painel de gestão do Elevia.")
        return
    texto = analisador.gerar_txt("relatorio_ocorrencias.txt")
    analisador.gerar_csv("elevadores_criticos.csv")
    print(texto)
    print("\nArquivos gerados: relatorio_ocorrencias.txt e elevadores_criticos.csv")


if __name__ == "__main__":
    main()
