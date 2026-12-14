# Infilimit studio site

One static site for Infilimit's games and apps: a home page, a page and press kit for each project, and a press room. Steampunk "Engine room" look: oxblood leather, brass plates, and a pressure gauge per project whose needle shows how far along it is.

- Content: `src/data.json` (studio info, socials, one entry per project; `"show": false` hides a project)
- Look: `src/site.css`
- Pictures: `src/img/`
- Build: `node build.mjs` writes `dist/` (no dependencies; each press kit is also zipped when `zip` is installed)
- Deploy: `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`, once Pages is set to "GitHub Actions" in the repo settings.

Product facts were taken from Portfolio-Hub's `public/ecosystem.json`; brand art from App-Marketing-HQ `brand/final`.
