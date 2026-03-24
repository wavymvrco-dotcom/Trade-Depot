# TradeAI Terminal

## Overview
Full-stack autonomous AI trading terminal with adaptive AI learning, multi-broker execution, 5 AI providers, WebSocket live prices, risk management, economic calendar, analytics, education, and trade journaling.

## Architecture
- **Frontend**: React + TypeScript + Vite + Wouter + Tailwind CSS + Framer Motion + Recharts
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL + Drizzle ORM
- **Sessions**: PostgreSQL-backed sessions via connect-pg-simple (persistent across restarts)
- **Auth**: bcrypt password hashing (12 rounds) with legacy plain-text auto-upgrade on login
- **Real-time**: WebSocket price feed at `/ws/prices` (3s broadcast interval)

## Admin System
- **Admin Panel**: Full admin dashboard at `/admin` — visible in sidebar only for admins
- **Admin DB fields**: `users.is_admin`, `users.is_banned`, `users.ban_reason`
- **Admin middleware**: `requireAdmin` on all `/api/admin/*` routes — checks session + isAdmin
- **Initial setup**: Admin was seeded via DB for user `Yes`. To promote future users, use Admin Panel → Users → Make Admin
- **Features**: Platform stats, user management (ban/unban/delete/promote/reset-password), all trades view, all signals view, marketplace moderation, broadcast notifications to all users

## Key Features

### AI System
- **5 AI Providers**: OpenAI, Claude, Gemini, Groq, Perplexity — per-user API key management
- **AI Knowledge Base**: 24 expert lessons seeded at startup (entry patterns, risk rules, pair behavior, psychology, market mechanics). Lessons are injected into AI signal prompts to enhance quality
- **AI Learning**: After each trade closes, AI generates a post-trade review → extracts a lesson → stores it in the knowledge base. The AI progressively improves with each trade
- **AI Trade Reviews**: Auto-generated after every closed position — grade (A+ to F), strengths, improvements, mistake type classification, lesson extracted
- **AI Weekly Report**: On-demand AI coach report covering last 7 days of trading
- **AI Signals**: Signals stored to DB with history; injected knowledge makes signals expert-grade

### Risk Management
- **Risk Dashboard**: Real-time gauges for daily P&L vs limit, max drawdown, open position count
- **Configurable Limits**: Per-user daily loss limit, max drawdown, max open positions, max lot size
- **Auto-pause**: Trading pauses automatically when limits are breached
- **Manual Resume**: Users can manually resume trading after reviewing the breach

### Analytics (6 tabs)
- **Overview**: Equity curve, win rate, profit factor, drawdown, streak tracking (current/best/worst)
- **Risk**: Live risk dashboard with gauges and limit editor
- **Backtest**: Real OHLCV from Twelve Data; EMA/RSI signals; equity curve + drawdown
- **Correlation**: Matrix of forex pair correlations (light/dark mode compatible)
- **Sessions**: Live market session clock (Sydney/Tokyo/London/NY with countdown) + heatmap
- **Leaderboard**: Single-query SQL aggregation (no N+1)

### Trading Terminal
- TradingView widgets, live price feed, multi-timeframe charts
- Multi-broker: MT5 JSON bridge, OANDA, IBKR, Demo ($10K virtual)
- Auto-trade worker (60s interval), trailing stop support

### Other
- **Strategy Builder**: Risk %, max positions, R:R ratio, auto-trade toggle
- **Economic Calendar**: Live economic events
- **Price Alerts**: Real-time watcher every 30s, in-app notifications
- **News Feed**: Live forex news
- **Trading Journal**: Paper + live logs, P&L calendar heatmap, CSV export
- **Strategy Marketplace**: Publish, vote, copy community strategies
- **Public Profile**: `/profile/:username` — shareable performance card
- **Email Notifications**: Per-user SMTP config or server env vars
- **TradingView Webhook**: `/api/webhook/tradingview`
- **Learning Library**: 35+ structured lessons with quizzes
- **Keyboard Shortcuts**: G/A/J/M/N/L/D and more
- **Dark/Light Mode**: CSS `html.light` class override
- **PWA**: manifest.json, install prompt

## Pages
- `/` — Trading Terminal
- `/analysis` — Technical Analysis
- `/strategy` — Strategy Builder
- `/analytics` — Analytics (overview + risk + backtest + correlation + sessions + leaderboard)
- `/ai` — AI Advisor (signals + knowledge brain + trade reviews + weekly report)
- `/calendar` — Economic Calendar
- `/alerts` — Price Alerts
- `/news` — News Feed
- `/learn` — Trading Education Library
- `/journal` — Trade Journal
- `/marketplace` — Strategy Marketplace
- `/profile/:username` — Public performance card
- `/settings` — Settings (AI keys, broker, email, MT5, risk limits)

## Database Tables
- `users` — Auth with bcrypt-hashed passwords
- `session` — Persistent sessions
- `strategies` — Per-user trading strategies
- `positions` — Open/closed positions
- `ai_signals` — AI signal history
- `user_settings` — API keys, onboarding, theme, SMTP
- `price_alerts` — Price alert rules
- `notifications` — In-app notifications
- `watchlist` — Per-user saved symbols
- `trade_journal` — Manual trade logs
- `strategy_marketplace` — Community strategies
- `marketplace_votes` — Strategy votes
- `ai_knowledge` — Expert lessons + AI-learned patterns (seeded on startup)
- `trade_reviews` — AI post-trade analysis per closed position
- `risk_limits` — Per-user risk configuration

## Server Modules
- `server/ai-engine.ts` — Multi-provider AI signal generation + expert knowledge prompt
- `server/ai-knowledge.ts` — Knowledge base seeding, trade review generation, weekly reports
- `server/risk.ts` — Risk dashboard computation, limit enforcement, auto-pause
- `server/ws.ts` — WebSocket price feed (3s broadcast to subscribers)
- `server/pips.ts` — Pip/lot calculations for 25+ symbols
- `server/backtest.ts` — Backtesting engine (Twelve Data OHLCV)
- `server/email.ts` — Nodemailer email notifications
- `server/brokers/mt5.ts` — MT5 JSON bridge

## Dev Notes
- Port 5000 (only unblocked port)
- WebSocket at `/ws/prices` — subscribe with `{ type: "subscribe", symbols: [...] }`
- Auto-trade worker: 60s interval
- Alert watcher: 30s interval
- Knowledge base seeded on first startup (24 expert lessons)
- TWELVE_DATA_API_KEY available in env for backtesting
