# PriceWatch — Product Price Tracker & Alert System

A backend system that scrapes product prices on a schedule, stores time-series snapshots, detects price drops, and serves analytics via a REST API.

## Tech Stack
- **Runtime:** Node.js + Express.js
- **Database:** MongoDB (time-series snapshots, alerts)
- **Cache:** Redis (latest price per product, TTL-based invalidation)
- **Job Queue:** BullMQ (scheduled scraping, retry with exponential backoff)
- **Scraping:** Axios + Cheerio

## Architecture

```
Scheduler (setInterval)
    └── BullMQ Queue (scrape jobs)
            └── Worker (concurrency: 3)
                    └── scraperService (Axios + Cheerio)
                            └── priceService
                                    ├── PriceSnapshot → MongoDB
                                    ├── Alert (if drop >= threshold) → MongoDB
                                    └── Latest price → Redis (TTL: 1hr)
```

## Setup

```bash
# 1. Clone and install
npm install

# 2. Copy env file and fill in your values
cp .env.example .env

# 3. Make sure MongoDB and Redis are running locally

# 4. Start the server
npm run dev
```

## API Reference

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/products` | Add a product to track |
| GET | `/api/products` | List all tracked products |
| GET | `/api/products/:id/price` | Get latest price (Redis-first) |
| GET | `/api/products/:id/history?days=7` | Get price history (time-series) |
| POST | `/api/products/scrape-now` | Manually trigger scrape for all products |

### Alerts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/alerts` | Get all price-drop alerts |
| GET | `/api/alerts?productId=xxx` | Filter alerts by product |

### Add a product (example)

```json
POST /api/products
{
  "name": "Sample Product",
  "url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "selector": ".price_color"
}
```

> **Note:** [books.toscrape.com](http://books.toscrape.com) is a free scraping sandbox. Use it for testing.

### Price history response

```json
{
  "productId": "667abc...",
  "days": 7,
  "count": 24,
  "history": [
    { "price": 1299, "scrapedAt": "2026-04-17T10:00:00Z" },
    { "price": 1199, "scrapedAt": "2026-04-17T11:00:00Z" }
  ]
}
```

## Key Design Decisions

- **Redis-first reads:** Latest price served from Redis cache (sub-10ms). Falls back to MongoDB only on cache miss.
- **TTL-based invalidation:** Cache expires after 1 hour — aligns with scrape interval, prevents stale data.
- **BullMQ retry:** Failed scrape jobs retry 3 times with exponential backoff (5s, 10s, 20s).
- **MongoDB TTL index:** Snapshots auto-deleted after 90 days — no manual cleanup needed.
- **Drop detection:** Configurable threshold via `PRICE_DROP_THRESHOLD_PERCENT` env var.