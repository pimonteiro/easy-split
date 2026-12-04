# easy-split

A simple, stateless expense-splitting web app for groups of friends. Enter shared bills or itemized receipts, see exactly what each person paid and consumed, and get clear settlement transfers in **English** or **Portuguese**.

> **Note:** This project was made with the assistance of AI.

## Features

- **Shared & Itemized Expenses**: Split bills equally among selected friends, or enter receipt items with shared totals or unit price × per-person quantities.
- **3 Settlement Modes**:
  - **Simple**: Pay directly to the friends whose bills you shared (direct two-way pairs netted).
  - **Min Transfers**: Exact solver minimizing the total number of transfers across the group.
  - **Organizer Pool**: Everyone settles through one chosen organizer.
- **List & Matrix Views**: View transfers as simple `A → B` cards or as a `Paying → Receiving` matrix table.
- **Exact Integer-Cent Math**: Avoids floating-point rounding drift; totals always balance to the exact cent.
- **Stateless & Shareable**: Auto-saves the current draft in browser `localStorage`, supports JSON export/import, copy-ready chat summaries, and shareable URL hashes (`#s=...`).
- **Bilingual (`EN` / `PT`) & Dark Mode**: Full English and Portuguese UI and chat summaries, plus light/dark theme toggle.

## Development

```bash
npm install
npm run dev
```

## Docker

Build locally or pull from GitHub Container Registry (`ghcr.io/pimonteiro/easy-split:latest`):

```bash
docker build -t easy-split .
docker run -p 8080:8080 easy-split
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```
