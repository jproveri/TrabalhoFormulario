import express from "express";
import questionsRouter from "./routes/questions";
import attemptsRouter from "./routes/attempts";
import usersRouter from "./routes/users";
import path from "path";

const app = express();
app.use(express.json());

// Serve frontend estático
app.use(express.static(path.join(__dirname, "../public")));

// Rota de ajuda da API
app.get("/api", (_req, res) =>
  res.json({
    message: "API Perguntas e Respostas",
    health: "/health",
    users: ["GET /users", "POST /users { name }"],
    questions: ["GET /questions", "POST /questions { text, answers[] }"],
    attempts: [
      "POST /attempts/start { userId }",
      "POST /attempts/:attemptId/answer { questionId, answerId }",
      "GET /attempts/:attemptId/score",
    ],
  })
);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/users", usersRouter);
app.use("/questions", questionsRouter);
app.use("/attempts", attemptsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not Found", path: req.path });
});

// Error handler
app.use(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
