<div align="center">
  <img src="./public/logo.svg" alt="kyt" width="76" height="76" />

  <h1>kyt — key your thoughts</h1>

  <p>
    <strong>Anonymous publicly. Saved privately. Everything wipes at 00:00 UTC.</strong>
  </p>

  <p>
    <a href="https://kyt.today"><strong>kyt.today</strong></a> ·
    <a href="#how-it-works">How It Works</a> ·
    <a href="#card-system--unlocks">Cards &amp; Unlocks</a> ·
    <a href="#privacy--safety">Privacy &amp; Safety</a> ·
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

Every 24 hours is a single **Cycle** anchored by one shared daily prompt. Anyone can read the live board; signing in with Google lets you key thoughts, echo posts, join anonymous threads, earn milestone card skins, and keep a permanent **Private Vault** of everything you wrote—even after the public board burns at midnight UTC. Your name and email are never shown anywhere on the platform.

---

## How It Works

1. **24-Hour Cycles (`00:00 UTC`)** — Each day starts with a fresh board and a new prompt. A live countdown ticks down to midnight UTC (switching to `FINAL HR` in the last 60 minutes).
2. **Key a Thought** — Write up to 280 characters, pick a frequency, style your card with tactile surfaces and typography voices (with optional synthesized keystroke audio), and post anonymously.
3. **Echoes & Anonymous Threads** — Resonate with thoughts via **Echoes** or open a reply thread where participants receive deterministic per-thread aliases (`OP`, `#01`, `#02`, …).
4. **The Cycle Survivor** — When the clock hits `00:00 UTC`, every live post vanishes from the public feed—except the single highest-echoed thought, which is immortalized forever in the **Survivors** archive.
5. **Private Vault & Story Cards** — Your own thoughts stay archived privately in **My Vault** (exportable anytime as JSON), and any live thought can be shared via a `9:16` rendered Story PNG (with optional daily prompt context on `#daily-prompt` cards) or a `/t/[id]` permalink with dynamic Open Graph cards.

---

## Card System & Unlocks

### Frequencies
| Frequency | Vibe |
| :--- | :--- |
| `#daily-prompt` | Direct answers to the active 24-hour prompt |
| `#3am` | Late-night thoughts you would never put on main |
| `#hot-takes` | Unpopular opinions stated without a profile attached |
| `#unfiltered` | Stream-of-consciousness—whatever is on your mind right now |

### Base Surfaces, Typography Voices & Appearance
- **5 Base Surfaces**: `Obsidian` (dark slate), `Receipt` (warm paper), `Sticky` (yellow note), `Dusk` (indigo gradient), and `Terminal` (phosphor green).
- **4 Voices**: `Clean` (*Plus Jakarta Sans*), `Mono` (*JetBrains Mono*), `Serif` (*Instrument Serif*), and `LOUD` (*Oswald* uppercase).
- **Inline Formatting**: Lightweight `*italics*` and `~~strikethrough~~` markdown syntax works in thoughts and replies, rendered across cards, Story PNGs, and Open Graph images.
- **Dark & Light Mode**: Flicker-free Dark (default) and warm editorial Light mode across the entire board, drawers, modals, and legal pages—synced across tabs while keeping every card skin's authentic palette and pure-CSS texture intact.

### 7 Rare Milestone Skins
Unlocked permanently through participation and verified server-side (tucked neatly inside a collapsible Rare Skins menu so the main composer stays uncluttered):

| Skin | Milestone | Unlock Requirement |
| :--- | :--- | :--- |
| **Newsprint** | Founding Cohort | Post during Cycles `#001–#010` |
| **Gilded** | Cycle Survivor | Win `1` Cycle Survivor |
| **Ember** | Resonance | Accumulate `25+` total echoes across your thoughts |
| **Blueprint** | Conversation Starter | Receive `10+` replies from others on a single thought |
| **Static** | Final Hour | Post in the final hour before `00:00 UTC` |
| **Kraft** | Regular | Post across `7` distinct cycles |
| **Monolith** | 3× Survivor | Win `3` Cycle Survivors |

### Live Traction Tags
Tags are derived dynamically on the client across the full live cycle (max 1 tag per thought; highest priority wins):

| Priority | Tag | Board Gate | Post Floor | Rule |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Surviving** | Any | `3+` echoes | Single `#1` echoed thought in the cycle |
| **2** | **Amplified** | `50+` live thoughts | `10+` echoes | Top `1%` eligible echoed slots after Survivor |
| **3** | **Resonating** | `10+` live thoughts | `3+` echoes | Top `10%` of live thoughts by echoes |
| **4** | **Sparking** | `10+` live thoughts | `3+` replies | Top `10%` of live thoughts by replies |

---

## Privacy & Safety

- **Public Anonymity by Design** — Public feeds and threads read strictly from sanitized database views that strip author identities, and author-level blocking uses opaque tokens so account identifiers are never exposed to the client.
- **Automated Safety & Structured Reporting** — Every thought and reply passes Unicode normalization, link/PII filtering, and OpenAI's `omni-moderation-latest` safety classifier before going live, backed by categorized user reporting with urgency triage in `/admin`.
- **Server-Side Rate Limiting & Verification** — Posting quotas, cooldowns, thread aliases, and rare skin unlocks are validated atomically on the server.
- **Hardened Web Defaults** — Protected with Row Level Security (RLS), same-origin CSRF checks on mutating endpoints, and strict `Content-Security-Policy`, `HSTS`, `X-Frame-Options`, and `nosniff` headers.
- **Zero-PII Analytics & Full Data Ownership** — Share attribution, funnel counters, and midnight cycle snapshots store zero user IDs or IP addresses. Export your entire Private Vault as JSON anytime; individually deleted posts vanish immediately from the board and Vault (purged after 14 days for moderation review), and full account deletion permanently hard-deletes all your data immediately.

---

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router, Turbopack, `next/og` Open Graph images, PWA manifest, static SEO routes & JSON-LD)
- **UI & Motion**: [React 19](https://react.dev), [Tailwind CSS v4](https://tailwindcss.com) (zero-flash Dark / Light mode), [Framer Motion](https://www.framer.com/motion/), [Lucide Icons](https://lucide.dev), Web Audio API
- **Database & Auth**: [Supabase](https://supabase.com) (PostgreSQL, Google OAuth via `@supabase/ssr`, RLS, RPCs, `pg_cron` daily wipe)
- **Moderation**: [OpenAI Moderation API](https://platform.openai.com/docs/guides/moderation) (`omni-moderation-latest`)
- **Hosting**: [Vercel](https://vercel.com)

---

## Project Structure

```text
kyt/
├── app/
│   ├── about/                  # Static About page & maker note
│   ├── admin/                  # Moderation, Insights analytics & prompt queue console
│   ├── api/
│   │   ├── account/            # JSON vault export & permanent account deletion
│   │   ├── admin/              # Moderation, prompt queue & Insights snapshot endpoints
│   │   ├── me/state/           # Deferred signed-in settings, activity, unlocks & quota
│   │   ├── notifications/      # Activity feed fetch, mark-as-read & soft-dismiss
│   │   ├── replies/            # Anonymous thread fetch & reply creation
│   │   ├── reports/            # Structured user report submission
│   │   ├── settings/           # Card presets, sound toggle & author blocks
│   │   ├── thoughts/           # Thought creation & 14-day soft-delete
│   │   ├── track/              # Zero-PII share, click & daily funnel tracking
│   │   └── vault/              # Lazy Private Vault & Cycle Survivors loader
│   ├── auth/callback/          # Google OAuth callback handler
│   ├── privacy/ & terms/       # Static legal pages
│   ├── t/[id]/                 # Public share permalink (noindex) + dynamic OG image
│   ├── globals.css             # Dual-theme tokens, rare textures & splash animations
│   ├── layout.tsx              # Root fonts, zero-flash theme init, metadata & viewport
│   ├── loading.tsx             # Native first-byte splash loader
│   ├── manifest.ts             # Web app manifest
│   ├── opengraph-image.tsx     # Static root 1200x630 Open Graph card
│   ├── page.tsx                # Critical-path SSR board entry + JSON-LD
│   ├── robots.ts               # Crawl rules & sitemap pointer
│   └── sitemap.ts              # Static XML sitemap
├── components/
│   ├── KytShell.tsx            # Responsive shell, dynamic code-splitting & lazy hydration
│   ├── BrandLoader.tsx         # Pure-CSS + SVG splash & lazy-panel loader
│   ├── CycleCountdown.tsx      # Isolated 1-second 00:00 UTC countdown widget
│   ├── LogoMark.tsx            # Theme-aware transparent inline SVG logo mark
│   ├── MasonryColumns.tsx      # Staggered 2-column masonry layout (md+)
│   ├── ThoughtCard.tsx         # Surface-styled thought card, tags & actions
│   ├── ComposerDrawer.tsx      # Tactile composer, swipe picker & rare skins view
│   ├── ReplyDrawer.tsx         # Anonymous OP / #01 thread drawer
│   ├── VaultView.tsx           # Private Vault & Cycle Survivors archive
│   ├── ShareModal.tsx          # Offscreen HTML5 Canvas 9:16 Story PNG generator
│   ├── ReportModal.tsx         # Structured report reason modal
│   ├── ActivityDrawer.tsx      # Replies, milestones, skin unlocks & Survivor alerts
│   ├── SettingsDrawer.tsx      # Appearance, presets, rare skins, export & blocks
│   ├── InstallPromptBanner.tsx # Mobile Android PWA install banner & iOS home-screen guide
│   ├── SignInModal.tsx         # Google OAuth sign-in modal
│   ├── InfoModal.tsx           # First-visit intro modal (with maker note) & info sheet
│   └── AdminConsole.tsx        # Moderation, Live, Insights, Prompts & Ghost admin UI
├── lib/
│   ├── supabase/               # Browser, SSR server, cookie-gated proxy & admin clients
│   ├── frequencies.ts          # Channels & allowance constants
│   ├── logoMark.ts             # Vector logo paths & Path2D canvas renderer
│   ├── masonry.ts              # Deterministic height estimator & 2-column balancer
│   ├── reports.ts              # Report reason allowlist & urgency helpers
│   ├── surfaces.ts             # Base & rare surface palettes + font classes
│   ├── tags.ts                 # Live cycle traction tag engine
│   ├── theme.ts                # Synchronized Dark / Light mode store & helpers
│   ├── tracking.ts             # Zero-PII share attribution & daily metric helpers
│   ├── unlocks.ts              # 7 milestone skin definitions & progress helpers
│   ├── unlocks-server.ts       # Server-side milestone unlocks & notification sync
│   ├── useFeedUpdates.ts       # Throttled feed polling & floating reload pill hook
│   ├── useInstallPrompt.ts     # Mobile PWA platform detection & install prompt hook
│   ├── useVisualViewport.ts    # iOS Safari / PWA keyboard-aware visual viewport hook
│   ├── moderation.ts           # Text sanitization & moderation pipeline
│   ├── security.ts             # Request origin & input validation helpers
│   └── admin.ts                # Admin authorization guard
└── proxy.ts                    # Cookie-gated Supabase SSR auth proxy (local getClaims)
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
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-service-role-secret-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
OPENAI_API_KEY=sk-...
ADMIN_EMAILS=you@example.com
```

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> [!TIP]
> Visit `http://localhost:3000/?mock_tags=1&mock_reload=1` during `npm run dev` to preview all 12 card surfaces (5 base + 7 rare skins), all 4 live traction tags, all Activity notification types, and the floating reload pill across both Dark and Light mode without creating extra accounts (add `&mock_intro=1` to preview the first-visit intro modal). These previews are strictly development-only and stripped from production builds.

### 4. Production build check

```bash
npm run build
```

---

<div align="center">
  <sub>key your thoughts · vanishes every 24h</sub>
</div>
