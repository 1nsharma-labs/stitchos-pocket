# StitchOS Pocket (`in.superhyper.stitchos`)

**One lean native Android shell APK (~18–25 MB) that composes verified, permissive open-source repositories as hot-pluggable modules via `stitch.recipe.json` — zero runtime bloat, strict SPDX license gating, and offline-first intelligence.**

Built on [SuperHyperStore](https://github.com/superhypersource/superhyperstore) (Komi Store v1.9.4 fork, Apache-2.0) and [RepoStitch](https://github.com/1nsharma-labs/repostitch) (MIT).

## Architecture (5 Layers)

```text
┌──────────────────────────────────────────────────────────────────────┐
│  STITCHOS POCKET — SINGLE ANDROID APK (~20 MB, Apache-2.0 / MIT)    │
│  Base Shell: Komi Store v1.9.4 fork (KMP + Compose M3) + RepoStitch │
├──────────────────────────────────────────────────────────────────────┤
│  1. INTELLIGENCE & ACTION LAYER (Apache-2.0 / MIT)                  │
│     • Mika (Kotlin) -> On-device Android app/web operator           │
│     • jev-chat-jarvis -> Reply intent & scam-risk classifier        │
│     • transcribe.cpp (C++) -> Offline ggml voice-to-text (.so)      │
│     • MOSS-TTS-Nano (opt.) -> Downloaded CPU multilingual TTS pack  │
│  2. TRUST, PRIVACY & ANTI-SLOP FIREWALL                             │
│     • NOIR (Kotlin) -> Local APK permission & endpoint audit        │
│     • secretarmor / promptarmor / tokenarmor -> Key, prompt & cost  │
│     • llmfit (Rust) -> RAM/CPU gate -> LiteMode / SLM picker        │
│     • bla + unslop -> CI-time UI & MCP defense checks               │
│  3. OFFLINE MESH, STORAGE & SYNC                                    │
│     • p2wlan (Rust .so) -> Encrypted P2P LAN/IPv6 mesh (no cloud)   │
│     • altersend protocol -> Direct phone-to-phone file pipe         │
│     • zvec-grep (Rust .so) -> Local semantic search across notes    │
│     • PGlite / SQLite -> Local zero-server relational state         │
│  4. BHARAT PLUGIN PACKS (WebView / Intent Bridge)                   │
│     • upi-pg / upiqr -> 0% commission UPI tipping & invoices        │
│     • bharat-gst-billing -> Offline GST bill micro-module           │
│     • SLASH + mcp-forge -> Turn any repo/API into local MCP tool    │
│  5. EXTERNAL IPC ECOSYSTEM (Separate Install, Zero License Conflict)│
│     • dsh-Go (AGPL), misterdownloadmanager (GPL), heavy 3B+ GGUFs   │
└──────────────────────────────────────────────────────────────────────┘
```

## Repository Contents

- [`stitch.recipe.json`](stitch.recipe.json) — Declarative multi-repo composition manifest with SPDX license enforcement (`bundle` vs `ipc_link` vs `ci_only`), ABI target (`arm64-v8a`), and `<= 25 MB` APK size budget.
- [`catalog-seed-2026-12.json`](catalog-seed-2026-12.json) — Curated seed catalog of all 19 verified permissive 2026 repos (`MIT` / `Apache-2.0` / `CC-BY-4.0`), reusable `1nsharma-labs` / `1nsharma` modules, and the copyleft / `NOASSERTION` watchlist.
- [`scripts/validate-recipe.mjs`](scripts/validate-recipe.mjs) — Zero-dependency validator enforcing SPDX allowlists, blocking `GPL`/`AGPL`/`NOASSERTION` inside `bundle` mode, scanning for hardcoded secrets, and emitting `dist/catalog.v1.json` + SPDX summary.
- [`scripts/test-recipe.mjs`](scripts/test-recipe.mjs) — Automated Node.js unit tests verifying license blocking, secret detection, and seed catalog integrity.
- [`.github/workflows/build-stitch-apk.yml`](.github/workflows/build-stitch-apk.yml) — License-safe GitHub Actions CI pipeline for validating `stitch.recipe.json`, auditing secrets, generating SBOM/catalog artifacts, and enforcing the `<= 25 MB` APK budget.

## Local Validation

```bash
node --test scripts/test-recipe.mjs
node scripts/validate-recipe.mjs --check
node scripts/validate-recipe.mjs
```

## License Policy

- **Repository License:** Apache-2.0 ([`LICENSE`](LICENSE)).
- **Hard Rule:** `bundle` mode ONLY permits permissive licenses (`MIT`, `Apache-2.0`, `BSD-3-Clause`, `ISC`, `CC-BY-4.0`). Copyleft repos (`GPL-3.0`, `AGPL-3.0`) are strictly restricted to `ipc_link` (external Store/Intent install). Repos with missing/`NOASSERTION` licenses or third-party login session reuse are blocked.
