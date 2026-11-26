"""
grupos_ia.py
Agrupamento por contextos iguais (tamanho variável conforme a necessidade real) e
automação autônoma com IA (Google Gemini) para análise, alertas, relatórios e ofícios.
"""

import json
import os
from typing import Any

import pandas as pd

GRUPOS_DEFINICAO = {
    "G1": {
        "nome": "Grupo 1 · Proteção Social e Turno Noturno",
        "necessidade": "Vulnerabilidade socioeconômica (INSE I–II), pressão de renda e Turno Noturno.",
        "acao_base": "Encaminhamento coletivo ao CRAS (CadÚnico, Pé-de-Meia, Bolsa Família) e PNAE Noturno.",
        "politica_chave": "CRAS / CadÚnico · Pé-de-Meia · PNAE Noturno · Jovem Aprendiz",
        "prazo": "Até 72h",
    },
    "G2": {
        "nome": "Grupo 2 · Busca Ativa e Transporte Escolar",
        "necessidade": "Faltas consecutivas, baixa assiduidade e barreiras de transporte casa–escola.",
        "acao_base": "Acionamento imediato de rota PNATE / Passe Livre, Busca Ativa Escolar e protocolo FICAI.",
        "politica_chave": "PNATE · Passe Livre · Busca Ativa Escolar · Conselho Tutelar (FICAI)",
        "prazo": "Urgente (24h–48h)",
    },
    "G3": {
        "nome": "Grupo 3 · Recomposição e Correção de Fluxo",
        "necessidade": "Distorção idade-série (>= 2 anos), reprovações e defasagem acadêmica.",
        "acao_base": "Trilhas estaduais de aceleração de aprendizagem, reforço no contraturno e PEI.",
        "politica_chave": "Correção de Fluxo SEDUC · Recomposição das Aprendizagens · EJA",
        "prazo": "Até 7 dias úteis",
    },
    "G4": {
        "nome": "Grupo 4 · Permanência Preventiva e Vínculo",
        "necessidade": "Consolidação de frequência escolar e prevenção primária de benefícios.",
        "acao_base": "Monitoramento mensal em conselho de classe e registro no Sistema Presença.",
        "politica_chave": "Sistema Presença (MEC) · Pé-de-Meia Preventivo · PSE Escolar",
        "prazo": "Monitoramento bimestral",
    },
}


def _classificar_contexto_aluno(row: pd.Series) -> str:
    nivel_risco = str(row.get("Nivel_Risco", ""))
    faltas = int(row["Faltas_Consecutivas"])
    freq = float(row["Frequencia_Pct"])

    if nivel_risco == "Baixo Risco" and faltas < 5 and freq >= 75.0:
        return "G4"

    contribs = row["Contribuicoes"]
    motivo = str(row.get("Motivo_Principal", ""))

    social_c = max(0.0, contribs.get("INSE_Nivel", 0.0)) + max(
        0.0, contribs.get("Turno_Noturno", 0.0)
    )
    logistica_c = (
        max(0.0, contribs.get("Barreira_Transporte", 0.0))
        + max(0.0, contribs.get("Faltas_Consecutivas", 0.0))
        + max(0.0, contribs.get("Frequencia_Pct", 0.0))
    )
    fluxo_c = (
        max(0.0, contribs.get("Distorcao_Idade_Serie", 0.0))
        + max(0.0, contribs.get("Media_Notas", 0.0))
        + max(0.0, contribs.get("Historico_Reprovacoes", 0.0))
    )

    inse = int(row["INSE_Nivel"])
    noturno = int(row["Turno_Noturno"])
    transporte = int(row["Barreira_Transporte"])
    distorcao = int(row["Distorcao_Idade_Serie"])
    nota = float(row["Media_Notas"])
    reprov = int(row.get("Historico_Reprovacoes", 0))

    g1 = (
        ((3 - inse) * 1.6 if inse <= 2 else 0.0)
        + noturno * 1.8
        + social_c * 0.1
        + (0.9 if ("INSE" in motivo or "Noturno" in motivo) else 0.0)
    )
    g2 = (
        transporte * 1.6
        + min(1.5, faltas / 6.0) * 1.6
        + max(0.0, (82.0 - freq) / 18.0) * 1.5
        + logistica_c * 0.1
        + (0.9 if ("Transporte" in motivo or "Faltas" in motivo or "Frequência" in motivo) else 0.0)
    )
    g3 = (
        min(1.8, distorcao / 2.0) * 1.6
        + min(1.6, reprov / 2.0) * 1.3
        + max(0.0, (6.5 - nota) / 2.5) * 1.5
        + fluxo_c * 0.1
        + (0.9 if ("Distorção" in motivo or "Reprova" in motivo or "Notas" in motivo) else 0.0)
    )

    scores = {"G1": g1, "G2": g2, "G3": g3}
    return max(scores, key=lambda k: scores[k])


def atribuir_grupos_contexto(df_avaliado: pd.DataFrame) -> tuple[pd.DataFrame, list[dict[str, Any]]]:
    """
    Agrupa os estudantes por contextos iguais (homogeneidade de necessidade),
    permitindo quantidades diferentes de alunos em cada grupo conforme o perfil real.
    """
    df = df_avaliado.copy().reset_index(drop=True)
    gids = ["G1", "G2", "G3", "G4"]

    grupos_atribuidos = [_classificar_contexto_aluno(row) for _, row in df.iterrows()]
    df["Grupo_ID"] = grupos_atribuidos
    df["Grupo_Nome"] = [GRUPOS_DEFINICAO[g]["nome"] for g in grupos_atribuidos]

    resumos = []
    for gid in gids:
        membros = df[df["Grupo_ID"] == gid]
        defn = GRUPOS_DEFINICAO[gid]
        resumos.append(
            {
                "grupoId": gid,
                "nome": defn["nome"],
                "necessidade": defn["necessidade"],
                "acao_base": defn["acao_base"],
                "politica_chave": defn["politica_chave"],
                "prazo": defn["prazo"],
                "count": int(len(membros)),
                "avg_risk_pct": round(float(membros["Risco_Evasao_Pct"].mean()), 1) if len(membros) else 0.0,
                "alto_risco": int((membros["Nivel_Risco"] == "Alto Risco").sum()),
                "inse_critico": int((membros["INSE_Nivel"] <= 2).sum()),
                "noturno": int((membros["Turno_Noturno"] == 1).sum()),
                "transporte": int((membros["Barreira_Transporte"] >= 1).sum()),
                "distorcao": int((membros["Distorcao_Idade_Serie"] >= 2).sum()),
            }
        )

    return df, resumos


def executar_automacao_gemini(resumos_grupos: list[dict[str, Any]], df_avaliado: pd.DataFrame) -> dict[str, Any]:
    """
    Usa o SDK oficial google-genai com GEMINI_API_KEY (variável de ambiente)
    para tomar decisões autônomas, gerar análise, alertas, relatório e ofícios.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "Variável GEMINI_API_KEY não encontrada no ambiente. Defina-a antes de executar a automação IA."
        )

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    top_criticos = df_avaliado.head(10)[
        [
            "ID_Aluno",
            "Serie_Etapa",
            "Grupo_ID",
            "Risco_Evasao_Pct",
            "Motivo_Principal",
            "INSE_Nivel",
            "Turno_Noturno",
            "Distorcao_Idade_Serie",
            "Barreira_Transporte",
        ]
    ].to_dict(orient="records")

    prompt = f"""
Você é um Agente Autônomo de Decisão Educacional. Tome decisões imediatas sem aguardar ação humana.
Analise os 4 GRUPOS POR CONTEXTO IGUAL (quantidades diferentes de alunos por grupo conforme a demanda real) e os casos mais críticos do INEP abaixo.
Grupos: {json.dumps(resumos_grupos, ensure_ascii=False)}
Casos Críticos: {json.dumps(top_criticos, ensure_ascii=False)}

Retorne JSON com:
- analiseGeral (string): síntese executiva dos padrões acadêmicos e sociais.
- resumoDecisoesAutonomas (string): resumo das decisões autônomas já aplicadas pela IA.
- alertas (lista de objetos com titulo, severidade, grupoId, alunosAfetados, acaoImediata, decisaoTomada, protocoloAcionado, prazo).
- relatorioExecutivo (string em Markdown): relatório completo para Direção, CRAS, SEDUC e Conselho Tutelar.
- acoesPorGrupo (lista de objetos com grupoId, prioridadeExecucao, decisaoAutonoma, diagnosticoGrupo, acaoPrincipal, politicaPublicaAcionar, despachoOficio).
""".strip()

    response = client.models.generate_content(
        model="gemini-4-hydrogen",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
        ),
    )
    return json.loads(response.text)
