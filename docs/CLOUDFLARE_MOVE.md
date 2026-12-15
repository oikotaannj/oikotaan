> **Done in December 2026.** The site runs on Cloudflare and the Netlify site and
> account were deleted, so there is no Netlify fallback. This page is kept as
> the record of how the move went and why.

# Moving hosting from Netlify to Cloudflare

Why: Netlify's free plan is credit-based (300 a month). Every merge to `main`
is a production deploy at about 15 credits, so roughly 20 deploys a month, and
every Publish click in the editor is one. When credits run out the site pauses.
Cloudflare is free for a site this size: static files are served without a
bandwidth charge, and the DNS and the editor sign-in worker are already there.
Its dashboard no longer offers a separate "Pages" product for new projects, so
the site is deployed as a Worker that serves static files (`wrangler.jsonc`).

This branch changes nothing about the live site. Do the phases in order, and
keep the Netlify site until Phase C.

## What does not change

- The code. `npm run build` into `dist/` works the same on both hosts.
- `public/_headers`. Cloudflare reads the same file and format.
- The editor sign-in (Cloudflare Worker + GitHub OAuth).
- Photos (Cloudinary), donations (Zeffy), the registration script.
- The registration script reads prices from
  `https://www.oikotaannj.org/register/saraswati-puja-2027/prices.json`. That
  address stays the same after the move, so the script needs no change.

## What does change

- **The contact form** uses Netlify Forms and will not work on Cloudflare. It
  is switched off today (`contactFormEnabled: false` in `src/site.config.ts`),
  so nothing breaks. Do not switch it on after the move without replacing it.
- **Previews.** Cloudflare can build a preview for every non-production branch
  and pull request (turn on non-production branch builds in the Worker's
  Builds settings) and post the link on the PR. Unlike the Netlify ones these are public.
  Whether the editor's "View Preview" link finds them is untested.
- **Rollback** is slower than on Netlify (no "Publish deploy" button). Use a
  `git revert`, as the README already says is the rule.

## Phase A: build it on Cloudflare, change nothing public

1. Cloudflare dashboard, **Workers & Pages**, **Create application**, **From
   Git repository**, **Continue with GitHub**. Choose `oikotaannj/oikotaan`
   (an organisation owner may need to approve the Cloudflare GitHub app, for
   this repository only).
2. Settings: project name `oikotaan`, build command `npm run build`, deploy
   command `npx wrangler deploy`, root directory empty, environment variable
   `NODE_VERSION` = `22`. The first build can use branch
   `docs/cloudflare-pages-move`, because that is where `wrangler.jsonc` lives
   until this branch is merged. Switch the production branch to `main` after
   the merge.
3. Deploy. You get an address like `oikotaan.<account>.workers.dev`.
4. Check on that address:
   - the home page, `/events/`, `/events/saraswati-puja-2027/`
   - `/register/saraswati-puja-2027/` loads and the prices show
   - `/register/saraswati-puja-2027/prices.json` shows five prices
   - `curl -I` the home page shows `x-frame-options: SAMEORIGIN`
   - `/admin/` loads the editor
5. If sign-in at the workers.dev address is refused, the sign-in worker has an
   allowed-domains setting. Add the workers.dev host there while testing.

## Phase B: switch the domain (a few minutes)

1. In the Worker's **Settings**, **Domains & Routes**, **Add**, **Custom domain**: add `www.oikotaannj.org`.
   Cloudflare replaces the `www` DNS record (currently a CNAME to the
   `*.netlify.app` address) with one pointing at the Worker. If it asks,
   delete the old record first.
2. The bare `oikotaannj.org` must still reach the site. Add a Redirect Rule
   (Rules, Redirect Rules) from `oikotaannj.org` to
   `https://www.oikotaannj.org` (301, keep the path), and replace the apex
   CNAME to Netlify with a proxied placeholder record. Or add the bare domain
   as a second custom domain on the Worker.
3. Wait for the certificate (a few minutes). Check the live site, `/admin`,
   and one registration with the Apps Script (it reads prices over the
   domain).

## Phase C: stop spending Netlify credits

1. Only after Phase B works for a day: in Netlify, stop the site building
   (Site configuration, Build and deploy, Stop builds) and later delete it.
2. In this repository: delete `netlify.toml`, and update the Netlify mentions
   in `README.md`, `CONTENT_EDITOR_GUIDE.md`, `TEEN_MANUAL.md` and
   `.github/workflows/build.yml`.
3. Re-check the committee guide's preview wording once you know whether the
   editor's preview link works.

## If Phase B goes wrong

Point `www` back at the Netlify site in Cloudflare DNS. This only works while
the Netlify site still exists and is not paused for credits, which is why
Phase C comes last.
