import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Configure a chave em Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const isRetryable = status === 429 || status === 503 || status === 500;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  throw lastError;
}

function extractHttpStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const code = Number((err as { status?: unknown }).status);
    if (code >= 400 && code < 600) return code;
  }
  return 500;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Rota 1: Automação Completa com IA (Análise + Alertas + Relatório + Ações por Grupo de Contexto)
  app.post('/api/ai/automate', async (req, res) => {
    try {
      const { summaryMetrics, groups, topCriticalStudents } = req.body ?? {};
      if (!summaryMetrics || !Array.isArray(groups)) {
        res.status(400).json({ error: 'Payload inválido: summaryMetrics e groups são obrigatórios.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `
Você é um Agente Autônomo de Decisão Educacional e Proteção Social (INEP/SEDUC/SUAS).
Sua função NÃO é apenas sugerir, mas TOMAR DECISÕES OPERACIONAIS COMPLETAS AUTOMATICAMENTE, sem depender de aprovação ou ação humana prévia, a partir dos dados processados pelo Random Forest e dos 4 GRUPOS POR CONTEXTO IGUAL (onde cada grupo reúne alunos com a mesma necessidade, podendo ter quantidades diferentes de estudantes).

DADOS GERAIS DA ESCOLA:
${JSON.stringify(summaryMetrics, null, 2)}

4 GRUPOS POR CONTEXTO IGUAL (QUANTIDADE VARIÁVEL CONFORME DEMANDA REAL):
${JSON.stringify(groups, null, 2)}

AMOSTRA DOS CASOS MAIS CRÍTICOS:
${JSON.stringify(topCriticalStudents ?? [], null, 2)}

MISSÃO AUTÔNOMA (EXECUTE TUDO SEM AGUARDAR INTERAÇÃO HUMANA):
1. analiseGeral: síntese executiva explicando como os fatores acadêmicos e os fatores sociais do INEP (Distorção Idade-Série, Turno Noturno, INSE e Transporte Escolar) determinam o risco atual.
2. resumoDecisoesAutonomas: resumo direto das decisões que você já tomou e aplicou automaticamente nos 4 grupos de contexto e nos alunos críticos.
3. alertas: gere de 4 a 6 alertas automáticos priorizados, ligados explicitamente aos grupos (grupoId) e IDs de estudantes, especificando a decisão já tomada pela IA (decisaoTomada) e o protocolo público acionado automaticamente (protocoloAcionado, ex.: FICAI/Conselho Tutelar, CRAS/CadÚnico, PNATE, PNAE, Busca Ativa Escolar, Correção de Fluxo SEDUC).
4. relatorioExecutivo: relatório pedagógico e intersetorial completo (em Markdown estruturado) registrando o diagnóstico e todas as decisões autônomas executadas.
5. acoesPorGrupo: para CADA UM dos 4 grupos de contexto (grupoId exatamente igual a G1, G2, G3, G4), tome a decisão autônoma adequada ao contexto comum do grupo e ao seu volume real de alunos, definindo prioridadeExecucao ("Imediata", "Curto Prazo" ou "Preventiva"), criterioDecisao, decisaoAutonoma, diagnosticoGrupo, acaoPrincipal, acaoPedagogica, politicaPublicaAcionar, checklistAcoes e o despachoAutomatico completo (tituloDocumento, destinatario, resumoNecessidade, corpoOficio formal pronto para protocolo e 4 passosExecucao).

Responda exclusivamente em Português do Brasil, com precisão técnica, empatia social e foco prático nas políticas públicas brasileiras.
      `.trim();

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Você atua como agente autônomo de decisão educacional no Brasil. Tome decisões imediatas, objetivas e completas para os 4 grupos de contexto homogêneo e emita todos os ofícios e protocolos automaticamente, sem esperar ação humana.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                analiseGeral: {
                  type: Type.STRING,
                  description: 'Síntese analítica dos padrões acadêmicos e sociais do INEP encontrados na escola.',
                },
                resumoDecisoesAutonomas: {
                  type: Type.STRING,
                  description: 'Resumo das decisões autônomas tomadas e aplicadas pela IA nos 4 grupos.',
                },
                alertas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      titulo: { type: Type.STRING },
                      severidade: { type: Type.STRING },
                      grupoId: { type: Type.STRING },
                      alunosAfetados: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      acaoImediata: { type: Type.STRING },
                      decisaoTomada: { type: Type.STRING },
                      protocoloAcionado: { type: Type.STRING },
                      prazo: { type: Type.STRING },
                    },
                    required: [
                      'titulo',
                      'severidade',
                      'grupoId',
                      'alunosAfetados',
                      'acaoImediata',
                      'decisaoTomada',
                      'protocoloAcionado',
                      'prazo',
                    ],
                  },
                },
                relatorioExecutivo: {
                  type: Type.STRING,
                  description: 'Relatório completo em Markdown pronto para impressão ou envio à rede pública.',
                },
                acoesPorGrupo: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      grupoId: { type: Type.STRING },
                      prioridadeExecucao: { type: Type.STRING },
                      criterioDecisao: { type: Type.STRING },
                      decisaoAutonoma: { type: Type.STRING },
                      diagnosticoGrupo: { type: Type.STRING },
                      acaoPrincipal: { type: Type.STRING },
                      acaoPedagogica: { type: Type.STRING },
                      politicaPublicaAcionar: { type: Type.STRING },
                      checklistAcoes: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      despachoAutomatico: {
                        type: Type.OBJECT,
                        properties: {
                          tituloDocumento: { type: Type.STRING },
                          destinatario: { type: Type.STRING },
                          resumoNecessidade: { type: Type.STRING },
                          corpoOficio: { type: Type.STRING },
                          passosExecucao: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                        },
                        required: [
                          'tituloDocumento',
                          'destinatario',
                          'resumoNecessidade',
                          'corpoOficio',
                          'passosExecucao',
                        ],
                      },
                    },
                    required: [
                      'grupoId',
                      'prioridadeExecucao',
                      'criterioDecisao',
                      'decisaoAutonoma',
                      'diagnosticoGrupo',
                      'acaoPrincipal',
                      'acaoPedagogica',
                      'politicaPublicaAcionar',
                      'checklistAcoes',
                      'despachoAutomatico',
                    ],
                  },
                },
              },
              required: [
                'analiseGeral',
                'resumoDecisoesAutonomas',
                'alertas',
                'relatorioExecutivo',
                'acoesPorGrupo',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const status = extractHttpStatus(err);
      const message =
        err instanceof Error ? err.message : 'Erro ao executar automação com Gemini.';
      console.error('[api/ai/automate]', err);
      res.status(status).json({ error: message });
    }
  });

  // Rota 2: Aplicar e Gerar Ofício / Plano Operacional Específico de um Grupo de Contexto
  app.post('/api/ai/dispatch-group', async (req, res) => {
    try {
      const { group, sampleStudents } = req.body ?? {};
      if (!group) {
        res.status(400).json({ error: 'Payload inválido: dados do grupo são obrigatórios.' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `
Gere um documento operacional de execução imediata para aplicar a intervenção coletiva do grupo escolar abaixo.

GRUPO SELECIONADO:
${JSON.stringify(group, null, 2)}

AMOSTRA DE ESTUDANTES DO GRUPO:
${JSON.stringify(sampleStudents ?? [], null, 2)}

Retorne um documento estruturado com:
- tituloDocumento: título formal do plano ou ofício
- destinatario: órgão(s) ou equipe(s) destinatária(s) (ex.: Coordenação Pedagógica, CRAS de Referência, Setor PNATE/SEDUC, Conselho Tutelar)
- resumoNecessidade: justificativa técnica baseada nos indicadores do grupo
- corpoOficio: texto formal completo pronto para ser copiado e enviado pela escola
- passosExecucao: lista de 4 passos operacionais práticos com responsáveis e prazos
      `.trim();

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'Você redige documentos oficiais e planos operacionais escolares claros, empáticos e alinhados às políticas públicas brasileiras (ECA, PNATE, PNAE, SUAS/CRAS, Pé-de-Meia, Busca Ativa Escolar).',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                tituloDocumento: { type: Type.STRING },
                destinatario: { type: Type.STRING },
                resumoNecessidade: { type: Type.STRING },
                corpoOficio: { type: Type.STRING },
                passosExecucao: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'tituloDocumento',
                'destinatario',
                'resumoNecessidade',
                'corpoOficio',
                'passosExecucao',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const status = extractHttpStatus(err);
      const message =
        err instanceof Error ? err.message : 'Erro ao gerar despacho operacional do grupo.';
      console.error('[api/ai/dispatch-group]', err);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sentinela Escolar server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
