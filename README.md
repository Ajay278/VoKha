# VoKha — Voice Khata Book

**Sarvam-powered. Voice-first. Built for Bharat.**

**Try it out:** [https://voice-khata-jade.vercel.app/](https://voice-khata-jade.vercel.app/) *(No login required — opens directly with sample shop data ready to explore.)*

VoKha (Voice Khata Book) is a bilingual **Telugu (`te-IN`) and Hindi (`hi-IN`)** voice-first accounting ledger and PWA built for local shops and small businesses. All accounting data stays local-first on the device in IndexedDB (via Dexie), while **five Sarvam AI models** power speech recognition, intent extraction, business queries, natural reminders, spoken briefings, and bill scanning behind a secure server backend.

### Quick Steps to Try
1. Open the live link and watch the rolling green shop shutter reveal the dashboard (unmute for sound or click Skip).
2. Switch between **Telugu** and **Hindi** at the top to update the entire interface.
3. On **Home**, tap **Play Briefing** to hear today's summary via Bulbul v4 Flash.
4. On **Voice**, speak or type a transaction, optionally enable name boosting (**Saaras keyterms**), review the draft, and confirm.
5. On **Scan**, pick the built-in Telugu or Hindi sample bill (or use the live camera) to extract rows with Sarvam Vision.
6. On **Queries**, ask a question (or tap a quick prompt) for exact local totals and a spoken answer.
7. Tap **Send Reminder** next to any pending due to refine the message with Mayura v1, open WhatsApp, or download a Bulbul voice note.

---

## Sarvam AI Capabilities Used

Every AI capability in VoKha runs **server-side** through Express API routes using `SARVAM_API_KEY`—never exposing credentials to the browser.

| Capability | Sarvam Model | Upstream Endpoint | How VoKha Uses It |
| --- | --- | --- | --- |
| **Speech-to-Text + Keyterm Boosting** | `saaras:v4` | `POST https://api.sarvam.ai/speech-to-text` | Transcribes Telugu, Tenglish, Hindi, and Hinglish recordings (max 25s / 4 MiB). Supports **opt-in `keyterms` boosting** (up to 50 party names × 64 chars) so shop-specific customer/supplier names transcribe accurately without sending balances or amounts. |
| **Structured Intent Extraction** | `sarvam-105b-conversations` | `POST https://api.sarvam.ai/v2/chat/completions` | Converts natural spoken transcripts into Zod-validated transaction proposals (`sale`, `receipt`, `purchase`, `payment`, `cashSale`, `expense`, integer-paise amounts, payment method, party name). Never auto-saves—always routes to editable **Review & Confirm**. |
| **Read-Only Query Classification** | `sarvam-105b-conversations` | `POST https://api.sarvam.ai/v2/chat/completions` | Classifies spoken or typed business questions into 10 deterministic local query types (`daily_sales`, `customer_balance`, `top_debtors`, monthly sales, expenses, etc.). Hardened JSON extraction & schema normalization; all math executes locally on IndexedDB. |
| **Text-to-Speech & Voice Notes** | `bulbul:v4-flash` | `POST https://api.sarvam.ai/text-to-speech` | Uses conversational personas **`kavitha_te_conversation`** (Telugu) and **`simran_hi_conversation`** (Hindi) for one-tap **Day-Close spoken briefings**, query answers, entry confirmation readbacks, and **playable/downloadable `.wav` udhar payment reminder voice notes**. |
| **Colloquial & Code-Mixed Reminders** | `mayura:v1` | `POST https://api.sarvam.ai/translate` | Adapts polite payment reminders into `formal`, `modern-colloquial`, or `code-mixed` (Tenglish/Hinglish) tones. Includes an **exact-amount verification safeguard** (`amountVerified`) to ensure the due rupee amount is never altered or dropped. |
| **Snap-to-Khata Bill & Notebook Scan** | `sarvam-vision-v1` (Document AI) | `POST /doc-ai/v1/job/extract` → poll `/status` → fetch `/results` | Scans printed supplier invoices, cash receipts, or handwritten khata pages (JPG, PNG, WebP, or PDF up to 6 MiB). Extracts vendor/party, date, grand total, and line items into an editable Review & Confirm queue with per-row duplicate-save protection. |

### Live-Verified Examples (Sarvam Vision)

Tested end-to-end against `sarvam-vision-v1`:
- **Telugu sample bill (`₹4,400`)**: Extracted `శ్రీ లక్ష్మి ట్రేడర్స్`, `2026-12-28`, and all 3 native-script rows (`బాస్మతి బియ్యం ₹1,450`, `సన్‌ఫ్లవర్ నూనె ₹1,800`, `కందిపప్పు ₹1,150`) at **98.44% confidence**.
- **Hindi sample bill (`₹4,500`)**: Extracted `श्री लक्ष्मी ट्रेडर्स`, `2026-12-28`, and all 3 native-script rows (`बासमती चावल ₹1,450`, `सरसों तेल ₹1,950`, `तूर दाल ₹1,100`) at **98.47% confidence**.

---

## Key Features

### Opening Experience
- **Animated Shop-Shutter Splash**: Full-screen deep forest-green VoKha rolling metal shutter built from the approved artwork (`/assets/aistudio/VoKha_Voice_Khata_Book_Interface_362a83c6.png`) with seamless desktop edge blending.
- **Timeline**: Holds briefly (`~0.85s`), rolls upward via GPU-accelerated `transform: translate3d(0, -104%, 0)` over `~1.65s`, revealing the already-loaded dashboard underneath, then unmounts cleanly.
- **Web Audio Rolling Sound**: Lightweight synthesized metallic shutter sound (`src/utils/shutterSound.ts`) with latch click, slat rattle, and overhead drum rumble—no large audio files, synced mute toggle, silent fallback when autoplay is blocked.
- **Smart Launch Controls**: Plays once per fresh app load (never replays on tab switches or re-renders), includes a fast **Skip** button, typographic fallback if artwork fails to load, and `prefers-reduced-motion` support.

### Accounting & Local-First Data
- **Integer-Paise Ledger**: All balances and entries are stored in safe integer paise inside IndexedDB (`voice_khata_bilingual_v1` via Dexie)—zero floating-point rounding drift.
- **Append-Only Safety**: Mistakes are corrected via **one-level reversals** rather than deleting history.
- **Auto-Seeded Sample Shop**: Realistic bilingual sample parties and transactions load once on first launch (tracked via `localStorage`) and can be cleared or reloaded anytime.
- **Cross-Script Fuzzy Matching**: Optional `altName` aliases match parties spoken in Telugu, Hindi, or English.

### Voice, Queries & Reminders
- **Push-to-Talk Voice Entry (`Voice` tab)**: Records up to 25 seconds (or type/edit transcript directly), opt-in **Saaras `keyterms`** toggle, structured Review & Confirm panel, idempotency keys preventing duplicate saves, and optional spoken confirmation.
- **Ask Your Ledger (`Queries` tab)**: Natural-language read-only questions with quick prompts, opt-in keyterm boosting, exact local arithmetic, and Bulbul read-aloud playback.
- **Day-Close Spoken Briefing (`Home` tab)**: Instant daily summary covering sales, cash/UPI/credit split, collections, expenses, and top debtor, spoken aloud via Bulbul.
- **Polite Udhar Reminders**: Both **WhatsApp `wa.me` link** (digits-only phone sanitization) + copy text, and **Bulbul `.wav` voice note** play/download—with **Mayura tone adaptation** (`formal`, `friendly/colloquial`, `Tenglish/Hinglish`).

### Snap-to-Khata Bill Scanning (`Scan` tab)
- **Live In-App Camera Modal**: Real `navigator.mediaDevices.getUserMedia` camera preview with front/back camera flip, JPEG frame capture, automatic stream cleanup, and graceful upload fallback if camera access is unavailable or denied.
- **Sample Bills Included**: Built-in one-tap **Telugu (`₹4,400`)** and **Hindi (`₹4,500`)** wholesale invoice thumbnails for immediate testing.
- **Auto Image Compression**: Large bill photos (`>1.8 MB`) are automatically compressed client-side before upload to stay comfortably under Vercel's 4.5 MB serverless payload limit while preserving OCR sharpness.
- **Editable Review Queue**: Every extracted row can be edited (type, amount, payment method, party/new party, date, note) or removed before confirming, with per-row idempotency (`vision-${row.id}`).

### Mobile, Desktop & PWA Support
- **Responsive Navigation**: Desktop 3-zone sticky header; mobile compact header with slide-down **top menu drawer** (all 5 tabs) plus thumb-zone **bottom tab bar**.
- **Narrow-Phone Polish**: Clean wrapping/stacking on `320–360px` screens for Reminder Sheet buttons, Scan Bill actions, and Toast notifications; scrollable Add Party bottom sheet (`max-h-[92dvh]`) with safe-area padding so the Save button stays reachable with the virtual keyboard open.
- **Offline App Shell**: `public/sw.js` (`voice-khata-shell-v2`) precaches the shell and shutter artwork while bypassing `/api/*` and audio responses so private transcripts and live WAV audio are never cached.
- **Installable PWA**: Web App Manifest, icons (`192`, `512`, maskable, Apple touch), Android/desktop install prompt button, and iOS Safari Share-sheet install instructions.

---

## Backend API Routes

All routes live in the shared `server/app.ts` factory (used by both `server.ts` locally and Vercel's `api/index.ts` serverless handler with explicit `.js` ESM imports), backed by `server/sarvam.ts` and `server/vision.ts`:

| Method | Route | Purpose | Limits & Validation |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Returns server readiness and active model IDs (`stt`, `llm`, `tts`, `translate`, `vision`). | — |
| `POST` | `/api/voice/transcribe` | Multipart audio upload to **Saaras v4** with optional `keyterms`. | 4 MiB max, audio MIME allowlist, `keyterms` capped at 50 × 64 chars. |
| `POST` | `/api/voice/intent` | Extracts Zod-validated transaction proposal via **sarvam-105b-conversations**. | Non-empty transcript, `languageCode` (`te-IN` \| `hi-IN`). |
| `POST` | `/api/voice/query-intent` | Classifies read-only business query via **sarvam-105b-conversations**. | Strict schema validation + nullable normalization. |
| `POST` | `/api/voice/speak` | Synthesizes audio via **Bulbul v4 Flash** (`Cache-Control: no-store`). | Text length validated, language-mapped speaker ID. |
| `POST` | `/api/voice/adapt-reminder` | Adapts reminder tone via **Mayura v1** with exact-amount check. | 1–1,000 chars, mode allowlist, returns `amountVerified`. |
| `POST` | `/api/vision/scan-bill` | Multipart image/PDF upload to **Sarvam Vision (`sarvam-vision-v1`)**. | 6 MiB max, JPG/PNG/WebP/PDF allowlist, polls job up to ~30s. |

---

## Environment Variables

Configure these in your server environment (`.env` locally or Secrets in production). Never prefix `SARVAM_API_KEY` with `VITE_`.

```env
SARVAM_API_KEY=""
SARVAM_STT_MODEL="saaras:v4"
SARVAM_LLM_MODEL="sarvam-105b-conversations"
SARVAM_TTS_MODEL="bulbul:v4-flash"
SARVAM_TRANSLATE_MODEL="mayura:v1"
SARVAM_TTS_SPEAKER_TE="kavitha_te_conversation"
SARVAM_TTS_SPEAKER_HI="simran_hi_conversation"
```

---

## Local Development & Build

```bash
npm install        # Install dependencies
npm run dev        # Start Express + Vite middleware server on http://localhost:3000
npm run lint       # Type-check with tsc --noEmit
npm run build      # Build production frontend bundle to dist/
npm start          # Run production server (node server.ts)
```

---

## Project Structure

```text
vercel.json                        # Vercel build, 60s maxDuration for Vision, API & SPA rewrites
api/
  index.ts                         # Vercel Serverless Function entrypoint (exports shared Express app)
server.ts                          # Local/Node server mounting shared API app + Vite/static serving
server/
  app.ts                           # Shared Express routes, multer validation, and error handling
  sarvam.ts                        # Saaras v4, sarvam-105b-conversations, Bulbul v4 Flash, Mayura v1
  vision.ts                        # Sarvam Vision (sarvam-vision-v1) async Document AI client
src/
  App.tsx                          # App shell, shutter splash trigger, desktop & mobile nav
  index.css                        # Tailwind v4 design tokens, shutter slat texture & motion rules
  domain/
    ledger.ts                      # Zod schemas, integer-paise math, reversals, fuzzy matching
    queries.ts                     # Deterministic local query resolver, day-close summary, templates
    i18n.ts                        # Complete Telugu (te-IN) and Hindi (hi-IN) copy decks
    sampleData.ts                  # Localized sample shop parties and transactions
  services/
    database.ts                    # Dexie IndexedDB persistence
    voiceClient.ts                 # Typed client wrappers for /api/voice/* and /api/vision/*
  utils/
    shutterSound.ts                # Web Audio API synthesized metallic rolling-shutter sound
  hooks/
    useAudioRecorder.ts            # Push-to-talk MediaRecorder (25s cap)
    useSpeechPlayer.ts             # Bulbul WAV playback & blob synthesis helper
    usePWAInstall.ts               # Android/desktop install prompt & iOS detection
  components/
    ShopShutterSplash.tsx          # Animated full-screen VoKha shutter opening sequence
    DayCloseCard.tsx               # Daily summary & Bulbul spoken briefing
    PartiesPanel.tsx               # Customer/supplier accounts, manual entries, reversals, Add Party
    VoicePanel.tsx                 # Voice entry, opt-in keyterms, Review & Confirm
    ScanBillPanel.tsx              # Bill scan, sample Telugu/Hindi bills, editable row queue
    CameraCaptureModal.tsx         # Live getUserMedia camera modal with flip & upload fallback
    QueriesPanel.tsx               # Read-only ledger Q&A with spoken answers
    ReminderSheet.tsx              # Mayura tone selector, WhatsApp link, Bulbul WAV voice note
    PWAControls.tsx                # Offline banner & install button/instructions
public/
  assets/aistudio/                 # Approved VoKha rolling-shutter artwork
  sw.js                            # Service worker (caches shell/artwork, bypasses /api/* & audio)
  manifest.webmanifest             # PWA manifest & icons
```

---

## Privacy, Security & Known Limitations

- **Local-first storage**: Customer ledgers, phone numbers, and transaction histories remain in browser IndexedDB. Only explicit user actions send audio, text snippets, or bill images to Sarvam AI via the server.
- **Zero raw media persistence**: Uploaded voice recordings and bill images stay in memory only for the duration of the API request and are never written to disk, IndexedDB, or service-worker cache.
- **Human-in-the-loop**: No AI-extracted voice or Vision entry ever auto-saves; every mutation passes through Review & Confirm with idempotency protection.
- **Known limitations**:
  - Browsers block unprompted autoplay audio on first visit before a user gesture; when blocked, the shutter rolls smoothly without sound and never delays access.
  - The full-resolution shutter PNG is ~2 MB on first load (preloaded in `index.html` and precached by the service worker for instant repeat/offline launches).
  - Live camera capture depends on device hardware and browser/iframe permissions (automatically falls back to file upload when unavailable).
  - A custom always-listening local wake-word engine (e.g., `"Hey Voice Khata"`) is intentionally out of scope for noisy shop environments.
