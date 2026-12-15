# book-notes-library

Derek Sivers-inspired PostgreSQL/SQLite Book Notes Library integrating the Open Library Covers API by ISBN with multi-criteria sorting.

## Key Engineering Highlights

- Relational `books` schema with `CHECK (rating BETWEEN 1 AND 5)` constraint and safe allowlisted SQL sort keys (`rating`, `recency`, `title`).
- Dynamic book cover fetching via Open Library Covers API (`covers.openlibrary.org/b/isbn/<isbn>-M.jpg`).
- Full Create/Edit/Delete CRUD with strict input validation and dual PostgreSQL / `node:sqlite` support.

## Quick Start

```bash
npm install && npm start  # http://127.0.0.1:3013
```

## Database Setup (PostgreSQL or Zero-Setup SQLite)

- **Default (Zero Setup):** Runs immediately using Node's built-in `node:sqlite` engine — no external database install needed.
- **Live PostgreSQL:** Apply [`schema.sql`](schema.sql) and pass `DATABASE_URL`:

```bash
psql -U postgres -d your_db -f schema.sql
DATABASE_URL="postgresql://postgres:your_password@127.0.0.1:5432/your_db" npm start
```

## Automated Tests

```bash
npm test
```

## License

MIT © [Saptarshi Sadhu](https://github.com/SAPTARSHI-coder)
