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
    const text = `# Relatório Automatizado de Combate à Evasão Escolar\n\n## Análise Executiva\n${aiResult.analiseGeral}\n\n## Relatório Pedagógico e Intersetorial\n${aiResult.relatorioExecutivo}`;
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
    const text = `# Relatório Automatizado de Combate à Evasão Escolar (INEP)\n\n## Análise Executiva\n${aiResult.analiseGeral}\n\n## Alertas Prioritários\n${aiResult.alertas
      .map(
        (a) =>
          `- **[${a.severidade}] ${a.titulo}** (${a.grupoId} · Prazo: ${a.prazo}): ${a.acaoImediata} | Alunos: ${a.alunosAfetados.join(', ')}`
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
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Central de Alertas Automáticos e Relatórios (IA Gemini)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Alertas priorizados por contexto de necessidade e relatório institucional completo para
            Direção, CRAS, SEDUC e Conselho Tutelar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRunAutomation}
            disabled={aiLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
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
        <div className="p-4 rounded-lg border border-red-200 bg-red-50/70 flex items-center justify-between gap-4 text-xs text-red-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Erro ao gerar alertas e relatório via Gemini</p>
              <p className="mt-0.5">{aiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRunAutomation}
            className="px-3 py-1.5 font-medium bg-white border border-red-200 rounded hover:bg-red-50 whitespace-nowrap"
          >
            Tentar Novamente
          </button>
        </div>
      ) : null}

      {aiLoading && !aiResult ? (
        <section className="bg-white border border-slate-200 rounded-lg p-10 text-center text-xs text-slate-600 space-y-3">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-900" />
          <p>Gerando alertas automáticos e relatório pedagógico completo com Gemini...</p>
        </section>
      ) : aiResult ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Automated Alerts */}
          <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">
                Alertas Automáticos ({filteredAlerts.length})
              </h3>
              <div className="mt-3 flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
                {(['Todos', 'Crítico', 'Atenção', 'Preventivo'] as SeverityFilter[]).map(
                  (sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        severityFilter === sev
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sev}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-200 max-h-[680px] overflow-y-auto">
              {filteredAlerts.map((alert, idx) => {
                const norm = normalizeSeverity(alert.severidade);
                const sevColor =
                  norm === 'Crítico'
                    ? 'text-red-700'
                    : norm === 'Atenção'
                    ? 'text-amber-700'
                    : 'text-emerald-700';

                return (
                  <div key={idx} className="p-5 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-semibold ${sevColor}`}>
                        {norm} · {alert.grupoId}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        Prazo: {alert.prazo}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{alert.titulo}</h4>
                    <p className="text-slate-700 leading-relaxed">{alert.acaoImediata}</p>
                    <div className="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1">
                      <p className="text-slate-900">
                        <strong>Decisão autônoma da IA:</strong> {alert.decisaoTomada}
                      </p>
                      <p className="text-slate-700">
                        <strong>Protocolo acionado:</strong> {alert.protocoloAcionado}
                      </p>
                    </div>

                    {alert.alunosAfetados.length > 0 ? (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {alert.alunosAfetados.slice(0, 6).map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onInspectStudent(id)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono text-slate-800 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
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
          <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Relatório Pedagógico e Intersetorial Automatizado
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Documento consolidado pela IA com decisões autônomas já aplicadas.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  {copiedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Imprimir / PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Baixar (.md)
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[680px] overflow-y-auto">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                  Análise Executiva
                </h4>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {aiResult.analiseGeral}
                </p>
              </div>

              {aiResult.resumoDecisoesAutonomas ? (
                <div className="pt-4 border-t border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-500 mb-1.5">
                    Decisões Autônomas Aplicadas pela IA
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                    {aiResult.resumoDecisoesAutonomas}
                  </p>
                </div>
              ) : null}

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-500 mb-2">
                  Relatório Completo
                </h4>
                <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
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
