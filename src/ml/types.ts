export type FeatureKey =
  | 'Frequencia_Pct'
  | 'Media_Notas'
  | 'Faltas_Consecutivas'
  | 'Historico_Reprovacoes'
  | 'Distorcao_Idade_Serie'
  | 'Turno_Noturno'
  | 'INSE_Nivel'
  | 'Barreira_Transporte';

export type FeatureCategory = 'Acadêmico' | 'Social (INEP)';

export type RiskLevel = 'Alto Risco' | 'Risco Médio' | 'Baixo Risco';

export type EqualGroupId = 'G1' | 'G2' | 'G3' | 'G4';

export interface PublicPolicyAction {
  programa: string;
  orgao: string;
  esfera: 'Federal / Estadual' | 'Municipal / Intersetorial' | 'Sistema de Garantia';
  comoAcionar: string;
}

export interface InterventionPlan {
  objetivo: string;
  acaoPedagogica: string;
  articulacaoSocial: string;
  prazo: string;
  responsavel: string;
  politicasPublicas: PublicPolicyAction[];
}

export interface StudentRecord {
  ID_Aluno: string;
  Serie_Etapa: string;
  Idade: number;
  Frequencia_Pct: number;
  Media_Notas: number;
  Faltas_Consecutivas: number;
  Historico_Reprovacoes: number;
  Distorcao_Idade_Serie: number;
  Turno_Noturno: 0 | 1;
  INSE_Nivel: number;
  Barreira_Transporte: 0 | 1 | 2;
  Status_Evasao: 0 | 1;
}

export interface StudentEvaluation extends StudentRecord {
  probabilidadeRisco: number;
  riscoPct: number;
  nivelRisco: RiskLevel;
  fatorCritico: FeatureKey;
  categoriaFatorCritico: FeatureCategory;
  motivoPrincipal: string;
  contribuicoesPct: Record<FeatureKey, number>;
  planoIntervencao: InterventionPlan;
  grupoId: EqualGroupId;
  grupoNome: string;
  isManual?: boolean;
}

export interface EqualGroupSummary {
  id: EqualGroupId;
  nome: string;
  necessidadePrincipal: string;
  acaoBaseRecomendada: string;
  politicaPublicaChave: string;
  prazoPadrao: string;
  count: number;
  sharePct: number;
  avgRiskPct: number;
  highRiskCount: number;
  mediumRiskCount: number;
  avgFreqPct: number;
  avgNota: number;
  noturnoCount: number;
  inseCriticoCount: number;
  transporteBarreiraCount: number;
  distorcaoCount: number;
  studentIds: string[];
}

export interface AiAlert {
  titulo: string;
  severidade: string;
  grupoId: string;
  alunosAfetados: string[];
  acaoImediata: string;
  decisaoTomada: string;
  protocoloAcionado: string;
  prazo: string;
}

export interface AiGroupDispatch {
  tituloDocumento: string;
  destinatario: string;
  resumoNecessidade: string;
  corpoOficio: string;
  passosExecucao: string[];
}

export interface AiGroupAction {
  grupoId: string;
  prioridadeExecucao: string;
  criterioDecisao: string;
  decisaoAutonoma: string;
  diagnosticoGrupo: string;
  acaoPrincipal: string;
  acaoPedagogica: string;
  politicaPublicaAcionar: string;
  checklistAcoes: string[];
  despachoAutomatico: AiGroupDispatch;
}

export interface AiAutomationResult {
  analiseGeral: string;
  resumoDecisoesAutonomas: string;
  alertas: AiAlert[];
  relatorioExecutivo: string;
  acoesPorGrupo: AiGroupAction[];
}

export interface ConfusionMatrix {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface GlobalFeatureImportance {
  feature: FeatureKey;
  label: string;
  category: FeatureCategory;
  importancePct: number;
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  trainSize: number;
  testSize: number;
  dropoutRatePct: number;
  socialWeightSharePct: number;
  confusionMatrix: ConfusionMatrix;
  globalImportance: GlobalFeatureImportance[];
}
