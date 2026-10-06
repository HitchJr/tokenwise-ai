# Deploying TokenWise AI: step by step

Total time: about 30–45 minutes. Total cost: the domain (~100–200 SEK/year) plus prepaid API credit. Everything else is free.

You can do steps 1–3 now and add the rest later. The site works at every stage.

---

## 1. Put the code on GitHub (5 min)

1. Create a free account at github.com if you don't have one.
2. Click **New repository**, name it `tokenwise-ai`, set it to **Public** (so recruiters can see it), and don't add a README.
3. In a terminal, inside the project folder:
   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/tokenwise-ai.git
   git branch -M main
   git push -u origin main
   ```

> Check before pushing: `.env.local` must **not** appear in `git status`. It's ignored by default; never commit keys.

## 2. Deploy on Vercel (5 min)

1. Go to vercel.com → **Sign up with GitHub**.
2. **Add New → Project** → import `tokenwise-ai` → **Deploy**. No settings to change.
3. After about a minute you get a live address like `tokenwise-ai.vercel.app`. The site is now online in demo mode.

From now on, every `git push` redeploys automatically.

## 3. Turn on the AI (5 min)

1. In **console.anthropic.com**:
   - **Settings → Limits**: set a monthly spending limit (for example $10).
   - **Settings → API Keys → Create Key**. It should start with `sk-ant-api03-`. Copy it.
2. In **Vercel → your project → Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` = the key
3. **Deployments → ⋯ → Redeploy** so the new setting is picked up.
4. Test: run an estimate on the live site. The answer should *not* say "Demo mode".

## 4. Shared rate limits and budget: Upstash (5 min, important before sharing the link)

**Easiest:** Vercel → project → **Storage → Upstash for Redis → Connect**. The settings are added automatically, with any name prefix you choose, and the site detects them.

**Or manually:**

Without this, each Vercel server instance counts limits separately, which is much weaker protection.

1. upstash.com → sign up → **Create Database** (Redis, region: Europe, free plan).
2. Open the **REST API** tab and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Add both in Vercel Environment Variables → Redeploy.

## 5. Bot protection: Cloudflare Turnstile (5 min)

1. dash.cloudflare.com → sign up → **Turnstile → Add widget**.
2. Add your domains (`tokenwise-ai.vercel.app` and later your own domain). Widget mode: **Managed**.
3. Copy the **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret Key** → `TURNSTILE_SECRET_KEY` in Vercel → Redeploy.

## 6. Booking link for consulting leads (5 min)

1. Create a free booking page at calendly.com or cal.com (30-minute call).
2. Add `NEXT_PUBLIC_BOOKING_URL` = your booking link in Vercel. Optionally add `NEXT_PUBLIC_CONTACT_EMAIL`.
3. Redeploy. All "Book a free call" buttons now open your calendar.

## 7. Your own domain (10 min + waiting)

1. Buy `tokenwiseai.com` (or similar) at Loopia, One.com, Namecheap or Cloudflare.
2. Vercel → project → **Settings → Domains** → add `tokenwiseai.com` and `www.tokenwiseai.com`.
3. Vercel shows the DNS records to add, usually:
   - `A` record for `@` → `76.76.21.21`
   - `CNAME` for `www` → `cname.vercel-dns.com`
   
   Always copy the exact values Vercel shows you; these are the usual defaults.
4. Add them in your domain registrar's DNS settings. It can take from a few minutes to a few hours. HTTPS is set up automatically.
5. Add the new domain to your Turnstile widget (step 5).

---

## Checklist before sharing the link

- [ ] Spending limit set in Anthropic Console
- [ ] `ANTHROPIC_API_KEY`, Upstash and Turnstile variables set in Vercel
- [ ] A test estimate on the live site gives an AI answer (not "Demo mode")
- [ ] "Book a free call" opens your calendar
- [ ] The old key that was pasted in chat has been deleted in the Console

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| Every answer says "Demo mode" | `ANTHROPIC_API_KEY` missing, or you didn't redeploy after adding it |
| "The AI didn't respond in time" | Invalid key, or no credit left. Check Vercel → Logs |
| "Bot check failed" | The domain isn't added to the Turnstile widget |
| Storage not working | Open `/api/health` on your site: `storage` should say `redis` |
| Rate limit hits too fast or too slow | Change `LIMITS` in `src/config/site.ts` |
