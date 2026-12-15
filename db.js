import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const SORT_SQL = {
  rating: "rating DESC, date_read DESC",
  recency: "date_read DESC, id DESC",
  title: "LOWER(title) ASC",
};

export async function createBookStore({ dbFile = ":memory:" } = {}) {
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    return {
      async list(sort = "rating") {
        const order = SORT_SQL[sort] || SORT_SQL.rating;
        return (await pool.query(`SELECT id, title, author, isbn, rating, TO_CHAR(date_read, 'YYYY-MM-DD') AS date_read, notes FROM books ORDER BY ${order}`)).rows;
      },
      async getById(id) {
        return (await pool.query("SELECT id, title, author, isbn, rating, TO_CHAR(date_read, 'YYYY-MM-DD') AS date_read, notes FROM books WHERE id = $1", [id])).rows[0] || null;
      },
      async create(b) {
        const r = await pool.query(
          "INSERT INTO books (title, author, isbn, rating, date_read, notes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
          [b.title, b.author, b.isbn, b.rating, b.date_read, b.notes]
        );
        return r.rows[0].id;
      },
      async update(id, b) {
        await pool.query(
          "UPDATE books SET title=$1, author=$2, isbn=$3, rating=$4, date_read=$5, notes=$6 WHERE id=$7",
          [b.title, b.author, b.isbn, b.rating, b.date_read, b.notes, id]
        );
      },
      async remove(id) {
        await pool.query("DELETE FROM books WHERE id = $1", [id]);
      },
      async close() {
        await pool.end();
      },
    };
  }

  const db = new DatabaseSync(dbFile);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      isbn TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      date_read TEXT NOT NULL,
      notes TEXT NOT NULL
    );
  `);

  if (db.prepare("SELECT COUNT(*) AS c FROM books").get().c === 0) {
    const ins = db.prepare(
      "INSERT INTO books (title, author, isbn, rating, date_read, notes) VALUES (?, ?, ?, ?, ?, ?)"
    );
    ins.run(
      "Designing Data-Intensive Applications",
      "Martin Kleppmann",
      "9781449373320",
      5,
      "2026-10-14",
      "Essential mental models for replication, partitioning, transactions, and why relational databases remain the backbone of reliable systems."
    );
    ins.run(
      "Deep Work",
      "Cal Newport",
      "9781455586691",
      4,
      "2026-11-05",
      "Focus blocks beat fragmented multitasking. Reserve uninterrupted 2-hour windows for hard technical mastery instead of passive watching."
    );
    ins.run(
      "Atomic Habits",
      "James Clear",
      "9780735211292",
      5,
      "2026-12-01",
      "Systems beat one-off goals. Build daily verifiable shipping habits and design your environment to make deep study the default."
    );
  }

  return {
    async list(sort = "rating") {
      const order = SORT_SQL[sort] || SORT_SQL.rating;
      return db.prepare(`SELECT id, title, author, isbn, rating, date_read, notes FROM books ORDER BY ${order}`).all();
    },
    async getById(id) {
      return db.prepare("SELECT id, title, author, isbn, rating, date_read, notes FROM books WHERE id = ?").get(id) || null;
    },
    async create(b) {
      const info = db
        .prepare("INSERT INTO books (title, author, isbn, rating, date_read, notes) VALUES (?, ?, ?, ?, ?, ?)")
        .run(b.title, b.author, b.isbn, b.rating, b.date_read, b.notes);
      return Number(info.lastInsertRowid);
    },
    async update(id, b) {
      db.prepare("UPDATE books SET title=?, author=?, isbn=?, rating=?, date_read=?, notes=? WHERE id=?").run(
        b.title, b.author, b.isbn, b.rating, b.date_read, b.notes, id
      );
    },
    async remove(id) {
      db.prepare("DELETE FROM books WHERE id = ?").run(id);
    },
    async close() {
      db.close();
    },
  };
}
