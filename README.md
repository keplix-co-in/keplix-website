# KEPLIX website and garage app

The public website and the garage app (Next.js), for the main domain **keplix.co.in**.
Moved here on 2026-12-23 from `keplix-webpage-vendors`, branch `garage-os`. Work continues only in this repo.

- **Branch `garage-os`**: where work is done. Pushing it publishes nothing.
- **Branch `main`**: what is live on keplix.co.in. **A merge into `main` publishes it** (`.github/workflows/deploy.yml`), so it needs the owner's OK.
- **Going back**: tag `marketplace-site-v1` is the old marketplace website as it was at the move.
- Both histories are in this branch, so `main` can move to it without a force push.

Run: `npm ci`, copy `.env.example` to `.env.local`, `npm run dev`. Check: `npm test`, `npx tsc --noEmit`, `npx eslint src`.
