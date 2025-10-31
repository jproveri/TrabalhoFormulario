import { Router } from "express";
import { query } from "../db";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const r = await query<{ id: number; name: string }>(
      "SELECT id, name FROM users ORDER BY id"
    );
    res.json(r.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao listar usuários" });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "id inválido" });
  try {
    const r = await query<{ id: number; name: string }>(
      "SELECT id, name FROM users WHERE id = $1",
      [id]
    );
    if (r.rowCount === 0)
      return res.status(404).json({ error: "Usuário não encontrado" });
    res.json(r.rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao obter usuário" });
  }
});

router.get("/ranking/top", async (_req, res) => {
  try {
    const r = await query<{
      user_id: number;
      name: string;
      attempts: string;
      avg_score: string;
    }>(
      `SELECT u.id as user_id, u.name,
              COUNT(DISTINCT a.id)::int as attempts,
              COALESCE(AVG(CASE WHEN aa.is_correct THEN 1 ELSE 0 END),0)::numeric(10,2) as avg_score
         FROM users u
    LEFT JOIN attempts a ON a.user_id = u.id
    LEFT JOIN attempt_answers aa ON aa.attempt_id = a.id
     GROUP BY u.id
     ORDER BY avg_score DESC NULLS LAST, attempts DESC
     LIMIT 10`
    );
    res.json(r.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao obter ranking" });
  }
});

router.post("/", async (req, res) => {
  const { name } = req.body as { name: string };
  if (!name) return res.status(400).json({ error: "name é obrigatório" });
  try {
    const r = await query<{ id: number }>(
      "INSERT INTO users(name) VALUES ($1) RETURNING id",
      [name]
    );
    res.status(201).json({ id: r.rows[0].id, name });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
});

export default router;
