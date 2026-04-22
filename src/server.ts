import "dotenv/config";
import express, { Request, Response } from "express";
import { HumanMessage } from "@langchain/core/messages";
import { buildAgent } from "./agent";

const app = express();
app.use(express.json());

const agent = buildAgent();

app.post("/chat", async (req: Request, res: Response) => {
  const message: string = req.body?.message;
  if (!message) {
    res.status(400).json({ error: "Request body must include a 'message' field." });
    return;
  }

  const result = await agent.invoke({ messages: [new HumanMessage(message)] });
  const last = result.messages[result.messages.length - 1];
  res.json({ response: last?.content ?? "" });
});

// Simple HTML chat UI
app.get("/", (_req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>LangChain Weather Agent</title>
  <style>
    body { font-family: sans-serif; max-width: 700px; margin: 40px auto; padding: 0 16px; }
    #log { border: 1px solid #ddd; border-radius: 6px; padding: 12px; min-height: 200px;
           max-height: 400px; overflow-y: auto; margin-bottom: 12px; background: #fafafa; }
    .msg { margin: 6px 0; }
    .user { color: #0066cc; }
    .agent { color: #228822; }
    form { display: flex; gap: 8px; }
    input { flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
    button { padding: 8px 16px; background: #0066cc; color: #fff; border: none;
             border-radius: 4px; cursor: pointer; }
    button:disabled { opacity: 0.5; }
  </style>
</head>
<body>
  <h2>LangChain Weather Agent</h2>
  <div id="log"></div>
  <form id="form">
    <input id="input" type="text" placeholder="Ask about weather, math, or time…" autocomplete="off" />
    <button id="btn" type="submit">Send</button>
  </form>
  <script>
    const log = document.getElementById('log');
    const form = document.getElementById('form');
    const input = document.getElementById('input');
    const btn = document.getElementById('btn');

    function addMsg(role, text) {
      const div = document.createElement('div');
      div.className = 'msg ' + role;
      div.textContent = (role === 'user' ? 'You: ' : 'Agent: ') + text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = input.value.trim();
      if (!msg) return;
      input.value = '';
      btn.disabled = true;
      addMsg('user', msg);
      try {
        const res = await fetch('/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg }),
        });
        const data = await res.json();
        addMsg('agent', data.response ?? data.error);
      } catch (err) {
        addMsg('agent', 'Error: ' + err);
      } finally {
        btn.disabled = false;
        input.focus();
      }
    });
  </script>
</body>
</html>`);
});

const PORT = process.env["PORT"] ?? 3000;
app.listen(PORT, () => {
  console.log(`Agent server running at http://localhost:${PORT}`);
});
