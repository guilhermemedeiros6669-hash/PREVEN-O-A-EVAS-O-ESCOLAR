import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import {
  AiAutomationResult,
  AiGroupDispatch,
  EqualGroupId,
  EqualGroupSummary,
  StudentEvaluation,
} from '../ml/types';

interface AutomationGroupsViewProps {
  groups: EqualGroupSummary[];
  evaluations: StudentEvaluation[];
  aiResult: AiAutomationResult | null;
  aiLoading: boolean;
  aiError: string | null;
  appliedGroupIds: Record<EqualGroupId, boolean>;
  dispatches: Partial<Record<EqualGroupId, AiGroupDispatch>>;
  dispatchLoadingGroup: EqualGroupId | null;
  dispatchError: string | null;
  onRunAutomation: () => void;
  onApplyGroupAction: (groupId: EqualGroupId) => void;
  onInspectGroupStudents: (groupId: EqualGroupId) => void;
  onOpenReports: () => void;
}

const GROUP_THEME: Record<
  EqualGroupId,
  {
    text: string;
    bar: string;
    topBorder: string;
    labelShort: string;
  }
> = {
  G1: {
    text: 'text-amber-400',
    bar: 'bg-amber-400',
    topBorder: 'border-t-amber-400',
    labelShort: 'Social & Noturno',
  },
  G2: {
    text: 'text-rose-400',
    bar: 'bg-rose-500',
    topBorder: 'border-t-rose-500',
    labelShort: 'Busca Ativa & Transp.',
  },
  G3: {
    text: 'text-sky-400',
    bar: 'bg-sky-500',
    topBorder: 'border-t-sky-500',
    labelShort: 'Fluxo & Notas',
  },
  G4: {
    text: 'text-emerald-400',
    bar: 'bg-emerald-500',
    topBorder: 'border-t-emerald-500',
    labelShort: 'Preventivo',
  },
};

export const AutomationGroupsView: React.FC<AutomationGroupsViewProps> = ({
  groups,
  evaluations,
  aiResult,
  aiLoading,
  aiError,
  appliedGroupIds,
  dispatches,
  dispatchLoadingGroup,
  dispatchError,
  onRunAutomation,
  onApplyGroupAction,
  onInspectGroupStudents,
  onOpenReports,
}) => {
  const [openDispatchGroup, setOpenDispatchGroup] = useState<EqualGroupId | null>(null);
  const [copiedDispatch, setCopiedDispatch] = useState(false);

  const activeDispatch = openDispatchGroup ? dispatches[openDispatchGroup] : undefined;
  const activeDispatchGroup = openDispatchGroup
    ? groups.find((g) => g.id === openDispatchGroup)
    : undefined;

  const handleInspectOrDispatch = (groupId: EqualGroupId) => {
    setOpenDispatchGroup(groupId);
    if (!dispatches[groupId]) {
      onApplyGroupAction(groupId);
    }
  };

  const handleCopyDispatch = async (dispatch: AiGroupDispatch) => {
    const fullText = `${dispatch.tituloDocumento}\nDestinatário: ${dispatch.destinatario}\n\nResumo: ${dispatch.resumoNecessidade}\n\n${dispatch.corpoOficio}\n\nPassos de Execução:\n${dispatch.passosExecucao
      .map((p, i) => `${i + 1}. ${p}`)
      .join('\n')}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedDispatch(true);
      setTimeout(() => setCopiedDispatch(false), 2000);
    } catch {
      setCopiedDispatch(false);
    }
  };

  const handleDownloadDispatch = (groupId: EqualGroupId, dispatch: AiGroupDispatch) => {
    const fullText = `# ${dispatch.tituloDocumento}\n\n**Destinatário:** ${dispatch.destinatario}\n\n**Resumo da Necessidade:** ${dispatch.resumoNecessidade}\n\n## Ofício / Despacho\n\n${dispatch.corpoOficio}\n\n## Passos de Execução\n${dispatch.passosExecucao
      .map((p, i) => `${i + 1}. ${p}`)
      .join('\n')}\n`;
    const blob = new Blob([fullText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plano_acao_${groupId.toLowerCase()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const appliedCount = Object.values(appliedGroupIds).filter(Boolean).length;
  const totalStudents = Math.max(1, evaluations.length);
  const highRiskTotal = evaluations.filter((s) => s.nivelRisco === 'Alto Risco').length;

  return (
    <div className="space-y-6">
      {/* Executive Overview & Autonomous Pipeline */}
      <section className="bg-slate-900 border border-slate-800 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-50">
              Decisão Autônoma por Contextos Iguais
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-3xl">
              Os estudantes são organizados pelo <strong className="text-slate-200">mesmo contexto de necessidade</strong>{' '}
              (com tamanhos diferentes conforme a demanda real). Sem intervenção humana, a IA
              analisa os dados, decide prioridades, aciona políticas públicas e emite os ofícios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenReports}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-100 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              Relatórios e Alertas ({aiResult?.alertas.length ?? 0})
            </button>
            <button
              type="button"
              onClick={onRunAutomation}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-500 rounded-md hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {aiLoading ? 'IA Decidindo...' : 'Atualizar Ciclo IA'}
            </button>
          </div>
        </div>

        {/* 3-Step Flow Strip for Presentation Clarity */}
        <div className="py-4 border-b border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-0 md:divide-x md:divide-slate-800 text-xs">
          <div className="md:pr-5">
            <span className="font-mono text-sky-400 font-semibold block">
              01. Diagnóstico Random Forest
            </span>
            <p className="mt-1 text-slate-400 leading-relaxed">
              Calcula o risco individual com indicadores acadêmicos e 4 variáveis sociais do INEP.
            </p>
          </div>
          <div className="md:px-5">
            <span className="font-mono text-amber-400 font-semibold block">
              02. Agrupamento por Contexto
            </span>
            <p className="mt-1 text-slate-400 leading-relaxed">
              Reúne estudantes com necessidades idênticas em 4 frentes operacionais de tamanho real.
            </p>
          </div>
          <div className="md:pl-5">
            <span className="font-mono text-emerald-400 font-semibold block">
              03. Execução Autônoma (Gemini)
            </span>
            <p className="mt-1 text-slate-400 leading-relaxed">
              Define prioridade, seleciona programas do Estado e redige relatórios e ofícios sozinha.
            </p>
          </div>
        </div>

        {/* KPI Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-md">
            <span className="text-xs text-slate-400 block">Estudantes Monitorados</span>
            <span className="mt-1 text-xl font-mono tabular-nums font-semibold text-slate-50 block">
              {evaluations.length}
            </span>
            <span className="mt-0.5 text-[11px] font-mono tabular-nums text-rose-400 block">
              {highRiskTotal} em alto risco
            </span>
          </div>

          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-md">
            <span className="text-xs text-slate-400 block">Alertas e Protocolos IA</span>
            <span className="mt-1 text-xl font-mono tabular-nums font-semibold text-rose-400 block">
              {aiLoading ? '...' : aiResult?.alertas.length ?? 0}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400 block">
              Emitidos automaticamente
            </span>
          </div>

          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-md">
            <span className="text-xs text-slate-400 block">Decisões Aplicadas</span>
            <span className="mt-1 text-xl font-mono tabular-nums font-semibold text-emerald-400 block">
              {aiLoading ? '...' : `${appliedCount} / ${groups.length} grupos`}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400 block">
              Sem ação humana prévia
            </span>
          </div>

          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-md">
            <span className="text-xs text-slate-400 block">Documentos e Ofícios</span>
            <span className="mt-1 text-sm font-semibold text-sky-400 block">
              {aiLoading
                ? 'Gerando automaticamente...'
                : aiResult
                ? 'Prontos para protocolo'
                : 'Aguardando servidor IA'}
            </span>
            <span className="mt-1 text-[11px] text-slate-400 block">
              Cópia e exportação em Markdown
            </span>
          </div>
        </div>

        {/* Visual Distribution Bar Across Contexts */}
        <div className="mt-5 pt-5 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-2.5">
            <span className="font-semibold text-slate-200">
              Distribuição Real dos Estudantes por Contexto
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[11px]">
              {groups.map((g) => (
                <span key={g.id} className={GROUP_THEME[g.id].text}>
                  {g.id} ({GROUP_THEME[g.id].labelShort}): {g.count} ({g.sharePct.toFixed(0)}%)
                </span>
              ))}
            </div>
          </div>

          <div className="w-full h-3 bg-slate-950 rounded-sm overflow-hidden flex border border-slate-800">
            {groups.map((g) => {
              const pct = (g.count / totalStudents) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={g.id}
                  className={`${GROUP_THEME[g.id].bar} h-full transition-all duration-200`}
                  style={{ width: `${pct}%` }}
                  title={`${g.nome}: ${g.count} alunos (${g.sharePct.toFixed(1)}%)`}
                />
              );
            })}
          </div>
        </div>

        {/* AI Error Banner */}
        {aiError ? (
          <div className="mt-5 p-4 rounded-md border border-rose-800/80 bg-rose-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
              <div>
                <p className="font-semibold text-rose-100">
                  Não foi possível concluir o ciclo autônomo com Gemini
                </p>
                <p className="mt-0.5 text-rose-300">{aiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunAutomation}
              className="px-3 py-1.5 text-xs font-medium text-rose-100 bg-rose-900/60 border border-rose-700 rounded-md hover:bg-rose-900 whitespace-nowrap shrink-0"
            >
              Tentar Novamente
            </button>
          </div>
        ) : null}

        {/* AI Executive Analysis & Autonomous Decisions Summary */}
        <div className="mt-5 pt-5 border-t border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-sky-400">
              Análise Automatizada da IA (Padrões Acadêmicos e Sociais INEP)
            </h3>
            {aiLoading && !aiResult ? (
              <div className="mt-2.5 space-y-2 animate-pulse">
                <div className="h-3.5 bg-slate-800 rounded w-5/6" />
                <div className="h-3.5 bg-slate-800 rounded w-4/6" />
              </div>
            ) : aiResult ? (
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {aiResult.analiseGeral}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Aguardando processamento inicial da IA.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-emerald-400">
              Decisões Executadas Automaticamente pela IA
            </h3>
            {aiLoading && !aiResult ? (
              <div className="mt-2.5 space-y-2 animate-pulse">
                <div className="h-3.5 bg-slate-800 rounded w-5/6" />
                <div className="h-3.5 bg-slate-800 rounded w-4/6" />
              </div>
            ) : aiResult ? (
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {aiResult.resumoDecisoesAutonomas}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                As decisões de cada grupo serão aplicadas automaticamente após a análise.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2x2 Context Group Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {groups.map((group) => {
          const theme = GROUP_THEME[group.id];
          const aiGroupAction = aiResult?.acoesPorGrupo.find(
            (a) => a.grupoId === group.id
          );
          const isApplied = Boolean(appliedGroupIds[group.id]);
          const isDispatching = dispatchLoadingGroup === group.id;
          const hasAutoDispatch = Boolean(dispatches[group.id]);

          return (
            <article
              key={group.id}
              className={`bg-slate-900 border border-slate-800 border-t-2 ${theme.topBorder} rounded-lg p-6 flex flex-col justify-between`}
            >
              <div>
                {/* Group Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className={`font-mono tabular-nums font-semibold ${theme.text}`}>
                        {group.count} alunos ({group.sharePct.toFixed(1)}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Risco médio {group.avgRiskPct.toFixed(1)}%
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-50">
                      {group.nome}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isApplied
                        ? 'text-emerald-400'
                        : aiLoading
                        ? 'text-slate-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {isApplied
                      ? 'Decisão aplicada'
                      : aiLoading
                      ? 'IA decidindo...'
                      : 'Aguardando IA'}
                  </span>
                </div>

                {/* Group Metrics */}
                <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Alto Risco</span>
                    <span className="mt-0.5 font-mono tabular-nums font-semibold text-rose-400">
                      {group.highRiskCount} alunos
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Freq. / Média</span>
                    <span className="mt-0.5 font-mono tabular-nums font-semibold text-slate-100">
                      {group.avgFreqPct.toFixed(1)}% · {group.avgNota.toFixed(1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Prioridade IA</span>
                    <span className={`mt-0.5 font-mono font-semibold ${theme.text}`}>
                      {aiGroupAction?.prioridadeExecucao ?? group.prazoPadrao}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">INSE Crítico</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-200">
                      {group.inseCriticoCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Noturno / Transp.</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-200">
                      {group.noturnoCount} / {group.transporteBarreiraCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Distorção ≥2a</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-200">
                      {group.distorcaoCount}
                    </span>
                  </div>
                </div>

                {/* Context Need & Autonomous AI Decision */}
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-200 block">
                      Contexto Comum do Grupo:
                    </span>
                    <p className="mt-0.5 text-slate-400 leading-relaxed">
                      {aiGroupAction?.diagnosticoGrupo ?? group.necessidadePrincipal}
                    </p>
                  </div>

                  <div className="p-4 rounded-md bg-slate-950/75 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`font-semibold ${theme.text}`}>
                        Decisão Autônoma Aplicada pela IA:
                      </p>
                      <span className="text-[11px] font-mono text-slate-400">
                        {group.prazoPadrao}
                      </span>
                    </div>
                    <p className="text-slate-100 font-medium leading-relaxed">
                      {aiGroupAction?.decisaoAutonoma ??
                        aiGroupAction?.acaoPrincipal ??
                        group.acaoBaseRecomendada}
                    </p>
                    {aiGroupAction ? (
                      <>
                        <p className="text-slate-300 leading-relaxed">
                          <strong className="text-slate-200">Critério:</strong>{' '}
                          {aiGroupAction.criterioDecisao}
                        </p>
                        <p className="text-slate-300 leading-relaxed">
                          <strong className="text-slate-200">Pedagógico:</strong>{' '}
                          {aiGroupAction.acaoPedagogica}
                        </p>
                        <p className="text-slate-300 leading-relaxed">
                          <strong className="text-slate-200">Política Pública:</strong>{' '}
                          {aiGroupAction.politicaPublicaAcionar}
                        </p>
                        {aiGroupAction.checklistAcoes.length > 0 ? (
                          <ul className="pt-1 space-y-1 text-slate-400 list-disc pl-4">
                            {aiGroupAction.checklistAcoes.slice(0, 3).map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-slate-400">
                        <strong className="text-slate-200">Rede Pública:</strong>{' '}
                        {group.politicaPublicaChave}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Group Action Buttons */}
              <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleInspectOrDispatch(group.id)}
                  disabled={isDispatching || (aiLoading && !hasAutoDispatch)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-500 rounded-md hover:bg-sky-400 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {isDispatching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {hasAutoDispatch
                    ? 'Consultar Ofício Emitido (IA)'
                    : isDispatching
                    ? 'Gerando Ofício IA...'
                    : 'Gerar Ofício do Grupo'}
                </button>

                <button
                  type="button"
                  onClick={() => onInspectGroupStudents(group.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  Ver {group.count} Alunos
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Group Dispatch Modal */}
      {openDispatchGroup ? (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-sky-400">
                  Despacho Operacional Automatizado · {activeDispatchGroup?.nome}
                </p>
                <h3 className="text-base font-semibold text-slate-50 mt-0.5">
                  {activeDispatch?.tituloDocumento ?? 'Gerando documento oficial pela IA...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpenDispatchGroup(null)}
                aria-label="Fechar despacho"
                className="p-2 text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {dispatchLoadingGroup === openDispatchGroup && !activeDispatch ? (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                  <p>A IA está redigindo o ofício e o plano de execução para este grupo...</p>
                </div>
              ) : dispatchError && !activeDispatch ? (
                <div className="p-4 rounded-md border border-rose-800 bg-rose-950/50 text-rose-200">
                  <p className="font-semibold">Erro ao gerar documento do grupo</p>
                  <p className="mt-1">{dispatchError}</p>
                </div>
              ) : activeDispatch ? (
                <>
                  <div>
                    <span className="font-semibold text-slate-200">Destinatário: </span>
                    <span className="text-slate-300">{activeDispatch.destinatario}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200">Resumo da Necessidade: </span>
                    <span className="text-slate-300">{activeDispatch.resumoNecessidade}</span>
                  </div>
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-md whitespace-pre-wrap text-slate-200 leading-relaxed font-sans">
                    {activeDispatch.corpoOficio}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-200 mb-2">
                      Passos de Execução Imediata:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1.5 text-slate-300">
                      {activeDispatch.passosExecucao.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </>
              ) : null}
            </div>

            {activeDispatch ? (
              <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyDispatch(activeDispatch)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  {copiedDispatch ? 'Copiado' : 'Copiar Ofício'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDispatch(openDispatchGroup, activeDispatch)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-500 rounded-md hover:bg-sky-400 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Baixar Plano (.md)
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
