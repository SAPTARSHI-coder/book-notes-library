import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "./server.js";

test("Capstone 5 Book Notes supports sorting, Open Library covers, and CRUD", async () => {
  const app = await createApp();
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}`;

    const html1 = await (await fetch(`${base}/?sort=title`)).text();
    assert.match(html1, /Atomic Habits/);
    assert.match(html1, /covers\.openlibrary\.org\/b\/isbn\/9780735211292-M\.jpg/);

    const createRes = await fetch(`${base}/books`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        title: "Clean Code",
        author: "Robert C. Martin",
        isbn: "9780132350884",
        rating: "4",
        date_read: "2026-12-15",
        notes: "Small focused functions and clear naming reduce cognitive load.",
      }),
    });
    assert.equal(createRes.status, 302);
    assert.match(await (await fetch(`${base}/?sort=recency`)).text(), /Clean Code/);

    const bad = await fetch(`${base}/books`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ title: "X", author: "Y", isbn: "123", rating: "9", notes: "bad" }),
    });
    assert.equal(bad.status, 400);

    await fetch(`${base}/books/4/delete`, { method: "POST", redirect: "manual" });
    assert.doesNotMatch(await (await fetch(`${base}/`)).text(), /Clean Code/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await app.locals.store.close();
  }
});
