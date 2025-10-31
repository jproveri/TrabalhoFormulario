import { Router } from "express";
import { query } from "../db";

const router = Router();

// Lista perguntas com alternativas
router.get("/", async (_req, res) => {
  try {
    const qs = await query<{ id: number; text: string }>(
      "SELECT id, text FROM questions ORDER BY id"
    );
    const ans = await query<{ id: number; question_id: number; text: string }>(
      "SELECT id, question_id, text FROM answers ORDER BY id"
    );

    const byQ: Record<number, Array<{ id: number; text: string }>> = {};
    for (const a of ans.rows) {
      byQ[a.question_id] ||= [];
      byQ[a.question_id].push({ id: a.id, text: a.text });
    }

    const out = qs.rows.map((q: { id: number; text: string }) => ({
      id: q.id,
      text: q.text,
      answers: byQ[q.id] || [],
    }));
    res.json(out);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao listar perguntas" });
  }
});

// Cria pergunta e alternativas
router.post("/", async (req, res) => {
  const { text, answers } = req.body as {
    text: string;
    answers: Array<{ text: string; is_correct?: boolean }>;
  };
  if (!text || !Array.isArray(answers) || answers.length === 0) {
    return res.status(400).json({ error: "Dados inválidos" });
  }

  try {
    const q = await query<{ id: number }>(
      "INSERT INTO questions(text) VALUES ($1) RETURNING id",
      [text]
    );
    const qid = q.rows[0].id;
    const values: any[] = [];
    const chunks: string[] = [];
    answers.forEach((a, i) => {
      values.push(qid, a.text, !!a.is_correct);
      chunks.push(`($${values.length - 2}, $${values.length - 1}, $${values.length})`);
    });
    await query(
      `INSERT INTO answers(question_id, text, is_correct) VALUES ${chunks.join(",")}`,
      values
    );

    res.status(201).json({ id: qid });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao criar pergunta" });
  }
});

export default router;
