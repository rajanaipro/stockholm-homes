# Stockholm Homes Explorer — Workspace Rules

## 1. Bilingual Parity
- Add every new UI text key to both `en` and `sv` in `src/i18n/translations.ts`.
- Run `npx vitest run src/i18n/__tests__/i18n.test.ts` after changing translations.

## 2. Testing Large Lists in jsdom (91 Suburbs)
- Avoid full-document `findByRole` or `getByRole` when polling for lazy-loaded panels while all 91 suburb cards are mounted. Computing ARIA names across thousands of DOM nodes is slow in jsdom and can time out on 2-core CI runners.
- Scope queries with `within(container)` or use `findByText` / `getByTestId`.
- Keep explicit Vitest timeouts on full-app integration tests in `src/__tests__/App.test.tsx` and `src/components/__tests__/AreasPanel.test.tsx`.

## 3. Production Build Side-Effects
- `npm run build` runs `node scripts/refresh-sample-homes.mjs` before `tsc -b && vite build`, which updates timestamps and sample values in `src/data/sampleHomes.ts`.
- Always check `git status` and `git diff` after running a build so you know whether `src/data/sampleHomes.ts` changed before committing.

## 4. External URLs, Extraction & Fallbacks
- Sanitize all external links with `sanitizeHttpUrl()` from `src/lib/shortlist.ts`.
- Degrade listing extraction gracefully in order: Chrome Gemini Nano -> local Hugging Face worker -> regex/manual entry. Never crash the import flow when a site blocks scraping.
- When refreshing a saved listing returns 404 or is no longer accessible, keep all saved fields and notes intact and set `status` to `'Not available'`.

## 5. Documentation Sync
- Keep `PRODUCT.md`, `SYSTEM.md`, and `DESIGN.md` aligned whenever architecture, canonical data models, or design tokens change.
