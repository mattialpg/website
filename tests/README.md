# Website regression checks

Run from the website directory using installed Node.js.
Playwright uses local Chrome by default.
Install `playwright` if no cached installation exists.
Alternatively, set `PLAYWRIGHT_MODULE` to its installed directory.
Set `BROWSER_CHANNEL=msedge` to check Microsoft Edge.

```powershell
node tests/regression.cjs baseline
node tests/regression.cjs scroll
node tests/regression.cjs all
node tests/regression.cjs baseline checkpoints/01-baseline comparison-baseline
node tests/checkpoint.cjs 02-scroll-fixes tests/results/scroll/report.json
```

Tests start temporary servers and close their browsers.
Reports and screenshots live beneath `tests/results/`.
External images, fonts, and Lenis require network access.
Historical backups were inventoried; their JavaScript syntax was checked.
They are archives, not active website entrypoints.

Checkpoint snapshots include every local website source and asset.
Their manifests contain SHA-256 hashes for rollback verification.
Existing snapshot directories are never overwritten.
Restore snapshot files into the root for rollback.
Keep `checkpoints/` separate when deploying the current site.

References: [Lenis](https://github.com/darkroomengineering/lenis), [Playwright](https://playwright.dev/docs/library).
