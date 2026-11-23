# SHOTS Laundry — Light-Theme Clone Reference Report

Audit of the existing SHOTS Laundry website (`/Users/ihsan/Documents/shots_uae`, branch `main`, HEAD `5d84e8b`) as the blueprint for a second, light-theme website with the same structure, content, behaviour and performance.

- **Audit date:** 2026-11-13.
- **Method:** full source read of every file under `src/`, `scripts/`, `next.config.ts` and `docs/`. Asset metadata came from `sharp`/`ffprobe`. A production build (`next start`) was inspected in headless Chrome at five viewports, with computed-style measurements and screenshots.
- **Scope:** documentation only. No source, style, asset or configuration file was changed.

> **Reading guide.** Everything in sections 1–8 and 10–11 describes the site as it is, with file paths. Sections 9 and 12–15 are recommendations for the new light-theme site. Section 16 lists what could not be verified.

---

## Contents

1. [Project overview](#1-project-overview)
2. [Route inventory](#2-route-inventory)
3. [Page-by-page section breakdown](#3-page-by-page-section-breakdown)
4. [Design system](#4-design-system)
5. [Component inventory](#5-component-inventory)
6. [Animation and interaction reference](#6-animation-and-interaction-reference)
7. [Responsive behaviour](#7-responsive-behaviour)
8. [Asset inventory](#8-asset-inventory)
9. [Light-theme transformation recommendations](#9-light-theme-transformation-recommendations)
10. [Technical architecture](#10-technical-architecture)
11. [Performance architecture](#11-performance-architecture)
12. [Clone mapping](#12-clone-mapping)
13. [Reusable versus modified components](#13-reusable-versus-modified-components)
14. [Risks and implementation considerations](#14-risks-and-implementation-considerations)
15. [Recommended implementation order](#15-recommended-implementation-order)
16. [Missing information and limits of this audit](#16-missing-information-and-limits-of-this-audit)
- [Appendix A — Measured layout data](#appendix-a--measured-layout-data)
- [Appendix B — Screenshot index](#appendix-b--screenshot-index)
- [Appendix C — Files inspected](#appendix-c--files-inspected)

---

## 1. Project overview

SHOTS Laundry is a three-page marketing site for a laundry, ironing and delivery business:

- **Home (`/`):** a cinematic landing page.
- **The Experience (`/experience`):** a scroll-controlled film of the laundry journey, played frame by frame on a canvas.
- **Contact (`/contact`):** an editorial contact page with an enquiry form and a map.

**Visual identity today.** Midnight navy is the dominant surface (about 65%; see the comment in `src/config/brand.ts`). White makes up about 20% (service rows, form panel) and electric yellow about 15% (CTAs, accents, one full section). The type is uppercase, tightly tracked, with oversized editorial headlines. Products appear as transparent photographic PNGs with soft radial glows. There are no cards and almost no rounded containers; only buttons and pills are fully rounded.

**User journey.** Every page links to every other page through the fixed navbar (`src/components/layout/Navbar.tsx`) and the footer (`src/components/layout/Footer.tsx`). Funnels:

- **Home:**
  - Hero → "Explore the experience" → `/experience`
  - Hero → "Get in touch" → `/contact`
  - Services "Enquire" → `/contact#enquiry`
  - Experience CTA → `/experience`
  - Yellow CTA → `/contact`
- **Experience:** outro → "Let's connect" → `/contact`; "Replay the journey" → `#journey`.
- **Contact:** hero "Write to us" → `#enquiry`; closing "Send an enquiry" → `#enquiry`.

**Key technical facts.**

| | |
|---|---|
| Framework | Next.js **16.4.6** (App Router, Turbopack), `cacheComponents: true`, `partialPrefetching: true` (`next.config.ts`) |
| React | **19.3.0** (React Activity keeps up to 3 visited routes alive; see §10) |
| TypeScript | **5.9.3** (`strict`) |
| Styling | Tailwind CSS **4.3.3** via `@tailwindcss/turbopack`, tokens in `src/styles/theme.css`, global CSS in `src/app/globals.css` |
| Animation | GSAP **3.15.1** plus ScrollTrigger (registered once in `src/lib/gsap.ts`), CSS keyframes, one IntersectionObserver |
| Icons | `lucide-react` **1.71.0** |
| Fonts | Geist and Geist Mono via `next/font/google` (self-hosted at build), marked "interim" in `src/app/layout.tsx` |
| Data | No API reads. One Server Action (`src/app/contact/actions.ts`) posts enquiries to `CONTACT_FORM_ENDPOINT` |
| State | No state library; React local state only (Navbar, ContactForm). Animation state lives in DOM attributes and refs |
| Deploy | Previously seen at `laundry-shots-dxb.vercel.app` (from a user screenshot); no `vercel.json` in the repo |

---

## 2. Route inventory

| Route | File | Type | Purpose | Footer |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | Static (prerendered) | Cinematic landing page | `Footer` full |
| `/experience` | `src/app/experience/page.tsx` | Static | Scroll-controlled 292-frame journey and outro | `Footer variant="minimal"` |
| `/contact` | `src/app/contact/page.tsx` | Static (form posts to a Server Action) | Contact details, map, enquiry form | `Footer` full |
| 404 | `src/app/not-found.tsx` | Static | Navy page, "Page not found", yellow "Back to home" | none |
| Error | `src/app/error.tsx` | Client | Navy page, "Something went wrong", yellow "Try again" (`retry()`) | none |
| Loading | `src/app/loading.tsx` | — | Invisible `role=status` placeholder | — |
| `/robots.txt` | `src/app/robots.ts` | Static | Allow all; points to the sitemap | — |
| `/sitemap.xml` | `src/app/sitemap.ts` | Static | The 3 routes from `navigation` | — |

**Shared shell** (`src/app/layout.tsx`):

- `<html data-js>` is set before first paint by the inline `JsFlag` script.
- `<body class="flex min-h-full flex-col">`.
- Skip link "Skip to content" → `#main-content`, styled as a yellow pill on focus.
- `<Navbar/>`.
- `<div id="main-content" tabIndex=-1>` wraps the page. It's a single ID because hidden Activity routes stay in the DOM.

`src/app/template.tsx` wraps every page in `PageTransition`, a 0.6 s fade-in.

**Metadata.**

- **Root:** title template `%s | Shots Laundry`; Open Graph and Twitter cards; `themeColor #06175E`; `colorScheme: "dark"`.
- **Per page:**
  - Home: "Shots Laundry — Care that goes beyond clean" (absolute title).
  - Experience: "The Shots Experience".
  - Contact: "Contact".
- Each page also sets a canonical URL and Open Graph/Twitter titles and descriptions.
- No Open Graph image exists.

---

## 3. Page-by-page section breakdown

Common conventions across all sections:

- **Horizontal padding:** `px-5` (20 px), `sm:px-8` (32 px), `lg:px-12` (48 px), full bleed. There is **no max-width container** anywhere except the journey index (`max-w-6xl`).
- **Grid:** a 12-column grid at `lg` (1024 px+).
- **Eyebrows:** `Eyebrow` (`src/components/ui/Eyebrow.tsx`), 10.56 px, semibold, uppercase, tracking 0.3em, with a 32 px yellow rule and an optional mono index.
- **Big headings:** `SplitHeading` (`src/components/ui/SplitHeading.tsx`). Each word is wrapped in an overflow-hidden mask so it can slide up.
- **Navbar tone:** sections declare `data-nav-tone="navy" | "yellow" | "light"`; see §6.

Heights below are measured at desktop 1440×900. All breakpoints are in Appendix A.

### 3.1 Home `/` (`src/app/page.tsx`)

Desktop document height 8,286 px. Order: Hero, The Shots Difference, Services (header and 5 rows), Experience CTA, Contact CTA (yellow), Footer.

#### 3.1.1 Hero — `src/components/sections/HeroSection.tsx`

| Aspect | Detail |
|---|---|
| Purpose | First impression: headline, product, two CTAs |
| Background | `bg-brand-navy` (#06175E). Behind it: (1) a soft-blue radial glow (`rgb(168 184 224 / .22 → .06 → 0)`, `right-[-18%] top-[8%] w-[min(120vw,70rem)]`, at lg `right-[-6%] top-[-4%] w-[64vw]`); (2) a bottom 50% gradient `from-black/25`; (3) two 1 px vertical hairlines at 33.33% and 66.66% (`white/5`, lg only) |
| Height | `min-h-svh`; measured 900 px desktop, 805 laptop, 1112 tablet, 844 mobile |
| Layout (lg) | 12-column grid. Copy spans cols 1–8 (bottom-aligned, `pb-[6svh]`). Product spans cols 8–12 across rows 1–2, centred. The meta row spans cols 1–12 in row 3 with a top border (`white/10`). Padding `pt-28` (112 px), `pb-10` |
| Layout (<lg) | `grid-rows-[1fr_auto]`: product first (row 1, centred), copy below (row 2). Meta row hidden. `pt-24`, `pb-8` |
| Eyebrow | "Premium garment care", 32 px yellow rule, soft-blue, `mb-6 lg:mb-8` |
| H1 | "Care that goes / beyond clean." Line 2 in soft-blue #A8B8E0. Size `clamp(3rem,12.5vw,4.5rem)` → sm `clamp(4rem,10vw,6rem)` → lg `clamp(4.5rem,6.6vw,8.5rem)`. Measured 95.04 px desktop, 84.48 laptop, 83.4 tablet, 48.75 mobile, 48 small. Bold 700, uppercase, line-height 0.9, tracking −0.045em |
| Body | "More than laundry. A thoughtful approach to garment care, precision and freshness." 16 px / 26 px (lg 18 / 29.25), `white/75`, `max-w-[38ch]` |
| CTAs | Primary yellow pill "Explore the experience →" → `/experience` (`ButtonLink` primary). Text link "Get in touch" → `/contact` (variant `text-light`, underline on hover) |
| Image | `shirtOnHanger` PNG cropped to its visible box (1057×1426 visible of 1086×1448). Height `min(40svh,60vw)`, sm `44svh`, lg `min(70svh,50vw)`; drop shadow `0 40px 60px rgb(0 0 0/.35)`; `preload` (it's the LCP image) |
| Decoration | Two yellow `Sparkle` SVGs at the hanger hook (`size-6`/`lg:size-9` and `size-3`/`lg:size-4`) |
| Meta row (lg) | Left: 32 px hairline with a yellow dot animating down (`scroll-cue` 2.2 s infinite) + "Scroll"; centre: "Care · Precision · Freshness"; **right: `QuickContact`** (WhatsApp / Call / Email pills, `src/components/ui/QuickContact.tsx`) |
| Direct contact (<lg) | `QuickContact` under the CTAs (`mt-5`, intro fade at 1.15 s) |
| Entrance | `IntroReveal`, 0–1.25 s (see §6.1) |
| Scroll | Product wrapper `data-parallax="-50"` (drifts down 50→−50 px reversed); copy `data-parallax="30"` |

#### 3.1.2 The Shots Difference — `src/components/sections/BrandStorySection.tsx`

| Aspect | Detail |
|---|---|
| Background | Navy; `py-24 lg:py-36`; measured height 2,021 px desktop |
| Top grid (lg) | Eyebrow "02 — The Shots Difference" plus H2 "Not just clean. / Carefully crafted." (line 2 soft-blue) in cols 1–7. Two paragraphs in cols 9–12, bottom-aligned |
| H2 | `clamp(2.6rem,9vw,7rem)` → 112 px desktop, 75 tablet, 41.6 mobile; line-height 0.92; tracking −0.045em. On desktop it wraps to 4 lines |
| Paragraphs | 18 px desktop / 16 mobile, `white/75`, revealed with a 0.1 s stagger |
| Diptych | Two `figure`s (sm: 2 columns; lg: cols 2–6 and 7–11, the second offset `lg:mt-32`). Each is an overflow-hidden frame with a scene crop scaled 1.12 inside a parallax wrapper (±30 px, opposite directions). Pill label top-left ("Before"/"After", `bg-navy/85`, `backdrop-blur-sm`, 9.6 px tracked). Caption below: mono index, yellow 24 px rule, "As it arrives" / "As it leaves" |
| Images | `stainedFabric` crop of `shots-laundry-website-images-01.jpg` (box 3280,2650 1440×1800; 4:5) and `freshFabric` crop of `…-05.jpg` (box 3220,2550 1560×1950; 4:5) via `SceneCropImage`. `sizes` `(min-width:1024px) 190vw, (min-width:640px) 260vw, 520vw`, because the crop shows about 1/5.5 of the image width |
| Principles | `ol` with a top border; lg has 3 columns divided by right borders. Each item: yellow mono "01", H3 "Care / Precision / Freshness" (24 px → lg 30 px, semibold 600), text 14 → 16 px `white/65`, `max-w-[32ch]` |

#### 3.1.3 Services — `src/components/sections/ServicesPreviewSection.tsx`

**Header** (navy, `pt-8 pb-16 lg:pb-24`):
- Eyebrow "03 — Services".
- H2 "Care for / every garment." (112 px desktop).
- Paragraph "From everyday essentials to the pieces you treasure — a closer look at how Shots looks after your wardrobe." in cols 9–12.

**Rows:** 5 `li[data-active-row].group` inside `ActiveRowList`. Data comes from `src/config/services.ts`:

| # | Title | Background (nav tone) | Visual | Layout (lg) |
|---|---|---|---|---|
| 01 | Washing & Cleaning | **White** (`light`) | `washingMachine` PNG | Copy left (cols 1–6), visual right (cols 8–12) |
| 02 | Deep Cleaning | **Navy** | `stainedShirt` PNG | **Flipped**: visual left, copy right (cols 7–12) |
| 03 | Precision Ironing | White | `ironingBoard` PNG | Copy left |
| 04 | Pickup & Delivery | Navy | `vanRearView` PNG | Flipped |
| 05 | Garment Care | White | `freshCollar` crop of scene 05 JPG (4:5) with a yellow L-bracket bottom-right (`-bottom-3 -right-3 h-16 w-16 border-b-2 border-r-2`) | Copy left |

**Row anatomy:**
- **Padding:** `py-16 lg:py-24`. Measured 640 px per row on desktop (672 for row 5), about 700–800 px on mobile.
- **Number:** `formatStep` "01"–"05". `clamp(4.5rem,11vw,10rem)`, bold, line-height 0.8, tracking −0.06em. Text is transparent with a 1.5 px stroke: navy at 35% on white rows, white at 30% on navy rows.
- **Mono counter:** "01 / 05" (screen readers hear "Service 01 / 05").
- **H3:** `clamp(1.75rem,3.4vw,3rem)`, so 48 px desktop, 43.5 laptop, 28 mobile. Semibold, uppercase, line-height 0.95.
- **Rule:** `h-0.5 w-10`, navy on white rows, yellow on navy rows.
- **Summary:** 16 px, 70% opacity, `max-w-[40ch]`.
- **"Enquire →" link:** to `/contact#enquiry`; navy on white rows, yellow on navy rows.

**Visual column:**
- `min-h-[18rem] lg:min-h-[28rem]`, centred.
- A radial glow behind the product: light-blue #EAF5FC on white rows, `soft-blue/16%` on navy.
- PNG height `clamp(14rem,44vw,20rem)`, lg `min(27rem,52svh)`; drop shadow `0 30px 40px rgb(6 23 94/.25)`.
- Crop height `clamp(16rem,46vw,22rem)`, lg `min(30rem,56svh)`.

**Hover / active state** (`row-active:` variant, §6.1): the number fills (navy on white rows; yellow with the stroke removed on navy rows), the rule grows 40 → 96 px (700 ms), and the arrow nudges 4 px.

The image lift (`row-active:-translate-y-2 scale-[1.03]`) is declared but **does not render**, because GSAP's inline `translate/scale` from the reveal tween overrides it. Verified: computed `translate`/`scale` = `none` on hover. See §14.

#### 3.1.4 Experience CTA — `src/components/sections/ExperienceCTASection.tsx`

- **Background:** navy, with a large centred soft-blue radial glow (`top-[40%]`) and a 1 px top border (`white/10`).
- **Layout:** `min-h-svh`; flex column, centred; `pt-28 lg:pt-36`, `pb-12`. Measured 974 px desktop.
- **Copy:**
  - Eyebrow "04 — The Shots Experience".
  - H2 "Every garment / has a journey." with line 2 in **yellow**. `clamp(2.8rem,11vw,9.5rem)`: 152 px desktop, 44.8 mobile.
  - Paragraph "Discover the care, precision and process behind every fresh finish."
- **CTA:** yellow "Explore the Shots experience →" → `/experience`.
- **Journey index:** `ol` at the bottom (`mt-auto`), 5 columns, `max-w-6xl`. Each item has the stage's product PNG (height 64/112/144 px), a yellow mono number and the stage title. Titles are hidden below `sm`; they remain for screen readers. Products are at 80% opacity, rising to 100% and lifting 4 px on hover. Items reveal with a 0.08 s stagger.

#### 3.1.5 Contact CTA (yellow) — `src/components/sections/ContactCTASection.tsx`

- **Background:** `bg-brand-yellow` with navy text; `data-nav-tone="yellow"`; `py-20 lg:py-32`. Measured 472 px desktop. This is the only full-yellow section on the site.
- **Layout (lg):** H2 "Ready for a / fresh start?" (120 px desktop, 41.6 mobile) in cols 1–8, with a navy `Sparkle` above it. Cols 9–12, bottom-aligned, hold the paragraph "Tell us what your wardrobe needs — we'll take it from there." and a navy pill button "Contact us →" → `/contact`.

#### 3.1.6 Footer (full) — `src/components/layout/Footer.tsx`

- **Container:** navy, `border-t white/10`. Measured 202 px desktop, 194 tablet, 254 mobile.
- **Top row:** logo (`h-8`) on the left; footer nav Home / Experience / Contact (10.9 px, tracking 0.22em) on the right.
- **Statement:** "A thoughtful approach to garment care, precision and freshness." with a 10 px yellow sparkle; 14 px soft-blue. The address appears on the right once configured.
- **Bottom row:** `border-t`. "© {year} Shots Laundry. All rights reserved." on the left. On the right: "04 335 8822" (tel), "WhatsApp" (wa.me) and "shotslaundry@gmail.com" (mailto), plus social links once configured. "Send us an enquiry" → `/contact` is only the fallback when no contact detail is set.
- **Year:** from a `'use cache'` function with `cacheLife("days")`.

### 3.2 The Experience `/experience` (`src/app/experience/page.tsx`)

Desktop document height 5,668 px. Order: journey (`LaundryFrameSequence` inside `div#journey`), `ExperienceOutro`, minimal footer.

#### 3.2.1 Journey — `src/components/sections/LaundryFrameSequence.tsx`

| Aspect | Detail |
|---|---|
| Structure | `section[data-nav-immersive]` with height `calc((100+420)svh)`: 4,680 px at 900 px tall. Inside it, a sticky full-viewport stage `div[data-frames-stage]` (`h-svh`) |
| Layers (bottom → top) | (1) Poster `<Image unoptimized preload>` of `low/frame_000001.webp` (`object-contain object-bottom`), hidden after the first canvas draw. (2) **One `<canvas>`** (`role=img`, descriptive `aria-label`). (3) Two overlay copies (white and navy text), each clipped to the frame's navy or yellow region. (4) Scroll hint (bottom-left). (5) 2 px buffer bar at the bottom. (6) Loader (z-30) |
| Background | Section and stage use the first frame's colour **#001E65**, the video's navy, not the brand navy #06175E |
| Frame fit | Never stretched. The frame scales to at least "contain"; on narrow screens it scales up until the content extent (x 606–1313 of 1920, from the manifest) spans the width, but never beyond filling the height. Anchored to the **bottom** (`y = cssH − h`). Spare area above or beside is filled with each frame's own edge-colour bands. Desktop 1440×900: rect −80,0 1600×900. Mobile 390×844: rect −285,303 961×541 |
| Overlay | Top bar, `pt-24` (`lg:pt-28`). Left: H2 "The Shots Experience" (10.9 px, tracking 0.3em) plus the step list (mono "01", H3 title 20/24 px, description 14 px at 75%). Only the active step is visible (opacity and translateY transition, 500 ms). Right: counter "01 / 05" and a 5-segment progress bar; each segment fills with scene progress |
| Copy source | `journeyStages` in `src/config/journey.ts`: Dirty Clothes · Deep Cleaning · Precision Ironing · On the Way · Fresh & Ready, each with a one-line description |
| Scenes (from manifest) | Frames 1–59 navy · 60–131 yellow · 132–205 navy · 206–278 yellow · 279–292 navy (`src/config/video-frames.ts`) |
| Loader | Full-stage navy overlay: logo (`h-14 lg:h-16`), "Preparing your experience…" with a real percentage, and a 1 px yellow progress bar. Fades over 0.8 s (instant on a return visit or with reduced motion) |

#### 3.2.2 Outro — `src/components/sections/ExperienceOutro.tsx`

- **Background:** set to the last frame's bottom colour (#001E65, passed in from the page) so the hand-over from the film is seamless. A soft-blue glow rises from the bottom.
- **Layout:** `min-h-[90svh]`, centred.
- **Copy:** sparkle plus eyebrow "The journey is complete"; H2 "Your clothes. / Ready for what's next." (line 2 yellow; 136 px desktop); paragraph "From the first stain to the final fold — let's talk about what your wardrobe needs."
- **CTAs:** yellow "Let's connect →" → `/contact`; text link "Replay the journey" → `#journey`.

The minimal footer follows: the same compact footer without the statement row (162 px desktop).

### 3.3 Contact `/contact` (`src/app/contact/page.tsx`)

Desktop document height 2,996 px. Order: Hero, Details plus form, Closing, Footer.

#### 3.3.1 Contact Hero — `src/components/sections/ContactHero.tsx`

- **Background:** navy, with a soft-blue radial glow top-right and a bottom gradient `from-black/20`.
- **Height:** `min-h-[92svh]`. Measured 828 px desktop.
- **Layout (lg):** copy in cols 1–8; van in cols 9–12; scroll cue in row 2.
- **Layout (<lg):** rows of copy, van, then cue.
- **Copy:**
  - Eyebrow "Contact" with a yellow rule.
  - H1 "Let's talk / about fresh.", line 2 yellow. Size `clamp(3rem,13vw,5rem)`, sm `clamp(4rem,11vw,7rem)`, lg `clamp(5rem,9vw,10.5rem)`: 129.6 px desktop, 50.7 mobile. Line-height 0.88.
  - Paragraph "Have a garment-care enquiry or need help with your laundry? We'd love to hear from you."
- **Visual:** `vanRearView` PNG, width `min(62vw,18rem)`, lg `min(30vw,30rem)`; drop shadow `0 40px 50px rgb(0 0 0/.4)`; preload. Wrapped in `FloatingVisual` (CSS float plus lean toward the pointer). Two yellow sparkles at the top-left.
- **Bottom row:** a "Write to us" link → `#enquiry` with an animated hairline on the left, and `QuickContact` (WhatsApp / Call / Email) on the right (wraps below on small screens).

#### 3.3.2 Details and enquiry (split) — `src/app/contact/page.tsx`

- **Container:** navy section, `pt-10 pb-24 lg:pb-36`. 1,264 px desktop, about 2,100 px mobile.
- **Left (lg cols 1–5, `pt-16`): `ContactDetails`** (`src/components/sections/ContactDetails.tsx`):
  - Eyebrow "01 — Contact details".
  - H2 "We're just / a message away." (line 2 soft-blue; 80 px desktop, 38.4 mobile).
  - `dl` with rows Phone / WhatsApp / Email / Address / Opening hours. Columns are `8.5rem | 1fr` (sm `10rem | 1fr`), with bottom borders. Phone "04 335 8822" → `tel:+97143358822`; WhatsApp "056 687 8822" → `wa.me/971566878822` (with a prefilled greeting) plus a "Call" link → `tel:+971566878822`; Email "shotslaundry@gmail.com" → `mailto:`. Address "Shop No. 1, Viridian Residence Tower A / Damac Hills 2, Dubai / United Arab Emirates 8860" (three lines) and opening hours "Every day · 10 AM – 10 PM". Unset fields would show "To be confirmed" (soft-blue at 60%); currently none are unset.
  - A Social row appears only if `socialLinks` is non-empty.
  - **Google Map** `iframe` (`loading="lazy"`, height 16/18/19 rem), with a `white/10` border, a yellow 64 px accent line at the top-left, and the caption "Find us".
  - `WhatsAppCard`: a pill CTA with the WhatsApp glyph (rendered because `whatsapp` is set).
- **Divider (lg only):** a 1 px vertical line between the columns (`white/10`) with a yellow line inside that draws in as you scroll (`data-draw="y"`).
- **Right (lg cols 7–12): `#enquiry`** (`data-nav-tone="light"`):
  - A **white panel**: `px-6 py-10` → sm `px-10 py-12` → lg `px-14 py-16`.
  - Eyebrow "02 — Enquiry" with a navy rule.
  - H2 "Tell us what / you need." (52 px desktop).
  - Line "Share a few details and we'll get back to you."
  - `ContactForm` (`src/components/sections/ContactForm.tsx`; §6.3).
  - A yellow corner bracket at the top-right (`-right-2 -top-2 h-20 w-20 border-r-2 border-t-2`, sm+).

#### 3.3.3 Contact Closing — `src/components/sections/ContactClosing.tsx`

- **Background:** navy with a centred soft-blue glow; `py-24 lg:py-36`. Measured 702 px desktop.
- **Copy:** sparkle plus logo (`h-10`); H2 "Good clothes / deserve good care." (line 2 yellow; 128 px desktop).
- **Buttons:** "WhatsApp us" (primary) appears only if `whatsapp` is configured. "Send an enquiry" → `#enquiry` is primary yellow when there's no WhatsApp, and `outline-light` otherwise.

The full footer follows.

---

## 4. Design system

### 4.1 Colours

Defined in **`src/styles/theme.css`** (`@theme` → Tailwind utilities `bg-brand-*`, `text-brand-*`), mirrored in **`src/config/brand.ts`** (`brandColors`, used by JS and the `themeColor` meta). `src/app/globals.css` sets `--background: navy; --foreground: white`.

| Token | Hex | Used for |
|---|---|---|
| `brand-navy` | **#06175E** | Dominant surface; text on white and yellow; navy buttons; logo silhouette |
| `brand-yellow` | **#FFF000** | Primary CTA fill; rules and accents; sparkles; active nav dot; full Contact CTA section; selection highlight; focus outlines; headline second lines (Experience CTA, Outro, Contact hero and closing) |
| `brand-white` | #FFFFFF | Text on navy; white service rows; form panel |
| `brand-light-blue` | #EAF5FC | Radial glow behind products on white service rows |
| `brand-soft-blue` | #A8B8E0 | Eyebrows, muted copy, headline second lines (Hero, Difference, Details); radial glows (as `rgb(168 184 224 / .16–.22)`) |

**Other colours found in code or assets (not tokens):**
- `#001E65`: the video's navy (frame bands, journey and outro background).
- `#01135F` / `#FEF00B`: sampled from the scene JPGs (`src/config/journey.ts`, `sceneBackground`; **unused by the UI**).
- `#B42318`: form error colour, with `#7A1A12` text on a 6% red tint (`ContactForm.tsx`).
- `rgb(0 0 0 / .2–.4)`: hero gradients and product shadows.

> **Three slightly different navies exist:** #06175E (brand), #001E65 (video frames) and #01135F (scene JPGs). The site hides the seam by giving the journey and outro the video's #001E65.

**Opacity conventions:**
- **Text on navy:** body `white/75`; secondary `white/70`, `white/65`; muted `soft-blue`; pending values `soft-blue/60`.
- **Borders on navy:** `white/10`; hairlines `white/5` and `white/15`.
- **On white:** text `navy/70`, labels `navy/60–70`, hints `navy/45–55`, borders `navy/25`, number stroke `navy/35`.

**Gradients:** only radial "key lights" (`radial-gradient(circle closest-side, soft-blue α, transparent)`) and dark floor gradients (`from-black/20–25`). No linear brand gradients.

**Contrast (WCAG, computed):**

| Pair | Ratio | Note |
|---|---|---|
| Navy #06175E on white | **16.25:1** | Excellent: the key pairing for a light theme |
| Navy on yellow | 13.71:1 | Excellent |
| Navy on #EAF5FC | 14.68:1 | Excellent |
| Soft-blue on navy | 8.20:1 | Good (today's muted text) |
| **Yellow #FFF000 on white** | **1.19:1** | **Unusable for text or thin lines on white** |
| **Soft-blue #A8B8E0 on white** | **1.98:1** | **Unusable for text on white** |

### 4.2 Typography

- **Families:** Geist (`--font-sans`) and Geist Mono (`--font-mono`), loaded in `src/app/layout.tsx` via `next/font/google` (variable fonts, latin subset, self-hosted under `/_next/static/media`). The code calls them *interim*: `public/fonts/` is empty. The brand sheet (PDF page 4) shows a rounded heavy display face for the logo and sample copy that the site doesn't use.
- **Weights used:** 400 (body), 500 (form hint), 600 (eyebrows, labels, H3, nav), 700 (display headings).
- **Casing:** all headings, eyebrows, buttons and nav are uppercase. Body copy is sentence case.
- **Scale (computed, desktop 1440):**

| Role | Example | Size / line-height | Tracking | Source class |
|---|---|---|---|---|
| Display XL | Experience CTA H2 | 152 / 136.8 px | −0.05em | `clamp(2.8rem,11vw,9.5rem) leading-[0.9]` |
| Display L | Outro H2 | 136 / 122.4 | −0.05em | `clamp(2.6rem,9.5vw,8.5rem)` |
| Display L | Contact H1 | 129.6 / 114 | −0.05em | `lg:clamp(5rem,9vw,10.5rem) leading-[0.88]` |
| Display L | Closing H2 | 128 / 115.2 | −0.05em | `clamp(2.6rem,9vw,8rem)` |
| Display M | Yellow CTA H2 | 120 / 108 | −0.05em | `clamp(2.6rem,9vw,7.5rem)` |
| Display M | Difference / Services H2 | 112 / 103 | −0.045em | `clamp(2.6rem,9vw,7rem) leading-[0.92]` |
| Display M | Hero H1 | 95 / 85.5 | −0.045em | `lg:clamp(4.5rem,6.6vw,8.5rem)` |
| Display S | Details H2 | 80 / 73.6 | −0.045em | `clamp(2.4rem,6.5vw,5rem)` |
| Heading | Form H2 | 52 / 49.4 | −0.04em | `clamp(2rem,4vw,3.25rem)` |
| Heading | Service H3 | 48 / 45.6 (semibold) | −0.03em | `clamp(1.75rem,3.4vw,3rem) leading-[0.95]` |
| Heading | Principle H3 | 30 / 36 (semibold) | −0.02em | `text-2xl lg:text-3xl` |
| Heading | Journey step H3 | 24 / 24 (semibold) | −0.01em | `text-xl lg:text-2xl` |
| Numeral | Service number | up to 160 px (bold) | −0.06em | `clamp(4.5rem,11vw,10rem) leading-[0.8]` |
| Body L | Section paragraphs | 18 / 29.25 | normal | `text-base lg:text-lg leading-relaxed` |
| Body | Paragraphs (mobile), summaries | 16 / 26 | normal | `text-base leading-relaxed` |
| Small | Principle text, notices | 14 | normal | `text-sm` |
| Eyebrow | All eyebrows | 10.56 / 15.84 (semibold) | 0.3em (3.17 px) | `text-[0.66rem] tracking-[0.3em]` |
| Nav / button | Nav links, buttons | 10.9 / 11.5 (semibold) | 0.22–0.26em | `text-[0.68rem]` / `text-[0.72rem]` |
| Mono | Indices, counters | 10–11 | tabular-nums | `font-mono text-[0.62–0.68rem]` |

**Responsive type:** every display size is a `clamp()` driven by `vw`, so headings scale continuously. On mobile, display headings land at about 41.6–50.7 px (the `clamp` minimums: 2.6rem, 3rem, 2.8rem). The hero H1 has explicit `sm:`/`lg:` overrides.

### 4.3 Layout

- **Breakpoints (Tailwind defaults):**
  - `sm` 640: padding 20 → 32 px, some 2-column grids.
  - `md` 768: inline nav links replace the hamburger.
  - `lg` 1024: 12-column grids, nav height 64 → 80 px, overlay offsets. This is the main desktop switch.
  - `xl`/`2xl`: not used.
- **Containers:** full-bleed with horizontal padding 20/32/48 px. No `max-w` content container; the only one is the journey index's `max-w-6xl`. Line lengths are limited with `max-w-[NNch]` on paragraphs (28–44ch).
- **Section spacing:**
  - Story sections: `py-24 lg:py-36`.
  - Service rows: `py-16 lg:py-24`.
  - Yellow CTA: `py-20 lg:py-32`.
  - Full-height sections: `min-h-svh`, `min-h-[92svh]` and `min-h-[90svh]`.
- **Radii:** `rounded-full` only on buttons, pills, the nav dot, the WhatsApp card and glows. Images, panels and the form panel are square. No cards.
- **Aspect ratios:** product PNGs use their measured visible box; scene crops are 4:5 (1440×1800, 1560×1950, 1500×1875); logo 2100:814; frames 16:9.
- **Fixed chrome:** navbar 64 px (80 px at `lg`); `scroll-padding-top: 6rem` keeps hash targets clear of it.

### 4.4 Components (visual specs)

- **Buttons** (`src/components/ui/ButtonLink.tsx`, `buttonClasses`):
  - **Base:** `min-h-12` (48 px), `rounded-full`, `px-7`, 11.5 px semibold uppercase, tracking 0.22em, `gap-3`, colour transition 300 ms, focus outline 2 px with 4 px offset.
  - **Variants:**
    - `primary`: yellow fill, navy text, white on hover.
    - `navy`: navy fill, white text, 90% on hover.
    - `outline-light`: `white/30` border, hover yellow border and text.
    - `outline-dark`: `navy/30` border, hover navy fill with white text.
    - `text-light`: text only, hover yellow.
  - **Arrow:** `ButtonArrow`, a lucide `ArrowRight` 16 px that nudges 4 px on group hover.
- **Navbar:** see §6.1.
- **Eyebrow:** optional mono index at 60%, 32 px rule (yellow or navy), label.
- **Service row:** §3.1.3.
- **Numbered section indicators:** `formatStep(n)` → "01" (`src/lib/utils.ts`); used by eyebrows, the mobile menu, captions and the journey.
- **Section indicator (journey):** counter "0N / 05" plus 5 progress segments (`h-0.5`, `bg-current/20` track).
- **Footer:** §3.1.6.
- **Loading states:** frame loader (§3.2.1); form "Sending" with a spinner; `app/loading.tsx` (empty).
- **Form fields:** label 10.2 px uppercase, tracking 0.26em, `navy/70`. Underline input `border-b navy/25`, `py-3`, 18 px text. Focus: `border-navy` plus a 1.5 px navy shadow underline. Error: `#B42318` underline and message with an `AlertCircle` icon.

---

## 5. Component inventory

| File | Kind | Role | Theme coupling |
|---|---|---|---|
| `src/app/layout.tsx` | Server | Shell, fonts, metadata, `JsFlag`, skip link, Navbar, `#main-content` | `themeColor`/`colorScheme: dark`; yellow skip link |
| `src/app/template.tsx` + `src/components/layout/PageTransition.tsx` | Server | 0.6 s opacity route fade | None |
| `src/components/layout/Navbar.tsx` | Client | Fixed nav, tone detection, hide/show, mobile menu | High: tone classes, navy menu |
| `src/components/layout/Footer.tsx` | Server (async) | Compact footer, cached year | High: navy |
| `src/components/animations/IntroReveal.tsx` | Client | Hero entrance timeline (plays once per page lifetime) | None |
| `src/components/animations/ScrollReveal.tsx` | Client | `data-reveal`, `data-parallax`, `data-draw` behaviours | None |
| `src/components/animations/FloatingVisual.tsx` | Client | CSS float plus pointer lean | None |
| `src/components/animations/ActiveRowList.tsx` | Client | Touch-device active row (IntersectionObserver) | None |
| `src/components/ui/ButtonLink.tsx` | Server | Buttons and `buttonClasses` | Medium: variant colours |
| `src/components/ui/CroppedImage.tsx` | Server | CSS crop of any image (`next/image`) | None |
| `src/components/ui/ProductImage.tsx` | Server | `ElementImage` (PNG visible box), `SceneCropImage` | None |
| `src/components/ui/Logo.tsx` | Server | `Logo` (light PNG / dark mask), `AdaptiveLogo` (cross-fade) | High: light logo is white |
| `src/components/ui/Sparkle.tsx` | Server | Four-point logo sparkle SVG (`currentColor`, default yellow) | Low |
| `src/components/ui/QuickContact.tsx` | Server | WhatsApp / Call / Email pill buttons built from `contactDetails` (44 px, outlined, yellow icons, yellow fill on hover) | High: styled for navy surfaces |
| `src/components/ui/WhatsAppIcon.tsx` | Server | WhatsApp glyph (Simple Icons, CC0), `currentColor` | None |
| `src/components/ui/SplitHeading.tsx` | Server | Word-masked headings | None |
| `src/components/ui/Eyebrow.tsx` | Server | Section label | Low (rule colour prop) |
| `src/components/sections/HeroSection.tsx` | Server | Home hero | High |
| `src/components/sections/BrandStorySection.tsx` | Server | Difference, diptych, principles | High |
| `src/components/sections/ServicesPreviewSection.tsx` | Server (+client list) | Services header and rows | High (alternating bands) |
| `src/components/sections/ExperienceCTASection.tsx` | Server | Journey teaser | High |
| `src/components/sections/ContactCTASection.tsx` | Server | Yellow CTA | Medium |
| `src/components/sections/LaundryFrameSequence.tsx` | Client | Frame player, overlay, loader | Medium: chrome only (frames fixed) |
| `src/components/sections/ExperienceOutro.tsx` | Server | Outro | High (matches frame navy) |
| `src/components/sections/ContactHero.tsx` | Server | Contact hero | High |
| `src/components/sections/ContactDetails.tsx` | Server | Details, map, WhatsApp card | High |
| `src/components/sections/ContactForm.tsx` | Client | Enquiry form | Low: already light (white panel) |
| `src/components/sections/ContactClosing.tsx` | Server | Closing band | High |
| `src/app/contact/actions.ts` | Server Action | Validate and deliver enquiry | None |
| `src/lib/enquiry.ts` | Shared | Fields, validation, states | None |
| `src/lib/frame-store.ts` | Client lib | Frame loader and decode cache, shared ownership | None |
| `src/lib/frame-quality.ts` | Client lib | Device tier selection | None |
| `src/lib/gsap.ts`, `src/lib/utils.ts` | Lib | GSAP registration; `cn`, `formatStep` | None |
| `src/config/*.ts` | Config | Brand, site, nav and contact, services, journey, elements, scene crops, frame manifests | `brand.ts` only |

---

## 6. Animation and interaction reference

All animation respects `prefers-reduced-motion` unless noted. GSAP work runs in `gsap.matchMedia()` contexts and is reverted on unmount or Activity hide.

### 6.1 Global and Home

| Interaction | Trigger | What changes | Timing | Mobile | Source |
|---|---|---|---|---|---|
| Page fade | Every route mount (template) | Page wrapper opacity 0.01 → 1 | 0.6 s ease-out | Same | `globals.css .page-enter`, `PageTransition.tsx` |
| Nav entrance | First load | Header opacity 0.01 → 1, translateY −0.75 rem → 0 | 0.9 s `cubic-bezier(.22,1,.36,1)` | Same | `globals.css .nav-enter` |
| Nav tone | Scroll or resize (rAF-throttled) | Samples `elementsFromPoint(centre, navHeight/2)` → nearest `[data-nav-tone]`. Navy → white text and light logo; yellow or light → navy text and navy mask logo (500 ms cross-fade) | 500 ms colour transition | Same | `Navbar.tsx` |
| Nav backdrop | `scrollY > 24` (not in immersive zone) | Navy `/80` + `backdrop-blur-md`; yellow `/85`; white `/85` + navy hairline shadow | 500 ms | Same | `Navbar.tsx` |
| Nav hide/show | Scroll down >6 px after 140 px → hide (`-translate-y-full`); scroll up → show; focus inside → show | Translate | 500 ms ease-out | **In `/experience` journey on <1024 px: always hidden** | `Navbar.tsx` |
| Nav link hover | Hover | 1 px underline scales 0 → 1 from the left | 500 ms | n/a | `Navbar.tsx` |
| Active route dot | Route | 6 px dot under the link scales and fades in (yellow on navy, navy on light) | 500 ms | n/a | `Navbar.tsx` |
| Mobile menu | Hamburger (<768 px) | Full-screen navy overlay. Two-line icon morphs to an X. Links numbered 01–03, 38.4 px, the current one yellow. Body scroll locked. Esc closes. Tapping a link closes it | 300 ms icon | Mobile only | `Navbar.tsx` |
| Hero entrance | Mount (once per page lifetime; instant on return) | Eyebrow fade-up at 0.05 s; H1 words slide up from 115% (1.15 s `expo.out`, 0.07 s stagger) at 0.15 s; product rises 70 px, scale 1.05 → 1, opacity at 0.35 s (1.7 s); paragraph at 0.75 s; CTAs at 0.95 and 1.05 s; meta row at 1.25 s. Fades are 0.9 s `power3.out`, 18 px | About 2 s total | Same (meta row hidden) | `IntroReveal.tsx`, `data-intro*` |
| No-JS / flash guard | `html[data-js]` | Intro items start at opacity 0.01. A CSS fallback reveals them at 3.5 s if JS never runs | — | — | `globals.css` |
| Scroll reveal | Element top reaches 88% of the viewport (once) | Opacity 0 → 1, y 36 → 0 (1.1 s `power3.out`), or masked words (1.1 s `expo.out`, 0.06 s stagger) | Per element delay | Same | `ScrollReveal.tsx` |
| Parallax | Section crossing the viewport (scrub) | y +N → −N px (hero product −50, hero copy 30, diptych ±30, service visual 24) | Linked to scroll | Hero parallax is desktop-only (`data-parallax-media="(min-width: 1024px)"`): stacked on small screens the product and copy would drift into each other | `ScrollReveal.tsx` |
| Scroll cue | Always | Yellow dot travels down a hairline | 2.2 s infinite | Same | `globals.css @keyframes scroll-cue` |
| Service row active | **Desktop:** hover (`hover:hover` devices). **Touch:** the row crossing the viewport's centre band (IntersectionObserver `rootMargin -49% 0 -50% 0`) or a tapped row. **Keyboard:** focus inside the row | Number fills; rule 40 → 96 px; arrow +4 px. *(Image lift declared but overridden by GSAP)* | 700 ms colour and width | Touch: one row at a time, no flicker | `globals.css @custom-variant row-active`, `ActiveRowList.tsx`, `ServicesPreviewSection.tsx` |
| Journey index hover | Hover | Product opacity 0.8 → 1, lift 4 px | 500 ms | n/a | `ExperienceCTASection.tsx` |
| Button hover | Hover | Fill or border colour change; arrow nudge | 300 ms | n/a | `ButtonLink.tsx` |

### 6.2 Experience

| Interaction | Behaviour | Source |
|---|---|---|
| Scroll → frame | ScrollTrigger over the section (`top top` → `bottom bottom`). Target frame = progress × 291. Scrolling down plays forward, scrolling up plays backward. No autoplay, no wheel hijacking, native scroll. About 420 svh of scroll ≈ 12 px per frame at 900 px | `LaundryFrameSequence.tsx` |
| Easing | A rAF loop eases the shown frame toward the target (`FOLLOW = 0.22` per frame) and settles exactly on the target. Reduced motion: no easing | same |
| Missing frame | Shows the nearest decoded frame between the current and target frames, never moving backward. Otherwise the previous frame stays: never blank | same |
| Scene overlay | Active scene = the scene owning the top of the frame (manifest `scenes`). The step list cross-fades (500 ms). The counter updates. Progress segments fill per scene. The white copy is clipped to navy regions and the navy copy to yellow regions using the exact wipe rows from `bands`, so the text colour follows the moving edge | same + `src/config/video-frames.ts` |
| Nav tone in journey | The stage sets `data-nav-tone` from the band under the nav (y = 40 px) | same |
| Loader | Percentage = required frames loaded ÷ required total (real). Fades 0.8 s when ready; instant on a return visit | same |
| Buffer bar | Desktop (high tier) only: yellow 2 px bar of frames loaded; hides at 100% | same |
| Scroll hint | "↓ Scroll" bottom-left, fades out over the first 6 frames (`animate-bounce` arrow) | same |
| Hand-over | The outro background equals the final frame's bottom colour | `experience/page.tsx`, `ExperienceOutro.tsx` |
| Return visit | Frames are reused from the shared store (0 requests); the canvas isn't cleared; the loader is skipped | `src/lib/frame-store.ts` |
| Background tab | Downloads and decodes pause (`visibilitychange`) | same |
| Measured (production, Chrome) | Exact scroll → frame mapping at 14 positions forward and reverse; no blank frames; no backward jumps; final frame 292 | earlier test runs (see `docs/laundry-frames-optimized-report.md`) |

### 6.3 Contact

| Interaction | Behaviour | Source |
|---|---|---|
| Hero entrance | `IntroReveal`: eyebrow, H1 words (0.1 s), van visual (0.3 s, 1.7 s), paragraph (0.7 s), cue (1.1 s) | `ContactHero.tsx` |
| Floating van | CSS `float` (7 s, ±0.9 rem) plus GSAP `quickTo` lean toward the pointer (x ±36 px, y ±18 px, rotation ±1.5°, 1.2–1.4 s). Pointer lean only on `pointer: fine` and full motion | `FloatingVisual.tsx` |
| Divider draw | A yellow vertical line scales 0 → 1 between 90% and 55% of the viewport (scrub) | `contact/page.tsx`, `ScrollReveal.tsx` |
| Detail rows / map | Scroll reveal, 0.05 s stagger | `ContactDetails.tsx` |
| Map | Google Maps `iframe`, `loading="lazy"` (loads near the viewport), `allowFullScreen` | `ContactDetails.tsx`, `src/config/site.ts mapEmbedUrl` |
| Links | Hover: yellow and underline (8 px offset) | `ContactDetails.tsx` |
| Form | Client validation on submit, focusing the first invalid field; errors clear as you type. Server Action re-validates. States: Sending (spinner) · Success (only on a real 2xx from `CONTACT_FORM_ENDPOINT`) · "Online enquiries aren't connected yet" (no endpoint) · Error. A honeypot field catches spam. Works without JS | `ContactForm.tsx`, `src/lib/enquiry.ts`, `src/app/contact/actions.ts` |
| Activity | Form drafts survive navigating away and back (React Activity) | framework |

---

## 7. Responsive behaviour

Viewports measured: desktop 1440×900, laptop 1280×800, tablet 834×1112, mobile 390×844, small 320×568.

| Element | Desktop / laptop (≥1024) | Tablet (768–1023) | Mobile (<768) | Small (320) |
|---|---|---|---|---|
| Navbar | 80 px; inline links; logo `h-10` | **64 px; inline links** (`md`) | 64 px; hamburger; full-screen menu | Same as mobile |
| Nav in journey | Hides on scroll down, returns on scroll up; transparent | Same, but hidden throughout the journey (<1024) | Hidden throughout the journey | Same |
| Hero | 12 columns: copy left, product right, meta row | **Stacked** (product above copy); no meta row | Stacked; product `min(40svh,60vw)` | H1 48 px |
| Difference | Text cols 7/4; diptych offset; principles in 3 columns | Diptych 2 columns; principles stacked | Diptych stacked | — |
| Service rows | 2 columns, alternate flip | Stacked: copy, then image | Stacked | — |
| Journey index | 5 columns with titles | Titles shown (sm+) | Titles hidden (sr-only), 64 px products | — |
| Yellow CTA | Heading 8 cols + text 4 | Stacked | Stacked | — |
| Contact hero | Copy and van side by side | Stacked | Stacked; van `min(62vw,18rem)` | — |
| Contact split | Details 5 cols, divider, form panel 6 cols | Stacked (details, then form) | Stacked; form fields single column (phone and email side by side from 640) | — |
| Experience frame fit | Fills height, trims 80 px of flat background per side | Fills height; content-aware fit | Bottom-anchored, frame about 2.5× the viewport width; fill above | 320×568 doc 3,824 px |
| Experience overlay | `pt-28`; desc 24 px titles | `pt-24`, 20 px titles | Same; copy sits in the colour band above the frame | — |
| Experience tier | `high` 1920 | `high` (≥768 wide) unless memory or cores are limited | `standard` 1280 (phones) | — |
| Footer | 202 px, single rows | 194 px | 254 px stacked | 254 px |
| Touch interactions | Hover | Hover if the device reports it | Centre-band active row + tap | Same |
| Pointer lean (van) | Yes | Only with a fine pointer | No | No |

Document heights (Home): 8,286 / 8,047 / 8,551 / 8,541 / 8,541 px (desktop → small).

---

## 8. Asset inventory

Sizes are measured. "Reuse" means reusable as-is in a light theme.

### 8.1 Brand

| Path | Format | Dimensions | Size | Usage | Reuse | Light-theme variant needed? |
|---|---|---|---|---|---|---|
| `public/images/brand/shotslaundry logo-01.png` | PNG with alpha | 4500×4500 (visible box 1192,1843 2100×814) | 137.6 KB | Nav, footer, loader, closing (`Logo light`) and as a CSS mask for the navy silhouette (`Logo dark`) | Partly: white artwork is invisible on white | **Yes.** A navy wordmark with yellow sparkles doesn't exist. PDF page 2 has an all-navy logo (on yellow) that could be exported. The current `Logo tone="dark"` mask is all navy (sparkles lose their yellow) |
| `public/images/brand/shotslaundry logo copy.pdf` | PDF, 4 pages 1080×1080 | — | 481.3 KB | Not used by the site | Source artwork | Page 1: white plus yellow sparkles on navy. Page 2: **all-navy on yellow**. Page 3: all-white on navy. Page 4: brand sheet (white, yellow-wordmark and white-mono variants; rounded display type; photo overlay sample) |
| `src/app/favicon.ico` | ICO | — | — | Favicon | Yes | Optional |

### 8.2 Product elements (transparent PNGs; config `src/config/elements.ts`)

| Path | Dimensions (visible box) | Size | Used in | Light theme |
|---|---|---|---|---|
| `public/images/elements/white-button-up-shirt-on-wooden-hanger.png` | 1086×1448 (13,11 1057×1426) | 1,448 KB | Home hero (LCP), journey index | Reusable. Dark shadow at 35% black reads heavy on white → use a softer navy-tinted shadow. **White shirt on white loses edge definition**: needs a tinted surface or glow |
| `public/images/elements/stained-cream-button-down-shirt.png` | 1089×1445 (1,20 1087×1411) | 2,506 KB | Service 02, journey index | Reusable |
| `public/images/elements/blue-washing-machine-with-soapy-shirt-load.png` | 1116×1409 (137,166 843×1139) | 1,735 KB | Service 01, journey index | Reusable (navy-blue reads well on light) |
| `public/images/elements/shirt-and-iron-on-ironing-board.png` | 1025×1534 (30,6 954×1517) | 1,892 KB | Service 03, journey index | Reusable; white shirt on a grey-blue board is fine |
| `public/images/elements/rear-view-yellow-navy-delivery-van.png` | 1312×1199 (117,49 1073×1124) | 1,428 KB | Service 04, Contact hero (floating) | Reusable; yellow and navy livery pops on light |
| `public/images/elements/top-down-yellow-and-navy-van.png` | 793×1983 (3,108 786×1703) | 1,368 KB | Journey index only | Reusable |

All are served through `next/image` (`/_next/image`, resized WebP/AVIF per the browser `Accept` header), cropped in CSS to their visible box.

### 8.3 Scene photographs (`public/images/laundry-journey/`, config `src/config/journey.ts`, `src/config/sceneCrops.ts`)

| Path | Dimensions | Size | Used | Light theme |
|---|---|---|---|---|
| `shots-laundry-website-images-01.jpg` | 8000×4500 | 4,511 KB | `stainedFabric` crop (Difference "Before") | Reusable: crop is fabric only |
| `shots-laundry-website-images-02.jpg` | 8000×4500 | 4,267 KB | Not used (composition reference) | — |
| `shots-laundry-website-images-03.jpg` | 8000×4500 | 2,501 KB | Not used | — |
| `shots-laundry-website-images-04.jpg` | 8000×4500 | 2,329 KB | Not used | — |
| `shots-laundry-website-images-05.jpg` | 8000×4500 | 1,759 KB | `freshFabric` (Difference "After") and `freshCollar` (Service 05) | `freshFabric` reusable (fabric). **`freshCollar` contains a large navy (#01135F) background area**: on a light page it reads as a navy photo tile; acceptable framed, or choose a tighter crop |

### 8.4 Video and frame sequences

| Path | Format / dimensions | Size | Usage | Light theme |
|---|---|---|---|---|
| `public/videos/Web.mp4` | H.264 1920×1080, 24 fps, 12.17 s, 292 frames, no audio | 20.5 MB (21,469,702 B; sha256 `10d0914a…`) | Source only; **not loaded by the site** | Keep as master; don't modify |
| `public/images/laundry-frames/frame_000001–000292.webp` | Lossless WebP 1920×1080 | **111.1 MB** (avg 390 KB) | **Not loaded by the site** (masters) | Masters; never ship to clients. They're still deployed because they're in `public/` |
| `public/images/laundry-frames-optimized/high/` | WebP q85 1920×1080 | 13.09 MB (avg 46 KB) | Desktop/tablet tier | Reuse unchanged |
| `public/images/laundry-frames-optimized/standard/` | WebP q82 1280×720 | 6.26 MB (avg 22 KB) | Phone tier | Reuse unchanged |
| `public/images/laundry-frames-optimized/low/` | WebP q75 640×360 | 1.91 MB (avg 6.7 KB) | Low-end, slow, Save-Data tier; also the poster | Reuse unchanged |

The frames have **navy and yellow backgrounds baked in**. They can't be recoloured without new source footage (see §9.4).

Generated metadata: `src/config/video-frames.ts` (bands, scenes, content extent; from `scripts/extract-frames.mjs`) and `src/config/video-frames-optimized.ts` (variant versions and sizes; from `scripts/optimize-frames.mjs`). Reports: `docs/laundry-frames-report.md`, `docs/laundry-frames-optimized-report.md`.

### 8.5 Icons and fonts

- **Icons:** `lucide-react` (`ArrowRight`, `ArrowDown`, `ArrowUpRight`, `MessageCircle`, `AlertCircle`, `CheckCircle2`, `ChevronDown`, `Info`, `LoaderCircle`); theme-neutral (`currentColor`). Custom `Sparkle` SVG (`src/components/ui/Sparkle.tsx`). `public/icons/` is empty.
- **Fonts:** Geist and Geist Mono (`next/font/google`, built into `.next/static/media/*.woff2`). `public/fonts/` is empty. The brand display face isn't present.

### 8.6 External

- Google Maps embed (`contactDetails.mapEmbedUrl` in `src/config/site.ts`): satellite view (`!5e1`), "Shots Laundry" place. Its own UI is light by default.

### 8.7 Stray files

`public/.DS_Store`, `public/images/.DS_Store`, `public/images/laundry-journey/.DS_Store`, and the `.gitkeep` placeholders. None are used.

---

## 9. Light-theme transformation recommendations

### 9.1 Principles

1. **Navy becomes the ink, not the paper.** Navy #06175E on white is 16.25:1, so all headings, body and UI text become navy (or navy at 65–75% for secondary copy).
2. **Yellow becomes a fill, never a line or text on white.** #FFF000 on white is 1.19:1. Use it as solid fills behind navy text (CTA buttons, highlight marks, a full-bleed accent section), as thick blocks (≥4 px bars, corner brackets on a navy edge), or on navy islands. Replace yellow hairlines and rules on white with navy or with ≥3–4 px yellow bars sitting on a navy or neutral edge.
3. **Soft-blue #A8B8E0 is never text on white** (1.98:1). Second headline lines become navy at about 55–65% opacity, or a darker blue derived from navy. Soft-blue survives as glow and tint only.
4. **Keep navy islands.** Don't invert everything. A few deliberate navy bands (the Experience film, one CTA, possibly the footer) preserve brand recognition and give the light pages rhythm.
5. **Surfaces:** pure white #FFFFFF for primary; a warm white about #F7F5F0 for alternation (navy contrast 14.92:1, measured); the existing light-blue #EAF5FC for product glows. Avoid generic grey cards: keep the square, full-bleed, editorial bands.

### 9.2 Global token mapping

| Existing dark-theme element | Proposed light-theme adaptation | Reason |
|---|---|---|
| `body` navy / white text (`globals.css`) | `--background: #FFFFFF` (or warm white), `--foreground: #06175E` | Light-dominant surface; navy ink keeps the brand |
| `themeColor #06175E`, `colorScheme: dark` (`layout.tsx`) | `themeColor #FFFFFF` (or the warm white), `colorScheme: light` | Browser chrome matches; form controls render light |
| `::selection` yellow / navy | Keep | Yellow fill under navy text has 13.7:1 contrast |
| Text `white/75`, `white/65` | `navy/75`, `navy/65` | Same hierarchy steps |
| Muted `soft-blue` text (eyebrows, pending values) | `navy/55–60` | Soft-blue fails on white |
| Headline line 2 `soft-blue` | `navy/45–55`, or keep both lines solid navy with a yellow highlight bar behind a word | Preserves the two-tone headline rhythm |
| Headline line 2 `yellow` (Experience CTA, Outro, Contact hero, Closing) | Navy text on a yellow **highlight band** (yellow block behind the line, `box-decoration-break: clone`), or keep yellow only where the section stays navy | Yellow text on white is illegible |
| Borders `white/10` | `navy/10` (hairlines `navy/8`) | Same visual weight |
| Radial glows `soft-blue/.16–.22` | `#EAF5FC` (light-blue) and a very subtle `navy/4–6` radial | Gives a "key light" on white without muddy grey |
| Dark floor gradients `from-black/20–25` | Remove, or `from-navy/4` | Dark gradients look dirty on light |
| Product shadows `rgb(0 0 0/.35–.4)` | `rgb(6 23 94/.12–.18)`, larger blur | Softer, brand-tinted shadows read as premium on white |
| Yellow `Sparkle` | Keep yellow when sitting on a tinted or navy area, or switch to navy `Sparkle` (it's `currentColor`) | Yellow on white loses shape |
| Focus outline `outline-brand-yellow` | `outline-brand-navy` on light surfaces (keep yellow on navy islands) | Yellow focus rings are invisible on white (accessibility) |
| Skip link (yellow pill) | Keep | Yellow fill plus navy text is accessible |
| Buttons: `primary` yellow fill → hover white | Yellow fill; hover **navy fill with white text** (white hover would vanish on white) | Hover state must stay visible |
| `navy` button | Keep (it becomes the main secondary CTA) | Strong on light |
| `outline-light` / `text-light` | New `outline-dark` / `text-dark` defaults (navy border and text, hover navy fill or underline) | Existing variants assume navy surfaces |
| Error red `#B42318` | Keep | Already designed for a white panel |

### 9.3 Section-by-section

| Existing section (file) | Proposed light-theme adaptation | Reason |
|---|---|---|
| **Navbar** (`Navbar.tsx`) | Default tone `light`: navy text, navy logo; scrolled backdrop `white/85 + blur + navy/8 hairline` (already implemented for `tone === "light"`). Active dot: navy on light, yellow on navy islands. Mobile menu: white full-screen with navy 38 px links; the current link gets a yellow highlight bar, not yellow text | The tone system already supports light; only the default and menu colours change |
| **Hero** (`HeroSection.tsx`) | White or warm-white surface; navy H1; line 2 navy at 50% (or a yellow highlight under "clean"); hairline grid lines `navy/6`; light-blue key-light glow behind the product; navy-tinted shadow. Keep the product, entrance and parallax unchanged. Yellow CTA unchanged; "Get in touch" becomes a navy text link | Same composition and motion. The white shirt needs the light-blue glow (or a warm-white field) to separate from a pure-white page |
| **Difference** (`BrandStorySection.tsx`) | Warm-white band; navy type; principles with `navy/10` dividers and **navy mono numbers on a small yellow chip** (yellow on white text isn't readable). Diptych photos unchanged; "Before/After" pills become white with navy text and a `navy/10` border; caption rules become navy (or a 3 px yellow bar) | Keeps the editorial diptych; pills must contrast with the cream "Before" fabric |
| **Services header** | White | Rows below supply the rhythm |
| **Service rows** (alternating white / navy) | Alternate **white / warm-white** (or white / light-blue #EAF5FC). Number outline `navy/30` → **fills solid navy** on active (this is today's white-row behaviour, so it's the single source of truth for all rows). Rule: navy, 40 → 96 px. Optionally keep **one** row (e.g. 04 Pickup & Delivery, the van) as a navy island with yellow fill for brand punctuation | Today's alternation is navy/white; on a light site, navy every other row would be ~40% navy. Preserve the alternation feel through surface tone and the flipped layout |
| **Experience CTA** (`ExperienceCTASection.tsx`) | **Recommended to stay a navy island**: it's the threshold into the dark film (the frames are navy and yellow), so a navy band here prepares the eye. Alternatively, light with a navy-framed index strip | Smooth transition into `/experience`; keeps brand recognition |
| **Contact CTA (yellow)** (`ContactCTASection.tsx`) | Keep **full yellow** with navy text and a navy button | The one deliberate yellow moment; already light and accessible |
| **Footer** (`Footer.tsx`) | Option A (recommended): **navy footer** kept as an anchor island with the existing light logo. Option B: warm-white footer with a navy logo and `navy/10` borders | A navy footer gives a grounded ending on a light site and reuses the existing logo artwork |
| **Experience journey** (`LaundryFrameSequence.tsx`) | See §9.4 | Frames are fixed |
| **Experience outro** (`ExperienceOutro.tsx`) | Keep **navy #001E65** (it must match the last frame for a seamless hand-over), then transition to light, e.g. a navy → white gradient band or a hard edge into the light footer | The final frame is navy; a light outro would show a hard seam right after the film |
| **Contact hero** (`ContactHero.tsx`) | White; navy H1; line 2 navy with a yellow highlight; van floats over a light-blue glow with a soft navy shadow; cue hairline `navy/15` with a navy (or yellow-on-navy) dot | Same layout and motion |
| **Contact details** (`ContactDetails.tsx`) | Warm-white; navy labels at 55%, navy values; "To be confirmed" `navy/40`; borders `navy/10`; map border `navy/10` with a navy (or 3 px yellow) accent; WhatsApp card navy outline → yellow fill on hover | Light surfaces need navy hierarchy |
| **Divider line** (contact split) | Navy hairline track with a **3 px yellow** drawn line (or navy) | 1 px yellow on white disappears |
| **Enquiry panel** (`contact/page.tsx` + `ContactForm.tsx`) | The panel is already white on navy. On a light page give it **contrast by elevation or tone**: a white panel on a warm-white section with a `navy/10` border, or a navy panel with white fields (inverting the island). Keep the yellow corner bracket only on a navy edge | Today the panel stands out because the page is navy; that contrast must be recreated |
| **Contact closing** (`ContactClosing.tsx`) | Light band with a navy H2 and a yellow highlight on "good care", **or** a navy island before a light footer (pick one: don't stack two navy bands if the footer is navy) | Avoid a long dark tail |
| **404 / error** (`not-found.tsx`, `error.tsx`) | White, navy text, yellow button | Consistency |
| **Frame loader** | Can stay navy (it covers the navy film stage) | It's part of the film |

### 9.4 The Experience film in a light theme

The 292 frames are a **finished brand film with navy and yellow scenes baked in** (`src/config/video-frames.ts` bands: navy #001E65 and yellow #FFF117). **Don't modify or recolour them.**

**Recommendation: present the film as an intentional immersive dark stage inside the light site.**
- Keep `LaundryFrameSequence` and all three variants unchanged; it fills its sticky stage with the frame's own colours.
- The site chrome around it is light: the light navbar sits on the film (it already adapts its tone per frame band), with a light page before or after.
- The light navbar would hide inside the zone on mobile anyway.
- Overlay copy already switches between white and navy according to the band under it: keep it.
- The page itself has no light area during the film (the stage is full-viewport). The light identity carries through the navbar, outro transition and footer.

**Option B (requires a new asset; out of scope):** commission a light-background re-render of the film. That means a new master video, a new extraction (`scripts/extract-frames.mjs`) and new optimised variants (`scripts/optimize-frames.mjs`), all of which regenerate their manifests.

### 9.5 Logo for light surfaces

- The current light logo is **white** and doesn't work on white.
- `Logo tone="dark"` (a CSS mask of the PNG filled navy) works technically but turns the yellow sparkles navy.
- **Needed:** a navy-wordmark logo with yellow sparkles (PNG or, better, SVG). PDF page 2 holds the all-navy vector artwork as a starting point. This is a new asset for the brand owner to supply or approve. Until then, `Logo tone="dark"` is the existing fallback.

---

## 10. Technical architecture

- **Routing:**
  - App Router under `src/app/`.
  - Static routes, all prerendered (build output `○ /`, `/contact`, `/experience`; revalidate 1d, expire 1w).
  - The root layout holds the persistent Navbar.
  - `template.tsx` remounts `PageTransition` per navigation.
- **Rendering model:** Server Components by default. Client components:
  - `Navbar`, `IntroReveal`, `ScrollReveal`, `FloatingVisual`, `ActiveRowList`;
  - `LaundryFrameSequence`, `ContactForm`;
  - `error.tsx`.
- **Cache Components and Activity:** with `cacheComponents: true`, Next keeps up to **3 visited routes mounted but hidden** with React `<Activity>`. On hide, effects clean up (GSAP contexts reverted, observers disconnected). On show, effects re-run.

  The code relies on this in three places:
  - `IntroReveal` plays once per page lifetime (`played` ref).
  - The frame store is held outside React (`acquireFrameStore` / `releaseFrameStore` in `src/lib/frame-store.ts`).
  - `#main-content` lives in the layout, so hidden pages don't duplicate IDs.

  Any new client component must follow the same "cleanup on hide, re-run on show" rules.
- **Styling:**
  - Tailwind v4 CSS-first config: `@import "tailwindcss"`, an `@theme` token file and `@theme inline` font mapping in `globals.css`.
  - The custom variant `@custom-variant row-active` is in `globals.css`. Custom keyframes: `intro-fallback`, `page-enter`, `nav-enter`, `float`, `scroll-cue`.
  - No `tailwind.config.*`. Arbitrary values are used heavily (`text-[clamp(…)]`, `[-webkit-text-stroke:…]`, `bg-[radial-gradient(…)]`).
- **Animation:** GSAP and ScrollTrigger only, from `src/lib/gsap.ts`. No Framer Motion.
- **Data and config:** all content is in `src/config/*.ts`:
  - `site.ts`: name, URL, nav, verified contact details (phone, mobile/WhatsApp, email, address, opening hours), map embed, social, `telHref` (UAE local → +971), `WHATSAPP_GREETING`.
  - `services.ts`, `journey.ts`, `elements.ts`, `sceneCrops.ts`, `brand.ts`.
  - Generated: `video-frames.ts`, `video-frames-optimized.ts`.
- **Forms:** `src/app/contact/actions.ts` ('use server'), `src/lib/enquiry.ts` (shared validation), env `CONTACT_FORM_ENDPOINT` and `CONTACT_FORM_TOKEN` (`.env.example`).
- **Images:** `next/image` with the default loader (`/_next/image`, default `minimumCacheTTL` 4 h). Custom CSS cropping via `CroppedImage`. The frame poster is `unoptimized`.
- **Scripts:** `scripts/extract-frames.mjs` (FFmpeg + libwebp; lossless masters and manifest; `--verify`) and `scripts/optimize-frames.mjs` (sharp; three WebP variants and manifest). Node ≥ 20.9 (README); developed on Node 22.18.
- **Quality gates:** `npm run typecheck` (`next typegen && tsc --noEmit`), `npm run lint` (ESLint 9 with `eslint-config-next` core-web-vitals and TypeScript configs), `npm run build`.
- **Config files:** `next.config.ts` (headers, Turbopack root and CSS loader), `tsconfig.json` (strict, alias `@/*` → `src/*`), `eslint.config.mjs`, `.env.example`, `AGENTS.md` (Next.js version notice).

**Reuse in the new project** (detail in §13):
- **Unchanged:** `src/lib/*`, `src/config/*` (except `brand.ts`), `src/types/*`, `scripts/*`, `src/app/contact/actions.ts`, all of `src/components/animations/*`, and the `CroppedImage`, `ProductImage`, `SplitHeading` and `Sparkle` UI pieces.
- **Theme-coupled:** every file in `src/components/sections/*` and `src/components/layout/*`, `ButtonLink.tsx`, `Logo.tsx`, `Eyebrow.tsx` (rule colour), `globals.css`, `theme.css`, `layout.tsx` (viewport meta).

---

## 11. Performance architecture

| Feature | Implementation | File(s) | Preserve? |
|---|---|---|---|
| Static prerendering | All routes `○` static | build | **Yes** |
| LCP-first hero | `preload` on the hero shirt, contact van and nav logo; others lazy (`next/image` default) | `HeroSection.tsx`, `ContactHero.tsx`, `Logo.tsx` | **Yes** |
| Paint metrics | Entrance start states use **opacity 0.01, not 0**. With 0, Chrome reported **no FCP or LCP** on Home and Contact (measured). After the fix: Home LCP 84 ms desktop, 148 ms mobile; Contact 52 / 132 ms | `globals.css`, `IntroReveal.tsx` | **Yes, critical** |
| No-flash intro | Inline `data-js` flag before paint plus a 3.5 s CSS fallback | `layout.tsx`, `globals.css` | Yes |
| Optimised frames | Lossless 111 MB masters → **high 13.1 MB / standard 6.3 MB / low 1.9 MB** WebP | `scripts/optimize-frames.mjs`, `public/images/laundry-frames-optimized/` | **Yes. Never point the new site at `public/images/laundry-frames/`** |
| Device tiers | `getFramePlan()`: viewport <768 → standard; Save-Data or 2G → low + limited motion (every 4th frame); 3G → low; ≤2 GB or ≤2 cores → low; ≤4 GB or ≤4 cores → max standard; a stored 7-day cap after slow loading (>8 s) or decoding (>40 ms/frame). Decided once per session | `src/lib/frame-quality.ts` | **Yes** |
| Loading policy | high: opening 24 + every 12th required, stream all. standard: 12 + every 24th, window 72 ahead / 24 behind, coverage every 12th. low: 6 + every 24th, window 36/12, coverage every 24th | `LaundryFrameSequence.tsx` (`LOADING`) | Yes |
| Frame store | Prioritised fetch (6 parallel), obsolete-request cancellation, off-thread `createImageBitmap` (4 parallel) at display size, LRU decode cache **≤128 MB and ≤48 bitmaps**, pause reasons (detached, hidden tab) | `src/lib/frame-store.ts` | **Yes** |
| Shared store across navigation | Kept 10 min after leaving; trimmed to 6 decoded frames and paused while away; 0 requests on return (measured) | `src/lib/frame-store.ts`, `LaundryFrameSequence.tsx` | **Yes** |
| HTTP caching | `/images/laundry-frames-optimized/*` and `/images/laundry-frames/*` → `public, max-age=31536000, immutable`, because requests carry `?v=<content hash>`. `/images/*` → `public, max-age=86400, stale-while-revalidate=604800`. Optimised images: Next default 4 h | `next.config.ts`, `src/config/video-frames-optimized.ts` (`version`) | **Yes** (and keep `?v=`) |
| Route caching | Next client router cache plus Activity (3 routes); `partialPrefetching` | `next.config.ts` | Yes |
| Code splitting | Frame-sequence code only in the `/experience` chunk: 0 of 10 chunks on Home and Contact contain it (measured) | build | **Yes** |
| Bundle size (measured) | `/` 705 KB raw / **226 KB gzip**; `/experience` 731 / **234**; `/contact` 716 / **230**; CSS 54 KB raw | build | Budget |
| Fonts | `next/font` self-hosted variable fonts, preloaded | `layout.tsx` | Yes |
| Map | Lazy iframe | `ContactDetails.tsx` | Yes |
| Navbar | One rAF-throttled scroll listener; tone via `elementsFromPoint` | `Navbar.tsx` | Yes |
| Touch active rows | One IntersectionObserver, no scroll listener | `ActiveRowList.tsx` | Yes |

**Measured results of the frame optimisation** (from the previous round, production build, Chrome):

| Scenario | Before (lossless): usable at | After |
|---|---|---|
| Desktop | 1.19 s / 111 MB | 1.11 s / 13.2 MB |
| Standard phone | 9.6 s | 1.6 s |
| Low-end Android (6× CPU) | 35.6 s | 1.8 s |
| Slow 3G | over 120 s | 4.9 s |
| Save-Data | 18 s / 39 MB | 1.4 s / 0.5 MB |

**Don't reintroduce:**
- Lossless frame URLs.
- Unversioned immutable caching.
- A frame store owned by the component (it would re-download on every visit).
- Opacity-0 entrance states.
- Experience code imported by Home or Contact.

---

## 12. Clone mapping

| Existing route / section | Existing component | New website equivalent | Reuse strategy | Required changes |
|---|---|---|---|---|
| Shell | `src/app/layout.tsx` | Same | Copy | Viewport `themeColor` light, `colorScheme: "light"`; skip link unchanged |
| Page transition | `template.tsx`, `PageTransition.tsx` | Same | Copy unchanged | — |
| Navbar | `Navbar.tsx` | Same | Copy, retheme | Default tone `light`; mobile menu surface white; active styles |
| Logo | `Logo.tsx` + `brand.ts` | Same API | Retheme | Add a navy-with-yellow-sparkles asset; make `dark` the default on light |
| `/` Hero | `HeroSection.tsx` | Light hero | Copy structure and motion | Surface, text colours, glow, shadow, hairlines |
| `/` Difference | `BrandStorySection.tsx` | Same | Copy | Colours; pills; principle numbers |
| `/` Services | `ServicesPreviewSection.tsx` + `ActiveRowList.tsx` + `row-active` variant | Same | Copy (keep the variant and observer) | Band colours; unify the active colour to navy; optional navy island row |
| `/` Experience CTA | `ExperienceCTASection.tsx` | Same | Copy | Keep navy (recommended) or retheme |
| `/` Contact CTA | `ContactCTASection.tsx` | Same | Copy unchanged | — |
| Footer | `Footer.tsx` | Same | Copy | Navy island (no change) or light version |
| `/experience` journey | `LaundryFrameSequence.tsx` + `frame-store.ts` + `frame-quality.ts` + manifests + optimised frames | Same | **Copy unchanged** | None required. Optionally the loader colours |
| `/experience` outro | `ExperienceOutro.tsx` | Same | Copy | Keep navy; add a light transition after it |
| `/contact` hero | `ContactHero.tsx` + `FloatingVisual.tsx` | Same | Copy | Colours, glow, shadow |
| `/contact` details and map | `ContactDetails.tsx` | Same | Copy | Colours; map frame |
| `/contact` form | `ContactForm.tsx`, `enquiry.ts`, `actions.ts` | Same | Copy unchanged (already light) | Panel framing on a light page |
| `/contact` closing | `ContactClosing.tsx` | Same | Copy | Colours (avoid a double navy tail) |
| 404 / error | `not-found.tsx`, `error.tsx` | Same | Copy | Colours |
| SEO | `robots.ts`, `sitemap.ts`, page metadata | Same | Copy | Set `NEXT_PUBLIC_SITE_URL` for the new domain |
| Config | `src/config/*` | Same | Copy | `brand.ts` (light tokens); `site.ts` shared business data |
| Scripts | `scripts/*` | Same | Copy unchanged | — |
| Assets | `public/images/*` | Shared | Copy, or reference a shared CDN | Add the light logo; **exclude `laundry-frames/` masters from deployment** (§14) |

---

## 13. Reusable versus modified components

**Reuse unchanged (theme-neutral):**
- **Animations:** `src/components/animations/IntroReveal.tsx`, `ScrollReveal.tsx`, `FloatingVisual.tsx`, `ActiveRowList.tsx`.
- **UI:** `src/components/ui/CroppedImage.tsx`, `ProductImage.tsx`, `SplitHeading.tsx`, `Sparkle.tsx` (colour via `className`).
- **Layout:** `src/components/layout/PageTransition.tsx`, `src/app/template.tsx`.
- **Libraries:** `src/lib/frame-store.ts`, `frame-quality.ts`, `enquiry.ts`, `gsap.ts`, `utils.ts`.
- **Contact logic:** `src/app/contact/actions.ts`, `src/components/sections/ContactForm.tsx` (already a light panel).
- **Experience player:** `src/components/sections/LaundryFrameSequence.tsx`. Its overlay already adapts per frame band.
- **Config and types:** `src/config/services.ts`, `journey.ts`, `elements.ts`, `sceneCrops.ts`, `site.ts`, `video-frames.ts`, `video-frames-optimized.ts`, `src/types/*`.
- **Scripts and SEO:** `scripts/extract-frames.mjs`, `scripts/optimize-frames.mjs`, `src/app/robots.ts`, `sitemap.ts`.

**Need theme adjustments:**
- **Styles and tokens:** `src/app/globals.css` (background and foreground, selection, any light utilities), `src/styles/theme.css` and `src/config/brand.ts` (add warm-white or neutral tokens).
- **Shell and shared UI:**
  - `src/app/layout.tsx`: viewport.
  - `src/components/ui/ButtonLink.tsx`: hover states, dark variants, focus colour.
  - `src/components/ui/Eyebrow.tsx`: default rule colour navy.
  - `src/components/ui/Logo.tsx`: new light asset and default tone.
  - `src/components/layout/Navbar.tsx` and `Footer.tsx`.
- **Sections:** all of them (`HeroSection`, `BrandStorySection`, `ServicesPreviewSection`, `ExperienceCTASection`, `ContactCTASection`, `ExperienceOutro`, `ContactHero`, `ContactDetails`, `ContactClosing`).
- **Pages:** `src/app/contact/page.tsx` (split section and panel framing), `not-found.tsx`, `error.tsx`.

**Need responsive adjustments:** none for structure. Re-check the white-shirt hero on pure white at mobile size, where the product sits above the copy with little surrounding colour.

**Need recreation:** none of the components. New **asset**: the light-surface logo.

**Shared assets:** all product PNGs, scene JPGs, optimised frames, and Google Map config.

**Need alternate variants:**
- the logo (navy with yellow sparkles);
- optionally an OG image (none exists);
- optionally a tighter `freshCollar` crop to avoid a large navy photo block (config-only: `src/config/sceneCrops.ts`).

---

## 14. Risks and implementation considerations

1. **Yellow on white.** The brand yellow fails contrast on white (1.19:1). Every yellow rule, sparkle, number, link and headline line placed on white needs redesigning (fill, thicker bar or navy island). Focus outlines must switch to navy on light surfaces.
2. **Soft-blue text.** Soft-blue used as text (eyebrows, line-2 headlines, "To be confirmed") fails on white (1.98:1).
3. **White product on white.** The hero's white shirt (`white-button-up-shirt-on-wooden-hanger.png`) needs a tinted field or glow to keep its silhouette.
4. **Film colours are fixed.** The frames are navy and yellow; a light theme can't make the film light without new footage (§9.4). The outro must stay #001E65 for a seamless hand-over.
5. **Three navies.** #06175E (brand), #001E65 (frames) and #01135F (scene JPG backgrounds, visible in the `freshCollar` crop). Adjacent blocks will show the mismatch on a light page, e.g. a navy panel next to the collar photo.
6. **Logo.** No light-surface logo with yellow sparkles exists. The mask fallback is single-colour.
7. **Image-lift bug.** The service-row image lift (`row-active:-translate-y-2 scale-[1.03]`) never renders: GSAP's reveal tween on the same element writes inline `translate: none; scale: none`. Desktop and mobile currently match without the lift. If the new site wants the lift, move the hover transform to a wrapper not animated by GSAP.
8. **Activity semantics.** Pages stay mounted while hidden (3 routes). New effects must clean up on hide, IDs must stay unique across pages, and one-time animations need refs (see `IntroReveal`).
9. **Opacity-0 starts.** Using `opacity: 0` for entrance states breaks Chrome's FCP and LCP (measured). Keep 0.01.
10. **Immutable caching.** This depends on the `?v=` content hashes in `video-frames-optimized.ts`. Regenerating frames via `scripts/optimize-frames.mjs` updates the hashes automatically; copying frames without the manifest would serve stale cache for a year.
11. **Deployment size.** `public/` is 185 MB, of which 111 MB are unused lossless masters and 20.5 MB the unused MP4. Both deploy with the site. For the new site, keep the masters outside `public/`, or exclude them, to keep deployments lean. The site never requests them.
12. **Vercel headers.** The cache headers come from `next.config.ts` `headers()`. They were verified on `next start` locally; not verified on Vercel.
13. **Contact data.** Phone 04 335 8822, mobile/WhatsApp 056 687 8822 and shotslaundry@gmail.com are set (from the business card), as are the address (Shop No. 1, Viridian Residence Tower A, Damac Hills 2, Dubai) and opening hours (every day, 10 AM – 10 PM); `socialLinks` is empty. The map embed is real. The form needs `CONTACT_FORM_ENDPOINT` to deliver; without it, it honestly reports "not connected".
14. **Services copy** is marked "subject to confirmation" (`src/config/services.ts`).
15. **Interim fonts.** Geist is marked interim; the brand sheet shows a different display face. Switching fonts changes line breaks in every clamped headline.
16. **`colorScheme: "dark"`** must change, or native form controls and scrollbars render dark on a light site.
17. **Dev-only pieces.** The `data-frame`, `data-rect` and `data-tier` diagnostics on the stage are harmless and used by tests; keep them for regression testing.

---

## 15. Recommended implementation order

1. **Project setup:** copy the repo structure, `package.json` versions (Next 16.4.6, React 19.3.0, Tailwind 4.3.3, GSAP 3.15.1, lucide-react 1.71.0), `next.config.ts`, `tsconfig.json` and the ESLint config. Read `AGENTS.md` (Next.js 16 API notes).
2. **Assets:** copy `public/images/{brand,elements,laundry-journey,laundry-frames-optimized}`. Keep masters and the MP4 outside the deployed `public/`, or out of the deployment. Add the light logo once supplied.
3. **Tokens:** `theme.css`, `brand.ts`, `globals.css` (light background and foreground, keep motion keyframes, **keep 0.01 starts**, keep `row-active`), `layout.tsx` viewport.
4. **Theme-neutral layers unchanged:** `src/lib/*`, `src/config/*`, `src/types/*`, `src/components/animations/*`, `CroppedImage`, `ProductImage`, `SplitHeading`, `Sparkle`, `PageTransition`, `template.tsx`, `scripts/*`.
5. **UI primitives:** `ButtonLink` (light variants and hovers, navy focus), `Eyebrow` (navy rule), `Logo` (light asset, default tone).
6. **Navbar and Footer:** default `light` tone; decide navy or light footer.
7. **Experience:** copy `LaundryFrameSequence` and the manifests unchanged. Outro stays #001E65; design the light transition after it. Verify the frame tests (mapping, tiers, cache) still pass.
8. **Home sections:** Hero, Difference, Services (keep `ActiveRowList`), Experience CTA, Contact CTA.
9. **Contact:** Hero, details and map, panel framing, Closing; keep the form logic unchanged.
10. **404 / error / metadata / OG** (new OG image optional).
11. **Validation:**
    - typecheck, lint and build;
    - Chrome at 1440, 1280, 834, 390 and 320 px;
    - contrast checks for every text and background pair;
    - frame regression (exact mapping, no blank frames, 0 return requests);
    - FCP and LCP present on all pages;
    - no Experience code on Home or Contact;
    - bundle sizes within about 235 KB gzip per route.

---

## 16. Missing information and limits of this audit

- **Real devices:** not tested here. Earlier mobile results came from Chrome emulation (CPU and network throttling) and Playwright WebKit 26 (iOS Safari engine). No physical iPhone or Android device, and no Firefox.
- **Screenshots live outside the repository:** at your request only this report was added to the project, so screenshots and raw measurements are in the session scratchpad (Appendix B). They're temporary; regenerate them from the repo if needed.
- **The Google Map** is blank in the mobile and small full-page captures, because the lazy iframe wasn't loaded during full-page capture. The desktop capture (`states-desktop-contact-map.png`) shows it loaded.
- **Full-page captures used `prefers-reduced-motion: reduce`** so scroll-revealed content is visible. Parallax offsets therefore aren't reflected in them. Motion states were captured separately with full motion.
- **Animation timings** are taken from source values; they weren't frame-timed in the browser, except the frame-sequence measurements from earlier rounds.
- **Business data** (phone, WhatsApp, email, address, hours, social) doesn't exist in the project.
- **Brand fonts and the light-surface logo** don't exist in the project. The brand PDF was inspected (4 pages); no navy logo with yellow sparkles on a light background was found.
- **Deployment** configuration (Vercel project settings, environment variables, domains) isn't in the repo and wasn't inspected.
- **No OG or social images exist**, so none were audited.
- **The `loading.tsx` state** is effectively invisible and wasn't observable during navigation (all routes are static).
- **Hover on hybrid devices** (touch laptops) follows the browser's `(hover: hover)` media result; not tested.

---

## Appendix A — Measured layout data

Production build, Chrome, reduced motion. Section heights in px; backgrounds computed.

| Viewport | Route | Document height | Nav | Sections (height) |
|---|---|---|---|---|
| 1440×900 | `/` | 8,286 | 80, links | hero 900 · difference 2,021 · services 3,717 (rows 640/640/640/640/672) · experience-cta 974 · contact-cta 472 (#FFF000) · footer 202 |
| 1440×900 | `/contact` | 2,996 | 80 | hero 828 · split 1,264 · closing 702 · footer 202 |
| 1440×900 | `/experience` | 5,668 | 80 | journey 4,680 (#001E65) · outro 826 (#001E65) · footer 162 |
| 1280×800 | `/` | 8,047 | 80 | hero 805 · difference 1,938 · services 3,685 · experience-cta 954 · contact-cta 463 · footer 202 |
| 1280×800 | `/contact` | 2,881 | 80 | hero 736 · split 1,264 · closing 679 · footer 202 |
| 1280×800 | `/experience` | 5,109 | 80 | journey 4,160 · outro 787 · footer 162 |
| 834×1112 | `/` | 8,551 | 64, links | hero 1,112 · difference 1,749 · services 3,917 (rows 704–736) · experience-cta 1,112 · contact-cta 467 · footer 194 |
| 834×1112 | `/contact` | 3,729 | 64 | hero 1,023 · split 2,001 · closing 511 · footer 194 |
| 834×1112 | `/experience` | 6,937 | 64 | journey 5,782 · outro 1,001 · footer 154 |
| 390×844 | `/` | 8,541 | 64, menu | hero 844 · difference 2,243 · services 3,949 (rows 697–750) · experience-cta 844 · contact-cta 407 · footer 254 |
| 390×844 | `/contact` | 3,619 | 64 | hero 776 · split 2,100 · closing 488 · footer 254 |
| 390×844 | `/experience` | 5,343 | 64 | journey 4,389 · outro 760 · footer 194 |
| 320×568 | `/` | 8,541 | 64, menu | hero 779 · difference 2,155 · services 4,223 (rows 750–802) · experience-cta 724 · contact-cta 407 · footer 254 |
| 320×568 | `/contact` | 3,695 | 64 | hero 764 · split 2,151 · closing 526 · footer 254 |
| 320×568 | `/experience` | 3,824 | 64 | journey 2,954 · outro 676 · footer 194 |

**Headline sizes (px)**, desktop / laptop / tablet / mobile / small:

| Heading | Desktop | Laptop | Tablet | Mobile | Small |
|---|---|---|---|---|---|
| Hero H1 | 95.0 | 84.5 | 83.4 | 48.75 | 48 |
| Difference / Services H2 | 112 | 112 | 75.1 | 41.6 | 41.6 |
| Service H3 | 48 | 43.5 | 28.4 | 28 | 28 |
| Experience CTA H2 | 152 | 140.8 | 91.7 | 44.8 | 44.8 |
| Yellow CTA H2 | 120 | 115.2 | 75.1 | 41.6 | 41.6 |
| Contact H1 | 129.6 | 115.2 | 91.7 | 50.7 | 48 |
| Details H2 | 80 | 80 | 54.2 | 38.4 | 38.4 |
| Form H2 | 52 | 51.2 | 33.4 | 32 | 32 |
| Closing H2 | 128 | 115.2 | 75.1 | 41.6 | 41.6 |
| Outro H2 | 136 | 121.6 | 79.2 | 41.6 | 41.6 |
| Journey step H3 | 24 | 24 | 20 | 20 | 20 |

Body: 18 / 29.25 px at ≥1024, 16 / 26 px below.

---

## Appendix B — Screenshot index

Captured from the production build in headless Chrome. **Location (temporary, outside the repo):**
`/private/tmp/claude-501/-Users-ihsan-Documents-shots-uae/d2d4fa6a-7987-41b0-825b-5aedbb2a33ce/scratchpad/audit-screens/`

**Full pages** (reduced motion, so all reveals are visible):
- `desktop-home-fullpage.png`, `desktop-contact-fullpage.png`
- `laptop-home-fullpage.png`, `laptop-contact-fullpage.png`
- `tablet-home-fullpage.png`, `tablet-contact-fullpage.png`
- `mobile-home-fullpage.png`, `mobile-contact-fullpage.png`
- `small-home-fullpage.png`, `small-contact-fullpage.png`

`/experience` is a sticky canvas, so it's documented by state captures instead.

**States** (full motion):
- **Home:**
  - `states-desktop-home-hero-intro-0.4s.png`, `states-desktop-home-hero-settled.png`
  - `states-desktop-nav-backdrop-navy.png`
  - `states-desktop-service-1-idle.png`, `states-desktop-service-1-hover.png`, `states-desktop-service-2-idle.png`, `states-desktop-service-2-hover.png`
  - `states-desktop-yellow-cta-nav-on-yellow.png`, `states-desktop-footer.png`
- **Contact:** `states-desktop-contact-hero.png`, `states-desktop-contact-form-errors.png`, `states-desktop-contact-map.png`
- **Experience:**
  - `states-desktop-experience-loader.png`
  - `states-desktop-experience-scene01-dirty.png`, `-transition-01-02.png`, `-scene02-deep-cleaning.png`, `-scene03-ironing.png`, `-scene04-on-the-way.png`, `-scene05-fresh.png`
  - `states-desktop-experience-outro.png`
- **Mobile:**
  - `states-mobile-home-hero.png`, `states-mobile-menu-open.png`
  - `states-mobile-service-2-active.png`, `states-mobile-service-3-active.png`
  - `states-mobile-experience-scene01.png`, `-scene03.png`, `-scene04.png`
  - `states-mobile-contact-hero.png`

**Raw data:** `measurements.json` (all viewports: section boxes, heading and body computed styles) and `INDEX.txt`. Brand PDF renders: `…/scratchpad/pdf/p1.png`–`p4.png`.

---

## Appendix C — Files inspected

**Configuration:** `package.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.env.example`, `README.md`, `AGENTS.md`.

**App:**
- Pages and layout: `src/app/layout.tsx`, `template.tsx`, `page.tsx`, `experience/page.tsx`, `contact/page.tsx`
- Server Action: `contact/actions.ts`
- Special routes: `not-found.tsx`, `error.tsx`, `loading.tsx`, `robots.ts`, `sitemap.ts`
- Styles: `globals.css`, `src/styles/theme.css`

**Components:**
- Layout: `src/components/layout/Navbar.tsx`, `Footer.tsx`, `PageTransition.tsx`
- Animations: `src/components/animations/IntroReveal.tsx`, `ScrollReveal.tsx`, `FloatingVisual.tsx`, `ActiveRowList.tsx`
- UI: `src/components/ui/ButtonLink.tsx`, `CroppedImage.tsx`, `Eyebrow.tsx`, `Logo.tsx`, `ProductImage.tsx`, `Sparkle.tsx`, `SplitHeading.tsx`
- Home sections: `src/components/sections/HeroSection.tsx`, `BrandStorySection.tsx`, `ServicesPreviewSection.tsx`, `ExperienceCTASection.tsx`, `ContactCTASection.tsx`
- Experience sections: `LaundryFrameSequence.tsx`, `ExperienceOutro.tsx`
- Contact sections: `ContactHero.tsx`, `ContactDetails.tsx`, `ContactForm.tsx`, `ContactClosing.tsx`

**Lib, config, types:**
- Lib: `src/lib/frame-store.ts`, `frame-quality.ts`, `enquiry.ts`, `gsap.ts`, `utils.ts`
- Config: `src/config/brand.ts`, `site.ts`, `services.ts`, `journey.ts`, `elements.ts`, `sceneCrops.ts`, `video-frames.ts`, `video-frames-optimized.ts`
- Types: `src/types/assets.ts`, `journey.ts`

**Scripts and docs:** `scripts/extract-frames.mjs`, `scripts/optimize-frames.mjs`, `docs/laundry-frames-report.md`, `docs/laundry-frames-optimized-report.md`.

**Assets (metadata):** everything under `public/` (brand PNG and PDF, 6 element PNGs, 5 scene JPGs, `videos/Web.mp4`, 292 lossless masters, 3 × 292 optimised frames); built fonts in `.next/static/media`.
