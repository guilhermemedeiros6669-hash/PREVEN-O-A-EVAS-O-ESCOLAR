"""
app.py
Dashboard em Streamlit para combate à evasão escolar com microdados do INEP,
Random Forest, Grupos por Contextos Iguais e Automação com IA (Gemini).
"""

import pandas as pd
import streamlit as st

from data_inep import (
    CATEGORIA_VARIAVEL,
    NOMES_VARIAVEIS,
    gerar_microdados_inep_simulados,
    preparar_csv_inep,
)
from grupos_ia import atribuir_grupos_contexto, executar_automacao_gemini
from modelo_rf import treinar_random_forest
from plano_intervencao import gerar_painel_avaliacoes


@st.cache_resource
def executar_pipeline(df_base: pd.DataFrame):
    resultado_treino = treinar_random_forest(df_base)
    df_avaliado = gerar_painel_avaliacoes(df_base, resultado_treino["modelo"])
    df_agrupado, resumos_grupos = atribuir_grupos_contexto(df_avaliado)
    return resultado_treino, df_agrupado, resumos_grupos


def main():
    st.set_page_config(
        page_title="Sentinela Escolar — Combate à Evasão (INEP + IA)",
        layout="wide",
    )

    st.title("Sentinela Escolar — Contextos Iguais, Random Forest & Automação IA")
    st.markdown(
        "Os estudantes são agrupados automaticamente pelo **mesmo contexto de necessidade** "
        "(com quantidades variáveis conforme o perfil real da turma: **Distorção Idade-Série**, "
        "**Turno Noturno**, **INSE** e **Transporte Escolar**), com decisões e relatórios autônomos via IA (Gemini)."
    )

    with st.sidebar:
        st.header("Fonte de Dados (INEP)")
        arquivo_csv = st.file_uploader("Importar CSV de alunos (opcional)", type=["csv"])
        if arquivo_csv is not None:
            df_dados = preparar_csv_inep(pd.read_csv(arquivo_csv))
        else:
            df_dados = gerar_microdados_inep_simulados(n_alunos=260, seed=42)

    treino, df_avaliado, resumos_grupos = executar_pipeline(df_dados)
    metricas = treino["metricas"]

    if "acoes_aplicadas" not in st.session_state:
        st.session_state["acoes_aplicadas"] = {}
    if "resultado_ia" not in st.session_state:
        st.session_state["resultado_ia"] = None
    if "erro_ia" not in st.session_state:
        st.session_state["erro_ia"] = None

    # Execução autônoma imediata pela IA ao carregar os dados (sem ação humana)
    if st.session_state["resultado_ia"] is None and st.session_state["erro_ia"] is None:
        try:
            with st.spinner("IA tomando decisões autônomas por grupo e gerando relatórios..."):
                res_auto = executar_automacao_gemini(resumos_grupos, df_avaliado)
                st.session_state["resultado_ia"] = res_auto
                for ac in res_auto.get("acoesPorGrupo", []):
                    gid = ac.get("grupoId")
                    if gid:
                        st.session_state["acoes_aplicadas"][gid] = ac
        except Exception as exc:
            st.session_state["erro_ia"] = str(exc)

    with st.sidebar:
        st.header("Filtros do Painel")
        filtro_grupo = st.selectbox(
            "Contexto do Grupo",
            ["Todos", "G1", "G2", "G3", "G4"],
        )
        filtro_risco = st.multiselect(
            "Nível de Risco",
            ["Alto Risco", "Risco Médio", "Baixo Risco"],
            default=["Alto Risco", "Risco Médio"],
        )
        filtro_turno = st.selectbox(
            "Turno",
            ["Todos", "Apenas Noturno", "Apenas Diurno"],
        )
        apenas_inse_critico = st.checkbox("Apenas Alta Vulnerabilidade (INSE <= 2)")
        apenas_distorcao = st.checkbox("Apenas Distorção Idade-Série (>= 2 anos)")

    df_filtrado = df_avaliado.copy()
    if filtro_grupo != "Todos":
        df_filtrado = df_filtrado[df_filtrado["Grupo_ID"] == filtro_grupo]
    if filtro_risco:
        df_filtrado = df_filtrado[df_filtrado["Nivel_Risco"].isin(filtro_risco)]
    if filtro_turno == "Apenas Noturno":
        df_filtrado = df_filtrado[df_filtrado["Turno_Noturno"] == 1]
    elif filtro_turno == "Apenas Diurno":
        df_filtrado = df_filtrado[df_filtrado["Turno_Noturno"] == 0]
    if apenas_inse_critico:
        df_filtrado = df_filtrado[df_filtrado["INSE_Nivel"] <= 2]
    if apenas_distorcao:
        df_filtrado = df_filtrado[df_filtrado["Distorcao_Idade_Serie"] >= 2]

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Distribuição por Contexto", " / ".join(str(g["count"]) for g in resumos_grupos))
    c2.metric("Alto Risco (>= 65%)", int((df_avaliado["Nivel_Risco"] == "Alto Risco").sum()))
    c3.metric("Peso das Variáveis Sociais", f"{treino['peso_social_total_pct']:.1f}%")
    c4.metric("Acurácia Random Forest", f"{metricas['accuracy'] * 100:.1f}%")

    if st.session_state["erro_ia"]:
        st.error(f"Erro no ciclo autônomo Gemini: {st.session_state['erro_ia']}")

    aba_grupos, aba_ia, aba_painel, aba_plano, aba_pesos = st.tabs(
        [
            "Contextos & Decisões IA",
            "Relatórios e Alertas (IA)",
            "Alunos em Risco",
            "Plano Individual",
            "Peso Preditivo INEP",
        ]
    )

    with aba_grupos:
        st.subheader("Grupos por Contextos Iguais — Decisões Autônomas Aplicadas pela IA")
        if st.session_state["resultado_ia"]:
            st.info(st.session_state["resultado_ia"].get("resumoDecisoesAutonomas", ""))
        cols = st.columns(2)
        for i, grupo in enumerate(resumos_grupos):
            gid = grupo["grupoId"]
            decisao_ia = st.session_state["acoes_aplicadas"].get(gid)
            with cols[i % 2]:
                with st.container(border=True):
                    st.markdown(f"### {grupo['nome']}")
                    st.caption(
                        f"{grupo['count']} alunos | Risco médio: {grupo['avg_risk_pct']}% | Prazo: {grupo['prazo']}"
                    )
                    st.write(f"**Necessidade:** {grupo['necessidade']}")
                    if decisao_ia:
                        st.success(
                            f"Decisão aplicada automaticamente pela IA ({decisao_ia.get('prioridadeExecucao', 'Imediata')}): "
                            f"{decisao_ia.get('decisaoAutonoma', grupo['acao_base'])}"
                        )
                        st.write(f"**Política Pública Acionada:** {decisao_ia.get('politicaPublicaAcionar', grupo['politica_chave'])}")
                        with st.expander("Consultar Ofício Emitido Automaticamente"):
                            st.write(decisao_ia.get("despachoOficio", ""))
                    else:
                        st.write(f"**Ação para o Grupo:** {grupo['acao_base']}")
                        st.write(f"**Políticas Públicas:** {grupo['politica_chave']}")

    with aba_ia:
        st.subheader("Automação Completa com IA (Análise, Alertas e Relatório)")
        if st.button("Atualizar Ciclo Autônomo"):
            st.session_state["resultado_ia"] = None
            st.session_state["erro_ia"] = None
            st.rerun()

        res_ia = st.session_state["resultado_ia"]
        if res_ia:
            st.info(res_ia.get("analiseGeral", ""))
            st.markdown("#### Alertas Automáticos e Decisões Tomadas")
            for alerta in res_ia.get("alertas", []):
                st.warning(
                    f"[{alerta.get('severidade')} · {alerta.get('grupoId')}] "
                    f"**{alerta.get('titulo')}** — Decisão IA: {alerta.get('decisaoTomada', alerta.get('acaoImediata'))} "
                    f"(Protocolo: {alerta.get('protocoloAcionado', '-')} | Prazo: {alerta.get('prazo')})"
                )
            st.markdown("#### Relatório Executivo")
            st.markdown(res_ia.get("relatorioExecutivo", ""))

    with aba_painel:
        colunas = [
            "ID_Aluno",
            "Grupo_ID",
            "Serie_Etapa",
            "Nivel_Risco",
            "Risco_Evasao_Pct",
            "Distorcao_Idade_Serie",
            "Turno_Noturno",
            "INSE_Nivel",
            "Barreira_Transporte",
            "Motivo_Principal",
        ]
        st.dataframe(df_filtrado[colunas], use_container_width=True, hide_index=True)

    with aba_plano:
        lista_ids = (
            df_filtrado["ID_Aluno"].tolist()
            if len(df_filtrado) > 0
            else df_avaliado["ID_Aluno"].tolist()
        )
        aluno_sel = st.selectbox("Selecionar Estudante para Intervenção", lista_ids)
        aluno = df_avaliado[df_avaliado["ID_Aluno"] == aluno_sel].iloc[0]

        col_esq, col_dir = st.columns([1.15, 1])
        with col_esq:
            st.subheader(
                f"{aluno['ID_Aluno']} ({aluno['Grupo_ID']}) — {aluno['Nivel_Risco']} ({aluno['Risco_Evasao_Pct']:.1f}%)"
            )
            st.markdown(f"**Fator Crítico Principal:** {aluno['Motivo_Principal']} ({aluno['Origem_Fator']})")
            st.info(f"**Objetivo do Plano:** {aluno['Plano_Objetivo']}")
            st.write(f"**Ação Pedagógica Imediata:** {aluno['Plano_Acao_Pedagogica']}")
            st.write(f"**Articulação com Políticas Públicas:** {aluno['Plano_Politica_Publica']}")
            st.write(f"**Prazo:** {aluno['Plano_Prazo']} | **Responsável:** {aluno['Plano_Responsavel']}")

        with col_dir:
            st.subheader("Contribuição Local das Variáveis (pp)")
            contrib_series = pd.Series(
                {
                    f"{NOMES_VARIAVEIS[k]} ({CATEGORIA_VARIAVEL[k]})": v
                    for k, v in aluno["Contribuicoes"].items()
                }
            ).sort_values(ascending=True)
            st.bar_chart(contrib_series)

    with aba_pesos:
        st.subheader("Importância Global das Variáveis no Random Forest (Gini)")
        st.dataframe(treino["importancia_global"], use_container_width=True, hide_index=True)
        st.bar_chart(
            treino["importancia_global"].set_index("Nome")["Peso_Gini_Pct"]
        )


if __name__ == "__main__":
    main()
