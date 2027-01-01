/**
 * Conversational memory for AI commands: per chat+sender, capped turns, TTL expiry.
 * In-process only (no message content is persisted to disk or logs).
 */
const MAX_TURNS = 12; // user+assistant pairs kept
const TTL_MS = 6 * 60 * 60 * 1000;
const store = new Map();

function key(chatJid, senderJid) { return `${chatJid || ""}|${senderJid || ""}`; }
function prune(now) {
  for (const [k, v] of store) if (now - v.updatedAt > TTL_MS) store.delete(k);
}
function getHistory(chatJid, senderJid, now = Date.now()) {
  prune(now);
  const entry = store.get(key(chatJid, senderJid));
  return entry ? entry.turns.slice() : [];
}
function remember(chatJid, senderJid, userText, assistantText, now = Date.now()) {
  const k = key(chatJid, senderJid);
  const entry = store.get(k) || { turns: [], updatedAt: now };
  entry.turns.push({ role: "user", content: String(userText).slice(0, 4000) });
  entry.turns.push({ role: "assistant", content: String(assistantText).slice(0, 4000) });
  while (entry.turns.length > MAX_TURNS * 2) entry.turns.splice(0, 2);
  entry.updatedAt = now;
  store.set(k, entry);
  return entry.turns.length;
}
function reset(chatJid, senderJid) { return store.delete(key(chatJid, senderJid)); }
module.exports = { getHistory, remember, reset, MAX_TURNS, TTL_MS, _store: store };
