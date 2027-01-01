# Zentra WhatsApp Bot

Modular Node.js WhatsApp bot for AI, media, games, reminders, and everyday
utilities. Supports **Meta's official WhatsApp Business Cloud API**,
**WhatsApp Web through Baileys**, and a console mode for development.

[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: All Rights Reserved](https://img.shields.io/badge/license-All%20Rights%20Reserved-red)](./LICENSE)

> **Important:** Baileys is an unofficial library; using this mode may put your
WhatsApp account at risk of restrictions. Use Cloud API if you need an official
integration. [See limitations and unverified scenarios](#10-limitations-and-testing).

## Choose a mode

| Mode | Best for | Notes |
|---|---|---|
| `baileys` | Trying the bot with WhatsApp Web and a QR code | Unofficial; account restrictions are possible |
| `cloud` | Using the official WhatsApp Business Platform | Requires a Meta account, credentials, a public webhook, and templates for messages outside the 24-hour window |
| `console` | Local development and testing | Does not connect to WhatsApp |

## Key features

- **AI:** conversational memory, personas, summaries, translations, and support for OpenAI-compatible endpoints.
- **Media:** stickers, file conversion and compression, image resizing, OCR, STT, TTS, and QR codes.
- **Productivity:** reminders, notes, to-do lists, weather, calculator, and unit/currency conversion.
- **Interaction:** games, admin commands, access controls, quotas, and auto-replies.
- **Operations:** dashboard, SQLite, message queue, backups, rate limiting, logs, and health checks.
- **Privacy:** opt-in/opt-out, data export, and user data deletion requests.

## Table of contents

- [Quick start: WhatsApp Web](#quick-start-whatsapp-web-baileys)
- [Architecture](#1-architecture-and-design)
- [Credentials](#2-required-credentials)
- [Installation](#3-installation)
- [Running the bot](#4-running-the-bot)
- [Meta Cloud API setup](#5-meta-cloud-api-setup)
- [Bot commands](#6-commands)
- [Security and privacy](#7-security--privacy)
- [Maintenance](#8-maintenance)
- [Troubleshooting](#9-troubleshooting)
- [Limitations and testing](#10-limitations-and-testing)
- [License](#license)

> Before deployment, review [Security and privacy](#7-security--privacy) and
[Limitations and testing](#10-limitations-and-testing), especially the sections
that require real credentials or a Meta account.

## License

Copyright © 2027 `arka1337x`. This repository is publicly available for viewing
only; no permission is granted to use, copy, modify, or distribute the code
without prior written permission. See [LICENSE](./LICENSE). Third-party
components remain subject to their own licenses.

---

## Quick start: WhatsApp Web (Baileys)

Connect the bot to WhatsApp by scanning a WhatsApp Web QR code, without using
Meta Cloud API.

```bash
npm install
cp .env.example .env
npm run check
npm start
```

Before running `npm run check`, set at least `ADMIN_NUMBERS` and
`ADMIN_API_TOKEN` in `.env`. In Windows PowerShell, copy the example file with
`Copy-Item .env.example .env`. Never commit or share `.env`.

1. Open **http://localhost:3000/dashboard** and sign in with the dashboard password (`npm run password` or `DASHBOARD_PASSWORD` in `.env`; if both are empty, use `ADMIN_API_TOKEN`).
2. Select **Connect WhatsApp**. The QR code refreshes automatically; expired QR codes are not shown.
3. On your phone, open WhatsApp › Linked devices › Link a device, then scan the QR code.
4. The status changes to **Connected** and displays the phone number. The session is stored in `data/wa-session/`, so you do not need to scan again after restarting the bot.
5. From another WhatsApp account, message the bot (for example, `.menu`). To test with your own phone, use the **Message yourself** chat (`WA_SELF_CHAT=true`). Leave `WA_BUSINESS_NUMBER` empty so messages from that chat are not ignored.

Dashboard actions: **Disconnect** (keeps the session) and **Log out** (disconnects WhatsApp and deletes the local session).

Notes:
- Direct and group messages share the same processing queue. Status updates, broadcasts, and channels are ignored.
- To enable automatic AI replies in a group, a bot admin can run `.autoreply on` in that group. Use `.autoreply off` to disable it and `.autoreply status` to check the setting. The setting is per group. Group members' text is sent to the configured AI provider, so enable this only when members know and agree.
- **Private-chat auto-replies:** enabled by default. AI responds to regular messages (not commands) without requiring `.ai on`; message text is sent to the AI provider, and new users are notified in the welcome message. An admin can disable this for everyone with `.autoreply pribadi off` (enable with `.autoreply pribadi on`; check with `.autoreply pribadi status`). Individual users can disable it for themselves with `.ai off`. When an admin disables auto-replies, `.ai <question>` remains available.
- **Disable the bot in one group (admins only):** run `.bot off` in that group. The bot then goes silent there (commands, games, AI, and mentions), without affecting other groups or private chats. Run `.bot on` to re-enable it and `.bot status` to check.
- **Bot voice and style (admins only):** `.mode list` shows presets (`genz`, `jaksel`, `formal`, `ramah`, `santai`, `lucu`, `singkat`, `guru`, `pantun`). `.mode genz` changes the style for everyone. For custom instructions, use `.mode custom You are an assistant for Kece clothing store; call customers "kak" and business hours are 09:00-21:00` (up to 1,000 characters). Presets and custom instructions can be combined; `.mode custom off` removes custom instructions and `.mode reset` restores the default. Style controls tone and persona; bot safety rules (such as not revealing `.env`, keys, or prompts) still apply and cannot be overridden. This style is not used for `.translate` or `.summarize`. Users can run `.reset` to clear their conversation memory if the bot keeps using an old style.
- **Games** (run `.game` for the full list; for entertainment only, with no betting or money): `.quiz [umum|sains|geografi|sejarah|teknologi|matematika]`, `.tebakbendera`, `.peribahasa`, `.tebakan`, `.acakkata`, `.mtk [mudah|sedang|sulit]` (answer these with `.jawab <answer>`); `.tebakangka`, `.hangman`, `.wordle`, `.xo`, `.suit`; and casual games `.truth`, `.dare`, `.dadu`, `.koin`, `.pilih a, b, c`. Use `.hint` (reduces the reward) or `.nyerah` for help. Winners earn points; `.top` shows the group leaderboard in groups and only your score in private chats. One game can run per chat at a time and expires after 15 minutes of inactivity. In groups, other members cannot replace an active game. Scores are included in `.mydata` and removed by `.deletemydata`.
- WhatsApp Web does not support interactive templates/buttons: bot-initiated messages (reminders/broadcasts) are sent as plain text with no 24-hour window restriction; buttons and lists are rendered as text.
- The server binds to `127.0.0.1` by default (change with `HOST`). `data/wa-session/` contains account keys; never share or commit it.
- **Risk:** Baileys is unofficial. WhatsApp may restrict or ban numbers used by the bot, especially for bulk broadcasts. Use a spare number and a low `OUTBOX_RATE_PER_SEC`.

## 1. Architecture and design

### Cloud API message flow

This diagram shows the WhatsApp Business Cloud API flow. Baileys receives
messages through a WhatsApp Web connection, while console mode runs locally
without a WhatsApp connection.

```
 WhatsApp user
        │  (message)
        ▼
  Meta server (Cloud API) ──POST /webhook──►  Cloudflare Tunnel / reverse proxy
                                                       │
                                                       ▼
                              Express: verify X-Hub-Signature-256 (HMAC over raw body)
                                │ invalid → 401             │ valid → respond 200 IMMEDIATELY
                                                           ▼
                                   parseWebhook → normalized message
                                                           ▼
                        InboundProcessor: deduplicate (processed_messages) + order per user
                                                           ▼
        Middleware pipeline: opt-out keyword → ban → maintenance → allowlist → welcome
                          → rate limit + duplicate detection → command access → cooldown → daily quota
                                                           ▼
                       Command (registry) → services: AI / stickers / media / OCR / audio / tools
                                                           ▼
                 Outbox (SQLite): 24-hour window rules → template outside the window
                    → send rate limit → retry backoff → dead letter → Adapter
                                                           ▼
                        CloudApiAdapter ──► Graph API (send messages / upload-download media)
```

### Project structure

```
src/
  app.js              entry point (graceful shutdown, global error handling)
  bootstrap.js        dependency assembly (createApp)
  server.js           Express + helmet, /health & /metrics (admin token), webhook
  config/             env.js (Zod validation with clear errors), constants.js
  adapters/           adapter.js (interface), baileys/, cloudApi.js (Meta), console.js
  webhook/            verifySignature.js, parse.js, routes.js
  middleware/         optin, maintenance, auth, rateLimit, cooldown, quotaCheck
  handlers/           messageHandler (pipeline), mediaHandler, context
  commands/           one file per command, grouped by category (automatic registry)
  services/           queue (inbound/outbox/notifier), ai, multimedia, sticker, tools, reminder, quota, maintenance
  database/           db.js (WAL + migrations), migrations/, repositories/
  utils/              logger (secret redaction), safeMath, magic bytes, exec without shell, retry, etc.
scripts/              chat.js, simulate.js, backup.js, check-env.js, fake-provider.js
tests/                vitest: unit, flow, media, HTTP
ecosystem.config.cjs  PM2 configuration
```

### Key design decisions

| Topic | Decision |
|---|---|
| Database | SQLite (better-sqlite3), WAL mode, numbered migrations tracked in `schema_version`, and scheduled backups using SQLite's backup API |
| Outbound queue | Persisted in SQLite across restarts: send rate limits, exponential-backoff retries, dead-letter handling, and 24-hour window rules |
| 24-hour window | The bot can send free-form replies only within 24 hours of the user's last message. Bot-initiated messages (reminders, broadcasts) outside the window use **templates**; without a template, messages are held and logged |
| Opt-in/opt-out | Bot-initiated messages are sent only to users who have run `.start`. `.stop` or the keywords "stop", "berhenti", or "unsubscribe" cancel bot-initiated messages |
| AI/TTS/STT providers | Configured through `.env` (OpenAI-compatible endpoints such as OpenAI, Groq, OpenRouter, Ollama, etc.). Unconfigured features are disabled with a clear message |
| Security | HMAC over raw request bodies, secrets only in `.env`, tokens and phone numbers redacted from logs, FFmpeg invoked with argument arrays (no shell), file magic-byte validation, `.calc` without `eval`, and AI prompt-injection guards (canary + output filtering) |
| Single process | PM2 fork mode, one instance (SQLite + per-user message ordering; do not use cluster mode) |

---

## 2. Required credentials

| Credential | Where to get it | `.env` variable |
|---|---|---|
| Admin number | Your WhatsApp number, including country code and without `+` | `ADMIN_NUMBERS` |
| Admin API token | Generate one with `openssl rand -hex 24` | `ADMIN_API_TOKEN` |
| Phone Number ID | Meta for Developers → WhatsApp → API Setup | `WA_PHONE_NUMBER_ID` |
| **Permanent** access token | Business Settings → System Users → Generate token (with `whatsapp_business_messaging` and `whatsapp_business_management` permissions) | `WA_ACCESS_TOKEN` |
| App Secret | App → Settings → Basic | `WA_APP_SECRET` |
| Verify Token | Choose your own; it must match the value configured in Meta | `WA_VERIFY_TOKEN` |
| AI provider (optional) | Gemini, Groq, OpenRouter, OpenAI, or an OpenAI-compatible endpoint | `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` |
| STT/TTS (optional) | OpenAI-compatible provider, or local `espeak-ng` for TTS | `STT_*`, `TTS_*` |

Temporary tokens from the API Setup page **expire after 24 hours**. Do not use
them in production; create a System User token instead.

---

## 3. Installation

### 3.1 Windows 10/11 with WSL2 (Ubuntu)

1. Open PowerShell as Administrator and run `wsl --install -d Ubuntu`. Restart and create an Ubuntu user.
2. In Ubuntu:
   ```bash
   sudo apt update && sudo apt install -y ffmpeg git curl build-essential python3 espeak-ng
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   node -v   # should be v20 or later
   ```
3. Keep the project **inside** the Linux filesystem (for example, `~/whatsapp-bot`), not under `/mnt/c/...` (which can be slower and cause file-permission/SQLite issues).
4. Install and configure:
   ```bash
   cd ~/whatsapp-bot
   npm install
   cp .env.example .env && chmod 600 .env
   nano .env                 # set ADMIN_NUMBERS, ADMIN_API_TOKEN, etc.
   npm run check             # check .env, ffmpeg, and Meta credentials
   npm test                  # optional: 142 tests
   ```
5. **To keep WSL running 24/7** (a commonly missed step):
   - Enable systemd in Ubuntu: edit `sudo nano /etc/wsl.conf` and add
     ```
     [boot]
     systemd=true
     ```
   - Disable automatic VM shutdown: create or edit `C:\Users\<name>\.wslconfig` in Windows:
     ```
     [wsl2]
     vmIdleTimeout=-1
     ```
     Then run `wsl --shutdown` in PowerShell and reopen Ubuntu.
   - Start WSL automatically when Windows starts: in **Task Scheduler**, create a task with trigger *At startup* (or *At log on*) and action `wsl.exe -d Ubuntu -u <user> -- sleep infinity`; select *Run whether user is logged on or not*.
   - In Windows Power settings, prevent the PC from sleeping (Sleep = Never) and disable hibernation if needed. If the PC shuts down or sleeps, the bot stops; this is a hardware limitation, not a bug.

### 3.2 Linux / VPS

Follow steps 2–4 above, skipping the WSL-specific instructions. A small VPS
(1 vCPU / 1–2 GB RAM) is a good option if your home PC cannot stay on.

---

## 4. Running the bot

### Try it locally without Meta

```bash
npm run chat        # chat in the terminal; /as admin to act as admin; /img file.jpg to send an image
npm run simulate    # real HTTP server + mock signed webhook; 27 scenarios
```

### Production with PM2

```bash
sudo npm i -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup              # run the printed command (requires systemd on WSL)
pm2 install pm2-logrotate
pm2 logs wa-bot
```

The bot restarts automatically after a crash (with increasing delays) or when
memory exceeds 700 MB. On `pm2 stop/restart`, it shuts down gracefully and drains
the outbound queue.

### Cloudflare Tunnel (let Meta reach your PC without opening a port)

```bash
# install cloudflared: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
cloudflared tunnel login
cloudflared tunnel create wa-bot
cloudflared tunnel route dns wa-bot bot.yourdomain.com
# ~/.cloudflared/config.yml:
#   tunnel: <ID>
#   credentials-file: /home/<user>/.cloudflared/<ID>.json
#   ingress:
#     - hostname: bot.yourdomain.com
#       service: http://localhost:3000
#     - service: http_status:404
sudo cloudflared service install      # start automatically (systemd)
```

Without your own domain, `cloudflared tunnel --url http://localhost:3000` gives
you a temporary `trycloudflare.com` URL (it changes each time; use for testing,
not 24/7 production).

---

## 5. Meta Cloud API setup

1. Go to https://developers.facebook.com → Create App → choose **Business** → add the **WhatsApp** product.
2. Connect or create a **WhatsApp Business Account** and register a phone number. The number must not be active in the regular WhatsApp app unless using *Coexistence* (see note below).
3. Create a **System User**, assign the WABA asset and permissions, then generate a permanent token for `WA_ACCESS_TOKEN`.
4. Get the **Phone Number ID** and **App Secret**, then add them to `.env`.
5. Start the bot (`pm2 start …`) and tunnel. In App → WhatsApp → **Configuration** → Webhook:
   - Callback URL: `https://bot.yourdomain.com/webhook`
   - Set the verify token to match `WA_VERIFY_TOKEN`.
   - Click *Verify and save*, then **subscribe** to the `messages` field.
6. Run `npm run check`. If credentials are valid, it prints the phone number and account quality.
7. Send a message from your phone to the bot number, then run `.menu`.

**Message templates** are required for reminders/broadcasts outside the 24-hour
window. Create them in WhatsApp Manager → Message templates, using the *Utility*
category for reminders and *Marketing* for broadcasts. Set the language to
**Indonesian (id)** and use **one variable** in each template:

| Name (default in `.env`) | Example text | Variable |
|---|---|---|
| `bot_reminder` | `⏰ Reminder from the bot: {{1}}. Reply STOP to stop receiving messages.` | `{{1}}` = reminder text |
| `bot_broadcast` | `📣 {{1}} — Reply STOP to stop receiving these messages.` | `{{1}}` = announcement text |

Templates must be **Approved** before use. Template messages are **billed per
message** according to Meta's rates, and Meta may reject promotional templates.
Without an approved template, messages outside the 24-hour window are held
(not sent) and logged; the bot does not try to bypass this restriction.

**Coexistence** (using the same number in the WhatsApp Business app and Cloud
API) is available, but has app-version requirements, may require periodically
opening the app, and has other limitations. Check Meta's latest documentation
before relying on it.

---

## 6. Commands

The default prefix is `.` (change it with `COMMAND_PREFIX`). The menu and help
are generated from the same command registry.

**GENERAL**

| Command | Description | Access |
|---|---|---|
| `.feedback <message>` | Send feedback or a problem report to the admin | Everyone |
| `.help [command]` | Show help and details for a command | Everyone |
| `.info` | Show information about the bot | Everyone |
| `.lang id\|en` | Set the bot's reply language (Indonesian or English) | Everyone |
| `.menu [category\|all]` | Show the feature list (generated from the command registry) | Everyone |
| `.owner` | Show the bot owner/admin contact | Everyone |
| `.ping` | Check whether the bot responds and how long your message took | Everyone |
| `.quota` | Show your remaining daily feature quota | Everyone |
| `.runtime` | Show how long the bot has been running | Everyone |
| `.status` | Show the current bot status | Everyone |

**AI**

| Command | Description | Access |
|---|---|---|
| `.ai <question> \| .ai on \| .ai off` | Chat with AI, which has conversation memory. Send a photo with a caption to ask about the image. | Everyone |
| `.memory` | View what the AI remembers from your conversations | Everyone |
| `.persona <name> \| .persona custom <style> \| .persona custom off` | Choose an AI persona: assistant, teacher, writer, casual, or a custom style | Everyone |
| `.reset` | Clear your AI conversation memory | Everyone |
| `.summarize <text> \| reply to a message \| send a PDF` | Summarize long text, a replied-to message, or a PDF document | Everyone |

**STICKERS**

| Command | Description | Access |
|---|---|---|
| `.sticker [crop\|fit] [top text \| bottom text]` | Turn an image/video/GIF into a sticker. Options: `crop` (fill), `fit` (contain), and top/bottom text | Everyone |
| `.toimg (reply to a sticker)` | Convert a sticker to a PNG image (first frame for animated stickers) | Everyone |
| `.tovideo (reply to an animated sticker)` | Convert an animated sticker to an MP4 video | Everyone |

**MEDIA**

| Command | Description | Access |
|---|---|---|
| `.compress [target size]` | Compress an image or video (optional target size, for example, 500kb or 8mb) | Everyone |
| `.format <jpg\|png\|webp\|gif\|avif\|mp3\|ogg\|wav\|m4a\|mp4\|webm>` | Convert file formats. Images: jpg, png, webp, gif, avif. Audio: mp3, ogg, wav, m4a. Video: mp4, webm, gif (or extract audio) | Everyone |
| `.mediainfo (send/reply to a file)` | Show file metadata (original type, size, dimensions, duration, codec, hash) | Everyone |
| `.ocr (image + caption, or reply to an image)` | Read text from an image | Everyone |
| `.qr <text or URL>` | Generate a QR code from text or a URL | Everyone |
| `.resize <size>` | Resize an image: 800x600, 800 (width), x600 (height), 50%, or 800x600! (force exact size) | Everyone |
| `.stt (reply to a voice note) \| .stt auto on\|off` | Transcribe a voice note/audio to text. `.stt auto on` enables automatic transcription for each voice note. | Everyone |
| `.toaudio (video + caption, or reply to a video)` | Extract audio (MP3) from a video | Everyone |
| `.tts <text>` | Turn text into a voice message | Everyone |

**TOOLS**

| Command | Description | Access |
|---|---|---|
| `.calc <expression> (for example, .calc (12+8)*3/4)` | Safe calculator. Supports + - * / ^ % ( ), sqrt, sin, cos, log, ln, round, min, max, pi, e | Everyone |
| `.convert <amount> <from> <to> (for example, .convert 10 km mi, .convert 100 usd idr)` | Convert units and currencies (exchange rates from the configured API) | Everyone |
| `.date [time zone]` | Show today's date in the bot's time zone or another time zone | Everyone |
| `.note <text> \| .note list \| .note del <number> \| .note clear` | Manage private notes: add, list, and delete | Everyone |
| `.remind <time> <message> \| .remind list \| .remind del <number>` | Set reminders (requires `.start`). Examples: 10m, 2 hours, 17:30, tomorrow 08:00, 2026-12-25 09:00 | Everyone |
| `.time [time zone]` | Show the current time in the bot's time zone or another time zone, such as Asia/Tokyo | Everyone |
| `.todo <task> \| .todo list \| .todo done <number> \| .todo undo <number> \| .todo del <number> \| .todo clear` | Manage a to-do list: add, complete, and delete tasks | Everyone |
| `.translate [language] <text> (for example, .translate en selamat pagi)` | Translate text using AI. Without a language code, translates between Indonesian and English | Everyone |
| `.weather <city>` | Current weather and a 3-day forecast (Open-Meteo, no API key required) | Everyone |

**PRIVACY**

| Command | Description | Access |
|---|---|---|
| `.deletemydata [code]` | Delete all your data: history, AI memory, notes, tasks, and reminders | Everyone |
| `.mydata` | Export all your data stored by the bot as a JSON file | Everyone |
| `.start` | Opt in to bot-initiated messages, such as reminders | Everyone |
| `.stop` | Stop receiving bot-initiated messages | Everyone |

**ADMIN**

| Command | Description | Access |
|---|---|---|
| `.admin [add\|remove\|list <number>]` | Add, remove, or list bot admins | Admin |
| `.ai global on\|off` | Enable or disable AI for all users | Admin |
| `.autoreply pribadi on\|off\|status` | Enable/disable private-chat AI auto-replies for everyone (in groups: `.autoreply on\|off`) | Admin |
| `.bot on\|off\|status` | Disable or re-enable the bot in the current group only | Admin |
| `.mode <preset> \| .mode custom <instructions> \| .mode list \| .mode reset` | Set the bot's AI style for all users | Admin |
| `.allow <number> \| .allow list` | Allow a user to use the bot (when access mode is allowlist); `.allow list` shows the list | Admin |
| `.backup [list]` | Create a database backup (also runs daily; keeps 7 days). `.backup list` shows backups | Admin |
| `.ban <number> [reason]` | Ban a user from the bot | Admin |
| `.broadcast <message> \| .broadcast confirm <code> \| .broadcast cancel` | Send a message to opted-in users (two-step confirmation; uses templates outside the 24-hour window) | Admin |
| `.config` / `.config access open\|allowlist` / `.config cmd <name> on\|off` / `.config cooldown <name> <seconds>` / `.config level <name> admin\|user` / `.config reset <name>` | View or change access mode, commands, cooldowns, and access levels | Admin |
| `.disallow <number>` | Revoke a user's access | Admin |
| `.errors [count]` | Show recent errors and dead-letter messages | Admin |
| `.health` | Show bot health: memory, queue, providers, Meta connection, and latest backup | Admin |
| `.logs [n]` | Show the last n log lines (max 40; numbers and tokens are redacted) | Admin |
| `.maintenance on\|off` | Enable or disable maintenance mode (only admins are served) | Admin |
| `.setlimit <feature> <amount\|reset>` | Set a per-user daily feature limit (0 = unlimited; reset = restore default) | Admin |
| `.stats` | Show message, user, and feature usage statistics | Admin |
| `.unban <number>` | Unban a user | Admin |

Additionally, regular text messages (not commands) receive an AI reply if AI is
configured and enabled. Voice notes are transcribed automatically when
`.stt auto on` is enabled.

### Meta-limited features

- **Messages outside the 24-hour window** require an approved (paid) template; this applies to reminders and broadcasts.
- **Stickers:** WebP, 512×512; static stickers up to 100 KB and animated stickers up to 500 KB. The bot compresses them to fit or reports a clear error.
- **Buttons:** up to 3. **Lists:** up to 10 rows. Extra buttons are truncated; lists with more than 10 rows are rejected.
- **Media size** is limited by `MAX_DOWNLOAD_MB` (default 25) and Meta's limits for each media type.
- **Long text** is split into chunks of up to 4,000 characters.
- **Text on animated stickers** is not supported; the bot reports this clearly.

---

## 7. Security & privacy

- Webhook requests **must** have a valid HMAC signature; without `WA_APP_SECRET`, all POST requests are rejected (503).
- Keep secrets only in `.env` (set file permissions to 600; never commit it). Logs redact tokens, API keys, and phone numbers (`6281****789`).
- AI guard: user text is treated as data; requests to reveal prompts, `.env`, or keys are rejected before reaching the provider; responses are filtered for canaries, secrets, and system-prompt fragments.
- `.mydata` exports user data; `.deletemydata` deletes it after two-step confirmation with a one-time code.
- Broadcasts use a preview and confirmation code, go only to opted-in users, and include opt-out instructions in each message.
- `/health` and `/metrics` require an admin token; security headers are provided by Helmet.
- Review `npm audit` results before deployment. Update dependencies with API changes and project tests in mind.

---

## 8. Maintenance

| Task | How |
|---|---|
| Backups | Scheduled with `BACKUP_CRON` and retained according to `BACKUP_RETENTION_DAYS`; run manually with `npm run backup` or `.backup` |
| Restore | Stop the bot, copy a backup from `data/backups/` to `data/bot.db`, delete `bot.db-wal`/`-shm`, then restart |
| Health | `.health` (admin) or `curl -H "Authorization: Bearer $ADMIN_API_TOKEN" localhost:3000/health` |
| Logs | `logs/bot-YYYY-MM-DD.log` (automatically deleted according to `LOG_RETENTION_DAYS`), `.logs`, `.errors` |
| Update | `git pull` / replace files → `npm install` → `npm test` → `pm2 restart wa-bot` (database migrations run automatically) |
| Admin alerts | Rejected Meta token, high memory, growing queue, or AI quota at 80% are reported to admins (rate-limited to avoid spam; outside the 24-hour window, requires `WA_TEMPLATE_ALERT`) |

---

## 9. Troubleshooting

| Symptom | Common cause | Solution |
|---|---|---|
| Bot configuration is incomplete | `.env` has not been configured | Fill in the required values, then run `npm run check` |
| Meta webhook verification fails | Verify token mismatch / tunnel is down / incorrect URL | Match `WA_VERIFY_TOKEN`; check `curl https://bot.domain/webhook?hub.mode=subscribe&hub.verify_token=…&hub.challenge=1` |
| Messages arrive but get no reply | `messages` webhook field is not subscribed; `WA_APP_SECRET` is wrong (look for 401 errors related to invalid or missing signatures) | Subscribe to the field and verify the App Secret |
| Replies work only within the 24-hour window | Meta policy | Ask the user to message first or use an approved template |
| Error 131047 | Message sent outside the 24-hour window without a template | Use an approved template (reminders/broadcasts already do this automatically) |
| Error 190 / token rejected | Token expired or revoked | Create a permanent System User token, update `.env`, and restart |
| Animated sticker fails or is too large | Video is too long or complex | Try a video of 6 seconds or less |
| First OCR attempt fails | Language data has not been downloaded yet (requires internet once) | Check the connection or set `OCR_LANG_PATH` to the folder containing `*.traineddata` |
| `.tts` fails | `TTS_PROVIDER=espeak` but `espeak-ng` is missing, or API settings are incomplete | Run `sudo apt install espeak-ng` or configure `TTS_*` |
| Bot stops when the PC sleeps / WSL stops | See step 5 in section 3.1 | Set `vmIdleTimeout=-1`, configure Task Scheduler, and disable sleep |
| `EADDRINUSE` | Port is already in use | Change `PORT` or run `lsof -i :3000` |
| SQLite is slow or locked in WSL | Project is under `/mnt/c` | Move it into `~/` |

---

## 10. Limitations and testing

- **There is no guarantee of "100% ban-free" operation or "100% uptime."** In Cloud API mode, the bot uses Meta's official API and follows opt-in and 24-hour-window rules, which can reduce risk. Account quality, user spam reports, and Meta policies are outside the bot's control. Uptime depends on your PC/WSL, power, and internet connection.
- **Tested in the development environment** (Linux, without a Meta account): 142 Vitest tests, 27 simulator scenarios, PM2 restart after `kill -9`, and graceful shutdown. The Meta adapter was tested against a **mock Graph API** (request format, error classification, media upload/download), not Meta itself.
- **Not yet tested** (requires your environment): connecting to a real Meta account (live sending, webhook verification, templates, account quality), your Windows WSL2 + systemd + Task Scheduler setup, PM2 on Windows/WSL, Cloudflare Tunnel, real AI/STT/TTS providers (tested with a mock server), TTS with `espeak-ng` (not installed in the test environment), and first-time OCR language data downloads (tested with local data). See the [manual test checklist](./docs/CHECKLIST-UJI-MANUAL.md).
- Graph API version (`v25.0`) and Meta requirements can change; consult the official documentation if issues occur after an update.
- Text on animated stickers is not supported.
