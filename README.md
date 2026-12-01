<div align="center">
  <img src="./public/logo.svg" alt="kyt" width="76" height="76" />

  <h1>kyt — key your thoughts</h1>

  <p>
    <strong>Anonymous publicly. Saved privately. Everything wipes at 00:00 UTC.</strong>
  </p>

  <p>
    <a href="https://kyt.today"><strong>kyt.today</strong></a> ·
    <a href="#how-it-works">How It Works</a> ·
    <a href="#card-system--traction-tags">Cards &amp; Tags</a> ·
    <a href="#security--moderation">Security</a> ·
    <a href="#local-development">Local Dev</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind v4" />
    <img src="https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=black" alt="Supabase" />
    <img src="https://img.shields.io/badge/Moderation-OpenAI_Omni-F97316?style=flat-square" alt="OpenAI Moderation" />
  </p>
</div>

---

## Overview

**kyt** is an ephemeral, anonymous text board built for unfiltered thoughts without permanent social-feed baggage.

Every 24 hours is a single **Cycle** anchored by one shared daily prompt. Anyone can read the live board; signing in with Google lets you key thoughts, echo posts, join anonymous threads, and keep a permanent **Private Vault** of everything you wrote—even after the public board burns at midnight UTC. Your name and email are never shown anywhere on the platform.

---

## How It Works

1. **24-Hour Cycles (`00:00 UTC`)** — Each day starts with a fresh board and a new prompt pulled from the prompt queue. A live countdown ticks down to midnight UTC (switching to `FINAL HR` in the last 60 minutes).
2. **Key a Thought** — Write up to 280 characters, pick a frequency, style your card with tactile surfaces and typography voices (with optional synthesized keystroke audio), and post anonymously.
3. **Echoes & Anonymous Threads** — Resonate with thoughts via **Echoes** or open a reply thread where participants receive deterministic per-thread aliases (`OP`, `#01`, `#02`, …).
4. **The Cycle Survivor** — When the clock hits `00:00 UTC`, every live post vanishes from the public feed—except the single highest-echoed thought, which is immortalized forever in the **Survivors** archive.
5. **Private Vault & Story Cards** — Your own thoughts stay archived privately in **My Vault** (exportable anytime as JSON), and any live thought can be shared via a `9:16` rendered Story PNG or a `/t/[id]` permalink with dynamic Open Graph cards.

---

## Card System & Traction Tags

### Frequencies
| Frequency | Vibe |
| :--- | :--- |
| `#daily-prompt` | Direct answers to the active 24-hour prompt |
| `#3am` | Late-night thoughts you would never put on main |
| `#hot-takes` | Unpopular opinions stated without a profile attached |
| `#unfiltered` | Stream-of-consciousness—whatever is on your mind right now |

### Card Surfaces & Typography Voices
- **5 Base Surfaces**: `Obsidian` (dark slate), `Receipt` (warm paper), `Sticky` (yellow note), `Dusk` (indigo gradient), and `Terminal` (phosphor green).
- **1 Unlockable Surface**: `Newsprint` — unlocked permanently by winning a Cycle Survivor or posting during the Founding Cohort (Cycles `#001–#010`).
- **4 Voices**: `Clean` (*Plus Jakarta Sans*), `Mono` (*JetBrains Mono*), `Serif` (*Instrument Serif*), and `LOUD` (*Oswald* uppercase).

### Live Traction Tags
Tags are derived dynamically on the client across the full live cycle (max 1 tag per thought; highest priority wins):

| Priority | Tag | Board Gate | Post Floor | Rule |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Surviving** | Any | `3+` echoes | Single `#1` echoed thought in the cycle |
| **2** | **Amplified** | `50+` live thoughts | `10+` echoes | Top `1%` eligible echoed slots after Survivor |
| **3** | **Resonating** | `10+` live thoughts | `3+` echoes | Top `10%` of live thoughts by echoes |
| **4** | **Sparking** | `10+` live thoughts | `3+` replies | Top `10%` of live thoughts by replies |

---

## Security & Moderation

Because **kyt** is open to the public and promises strict anonymity, safety and privacy are enforced across both Next.js and PostgreSQL:

- **Strict Public Anonymity** — Public reads run exclusively through sanitized views (`public_thoughts`, `public_replies`) that never expose `author_id`. Author blocking uses per-row random opaque tokens (`block_token`) so real user UUIDs never reach the browser.
- **Two-Stage Content Moderation** — Posts and replies pass Unicode `NFKC` normalization and deterministic URL + PII pre-filters (blocking links, emails, phone numbers, SSNs, and card numbers without burning user quota) before running through OpenAI's `omni-moderation-latest` classifier (`allow`, `quarantine` for admin review, or `block`).
- **Atomic Anti-Spam Rate Limits** — Enforced via PostgreSQL transaction advisory locks (`pg_advisory_xact_lock`) and persistent `rate_limit_events` (max `10` thoughts/cycle, `4`/hour, `60s` cooldown; `30` replies/hour, `5s` cooldown)—preventing race conditions, delete-to-reset bypasses, and moderation API billing abuse.
- **Persistent Shadowbans** — Admin shadowbans store salted `HMAC-SHA256` hashes of normalized Google identities (`banned_identities`), automatically re-applying bans if a user deletes and recreates their account, and excluding shadowbanned accounts from public counts and Survivor selection.
- **Web & Database Hardening** — Strict `Origin` + `Content-Type` CSRF guards on all mutating routes, full Row Level Security (RLS) with revoked client write privileges on internal tables, and `Content-Security-Policy`, `HSTS`, `X-Frame-Options: DENY`, and `nosniff` headers.
- **Admin Console (`/admin`)** — Restricted to verified emails in `ADMIN_EMAILS` (returns `404` otherwise) with live feed monitoring, user report & AI filter triage, shadowban management, and bulk daily prompt queuing.

---

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router, Turbopack, `next/og` dynamic Open Graph images, PWA manifest)
- **UI & Motion**: [React 19](https://react.dev), [Tailwind CSS v4](https://tailwindcss.com), [Framer Motion](https://www.framer.com/motion/), [Lucide Icons](https://lucide.dev), Web Audio API
- **Database & Auth**: [Supabase](https://supabase.com) (PostgreSQL, Google OAuth via `@supabase/ssr`, RLS, `SECURITY DEFINER` RPCs, `pg_cron` daily wipe)
- **Moderation**: [OpenAI Moderation API](https://platform.openai.com/docs/guides/moderation) (`omni-moderation-latest`)
- **Hosting**: [Vercel](https://vercel.com)

---

## Project Structure

```text
kyt/
├── app/
│   ├── admin/                  # Server-gated admin console (/admin)
│   ├── api/
│   │   ├── account/            # JSON vault export & permanent account deletion
│   │   ├── admin/              # Moderation actions & daily prompt queue APIs
│   │   ├── notifications/      # Activity feed fetch & mark-as-read
│   │   ├── replies/            # Anonymous thread fetch & atomic reply creation
│   │   ├── settings/           # Card presets, sound toggle & opaque author blocks
│   │   └── thoughts/           # Thought creation & server-side deletion
│   ├── auth/callback/          # Google OAuth PKCE callback + ban persistence check
│   ├── privacy/ & terms/       # Legal pages
│   ├── t/[id]/                 # Public share permalink + dynamic OG image route
│   ├── layout.tsx              # Root fonts, viewport & PWA metadata
│   ├── manifest.ts             # Web app manifest
│   └── page.tsx                # Main server-hydrated board entry
├── components/
│   ├── KytShell.tsx            # Responsive desktop sidebar + mobile shell
│   ├── ThoughtCard.tsx         # Surface-styled thought card, echoes & actions
│   ├── ComposerDrawer.tsx      # Tactile card composer with swipe & keystroke audio
│   ├── ReplyDrawer.tsx         # Anonymous OP / #01 thread drawer
│   ├── VaultView.tsx           # Private Vault & Cycle Survivors archive
│   ├── ShareModal.tsx          # Offscreen HTML5 Canvas 9:16 Story PNG generator
│   ├── ActivityDrawer.tsx      # Replies, echo milestones & Survivor notifications
│   ├── SettingsDrawer.tsx      # Presets, unlocks, vault export & block manager
│   ├── SignInModal.tsx         # Google OAuth sign-in modal
│   └── AdminConsole.tsx        # 4-tab moderation, live monitor & prompt manager
├── lib/
│   ├── supabase/               # Browser, SSR server, proxy & service-role clients
│   ├── frequencies.ts          # Channels & rate-limit constants
│   ├── surfaces.ts             # Surface palettes & typography classes
│   ├── tags.ts                 # Live cycle traction tag engine
│   ├── moderation.ts           # URL/PII pre-filter + OpenAI moderation pipeline
│   ├── security.ts             # Origin CSRF guard, UUID validation & HMAC hashing
│   ├── unlocks.ts              # Founding Cohort & Newsprint surface rules
│   └── admin.ts                # Verified admin email guard
└── proxy.ts                    # Supabase SSR session refresh proxy
```

---

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-service-role-secret-key

# Canonical site URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# OpenAI Moderation (optional in local dev; required in production)
OPENAI_API_KEY=sk-...

# Comma-separated verified emails allowed to access /admin
ADMIN_EMAILS=you@example.com

# Optional dedicated secret for persistent shadowban HMAC hashing
BAN_HASH_SECRET=generate-a-random-32-byte-hex-string
```

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Local Tag Preview Mode:** Visit [`http://localhost:3000/?mock_tags=1`](http://localhost:3000/?mock_tags=1) while running `npm run dev` to preview all four traction badges (`Surviving`, `Amplified`, `Resonating`, `Sparking`) across all six card surfaces and test live echo promotion without extra accounts. This mode is triple-guarded to local development and completely stripped from production builds.

### 4. Production build check

```bash
npm run build
```

---

<div align="center">
  <sub>key your thoughts · vanishes every 24h</sub>
</div>
