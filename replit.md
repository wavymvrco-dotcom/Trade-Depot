# TradeAI Terminal

## Overview
Full-stack autonomous AI trading terminal. Multi-broker execution, 5 AI providers, live market data, economic calendar, trading education, and comprehensive analytics.

## Architecture
- **Frontend**: React + TypeScript + Vite + Wouter + Tailwind CSS + Framer Motion + Recharts
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL + Drizzle ORM
- **Sessions**: PostgreSQL-backed sessions via connect-pg-simple (persistent across restarts)
- **Auth**: bcrypt password hashing (12 rounds) with legacy plain-text auto-upgrade on login

## Key Features
- **Trading Terminal**: TradingView widgets, live price feed (Yahoo Finance), multi-timeframe charts
- **Multi-broker**: MT5, OANDA, IBKR, Demo ($100K virtual account)
- **5 AI Providers**: OpenAI, Claude, Gemini, Groq, Perplexity — live API key testing
- **AI Signals**: Auto-generated signals saved to DB with history
- **Strategy Builder**: Risk %, max positions, R:R ratio, auto-trade toggle
- **Analytics**: Equity curve, drawdown, Monte Carlo simulation, leaderboard
- **Economic Calendar**: Live economic events via external calendar API
- **Price Alerts**: Real-time watcher every 30s, notifications system
- **News Feed**: Live forex news
- **Trading Journal**: Paper and live trade logging with P&L tracking, equity curve, emotion tracking
- **Watchlist**: Per-user DB-synced watchlist
- **Learning Library**: 35+ structured lessons (Beginner → Expert) with collapsible subtopics, progress tracking, and 8+ quizzes
- **Dark/Light Mode**: Toggle persisted to localStorage
- **PWA**: manifest.json, install prompt for iOS/Android/Desktop
- **Onboarding Wizard**: 5-step enforced wizard, skippable for existing users

## Pages
- `/` — Trading Terminal (Dashboard)
- `/analysis` — Technical Analysis
- `/strategy` — Strategy Builder
- `/analytics` — Performance Analytics
- `/calendar` — Economic Calendar
- `/alerts` — Price Alerts
- `/news` — News Feed
- `/ai` — AI Advisor
- `/learn` — Trading Education Library
- `/journal` — Trade Journal (paper + live)
- `/settings` — Settings & integrations

## Database Tables
- `users` — Auth with bcrypt-hashed passwords
- `session` — Persistent sessions (connect-pg-simple)
- `strategies` — Per-user trading strategies
- `positions` — Open/closed trading positions
- `ai_signals` — AI-generated signals history
- `user_settings` — Per-user settings, API keys, onboarding status
- `price_alerts` — Price alert rules per user
- `notifications` — In-app notification history
- `watchlist` — Per-user saved symbols
- `trade_journal` — Manual/paper trade logs with P&L

## Security
- Passwords: bcrypt (12 rounds) — auto-upgrades legacy plain-text on login
- Sessions: PostgreSQL-backed, 30-day expiry, survives server restarts
- All API keys encrypted in user_settings table

## Dev Notes
- Port 5000 (only unblocked port)
- Auto-trade worker: checks every 60s
- Alert watcher: checks every 30s
- TWELVE_DATA_API_KEY available in env
- Dark mode: CSS `html.light` class override (`:root` is dark by default)
- Session gate: localStorage `tradeai_onboarded` is fast-path, server is secondary
