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

function computeNeedAffinities(s: StudentEvaluation): Record<EqualGroupId, number> {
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
    (s.INSE_Nivel <= 2 ? (3 - s.INSE_Nivel) * 1.4 : 0) +
    s.Turno_Noturno * 1.6 +
    socialContrib * 0.08 +
    s.probabilidadeRisco * 0.6;

  const g2 =
    s.Barreira_Transporte * 1.4 +
    Math.min(1, s.Faltas_Consecutivas / 8) * 1.4 +
    Math.max(0, (82 - s.Frequencia_Pct) / 20) * 1.3 +
    logisticaContrib * 0.08 +
    s.probabilidadeRisco * 0.6;

  const g3 =
    Math.min(1.5, s.Distorcao_Idade_Serie / 2) * 1.3 +
    Math.min(1.5, s.Historico_Reprovacoes / 2) * 1.1 +
    Math.max(0, (6.5 - s.Media_Notas) / 3) * 1.3 +
    fluxoContrib * 0.08 +
    s.probabilidadeRisco * 0.6;

  // Grupo 4 concentra menor risco ou casos estáveis para acompanhamento preventivo
  const g4 = Math.max(0, 1 - s.probabilidadeRisco) * 3.2;

  return { G1: g1, G2: g2, G3: g3, G4: g4 };
}

/**
 * Agrupa todos os estudantes em 4 grupos de tamanho igual (ex.: 65/65/65/65 para 260 alunos),
 * maximizando a aderência à necessidade predominante de cada estudante via atribuição por margem.
 */
export function assignBalancedEqualGroups(
  evaluations: Omit<StudentEvaluation, 'grupoId' | 'grupoNome'>[]
): {
  groupedEvaluations: StudentEvaluation[];
  groupSummaries: EqualGroupSummary[];
} {
  const total = evaluations.length;
  const groupIds: EqualGroupId[] = ['G1', 'G2', 'G3', 'G4'];

  const baseSize = Math.floor(total / 4);
  const remainder = total % 4;
  const capacities: Record<EqualGroupId, number> = {
    G1: baseSize + (remainder > 0 ? 1 : 0),
    G2: baseSize + (remainder > 1 ? 1 : 0),
    G3: baseSize + (remainder > 2 ? 1 : 0),
    G4: baseSize,
  };

  const scored = evaluations.map((student, idx) => {
    const tempEval = {
      ...student,
      grupoId: 'G4' as EqualGroupId,
      grupoNome: EQUAL_GROUP_DEFINITIONS.G4.nome,
    };
    const affinities = computeNeedAffinities(tempEval);
    const ranked = [...groupIds].sort((a, b) => affinities[b] - affinities[a]);
    const margin = affinities[ranked[0]] - affinities[ranked[1]];
    return {
      idx,
      student,
      affinities,
      ranked,
      margin,
    };
  });

  // Estudantes com preferência mais nítida são alocados primeiro para preservar pureza dos grupos iguais
  scored.sort((a, b) => b.margin - a.margin);

  const assignedCounts: Record<EqualGroupId, number> = { G1: 0, G2: 0, G3: 0, G4: 0 };
  const studentGroupMap = new Map<number, EqualGroupId>();

  for (const item of scored) {
    let chosen: EqualGroupId = 'G4';
    for (const candidate of item.ranked) {
      if (assignedCounts[candidate] < capacities[candidate]) {
        chosen = candidate;
        break;
      }
    }
    assignedCounts[chosen]++;
    studentGroupMap.set(item.idx, chosen);
  }

  const groupedEvaluations: StudentEvaluation[] = evaluations.map((student, idx) => {
    const gid = studentGroupMap.get(idx) ?? 'G4';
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
        Math.round((members.reduce((acc, s) => acc + s.riscoPct, 0) / denom) * 10) / 10,
      highRiskCount: members.filter((s) => s.nivelRisco === 'Alto Risco').length,
      mediumRiskCount: members.filter((s) => s.nivelRisco === 'Risco Médio').length,
      avgFreqPct:
        Math.round((members.reduce((acc, s) => acc + s.Frequencia_Pct, 0) / denom) * 10) / 10,
      avgNota:
        Math.round((members.reduce((acc, s) => acc + s.Media_Notas, 0) / denom) * 10) / 10,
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
