import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createBookStore } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseBookInput(body) {
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 180) : "";
  const author = typeof body?.author === "string" ? body.author.trim().slice(0, 120) : "";
  const isbn = typeof body?.isbn === "string" ? body.isbn.replace(/[^0-9Xx-]/g, "").slice(0, 20) : "";
  const rating = Number(body?.rating);
  const date_read = typeof body?.date_read === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date_read)
    ? body.date_read
    : new Date().toISOString().slice(0, 10);
  const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 4000) : "";

  if (!title || !author || !isbn || !notes || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null;
  }
  return { title, author, isbn, rating, date_read, notes };
}

export function coverUrlForIsbn(isbn) {
  const clean = isbn.replace(/[^0-9Xx]/g, "");
  return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(clean)}-M.jpg`;
}

export async function createApp({ store } = {}) {
  const db = store || (await createBookStore());
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
  app.use(express.static(path.join(__dirname, "public")));
  app.use(express.urlencoded({ extended: true, limit: "64kb" }));

  app.get("/", async (req, res) => {
    const sort = ["rating", "recency", "title"].includes(req.query.sort) ? req.query.sort : "rating";
    const books = (await db.list(sort)).map((b) => ({ ...b, coverUrl: coverUrlForIsbn(b.isbn) }));
    res.render("index", { books, sort });
  });

  app.get("/books/new", (_req, res) => {
    res.render("form", { book: null, error: null });
  });

  app.post("/books", async (req, res) => {
    const parsed = parseBookInput(req.body);
    if (!parsed) {
      return res.status(400).render("form", { book: req.body, error: "Fill all required fields (rating must be 1–5)." });
    }
    await db.create(parsed);
    return res.redirect("/");
  });

  app.get("/books/:id/edit", async (req, res) => {
    const book = await db.getById(Number(req.params.id));
    if (!book) return res.status(404).send("Book not found");
    return res.render("form", { book, error: null });
  });

  app.post("/books/:id/edit", async (req, res) => {
    const id = Number(req.params.id);
    const existing = await db.getById(id);
    if (!existing) return res.status(404).send("Book not found");
    const parsed = parseBookInput(req.body);
    if (!parsed) {
      return res.status(400).render("form", { book: { ...existing, ...req.body }, error: "Invalid input fields." });
    }
    await db.update(id, parsed);
    return res.redirect("/");
  });

  app.post("/books/:id/delete", async (req, res) => {
    await db.remove(Number(req.params.id));
    res.redirect("/");
  });

  app.locals.store = db;
  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 3013);
  const host = process.env.HOST || "127.0.0.1";
  const app = await createApp();
  app.listen(port, host, () => {
    console.log(`Capstone 5 Book Notes Library at http://${host}:${port}`);
  });
}
