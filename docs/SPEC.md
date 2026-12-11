# Test task: "Бизнес пА-новому" — Profit Toolkit

Deadline: 15.12.2026 (form: "Срок выполнения — 3 дня. (до 15.12)").

## Done means
- An owner opens the Vercel link (or the Telegram bot button), fills one business profile, and gets a working result in each of the 3 tools without signing up.
- Profit X-ray shows lost profit in ₽/month per lever and an AI plan in Russian; the result can be shared as a link that opens for another person.
- The public GitHub repo has a README with run steps, stack, and AI models used.
- The form's 5 answers and fields are drafted for Suren to submit.

## Decided (his answers, 2026-12-11)
- Hub with sidebar, **3 deep tools** (his answer: "3 deep").
- Format: web app + Telegram Mini App.
- AI: Claude Sonnet 5.5, server-side only.
- Design: match their brand — bg #1A140F, text #F9EFE1, accent #FF8B24, Cormorant Garamond headings + Inter body.
- Stack: Next.js + Vercel + public GitHub.

## Decided — no
- Partner finder, Telegram lead radar: they already sell these (Сервис рекомендаций, Радар-сервис).

## Architecture
- Next.js (App Router, TypeScript), Tailwind, server route handlers for AI calls.
- One **business profile** (niche, city, numbers) stored in localStorage, edited once in the sidebar, read by every tool. This is the demo answer to question 3 (one cabinet, shared data).
- Tool registry: each tool = `{id, title, group, route, needs: [profile fields], studioService}`. Adding tool #4 = one entry + one folder.
- Each result has a CTA to the matching studio service (Comeback, Линейка, Реакция на ошибку…) → their Telegram booking. The tools feed their funnel.
- Event tracking per step (opened → profile filled → result shown → shared → CTA clicked), so we can answer question 4 with real drop-off data.
- AI: Anthropic SDK, structured JSON output, streamed to the UI; rule-based fallback if the API fails, so the tool never shows a blank screen.

## Tool 1 — Profit X-ray (flagship, "скрытая прибыль")
Inputs: niche, leads/month, conversion to first visit %, average check ₽, visits per client per year, share of clients who return %, margin %, share of clients from referrals %.
Model: monthly revenue and profit from these; for each lever (conversion, check, return rate, frequency, referrals) compute profit if it reached the niche benchmark → "you leave X ₽/month on the table here".
AI: takes profile + computed levers, returns top 3 actions for this week (concrete, with scripts), each mapped to a studio service.
Output: lever bars in ₽, total "hidden profit", plan, share card.

## Tool 2 — Review analyzer ("клиентский опыт")
Input: pasted reviews (Yandex Maps / 2GIS / Avito text).
AI: sentiment per review, themes with counts, top 3 fixes, a reply draft per review in the owner's tone; copy buttons.
Maps to: Реакция на ошибку, Забота в деталях.

## Tool 3 — Bundle builder ("средний чек")
Input: price list as text or a photo of the price board/menu (Claude vision).
AI: 3 bundles with price and margin, good/better/best tiers, upsell script for staff at checkout, expected check growth.
Maps to: Сильная продуктовая линейка, Больше ценности.

## Telegram Mini App
Same web app, opened from a bot's menu button; uses Telegram WebApp SDK for theme, BackButton, MainButton, and the user's first name. Bot only needs a menu button URL, no bot server.

## Decided, round 2 (his answers, 2026-12-11)
- Sharing: stored result in Neon Postgres + short link with Telegram preview card.
- Benchmarks: fixed per-niche table, labeled "ориентир", target editable by the owner.
- Abuse guard: ~10 AI calls/hour per IP, counted in Neon; over the limit → rule-based output.
- Bundle builder: text + photo of the price list (Claude vision).

## Only Suren can do
- Put `ANTHROPIC_API_KEY` into Vercel env (and `.env.local` for local runs).
- Connect Neon to the Vercel project (Storage tab → Neon; it sets `DATABASE_URL`).
- Create the Telegram bot in @BotFather and set its menu button URL.
- Say yes before the repo is made public and before submitting the form.

## Timeline
- 11–12.12: scaffold, profile, sidebar, Profit X-ray end to end, deploy preview.
- 13.12: Reviews + Bundles.
- 14.12: Telegram Mini App, share cards, polish, README, the 5 answers.
- 15.12: buffer + submit.
