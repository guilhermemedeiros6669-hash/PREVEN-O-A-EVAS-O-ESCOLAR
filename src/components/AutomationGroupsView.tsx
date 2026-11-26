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

export const AutomationGroupsView: React.FC<AutomationGroupsViewProps> = ({
  groups,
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

  return (
    <div className="space-y-6">
      {/* Automated AI Control & Autonomous Decision Summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Decisão Autônoma com IA por Grupos Iguais (Zero Intervenção Humana)
            </h2>
            <p className="mt-1 text-xs text-slate-500 max-w-3xl">
              Todos os estudantes são divididos em <strong>4 grupos de tamanho igual</strong>. Sem
              depender de aprovação manual, a IA analisa o risco, decide as políticas públicas
              cabíveis, emite alertas, redige o relatório e gera automaticamente os ofícios de cada
              grupo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenReports}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Ver Relatórios e Alertas ({aiResult?.alertas.length ?? 0})
            </button>
            <button
              type="button"
              onClick={onRunAutomation}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {aiLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {aiLoading ? 'IA Decidindo...' : 'Atualizar Ciclo Autônomo'}
            </button>
          </div>
        </div>

        {/* Status Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <span className="text-xs text-slate-500 block">Divisão dos Grupos</span>
            <span className="mt-1 text-lg font-mono tabular-nums font-semibold text-slate-900 block">
              {groups.map((g) => g.count).join(' / ')} alunos
            </span>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <span className="text-xs text-slate-500 block">Alertas e Protocolos IA</span>
            <span className="mt-1 text-lg font-mono tabular-nums font-semibold text-red-700 block">
              {aiLoading ? '...' : aiResult?.alertas.length ?? 0}
            </span>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <span className="text-xs text-slate-500 block">Decisões Autônomas Aplicadas</span>
            <span className="mt-1 text-lg font-mono tabular-nums font-semibold text-emerald-700 block">
              {aiLoading ? '...' : `${appliedCount} / ${groups.length} grupos`}
            </span>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md">
            <span className="text-xs text-slate-500 block">Ofícios e Relatório</span>
            <span className="mt-1 text-sm font-semibold text-slate-900 block">
              {aiLoading
                ? 'Emitindo automaticamente...'
                : aiResult
                ? 'Emitidos pela IA sem ação humana'
                : 'Aguardando servidor IA'}
            </span>
          </div>
        </div>

        {/* AI Error Banner */}
        {aiError ? (
          <div className="mt-5 p-4 rounded-md border border-red-200 bg-red-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-red-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Não foi possível concluir o ciclo autônomo com Gemini</p>
                <p className="mt-0.5 text-red-800">{aiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunAutomation}
              className="px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap shrink-0"
            >
              Tentar Novamente
            </button>
          </div>
        ) : null}

        {/* AI Executive Analysis & Autonomous Decisions Summary */}
        <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Análise Automatizada da IA (Padrões Acadêmicos e Sociais INEP)
            </h3>
            {aiLoading && !aiResult ? (
              <div className="mt-2 space-y-2 animate-pulse">
                <div className="h-3.5 bg-slate-200 rounded w-5/6" />
                <div className="h-3.5 bg-slate-200 rounded w-4/6" />
              </div>
            ) : aiResult ? (
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {aiResult.analiseGeral}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Aguardando processamento inicial da IA.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Decisões Executadas Automaticamente pela IA
            </h3>
            {aiLoading && !aiResult ? (
              <div className="mt-2 space-y-2 animate-pulse">
                <div className="h-3.5 bg-slate-200 rounded w-5/6" />
                <div className="h-3.5 bg-slate-200 rounded w-4/6" />
              </div>
            ) : aiResult ? (
              <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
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

      {/* Symmetrical 2x2 Grid of Equal Groups */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {groups.map((group) => {
          const aiGroupAction = aiResult?.acoesPorGrupo.find(
            (a) => a.grupoId === group.id
          );
          const isApplied = Boolean(appliedGroupIds[group.id]);
          const isDispatching = dispatchLoadingGroup === group.id;
          const hasAutoDispatch = Boolean(dispatches[group.id]);

          return (
            <article
              key={group.id}
              className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
            >
              <div>
                {/* Group Header */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {group.count} alunos ({group.sharePct.toFixed(0)}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Risco médio {group.avgRiskPct.toFixed(1)}%</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      {group.nome}
                    </h3>
                  </div>

                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isApplied
                        ? 'text-emerald-700'
                        : aiLoading
                        ? 'text-slate-500'
                        : 'text-amber-700'
                    }`}
                  >
                    {isApplied
                      ? 'Decisão aplicada pela IA'
                      : aiLoading
                      ? 'IA decidindo...'
                      : 'Aguardando ciclo IA'}
                  </span>
                </div>

                {/* Equal Group Need Indicators */}
                <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Alto Risco</span>
                    <span className="mt-0.5 font-mono tabular-nums font-semibold text-red-700">
                      {group.highRiskCount} alunos
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Freq. / Média</span>
                    <span className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                      {group.avgFreqPct.toFixed(1)}% · {group.avgNota.toFixed(1)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Prioridade IA</span>
                    <span className="mt-0.5 font-mono font-semibold text-slate-900">
                      {aiGroupAction?.prioridadeExecucao ?? group.prazoPadrao}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">INSE Crítico</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-800">
                      {group.inseCriticoCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Noturno / Transp.</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-800">
                      {group.noturnoCount} / {group.transporteBarreiraCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Distorção ≥2a</span>
                    <span className="mt-0.5 font-mono tabular-nums font-medium text-slate-800">
                      {group.distorcaoCount}
                    </span>
                  </div>
                </div>

                {/* Need & Autonomous AI Decision */}
                <div className="mt-4 pt-4 border-t border-slate-200 space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Necessidade Predominante:
                    </span>
                    <p className="mt-0.5 text-slate-600 leading-relaxed">
                      {aiGroupAction?.diagnosticoGrupo ?? group.necessidadePrincipal}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">
                        Decisão Autônoma Aplicada pela IA:
                      </p>
                      <span className="text-[11px] font-mono text-slate-500">
                        {group.prazoPadrao}
                      </span>
                    </div>
                    <p className="text-slate-900 font-medium leading-relaxed">
                      {aiGroupAction?.decisaoAutonoma ??
                        aiGroupAction?.acaoPrincipal ??
                        group.acaoBaseRecomendada}
                    </p>
                    {aiGroupAction ? (
                      <>
                        <p className="text-slate-700 leading-relaxed">
                          <strong>Critério:</strong> {aiGroupAction.criterioDecisao}
                        </p>
                        <p className="text-slate-700 leading-relaxed">
                          <strong>Pedagógico:</strong> {aiGroupAction.acaoPedagogica}
                        </p>
                        <p className="text-slate-700 leading-relaxed">
                          <strong>Política Pública:</strong> {aiGroupAction.politicaPublicaAcionar}
                        </p>
                        {aiGroupAction.checklistAcoes.length > 0 ? (
                          <ul className="pt-1 space-y-1 text-slate-700 list-disc pl-4">
                            {aiGroupAction.checklistAcoes.slice(0, 3).map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ul>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-slate-600">
                        <strong>Rede Pública:</strong> {group.politicaPublicaChave}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Group Inspection Buttons */}
              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleInspectOrDispatch(group.id)}
                  disabled={isDispatching || (aiLoading && !hasAutoDispatch)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  Ver {group.count} Alunos
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Group Dispatch Modal / Panel when applying an action */}
      {openDispatchGroup ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  Despacho Operacional Automatizado · {activeDispatchGroup?.nome}
                </p>
                <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                  {activeDispatch?.tituloDocumento ?? 'Gerando documento oficial pela IA...'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpenDispatchGroup(null)}
                aria-label="Fechar despacho"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {dispatchLoadingGroup === openDispatchGroup && !activeDispatch ? (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-600">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-900" />
                  <p>A IA está redigindo o ofício e o plano de execução para este grupo...</p>
                </div>
              ) : dispatchError && !activeDispatch ? (
                <div className="p-4 rounded-md border border-red-200 bg-red-50 text-red-900">
                  <p className="font-semibold">Erro ao gerar documento do grupo</p>
                  <p className="mt-1">{dispatchError}</p>
                </div>
              ) : activeDispatch ? (
                <>
                  <div>
                    <span className="font-semibold text-slate-900">Destinatário: </span>
                    <span className="text-slate-700">{activeDispatch.destinatario}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">Resumo da Necessidade: </span>
                    <span className="text-slate-700">{activeDispatch.resumoNecessidade}</span>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md whitespace-pre-wrap text-slate-800 leading-relaxed font-sans">
                    {activeDispatch.corpoOficio}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 mb-2">
                      Passos de Execução Imediata:
                    </p>
                    <ol className="list-decimal pl-5 space-y-1.5 text-slate-700">
                      {activeDispatch.passosExecucao.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </>
              ) : null}
            </div>

            {activeDispatch ? (
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyDispatch(activeDispatch)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  {copiedDispatch ? 'Copiado' : 'Copiar Ofício'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDispatch(openDispatchGroup, activeDispatch)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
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
