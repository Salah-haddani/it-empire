# T-002: Put it online
Status: Done

## Goal
A public link that updates on every push to `main`.

## Scope
- Add `wrangler.jsonc` to serve `dist/` as Cloudflare Workers static assets.
- README: steps to connect the GitHub repo in the Cloudflare dashboard
  (build command `npm run build`), and a place for the live link.

## Acceptance criteria
- [ ] The link works on a phone and a computer
- [ ] A push to `main` redeploys
