# DR.VORQEN WhatsApp AI Assistant — Deployment (iPhone-friendly)

Owner: Pasindu Theekshana. Fork of [Starland9/OpenWhatsappBot](https://github.com/Starland9/OpenWhatsappBot) (MIT, original copyright retained).

## What you need
- A WhatsApp number for the bot (a separate number is strongly recommended).
- `SUDO` = your own number with country code, digits only (example: 9476XXXXXXX).
- Optional AI keys: `GEMINI_API_KEY` and/or `OPENAI_API_KEY`. Put them ONLY in host
  environment variables or the admin panel secret store. Never commit them to GitHub,
  never paste them in chat.

## Pairing WhatsApp
1. Start the bot (below). Open the admin panel URL printed in the logs, or scan the
   QR code printed in the terminal: WhatsApp → Settings → Linked devices → Link a device.
2. Or use pairing-code login from the panel if offered. Keep the session folder /
   database persistent (below) or you will have to pair again after every restart.
3. Unofficial WhatsApp Web automation (Baileys) can get a number restricted.
   Do not send bulk/unsolicited messages. This project intentionally has no spam mode.

## Option A — Oracle Cloud Always Free (best free 24/7)
1. Create an Always Free ARM VM (Ubuntu). On your iPhone browser this works, but a
   bigger screen is easier for the first setup.
2. SSH in, install Docker, clone this repo, `cp config.env.example config.env`,
   set `SUDO`, `BOT_LANG=en` (or `si`), `TIMEZONE=Asia/Colombo`, `PREFIX=.` and AI keys.
3. `docker compose up -d` — auto-restart is handled by Docker's restart policy in
   `docker-compose.yml`; session + database live in the compose volumes, so they
   survive restarts and updates.
4. Open the panel at `http://<vm-ip>:<panel-port>`, set the admin password from the
   one-time link in the logs, then pair WhatsApp from the panel.

## Option B — Render / Railway (low-cost, honest limits)
- Render free web services sleep when idle: the bot will disconnect while asleep.
  Free is fine for testing, not for a 24/7 bot. A paid instance or Oracle Free is
  the reliable route.
- Set the same environment variables in the host dashboard. Attach a persistent
  disk/volume for the session + SQLite database, or use a hosted PostgreSQL
  `DATABASE_URL`. Without persistent storage, pairing is lost on every deploy.
- Start command: `npm start` (PM2, auto-restart). Health: the admin panel port.

## Managing from your iPhone
- Bookmark the admin panel URL. From it you can pair WhatsApp, change settings,
  manage groups/moderation, view logs and backups, and update AI keys (stored
  encrypted by the panel) — no computer needed for day-to-day control.
- Commands in WhatsApp: `.menu`, `.ai <question>`, `.ai reset`, `.gemini`, `.gpt`,
  `.help <command>`. Prefix is `.` by default.

## Security notes
- Baileys is the official `baileys` package. Never install trojan forks
  (`gifted-btns`, `@nakano-cjs/baileys`, etc.).
- This fork pins `baileys 7.0.0-rc14`, which is below the 7.3.1 security floor.
  Upgrade on a test copy first and run `npm test` before deploying the bump.
- Never paste full server logs publicly; they can contain session secrets.
