# AGENTS.md — `stitchos-pocket`

## Purpose
Declarative multi-repo Android APK composition blueprint (`in.superhyper.stitchos`) combining permissive 2026 open-source engines with strict SPDX license gating and `<= 25 MB` LiteMode budgets.

## Commands
- Unit tests: `node --test scripts/test-recipe.mjs`
- Validate only: `node scripts/validate-recipe.mjs --check`
- Build SBOM & seed catalog: `node scripts/validate-recipe.mjs`

## Rules
- Never set `mode: "bundle"` for `GPL-3.0`, `AGPL-3.0`, `LGPL-3.0`, or `NOASSERTION` repos.
- Never bundle heavy model weights inside the APK (`bundle_heavy_model_weights: false`).
- Never commit secrets, `.jks` keystores, or `dist/` build artifacts.
