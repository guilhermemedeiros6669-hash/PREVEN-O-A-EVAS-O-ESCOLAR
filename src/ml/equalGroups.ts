import { EqualGroupId, EqualGroupSummary, StudentEvaluation } from './types';

interface GroupDefinition {
  id: EqualGroupId;
  nome: string;
  necessidadePrincipal: string;
  acaoBaseRecomendada: string;
  politicaPublicaChave: string;
  prazoPadrao: string;
}

export const EQUAL_GROUP_DEFINITIONS: Record<EqualGroupId, GroupDefinition> = {
  G1: {
    id: 'G1',
    nome: 'Grupo 1 · Proteção Social e Turno Noturno',
    necessidadePrincipal:
      'Vulnerabilidade socioeconômica (INSE I–II), pressão de renda e conciliação com Turno Noturno.',
    acaoBaseRecomendada:
      'Encaminhamento coletivo ao CRAS (CadÚnico, Pé-de-Meia, Bolsa Família), jantar escolar (PNAE) e flexibilização noturna.',
    politicaPublicaChave: 'CRAS / CadÚnico · Pé-de-Meia · PNAE Noturno · Jovem Aprendiz',
    prazoPadrao: 'Até 72h',
  },
  G2: {
    id: 'G2',
    nome: 'Grupo 2 · Busca Ativa e Transporte Escolar',
    necessidadePrincipal:
      'Faltas consecutivas, baixa assiduidade e barreiras territoriais de deslocamento casa–escola.',
    acaoBaseRecomendada:
      'Acionamento imediato de rota PNATE / Passe Livre Estudantil, Busca Ativa Escolar e protocolo FICAI.',
    politicaPublicaChave: 'PNATE · Passe Livre · Busca Ativa Escolar · Conselho Tutelar (FICAI)',
    prazoPadrao: 'Urgente (24h–48h)',
  },
  G3: {
    id: 'G3',
    nome: 'Grupo 3 · Recomposição e Correção de Fluxo',
    necessidadePrincipal:
      'Distorção idade-série (≥ 2 anos), histórico de reprovações e defasagem de rendimento acadêmico.',
    acaoBaseRecomendada:
      'Inserção em trilhas estaduais de aceleração de aprendizagem, reforço no contraturno e Plano Educacional Individualizado.',
    politicaPublicaChave: 'Correção de Fluxo SEDUC · Recomposição das Aprendizagens · AEE / EJA',
    prazoPadrao: 'Até 7 dias úteis',
  },
  G4: {
    id: 'G4',
    nome: 'Grupo 4 · Permanência Preventiva e Vínculo',
    necessidadePrincipal:
      'Consolidação de frequência escolar, prevenção primária e manutenção de benefícios estudantis.',
    acaoBaseRecomendada:
      'Monitoramento mensal em conselho de classe, registro no Sistema Presença e projetos de protagonismo juvenil.',
    politicaPublicaChave: 'Sistema Presença (MEC) · Pé-de-Meia Preventivo · PSE Escolar',
    prazoPadrao: 'Monitoramento bimestral',
  },
};

function assignContextGroupId(
  s: Omit<StudentEvaluation, 'grupoId' | 'grupoNome'>
): EqualGroupId {
  if (
    s.nivelRisco === 'Baixo Risco' &&
    s.Faltas_Consecutivas < 5 &&
    s.Frequencia_Pct >= 75
  ) {
    return 'G4';
  }

  const socialContrib =
    Math.max(0, s.contribuicoesPct.INSE_Nivel) + Math.max(0, s.contribuicoesPct.Turno_Noturno);
  const logisticaContrib =
    Math.max(0, s.contribuicoesPct.Barreira_Transporte) +
    Math.max(0, s.contribuicoesPct.Faltas_Consecutivas) +
    Math.max(0, s.contribuicoesPct.Frequencia_Pct);
  const fluxoContrib =
    Math.max(0, s.contribuicoesPct.Distorcao_Idade_Serie) +
    Math.max(0, s.contribuicoesPct.Media_Notas) +
    Math.max(0, s.contribuicoesPct.Historico_Reprovacoes);

  const g1 =
    (s.INSE_Nivel <= 2 ? (3 - s.INSE_Nivel) * 1.6 : 0) +
    s.Turno_Noturno * 1.8 +
    socialContrib * 0.1 +
    (s.fatorCritico === 'INSE_Nivel' || s.fatorCritico === 'Turno_Noturno' ? 0.9 : 0);

  const g2 =
    s.Barreira_Transporte * 1.6 +
    Math.min(1.5, s.Faltas_Consecutivas / 6) * 1.6 +
    Math.max(0, (82 - s.Frequencia_Pct) / 18) * 1.5 +
    logisticaContrib * 0.1 +
    (s.fatorCritico === 'Barreira_Transporte' ||
    s.fatorCritico === 'Faltas_Consecutivas' ||
    s.fatorCritico === 'Frequencia_Pct'
      ? 0.9
      : 0);

  const g3 =
    Math.min(1.8, s.Distorcao_Idade_Serie / 2) * 1.6 +
    Math.min(1.6, s.Historico_Reprovacoes / 2) * 1.3 +
    Math.max(0, (6.5 - s.Media_Notas) / 2.5) * 1.5 +
    fluxoContrib * 0.1 +
    (s.fatorCritico === 'Distorcao_Idade_Serie' ||
    s.fatorCritico === 'Historico_Reprovacoes' ||
    s.fatorCritico === 'Media_Notas'
      ? 0.9
      : 0);

  const scores: Record<'G1' | 'G2' | 'G3', number> = { G1: g1, G2: g2, G3: g3 };
  const candidates: ('G1' | 'G2' | 'G3')[] = ['G1', 'G2', 'G3'];
  candidates.sort((a, b) => scores[b] - scores[a]);
  return candidates[0];
}

/**
 * Agrupa os estudantes por contextos iguais (homogeneidade de necessidade),
 * permitindo quantidades diferentes de alunos em cada grupo conforme o perfil real da turma.
 */
export function assignContextGroups(
  evaluations: Omit<StudentEvaluation, 'grupoId' | 'grupoNome'>[]
): {
  groupedEvaluations: StudentEvaluation[];
  groupSummaries: EqualGroupSummary[];
} {
  const total = evaluations.length;
  const groupIds: EqualGroupId[] = ['G1', 'G2', 'G3', 'G4'];

  const groupedEvaluations: StudentEvaluation[] = evaluations.map((student) => {
    const gid = assignContextGroupId(student);
    return {
      ...student,
      grupoId: gid,
      grupoNome: EQUAL_GROUP_DEFINITIONS[gid].nome,
    };
  });

  const groupSummaries: EqualGroupSummary[] = groupIds.map((gid) => {
    const def = EQUAL_GROUP_DEFINITIONS[gid];
    const members = groupedEvaluations.filter((s) => s.grupoId === gid);
    const count = members.length;
    const denom = Math.max(1, count);

    return {
      ...def,
      count,
      sharePct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      avgRiskPct:
        count > 0
          ? Math.round((members.reduce((acc, s) => acc + s.riscoPct, 0) / denom) * 10) / 10
          : 0,
      highRiskCount: members.filter((s) => s.nivelRisco === 'Alto Risco').length,
      mediumRiskCount: members.filter((s) => s.nivelRisco === 'Risco Médio').length,
      avgFreqPct:
        count > 0
          ? Math.round((members.reduce((acc, s) => acc + s.Frequencia_Pct, 0) / denom) * 10) / 10
          : 0,
      avgNota:
        count > 0
          ? Math.round((members.reduce((acc, s) => acc + s.Media_Notas, 0) / denom) * 10) / 10
          : 0,
      noturnoCount: members.filter((s) => s.Turno_Noturno === 1).length,
      inseCriticoCount: members.filter((s) => s.INSE_Nivel <= 2).length,
      transporteBarreiraCount: members.filter((s) => s.Barreira_Transporte >= 1).length,
      distorcaoCount: members.filter((s) => s.Distorcao_Idade_Serie >= 2).length,
      studentIds: members.map((s) => s.ID_Aluno),
    };
  });

  return {
    groupedEvaluations: groupedEvaluations.sort(
      (a, b) => b.probabilidadeRisco - a.probabilidadeRisco
    ),
    groupSummaries,
  };
}

