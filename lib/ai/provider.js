/**
 * Unified AI provider: Gemini first, OpenAI fallback (or whichever key is configured).
 * Keys come only from config (env / panel secret store) — never hardcoded, never logged.
 */
const config = require("../../config");
const { SYSTEM_PROMPT } = require("./persona");

async function askGemini(history, prompt, deps = {}) {
  const { GoogleGenAI } = deps.GoogleGenAI ? { GoogleGenAI: deps.GoogleGenAI } : require("@google/genai");
  const genAI = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY, apiVersion: "v1beta" });
  const contents = [
    ...history.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
    { role: "user", parts: [{ text: prompt }] },
  ];
  const response = await genAI.models.generateContent({
    model: config.GEMINI_MODEL,
    contents,
    config: { systemInstruction: SYSTEM_PROMPT, maxOutputTokens: 2048, temperature: 0.7,
      httpOptions: { timeout: 30000 } },
  });
  const text = response?.text?.trim();
  if (!text) throw new Error("gemini_empty_response");
  return text;
}

async function askOpenAI(history, prompt, deps = {}) {
  const OpenAI = deps.OpenAI || require("openai");
  const client = new OpenAI({ apiKey: config.OPENAI_API_KEY, timeout: 30000 });
  const completion = await client.chat.completions.create({
    model: config.OPENAI_MODEL || "gpt-4o-mini",
    messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history, { role: "user", content: prompt }],
    max_tokens: 1024,
    temperature: 0.7,
  });
  const text = completion?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("openai_empty_response");
  return text;
}

/** Returns { text, provider }. Throws { code: 'not_configured' } when no key is set. */
async function askAI(history, prompt, deps = {}) {
  const attempts = [];
  if (config.GEMINI_API_KEY) attempts.push(["gemini", () => (deps.askGemini || askGemini)(history, prompt, deps)]);
  if (config.OPENAI_API_KEY) attempts.push(["openai", () => (deps.askOpenAI || askOpenAI)(history, prompt, deps)]);
  if (!attempts.length) { const e = new Error("not_configured"); e.code = "not_configured"; throw e; }
  let lastError;
  for (const [provider, run] of attempts) {
    try { return { text: await run(), provider }; } catch (err) { lastError = err; }
  }
  throw lastError;
}

module.exports = { askAI, askGemini, askOpenAI };
