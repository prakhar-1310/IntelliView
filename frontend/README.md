# IntelliView frontend (Next.js)

```bash
npm install
npm run dev     # http://localhost:5173, needs the backend running on port 3000
npm run lint
npm run build   # used in production; the backend then serves the result
```

Copy `.env.example` to `.env` and fill in the values.

## Where things are

- `src/app/` – the URLs. Each folder with a `page.jsx` is one page.
- `src/app/(protected)/` – pages that need login. The check is in its `layout.jsx`.
- `src/views/` – the content of each page.
- `src/components/`, `src/hooks/`, `src/api/`, `src/lib/` – shared code.
- `src/app/globals.css` – colours and shared styles.

In production there is no separate frontend server: `backend/src/server.js` runs Next.js and
answers `/api` itself.
