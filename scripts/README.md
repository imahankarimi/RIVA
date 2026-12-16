# Scripts

Maintenance and verification scripts for the repository.

## Documentation link check

`check-docs-links.py` validates every relative Markdown link across the
documentation surface (root docs, `docs/`, `.github/`, and per-app READMEs).
It runs in CI (`.github/workflows/docs.yml`) and can be run locally:

```bash
python3 scripts/check-docs-links.py
```

Exit code 0 means every relative link resolves; 1 lists the broken links.

## Historical scripts

The two shell scripts below are one-off maintenance scripts kept for history.
They are not part of the build or CI, and they are not required for development.

| Script | What it did |
|---|---|
| `check-font-chain.sh` | Grepped the font wiring across `frontend/app/layout.tsx`, `globals.css` and the design-system preset to debug Vazirmatn loading |
| `update-buttons.sh` | Batch-added the `glass-lens` class to `<button>` elements across both frontends |

Both scripts use paths relative to the repository root, so run them from the
root if you ever need them:

```bash
bash scripts/check-font-chain.sh
bash scripts/update-buttons.sh
```

They describe a point-in-time state and may no longer match the current code.
Prefer the real checks in [`docs/development/testing.md`](../docs/development/testing.md).

The development entry point is [`start-riva.sh`](../start-riva.sh) at the
repository root, which opens the backend, desktop app and mobile PWA.
