const { test } = require("node:test");
const assert = require("node:assert");
const memory = require("../lib/ai/memory");
const { SYSTEM_PROMPT, BOT_NAME } = require("../lib/ai/persona");
const config = require("../config");
const { askAI } = require("../lib/ai/provider");

test("persona is DR.VORQEN, Sinhala+English, no secret leakage", () => {
  assert.equal(BOT_NAME, "DR.VORQEN");
  assert.match(SYSTEM_PROMPT, /Sinhala/);
  assert.match(SYSTEM_PROMPT, /Never reveal/);
});

test("memory is per chat+sender, capped and resettable", () => {
  memory.reset("g1@g.us", "a@s.whatsapp.net");
  for (let i = 0; i < 20; i++) memory.remember("g1@g.us", "a@s.whatsapp.net", `q${i}`, `a${i}`);
  const h = memory.getHistory("g1@g.us", "a@s.whatsapp.net");
  assert.equal(h.length, memory.MAX_TURNS * 2);
  assert.equal(h[0].content, "q8");
  assert.equal(memory.getHistory("g1@g.us", "b@s.whatsapp.net").length, 0);
  assert.equal(memory.reset("g1@g.us", "a@s.whatsapp.net"), true);
  assert.equal(memory.getHistory("g1@g.us", "a@s.whatsapp.net").length, 0);
});

test("provider falls back Gemini -> OpenAI and reports not_configured", async () => {
  const oldG = config.GEMINI_API_KEY, oldO = config.OPENAI_API_KEY;
  try {
    config.GEMINI_API_KEY = ""; config.OPENAI_API_KEY = "";
    await assert.rejects(() => askAI([], "hi"), (e) => e.code === "not_configured");
    config.GEMINI_API_KEY = "test-only"; config.OPENAI_API_KEY = "test-only";
    const out = await askAI([], "hi", {
      askGemini: async () => { throw new Error("down"); },
      askOpenAI: async () => "fallback ok",
    });
    assert.deepEqual(out, { text: "fallback ok", provider: "openai" });
  } finally { config.GEMINI_API_KEY = oldG; config.OPENAI_API_KEY = oldO; }
});

test("DR.VORQEN defaults: prefix, timezone, language", () => {
  assert.equal(config.PREFIX, ".");
  assert.equal(config.TIMEZONE, "Asia/Colombo");
});
