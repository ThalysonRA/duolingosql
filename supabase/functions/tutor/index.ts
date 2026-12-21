// Função "tutor" do Supabase: recebe a tentativa do aluno e devolve dicas do Gemini, sem expor a chave.
// Secret necessária: GEMINI_API_KEY (Edge Functions > Secrets). Só usuários logados chamam (confere o token no Supabase Auth).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const SISTEMA =
  "Você é um tutor paciente de SQL (SQLite) dentro de um curso. Responda em português do Brasil, em NO MÁXIMO " +
  "5 frases curtas, em texto simples, sem markdown. REGRAS: nunca escreva a consulta completa que resolve o exercício " +
  "e nunca copie a solução de referência. Analise o SQL do aluno: aponte ONDE está o problema (cláusula, coluna, " +
  "condição, ordem, agrupamento) e dê UMA dica ou pergunta que o faça pensar. Se o aluno já acertou, elogie e " +
  "diga em uma frase o que ele fez bem ou uma forma alternativa de pensar. Se o SQL estiver vazio, sugira por onde começar, " +
  "sem dar o comando pronto. Use apenas os nomes de tabelas e colunas informados.";
const MODELOS = ["gemini-3.5-flash-lite", "gemini-flash-latest"];
const t = (d: Record<string, unknown>, c: string, n: number) => String(d[c] ?? "").slice(0, n);
const json = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  // só usuário logado: confere o token de sessão no Supabase Auth
  const auth = req.headers.get("Authorization") ?? "";
  const u = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: req.headers.get("apikey") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
  });
  if (!u.ok) return new Response(JSON.stringify({ ok: false, erro: "Entre na sua conta para usar o tutor." }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) return json({ ok: false, erro: "Falta a secret GEMINI_API_KEY no Supabase." });
  let d: Record<string, unknown> = {};
  try { d = await req.json(); } catch { /* corpo vazio */ }
  const texto =
    `Lição: ${t(d, "licao", 120)}\nPergunta do exercício: ${t(d, "pergunta", 600)}\n` +
    `Tabelas do banco: ${t(d, "esquema", 800)}\n` +
    `Solução de referência (SECRETA, só para você julgar; não revele): ${t(d, "solucao", 600)}\n\n` +
    `SQL do aluno:\n${t(d, "sql", 1500) || "(vazio)"}\n\n` +
    `Retorno da conferência: ${t(d, "conferencia", 400)}\nResultado ou erro que o aluno viu: ${t(d, "resultado", 700)}`;
  let ultimo = "";
  for (const modelo of MODELOS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SISTEMA }] }, contents: [{ role: "user", parts: [{ text: texto }] }] }),
      });
      if (!r.ok) { ultimo = `HTTP ${r.status}`; continue; }
      const j = await r.json();
      const resp = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
      if (resp) return json({ ok: true, texto: resp });
    } catch (e) { ultimo = String(e).slice(0, 100); }
  }
  return json({ ok: false, erro: `O tutor não respondeu agora (${ultimo}).` });
});
