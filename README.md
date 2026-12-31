# DalalDesk — Indian NSE Stock Market Simulator & Fundamental Academy

**DalalDesk** is an open-source, risk-free Indian NSE stock market simulator starting every trader with **₹1,00,000** in virtual cash. It combines a TradingView-style dark technical analysis terminal, current Indian equity taxation modeling, an 8-level fundamental analysis learning game, a historical market crash replay simulator, and a live friends leaderboard.

---

## Core Modes

1. **Seasoned Mode (`Seasoned`)** — Live paper trading against real-time Indian NSE stocks (`RELIANCE`, `TCS`, `HDFCBANK`, `BSE`, `INDIGO`, `MAXHEALTH`, `ETERNAL`, `TRENT`, `BEL`, `HAL`, and 50+ updated NIFTY 50 / Next 50 / Midcap constituents).
   - Candlestick & Area charts across `1D`, `5D`, `1M`, `3M`, `6M`, `1Y`, `5Y`
   - Technical indicators: `SMA (20/50/200)`, `EMA (12/26)`, `Volume Bars`, `RSI (14)`, `MACD (12, 26, 9)`
   - Interactive Trendline & Horizontal Line drawing overlay (persisted per user/symbol)
   - Multi-symbol normalized `%` comparison (including `NIFTY 50` and `BANKNIFTY`)
   - Live Price Alerts rendered directly on the chart canvas
   - Market & Limit Buy/Sell orders with atomic Firestore balance updates

2. **Game Mode (`Game` — Screener Academy)** — 8 progressive levels teaching core fundamental analysis parameters:
   - Level 1: Market Cap, Sales & 3Y Sales CAGR
   - Level 2: Operating Profit Margin (OPM), Net Profit, EPS & 3Y Profit CAGR
   - Level 3: Valuation Multiples (`P/E`, `Industry P/E`, `P/B`, `PEG`)
   - Level 4: Capital Efficiency (`ROE`, `ROCE`, `5Y Avg ROCE`)
   - Level 5: Debt, Solvency & Crash Survival (`D/E`, `Interest Coverage`, `Current Ratio`)
   - Level 6: Cash Flow Quality (`CFO/EBITDA`, `FCF`, `Cash Conversion Cycle`, `Dividend Yield`)
   - Level 7: Shareholding, Promoter Pledging & Governance (`FII + DII`, Dilution)
   - Level 8: Institutional Screening (`EV/EBITDA`, Effective Tax Rate, Post-Tax Alpha)

3. **Legendary Mode (`Legendary` — Crash Lab)** — Interactive day-by-day replay simulator for iconic Indian market crashes and extreme volatility:
   - **2008 Global Financial Crisis** (NIFTY −60%)
   - **2020 COVID Flash Crash & V-Recovery** (NIFTY −38%)
   - **1992 Speculative Mania & Bust** (SENSEX −56%)
   - **2024 Election Week Whipsaw** (−8.5% intraday)
   - **2022 Global Rate Hike & IT Rotation**

4. **Portfolio & Tax Ledger (`Portfolio`)** — Mark-to-market equity curve, sector allocation, holdings, CSV trade export, and FY 2025–26 / 2026–27 Indian statutory charge & tax breakdown.

5. **Live Leaderboard (`Leaderboard`)** — Real-time Firestore-backed global rankings plus private friend leagues using shareable 6-character invite codes.

---

## Indian Equity Taxation & Statutory Charges (FY 2025–26 / 2026–27)

Implemented in `src/utils/taxCalculator.ts`:

| Charge / Tax | Delivery (CNC) | Intraday (Tax View) |
| --- | --- | --- |
| Brokerage | ₹0 (discount broker model) | 0.03% capped at ₹20/order |
| STT | 0.1% Buy & Sell | 0.025% Sell only |
| Stamp Duty | 0.015% Buy only | 0.003% Buy only |
| NSE Transaction Charge | 0.00297% Buy & Sell | 0.00297% Buy & Sell |
| SEBI Turnover Fee | ₹10 / crore (0.0001%) | ₹10 / crore (0.0001%) |
| GST | 18% on (Brokerage + NSE + SEBI) | 18% on (Brokerage + NSE + SEBI) |
| DP Charge | ₹15.93 incl. GST per sell scrip | ₹0 |
| Capital Gains | STCG 20% (Sec 111A, ≤12m) · LTCG 12.5% (Sec 112A, >₹1.25L/FY) | Taxed at income slab rate |

> **Disclaimer**: DalalDesk uses virtual money exclusively for learning and simulation. Tax estimates and Screener Academy ratios are educational snapshots, not financial or tax advice.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, TradingView `lightweight-charts` v5, `lucide-react`
- **Backend Proxy**: Node.js + Express (`server.ts`) with in-memory TTL caching querying Yahoo Finance `.NS` chart endpoints
- **Persistence & Auth**: Firebase Authentication (Google Sign-In) & Cloud Firestore (`firestore.rules` included and ESLint-hardened)
- **Single-Player Progress**: `localStorage` for Screener Academy XP/streaks and Legendary high scores

---

## Local Development

```bash
# 1. Clone the repository and install dependencies
npm install

# 2. Copy environment template (no private secrets required for NSE quotes)
cp .env.example .env

# 3. Run full-stack Express + Vite dev server on http://localhost:3000
npm run dev

# 4. Type-check and lint
npm run lint
npx eslint firestore.rules

# 5. Build for production
npm run build
npm start
```

### Firebase Setup (for Accounts & Shared Leaderboard)
Create a Firebase project with **Google Sign-In** enabled and a **Cloud Firestore** database, supply your web config in `firebase-applet-config.json`, and deploy `firestore.rules`.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Good first issues include:
- Adding more NSE mid-cap & Nifty Next 50 companies in `src/data/nseCatalog.ts`
- Adding new Screener Academy levels or challenges in `src/data/screenerLevels.ts`
- Adding new historical market scenarios in `src/data/legendaryScenarios.ts`
- Adding new technical indicators (Bollinger Bands, VWAP, Supertrend) in `src/utils/indicators.ts`

---

## License

Released under the [MIT License](LICENSE).
