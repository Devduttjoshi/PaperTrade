# Contributing to DalalDesk

Thank you for helping make **DalalDesk** a stronger open-source Indian stock market simulator and learning tool!

## Project Structure

- `server.ts` — Express backend proxy for NSE quotes, historical OHLCV bars, symbol search, and IST market-hours status.
- `src/data/nseCatalog.ts` — Curated Indian NSE stocks and indices (NIFTY 50, Next 50, Midcap).
- `src/data/screenerLevels.ts` — Game Mode (Screener Academy) levels, formulas, example stock snapshots, and challenges.
- `src/data/legendaryScenarios.ts` — Legendary Mode historical crash & volatility replay paths and news headlines.
- `src/utils/taxCalculator.ts` — Statutory NSE charges (STT, Stamp Duty, Exchange, SEBI, GST, DP) and STCG/LTCG/Intraday calculators.
- `src/utils/indicators.ts` — Pure TypeScript technical indicators (`SMA`, `EMA`, `RSI`, `MACD`, `% comparison`).
- `src/components/` — Modular React components (`ChartWorkspace`, `OrderTicket`, `GameModeView`, `LegendaryModeView`, `PortfolioView`, `LeaderboardView`, etc.).
- `firestore.rules` & `firebase-blueprint.json` — Database schema and hardened zero-trust security rules.

## How to Contribute Common Enhancements

### 1. Update or Add NSE Companies
Edit `src/data/nseCatalog.ts`:
```ts
{ symbol: 'TICKER', name: 'Full Company Name Ltd', sector: 'Sector', tier: 'NIFTY 50' },
```
Verify the symbol resolves on Yahoo Finance with `.NS` suffix (e.g., `TICKER.NS`).

### 2. Add a New Game Mode Level or Challenge
Edit `src/data/screenerLevels.ts`. Each level defines:
- `parameters`: fundamental analysis metrics with `name`, `formula`, `idealRange`, and `meaning`
- `examples`: 2–4 educational NSE stock snapshots
- `challenges`: Multiple-choice stock-comparison scenarios with `correctIndex`, `hint`, and `explanation`

### 3. Add a Legendary Crash Replay Scenario
Edit `src/data/legendaryScenarios.ts` using deterministic phase anchors (`buildScenarioSeries` with a fixed PRNG `seed`) so replay high scores remain fair and reproducible.

### 4. Update Indian Tax Regulations
When Union Budget updates STT, Stamp Duty, STCG (Sec 111A), LTCG (Sec 112A), or DP charges, update `TAX_CONSTANTS` in `src/utils/taxCalculator.ts` and reflect the change in `README.md`.

### 5. Firestore Rules Changes
Whenever modifying `firestore.rules`, always run:
```bash
npx eslint firestore.rules
```
and update `firebase-blueprint.json` to keep validation bounds synchronized.

## Pull Request Checklist

- [ ] `npm run lint` passes with zero errors.
- [ ] `npm run build` succeeds cleanly.
- [ ] If rules changed, `npx eslint firestore.rules` passes with zero warnings.
- [ ] No hardcoded secrets, API keys, or personal data added to source files.
- [ ] Educational snapshots and simulated replay bars are clearly labeled (never presented as live quotes).
