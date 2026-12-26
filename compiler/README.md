# Origin Compiler

Runs code in up to 15 languages, for example for IntelliView. It has two parts:

- **An API** that other programs, such as IntelliView's backend, call with a key
- **An admin page** (`/`) to choose the languages, manage keys, see the usage and test code

## How it works

1. **Install, once.** You choose the languages on the admin page. It starts a
   [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox), a small Linux computer, installs them one after the
   other, runs a test program in each, and saves a copy (a "snapshot").
2. **Run, every time.** Each run starts a new sandbox from that copy, without internet access and without any of our
   secrets. It is deleted afterwards, so programs never see each other.

A run usually takes 1 to 3 seconds. Limits: 20 seconds to compile, 10 seconds to run, about 1.5 GB of memory
(Java: 1 GB) and 64 KB of output.

## Languages

| Name | `language` | Name | `language` | Name | `language` |
|---|---|---|---|---|---|
| Python | `python` | TypeScript | `typescript` | Ruby | `ruby` |
| Java | `java` | C# | `csharp` | SQL (SQLite) | `sql` |
| C++ | `cpp` | Go | `go` | R | `r` |
| C | `c` | Rust | `rust` | Perl | `perl` |
| JavaScript | `javascript` | PHP | `php` | Lua | `lua` |

Tick the ones you need on the admin page and save. Every change installs all ticked languages again in a new sandbox,
in their newest versions. Programs keep running on the old copy until the new one is ready, and if a language that is
in use cannot be installed, nothing changes. More languages mean a bigger copy, which can take longer to start.

To offer another language, add it to `src/lib/catalog.js` and deploy.

## API

```bash
curl https://<your-service>/api/run \
  -H "Authorization: Bearer <key>" \
  -H "Content-Type: application/json" \
  -d '{ "language": "python", "code": "print(1)" }'
```

`GET /api/languages`, with the same key, lists the installed languages: `[{ "id": "python", "name": "Python", "version": "3.14.3" }]`.

| Status | Answer | Meaning |
|---|---|---|
| 200 | `{ "success": true, "output": "1\n", "error": "" }` | The program ran |
| 200 | `{ "success": false, "output": "", "error": "..." }` | The code has an error or was stopped |
| 400, 413 | `{ "error": "..." }` | The language is not installed, no code, or longer than 50 KB |
| 401 | `{ "error": "..." }` | The key is missing, wrong or deleted |
| 503 | `{ "error": "..." }` | The code could not be run, for example because the monthly limit is used up |

## Settings

| Name | What it is |
|---|---|
| `ADMIN_PASSWORD` | Password for the admin page, at least 12 characters. Changing it logs everyone out |
| `MONGODB_URI` | Database for keys and run counts. It uses the database `compiler` |

## Free plan

Vercel's Hobby plan includes 5,000 runs and 5 hours of processor time a month, for non-commercial use. Beyond that, runs
are paused until 30 days have passed. Nothing is charged.

## Run it on your computer

Needs Node.js 22.19 or newer.

```bash
npm install
cp .env.example .env     # then fill in the values
npx vercel link          # choose your project
npx vercel env pull      # lets your computer start sandboxes, for 12 hours
npm run dev              # http://localhost:4000
```

Runs on your computer count towards the monthly limit too.

## Where things are

- `src/lib/catalog.js`: all languages, and how each one is installed and run
- `src/lib/build.js`, `installed.js`: installing languages, and what is installed
- `src/lib/runner.js`, `execute.js`: how a run works, and all limits
- `src/lib/keys.js`, `session.js`, `loginLimit.js`: keys and the admin login
- `src/app/api/`: the endpoints
