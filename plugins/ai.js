const { getLang } = require("../lib/utils/language");
const cooldown = require("../lib/utils/cooldown");
const config = require("../config");
const memory = require("../lib/ai/memory");
const { askAI } = require("../lib/ai/provider");

/**
 * DR.VORQEN AI assistant — unified Gemini/OpenAI chat with conversational memory.
 *   .ai <question>     ask (Sinhala, Singlish or English; private and group chats)
 *   .ai reset          clear your conversation memory in this chat
 */
module.exports = {
  command: { pattern: "ai", desc: getLang("plugins.ai.desc"), type: "ai" },
  async execute(message, query, ctx) {
    const prompt = (ctx?.rawArgs ?? query ?? "").trim();
    const chatJid = message.jid || message.chat || "";
    const senderJid = message.sender || "";
    if (/^reset$/i.test(prompt)) {
      memory.reset(chatJid, senderJid);
      return await message.reply(getLang("plugins.ai.reset_done"));
    }
    if (!prompt) return await message.reply(getLang("plugins.ai.example", config.PREFIX));
    if (!message.isSudo()) {
      const wait = cooldown.hit(message.sender, "ai", 5000);
      if (wait) return await message.reply(getLang("common.cooldown", Math.ceil(wait / 1000)));
    }
    try {
      await message.react("⏳");
      const history = memory.getHistory(chatJid, senderJid);
      const { text } = await askAI(history, prompt);
      memory.remember(chatJid, senderJid, prompt, text);
      await message.react("✅");
      await message.reply(text);
    } catch (error) {
      await message.react("❌");
      if (error?.code === "not_configured") return await message.reply(getLang("common.not_configured"));
      console.error("AI error:", error?.message || "unknown");
      await message.reply(getLang("plugins.ai.error"));
    }
  },
};
