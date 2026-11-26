import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BellRing,
  Code2,
  Landmark,
  Layers,
  LayoutDashboard,
  Menu,
  UserPlus,
  X,
} from 'lucide-react';
import { AutomationGroupsView } from './components/AutomationGroupsView';
import { ModelPerformanceView } from './components/ModelPerformanceView';
import { PublicPoliciesView } from './components/PublicPoliciesView';
import { PythonCodeView } from './components/PythonCodeView';
import { ReportsAlertsView } from './components/ReportsAlertsView';
import { RiskRosterView } from './components/RiskRosterView';
import { StudentEvaluatorView } from './components/StudentEvaluatorView';
import { generateInepSimulatedStudents } from './ml/dataset';
import { assignContextGroups } from './ml/equalGroups';
import { evaluateSingleStudent, trainAndEvaluatePipeline } from './ml/randomForest';
import {
  AiAutomationResult,
  AiGroupDispatch,
  EqualGroupId,
  StudentRecord,
} from './ml/types';

type NavTab =
  | 'groups'
  | 'reports'
  | 'roster'
  | 'evaluate'
  | 'policies'
  | 'model'
  | 'python';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'groups', label: 'Grupos & Automação IA', icon: Layers },
  { id: 'reports', label: 'Relatórios e Alertas', icon: BellRing },
  { id: 'roster', label: 'Painel por Aluno', icon: LayoutDashboard },
  { id: 'evaluate', label: 'Avaliar Aluno', icon: UserPlus },
  { id: 'policies', label: 'Políticas Públicas', icon: Landmark },
  { id: 'model', label: 'Modelo e Dados', icon: BarChart3 },
  { id: 'python', label: 'Código Python & Colab', icon: Code2 },
];

const TAB_TITLES: Record<NavTab, string> = {
  groups: 'Grupos por Contexto Igual & Decisão Autônoma (IA)',
  reports: 'Central de Alertas Automáticos e Relatórios',
  roster: 'Painel Individual de Risco INEP',
  evaluate: 'Simular / Avaliar Estudante',
  policies: 'Rede de Políticas Públicas e Sociais',
  model: 'Peso Preditivo e Microdados INEP',
  python: 'Código Modular em Python (Streamlit)',
};

const INITIAL_APPLIED_GROUPS: Record<EqualGroupId, boolean> = {
  G1: false,
  G2: false,
  G3: false,
  G4: false,
};

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('groups');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seed, setSeed] = useState(42);
  const [manualStudents, setManualStudents] = useState<StudentRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [rosterGroupFilter, setRosterGroupFilter] = useState<'Todos' | EqualGroupId>('Todos');

  const [aiResult, setAiResult] = useState<AiAutomationResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [appliedGroupIds, setAppliedGroupIds] = useState<Record<EqualGroupId, boolean>>(
    INITIAL_APPLIED_GROUPS
  );
  const [dispatches, setDispatches] = useState<Partial<Record<EqualGroupId, AiGroupDispatch>>>({});
  const [dispatchLoadingGroup, setDispatchLoadingGroup] = useState<EqualGroupId | null>(null);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const automationRequestSeq = useRef(0);

  const simulatedDataset = useMemo(
    () => generateInepSimulatedStudents(260, seed),
    [seed]
  );

  const pipeline = useMemo(
    () => trainAndEvaluatePipeline(simulatedDataset, seed),
    [simulatedDataset, seed]
  );

  const rawEvaluations = useMemo(() => {
    const manualEvals = manualStudents.map((s) =>
      evaluateSingleStudent(s, pipeline.model, true)
    );
    return [...manualEvals, ...pipeline.evaluations];
  }, [manualStudents, pipeline]);

  const { groupedEvaluations, groupSummaries } = useMemo(
    () => assignContextGroups(rawEvaluations),
    [rawEvaluations]
  );

  const runAiAutomation = useCallback(async () => {
    const reqId = ++automationRequestSeq.current;
    setAiLoading(true);
    setAiError(null);

    const highRiskTotal = groupedEvaluations.filter(
      (s) => s.nivelRisco === 'Alto Risco'
    ).length;
    const mediumRiskTotal = groupedEvaluations.filter(
      (s) => s.nivelRisco === 'Risco Médio'
    ).length;

    const summaryMetrics = {
      totalEstudantes: groupedEvaluations.length,
      altoRisco: highRiskTotal,
      riscoMedio: mediumRiskTotal,
      acuraciaRandomForestPct: Number((pipeline.metrics.accuracy * 100).toFixed(1)),
      pesoVariaveisSociaisPct: pipeline.metrics.socialWeightSharePct,
      principaisVariaveis: pipeline.metrics.globalImportance.slice(0, 5).map((v) => ({
        variavel: v.label,
        categoria: v.category,
        pesoPct: v.importancePct,
      })),
    };

    const groupsPayload = groupSummaries.map((g) => ({
      grupoId: g.id,
      nome: g.nome,
      quantidadeAlunos: g.count,
      percentualEscola: g.sharePct,
      riscoMedioPct: g.avgRiskPct,
      altoRiscoNoGrupo: g.highRiskCount,
      frequenciaMediaPct: g.avgFreqPct,
      mediaNotas: g.avgNota,
      turnoNoturno: g.noturnoCount,
      inseCritico: g.inseCriticoCount,
      barreiraTransporte: g.transporteBarreiraCount,
      distorcaoIdadeSerie: g.distorcaoCount,
      necessidadeBase: g.necessidadePrincipal,
      politicaPublicaChave: g.politicaPublicaChave,
    }));

    const topCriticalStudents = groupedEvaluations.slice(0, 12).map((s) => ({
      id: s.ID_Aluno,
      serie: s.Serie_Etapa,
      grupoId: s.grupoId,
      riscoPct: s.riscoPct,
      nivelRisco: s.nivelRisco,
      motivoPrincipal: s.motivoPrincipal,
      frequenciaPct: s.Frequencia_Pct,
      mediaNotas: s.Media_Notas,
      distorcaoAnos: s.Distorcao_Idade_Serie,
      turnoNoturno: s.Turno_Noturno === 1,
      inseNivel: s.INSE_Nivel,
      barreiraTransporte: s.Barreira_Transporte,
    }));

    try {
      const response = await fetch('/api/ai/automate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summaryMetrics,
          groups: groupsPayload,
          topCriticalStudents,
        }),
      });

      const payload = await response.json();
      if (reqId !== automationRequestSeq.current) return;

      if (!response.ok) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : `Erro HTTP ${response.status} ao processar automação IA.`
        );
      }

      const result = payload as AiAutomationResult;
      const autoApplied: Record<EqualGroupId, boolean> = {
        G1: false,
        G2: false,
        G3: false,
        G4: false,
      };
      const autoDispatches: Partial<Record<EqualGroupId, AiGroupDispatch>> = {};

      for (const action of result.acoesPorGrupo ?? []) {
        const gid = action.grupoId as EqualGroupId;
        if (gid === 'G1' || gid === 'G2' || gid === 'G3' || gid === 'G4') {
          autoApplied[gid] = true;
          if (action.despachoAutomatico) {
            autoDispatches[gid] = action.despachoAutomatico;
          }
        }
      }

      setAiResult(result);
      setDispatches(autoDispatches);
      setAppliedGroupIds(autoApplied);
    } catch (err: unknown) {
      if (reqId !== automationRequestSeq.current) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Falha de comunicação com o servidor de IA.';
      setAiError(msg);
    } finally {
      if (reqId === automationRequestSeq.current) {
        setAiLoading(false);
      }
    }
  }, [groupedEvaluations, groupSummaries, pipeline.metrics]);

  useEffect(() => {
    void runAiAutomation();
  }, [runAiAutomation]);

  const handleApplyGroupAction = async (groupId: EqualGroupId) => {
    const group = groupSummaries.find((g) => g.id === groupId);
    if (!group) return;

    setDispatchLoadingGroup(groupId);
    setDispatchError(null);

    const aiGroupAction = aiResult?.acoesPorGrupo.find((a) => a.grupoId === groupId);
    const sampleStudents = groupedEvaluations
      .filter((s) => s.grupoId === groupId)
      .slice(0, 8)
      .map((s) => ({
        id: s.ID_Aluno,
        serie: s.Serie_Etapa,
        riscoPct: s.riscoPct,
        motivoPrincipal: s.motivoPrincipal,
        frequenciaPct: s.Frequencia_Pct,
        mediaNotas: s.Media_Notas,
        distorcaoAnos: s.Distorcao_Idade_Serie,
        turnoNoturno: s.Turno_Noturno === 1,
        inseNivel: s.INSE_Nivel,
        barreiraTransporte: s.Barreira_Transporte,
      }));

    try {
      const response = await fetch('/api/ai/dispatch-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          group: {
            ...group,
            aiDiagnostico: aiGroupAction?.diagnosticoGrupo,
            aiAcaoPrincipal: aiGroupAction?.acaoPrincipal,
            aiAcaoPedagogica: aiGroupAction?.acaoPedagogica,
            aiPoliticaPublica: aiGroupAction?.politicaPublicaAcionar,
          },
          sampleStudents,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : `Erro HTTP ${response.status} ao gerar ofício do grupo.`
        );
      }

      setDispatches((prev) => ({
        ...prev,
        [groupId]: payload as AiGroupDispatch,
      }));
      setAppliedGroupIds((prev) => ({
        ...prev,
        [groupId]: true,
      }));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao aplicar ação operacional do grupo.';
      setDispatchError(msg);
    } finally {
      setDispatchLoadingGroup(null);
    }
  };

  const effectiveSelectedId = useMemo(() => {
    if (
      selectedStudentId &&
      groupedEvaluations.some((e) => e.ID_Aluno === selectedStudentId)
    ) {
      return selectedStudentId;
    }
    return groupedEvaluations[0]?.ID_Aluno ?? '';
  }, [groupedEvaluations, selectedStudentId]);

  const nextSuggestedId = useMemo(() => {
    return `INEP-${2026001 + simulatedDataset.length + manualStudents.length}`;
  }, [simulatedDataset.length, manualStudents.length]);

  const handleAddStudent = (student: StudentRecord) => {
    setManualStudents((prev) => [student, ...prev]);
    setSelectedStudentId(student.ID_Aluno);
    setAppliedGroupIds(INITIAL_APPLIED_GROUPS);
    setDispatches({});
  };

  const handleRegenerate = () => {
    setSeed((prev) => prev + 17);
    setSelectedStudentId('');
    setAppliedGroupIds(INITIAL_APPLIED_GROUPS);
    setDispatches({});
  };

  const handleInspectStudent = (id: string) => {
    setSelectedStudentId(id);
    setRosterGroupFilter('Todos');
    setActiveTab('roster');
  };

  const handleInspectGroupStudents = (groupId: EqualGroupId) => {
    setRosterGroupFilter(groupId);
    const firstInGroup = groupedEvaluations.find((s) => s.grupoId === groupId);
    if (firstInGroup) {
      setSelectedStudentId(firstInGroup.ID_Aluno);
    }
    setActiveTab('roster');
  };

  const handleExportCsv = () => {
    const headers = [
      'ID_Aluno',
      'Grupo_Igual',
      'Grupo_Nome',
      'Acao_Grupo_Aplicada',
      'Serie_Etapa',
      'Idade',
      'Nivel_Risco',
      'Risco_Evasao_Pct',
      'Origem_Fator',
      'Motivo_Principal',
      'Frequencia_Pct',
      'Media_Notas',
      'Faltas_Consecutivas',
      'Historico_Reprovacoes',
      'Distorcao_Idade_Serie',
      'Turno_Noturno',
      'INSE_Nivel',
      'Barreira_Transporte',
      'Plano_Objetivo',
      'Plano_Acao_Pedagogica',
      'Plano_Articulacao_Social',
      'Plano_Prazo',
      'Plano_Responsavel',
    ];
    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = groupedEvaluations.map((e) =>
      [
        e.ID_Aluno,
        e.grupoId,
        e.grupoNome,
        appliedGroupIds[e.grupoId] ? 'Sim' : 'Pendente',
        e.Serie_Etapa,
        e.Idade,
        e.nivelRisco,
        e.riscoPct.toFixed(1),
        e.categoriaFatorCritico,
        e.motivoPrincipal,
        e.Frequencia_Pct.toFixed(1),
        e.Media_Notas.toFixed(1),
        e.Faltas_Consecutivas,
        e.Historico_Reprovacoes,
        e.Distorcao_Idade_Serie,
        e.Turno_Noturno,
        e.INSE_Nivel,
        e.Barreira_Transporte,
        e.planoIntervencao.objetivo,
        e.planoIntervencao.acaoPedagogica,
        e.planoIntervencao.articulacaoSocial,
        e.planoIntervencao.prazo,
        e.planoIntervencao.responsavel,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'plano_intervencao_grupos_evasao_inep.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const navigateTo = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-800 bg-slate-900">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <span className="text-base font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
            Sentinela Escolar
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
          Automação IA · Contextos iguais (INEP + Random Forest).
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-slate-900 border-r border-slate-800 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="text-base font-bold tracking-tight text-slate-50 whitespace-nowrap">
                Sentinela Escolar
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-2 text-slate-400 hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap hidden sm:inline">
                Coordenação Pedagógica
              </span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-100 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab === 'evaluate' ? (
              <button
                type="button"
                onClick={() => navigateTo('groups')}
                className="px-4 py-2 text-xs font-medium text-slate-100 bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Voltar aos Grupos
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateTo('evaluate')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-500 rounded-md hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Avaliar Novo Aluno
              </button>
            )}
          </div>
        </header>

        {/* Viewport Container */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'groups' ? (
            <AutomationGroupsView
              groups={groupSummaries}
              evaluations={groupedEvaluations}
              aiResult={aiResult}
              aiLoading={aiLoading}
              aiError={aiError}
              appliedGroupIds={appliedGroupIds}
              dispatches={dispatches}
              dispatchLoadingGroup={dispatchLoadingGroup}
              dispatchError={dispatchError}
              onRunAutomation={() => void runAiAutomation()}
              onApplyGroupAction={(gid) => void handleApplyGroupAction(gid)}
              onInspectGroupStudents={handleInspectGroupStudents}
              onOpenReports={() => navigateTo('reports')}
            />
          ) : null}

          {activeTab === 'reports' ? (
            <ReportsAlertsView
              aiResult={aiResult}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAutomation={() => void runAiAutomation()}
              onInspectStudent={handleInspectStudent}
            />
          ) : null}

          {activeTab === 'roster' ? (
            <RiskRosterView
              evaluations={groupedEvaluations}
              groups={groupSummaries}
              metrics={pipeline.metrics}
              selectedId={effectiveSelectedId}
              groupFilter={rosterGroupFilter}
              appliedGroupIds={appliedGroupIds}
              onGroupFilterChange={setRosterGroupFilter}
              onSelectId={setSelectedStudentId}
              onNavigateToAdd={() => navigateTo('evaluate')}
              onNavigateToPolicies={() => navigateTo('policies')}
              onExportCsv={handleExportCsv}
            />
          ) : null}

          {activeTab === 'evaluate' ? (
            <StudentEvaluatorView
              model={pipeline.model}
              nextSuggestedId={nextSuggestedId}
              onAddStudent={handleAddStudent}
            />
          ) : null}

          {activeTab === 'policies' ? (
            <PublicPoliciesView
              evaluations={groupedEvaluations}
              onInspectStudent={handleInspectStudent}
            />
          ) : null}

          {activeTab === 'model' ? (
            <ModelPerformanceView
              metrics={pipeline.metrics}
              dataset={simulatedDataset}
              seed={seed}
              onRegenerateDataset={handleRegenerate}
            />
          ) : null}

          {activeTab === 'python' ? <PythonCodeView /> : null}
        </main>
      </div>
    </div>
  );
}

export default App;
