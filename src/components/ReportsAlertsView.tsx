import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { AiAutomationResult } from '../ml/types';

interface ReportsAlertsViewProps {
  aiResult: AiAutomationResult | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAutomation: () => void;
  onInspectStudent: (studentId: string) => void;
}

type SeverityFilter = 'Todos' | 'Crítico' | 'Atenção' | 'Preventivo';

function normalizeSeverity(sev: string): 'Crítico' | 'Atenção' | 'Preventivo' {
  const lower = sev.toLowerCase();
  if (lower.includes('crít') || lower.includes('crit') || lower.includes('alto')) {
    return 'Crítico';
  }
  if (lower.includes('aten') || lower.includes('méd') || lower.includes('med')) {
    return 'Atenção';
  }
  return 'Preventivo';
}

export const ReportsAlertsView: React.FC<ReportsAlertsViewProps> = ({
  aiResult,
  aiLoading,
  aiError,
  onRunAutomation,
  onInspectStudent,
}) => {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('Todos');
  const [copiedReport, setCopiedReport] = useState(false);

  const filteredAlerts = useMemo(() => {
    if (!aiResult) return [];
    if (severityFilter === 'Todos') return aiResult.alertas;
    return aiResult.alertas.filter(
      (a) => normalizeSeverity(a.severidade) === severityFilter
    );
  }, [aiResult, severityFilter]);

  const handleCopyReport = async () => {
    if (!aiResult) return;
    const text = `# Relatório Automatizado de Combate à Evasão Escolar\n\n## Análise Executiva\n${aiResult.analiseGeral}\n\n## Decisões Autônomas Aplicadas\n${aiResult.resumoDecisoesAutonomas}\n\n## Relatório Pedagógico e Intersetorial\n${aiResult.relatorioExecutivo}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      setCopiedReport(false);
    }
  };

  const handleDownloadReport = () => {
    if (!aiResult) return;
    const text = `# Relatório Automatizado de Combate à Evasão Escolar (INEP)\n\n## Análise Executiva\n${aiResult.analiseGeral}\n\n## Decisões Autônomas Aplicadas\n${aiResult.resumoDecisoesAutonomas}\n\n## Alertas Prioritários\n${aiResult.alertas
      .map(
        (a) =>
          `- **[${a.severidade}] ${a.titulo}** (${a.grupoId} · Prazo: ${a.prazo}): ${a.decisaoTomada} | Protocolo: ${a.protocoloAcionado} | Alunos: ${a.alunosAfetados.join(', ')}`
      )
      .join('\n')}\n\n## Relatório Pedagógico e Intersetorial\n${aiResult.relatorioExecutivo}\n`;

    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio_ia_evasao_escolar.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-50">
            Central de Alertas Automáticos e Relatórios (IA Gemini)
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Alertas priorizados por contexto de necessidade e relatório institucional completo para
            Direção, CRAS, SEDUC e Conselho Tutelar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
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
            {aiLoading ? 'Atualizando IA...' : 'Atualizar Alertas e Relatório'}
          </button>
        </div>
      </section>

      {aiError ? (
        <div className="p-4 rounded-lg border border-rose-800/80 bg-rose-950/40 flex items-center justify-between gap-4 text-xs text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-rose-100">
                Erro ao gerar alertas e relatório via Gemini
              </p>
              <p className="mt-0.5 text-rose-300">{aiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAutomation}
            className="px-3 py-1.5 font-medium bg-rose-900/60 border border-rose-700 rounded hover:bg-rose-900 whitespace-nowrap"
          >
            Tentar Novamente
          </button>
        </div>
      ) : null}

      {aiLoading && !aiResult ? (
        <section className="bg-slate-900 border border-slate-800 rounded-lg p-10 text-center text-xs text-slate-300 space-y-3">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-400" />
          <p>Gerando alertas automáticos e relatório pedagógico completo com Gemini...</p>
        </section>
      ) : aiResult ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Automated Alerts */}
          <section className="xl:col-span-5 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-50">
                Alertas Automáticos ({filteredAlerts.length})
              </h3>
              <div className="mt-3 flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-md overflow-x-auto">
                {(['Todos', 'Crítico', 'Atenção', 'Preventivo'] as SeverityFilter[]).map(
                  (sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        severityFilter === sev
                          ? 'bg-slate-800 text-slate-50'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {sev}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-800 max-h-[680px] overflow-y-auto">
              {filteredAlerts.map((alert, idx) => {
                const norm = normalizeSeverity(alert.severidade);
                const sevColor =
                  norm === 'Crítico'
                    ? 'text-rose-400'
                    : norm === 'Atenção'
                    ? 'text-amber-400'
                    : 'text-emerald-400';

                return (
                  <div key={idx} className="p-5 text-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold ${sevColor}`}>
                        {norm} · {alert.grupoId}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        Prazo: {alert.prazo}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-50">{alert.titulo}</h4>
                    <p className="text-slate-300 leading-relaxed">{alert.acaoImediata}</p>
                    <div className="p-3 rounded bg-slate-950/75 border border-slate-800 space-y-1">
                      <p className="text-slate-200">
                        <strong className="text-emerald-400">Decisão autônoma da IA:</strong>{' '}
                        {alert.decisaoTomada}
                      </p>
                      <p className="text-slate-300">
                        <strong className="text-sky-400">Protocolo acionado:</strong>{' '}
                        {alert.protocoloAcionado}
                      </p>
                    </div>

                    {alert.alunosAfetados.length > 0 ? (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {alert.alunosAfetados.slice(0, 6).map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onInspectStudent(id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-sky-300 bg-slate-950 border border-slate-800 hover:border-sky-500/60 hover:text-sky-200 rounded transition-colors"
                          >
                            <span>{id}</span>
                            <ArrowRight className="w-2.5 h-2.5" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Complete Report */}
          <section className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-50">
                  Relatório Pedagógico e Intersetorial Automatizado
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Documento consolidado pela IA com decisões autônomas já aplicadas.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 whitespace-nowrap"
                >
                  {copiedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copiar
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-sky-500 rounded-md hover:bg-sky-400 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Baixar (.md)
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[680px] overflow-y-auto">
              <div>
                <h4 className="text-xs font-semibold text-sky-400 mb-1.5">
                  Análise Executiva
                </h4>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {aiResult.analiseGeral}
                </p>
              </div>

              {aiResult.resumoDecisoesAutonomas ? (
                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-semibold text-emerald-400 mb-1.5">
                    Decisões Autônomas Aplicadas pela IA
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    {aiResult.resumoDecisoesAutonomas}
                  </p>
                </div>
              ) : null}

              <div className="pt-4 border-t border-slate-800">
                <h4 className="text-xs font-semibold text-slate-400 mb-2">
                  Relatório Completo
                </h4>
                <div className="text-xs sm:text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {aiResult.relatorioExecutivo}
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};
