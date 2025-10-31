import { Router } from "express";
import { withTransaction, query } from "../db";

const router = Router();

// Inicia uma tentativa para um usuário
router.post("/start", async (req, res) => {
  const { userId } = req.body as { userId: number };
  if (!userId) return res.status(400).json({ error: "userId é obrigatório" });

  try {
    const ins = await query<{ id: number }>(
      "INSERT INTO attempts(user_id) VALUES ($1) RETURNING id",
      [userId]
    );
    res.status(201).json({ attemptId: ins.rows[0].id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao iniciar tentativa" });
  }
});

// Envia resposta para uma pergunta dentro de uma tentativa
router.post("/:attemptId/answer", async (req, res) => {
  const attemptId = Number(req.params.attemptId);
  const { questionId, answerId } = req.body as {
    questionId: number;
    answerId: number;
  };
  if (!attemptId || !questionId || !answerId) {
    return res.status(400).json({ error: "Dados inválidos" });
  }

  try {
    let isCorrect = false;
    await withTransaction(async (client) => {
      const ans = await client.query<{ is_correct: boolean }>(
        "SELECT is_correct FROM answers WHERE id = $1 AND question_id = $2",
        [answerId, questionId]
      );
      if (ans.rowCount === 0) {
        throw new Error("Resposta não pertence à pergunta");
      }

      isCorrect = ans.rows[0].is_correct;

      // upsert por constraint única (attempt_id, question_id)
      await client.query(
        `INSERT INTO attempt_answers(attempt_id, question_id, answer_id, is_correct)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (attempt_id, question_id)
         DO UPDATE SET answer_id = EXCLUDED.answer_id, is_correct = EXCLUDED.is_correct`,
        [attemptId, questionId, answerId, isCorrect]
      );
    });

    res.status(201).json({ ok: true, isCorrect });
  } catch (e: any) {
    console.error(e);
    res.status(400).json({ error: e.message || "Erro ao enviar resposta" });
  }
});

// Finaliza e retorna pontuação da tentativa
router.get("/:attemptId/score", async (req, res) => {
  const attemptId = Number(req.params.attemptId);
  if (!attemptId) return res.status(400).json({ error: "attemptId inválido" });

  try {
    const r = await query<{ score: string; total: string }>(
      `SELECT COALESCE(SUM(CASE WHEN aa.is_correct THEN 1 ELSE 0 END),0)::int AS score,
              COUNT(aa.*)::int AS total
         FROM attempt_answers aa
        WHERE aa.attempt_id = $1`,
      [attemptId]
    );

    const row = r.rows[0] || ({ score: 0, total: 0 } as any);
    res.json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao obter pontuação" });
  }
});

// Lista tentativas por usuário (com score e total)
router.get("/user/:userId", async (req, res) => {
  const userId = Number(req.params.userId);
  if (!userId) return res.status(400).json({ error: "userId inválido" });
  try {
    const r = await query<{
      attempt_id: number;
      created_at: string;
      score: string;
      total: string;
    }>(
      `SELECT a.id as attempt_id,
              a.created_at,
              COALESCE(SUM(CASE WHEN aa.is_correct THEN 1 ELSE 0 END),0)::int AS score,
              COUNT(aa.*)::int AS total
         FROM attempts a
    LEFT JOIN attempt_answers aa ON aa.attempt_id = a.id
        WHERE a.user_id = $1
     GROUP BY a.id
     ORDER BY a.created_at DESC`,
      [userId]
    );
    res.json(r.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao listar tentativas do usuário" });
  }
});

export default router;
