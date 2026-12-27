# 🚀 IntelliView – Real-Time Coding Interview & Practice Platform

**IntelliView** helps you prepare for technical interviews in one place: live one-on-one coding interviews with video, coding practice in the browser, and AI mock interviews that give you a detailed report. A daily streak keeps you going.

👉 **Live demo:** https://intelliview.prakharshahi.me

---

## ✨ Features

### 🎥 Live interview rooms
- One-on-one rooms with **video, chat and a shared code editor**
- **Invite a candidate by email**, or share the **8-character room code**
- Run code together and see the same output
- Rejoin from the dashboard if you close the tab

### 🧩 Coding practice
- Editor based on **Monaco**, the editor inside VS Code
- Run **Python, Java and C++** in an online sandbox
- Your output is checked against the expected output
- **AI hints** in three steps, from vague to detailed
- **AI debugging** that explains what is wrong and why
- A YouTube video for each problem

### 🤖 AI mock interviews
- Pick a topic, or type your own, and choose the difficulty and 3, 5 or 10 questions
- Answer by **voice or text**
- Get a report with a score, a grade, strengths, and feedback on every answer
- Optional camera feedback on eye contact and presentation
- Past reports are saved. The recording stays in your browser and can be downloaded

### 📈 CodeFolio
- Your **LeetCode and Codeforces** statistics on one page
- A profile card you can download or share

### 🔥 Activity and streaks
- A **daily streak** and a calendar of your last 6 months
- Counters for solved problems and interviews

### ✉️ Emails
- Interview invitations with a join link
- Your mock interview report in your inbox
- A welcome email after signing up

### 📚 And more
- Upcoming Codeforces contests
- Popular developer articles from dev.to
- AI-generated problems for your own interview rooms
- Admin tools to manage problems, and to watch or end running sessions

---

## 📸 Screenshots

Most pictures show a sample account with example data.

### Home page
![Home page](docs/home.jpg)

### Sign in
![Sign in](docs/sign-in.jpg)

### Dashboard with streak and activity
![Dashboard with streak and activity](docs/dashboard.jpg)

### Live interview session
![Live interview session](docs/live-session.jpg)

### Coding practice
![Coding practice](docs/practice.jpg)

### AI hints
![AI hints](docs/hints.jpg)

### AI debugging
![AI debugging](docs/debugging.jpg)

### Video help
![Video help](docs/video-help.jpg)

### AI mock interview
![AI mock interview](docs/mock-interview.jpg)

### Mock interview report
![Mock interview report](docs/report.jpg)

### CodeFolio
![CodeFolio](docs/codefolio.jpg)

### Contests
![Contests](docs/contests.jpg)

### Resources
![Resources](docs/resources.jpg)

---

## 🛠️ Tech stack

| Part | Built with |
|---|---|
| Frontend | Next.js, React, Tailwind CSS, TanStack Query, Monaco Editor |
| Backend | Node.js, Express, MongoDB with Mongoose |
| Login | Clerk |
| Video and chat | Stream |
| AI | Groq, and Google Gemini for camera feedback |
| Running code | [Origin Compiler](https://github.com/prakhar-1310/OriginComplier), our own service on Vercel Sandbox |
| Activity events | Apache Kafka |
| Account events | Inngest, connected to Clerk |
| Emails | Resend |
| Hosting | Render |

### How it fits together

```mermaid
flowchart LR
    BROWSER["Browser<br/>(Next.js, React)"] --> SERVER["Express server<br/>(Render)"]
    BROWSER <-->|video, chat, code sync| STREAM["Stream"]
    SERVER --> DB[("MongoDB")]
    SERVER -->|code to run| COMPILER["Origin Compiler<br/>(Vercel Sandbox)"]
    SERVER <-->|activity events| KAFKA["Kafka"]
    SERVER --> AI["Groq, Gemini"]
    SERVER --> EMAIL["Resend"]
    CLERK["Clerk<br/>login"] --> INNGEST["Inngest"] --> SERVER
```

- **Code runs away from the server.** Every run gets a new sandbox without internet access and without any secrets.
- **Activities go through Kafka.** Running code never waits for the statistics. An event that arrives twice is counted once, and without Kafka it is saved directly.
- **Two people cannot take the same seat** in an interview room, because it is assigned in a single database update.
- **Optional services stay optional.** Without Kafka, Resend, Gemini, YouTube or Inngest, the rest works as usual.

See [system_architecture.md](system_architecture.md) for the details, including every API endpoint.

---

## 💻 Run it on your computer

You need **Node.js 20.19 or newer** and:

| Needed | For |
|---|---|
| MongoDB database | All data |
| [Clerk](https://clerk.com) | Login |
| [Stream](https://getstream.io) | Video and chat |
| [Groq](https://console.groq.com) | Hints, debugging and mock interviews |

| Optional | For | Without it |
|---|---|---|
| [Origin Compiler](https://github.com/prakhar-1310/OriginComplier) | Running code | "Run Code" shows an error |
| [Google Gemini](https://aistudio.google.com) | Camera feedback | Reports have no camera feedback |
| YouTube Data API | Help videos | No videos |
| [Resend](https://resend.com) | Emails | No emails are sent |
| Any Kafka provider | Activity events | Activities are saved directly |
| [Inngest](https://www.inngest.com) | New and deleted accounts from Clerk | Users are created on their first visit |

**1. Get the code and install the packages**

```bash
git clone https://github.com/prakhar-1310/IntelliView.git
cd IntelliView
npm install --prefix backend
npm install --prefix frontend
```

**2. Add your keys**

Copy `backend/.env.example` to `backend/.env`, and `frontend/.env.example` to `frontend/.env`. Then fill in the values, and **delete the lines of the optional services you do not use**. Put your own email in `ADMIN_EMAILS` to get the admin tools.

**3. Start both parts, each in its own terminal**

```bash
npm run dev --prefix backend     # API on http://localhost:3000
npm run dev --prefix frontend    # Website on http://localhost:5173
```

Open http://localhost:5173 and sign up. A new database has no problems yet, so add some as an admin on the **Problems** page.

**Useful commands**, all in the `backend` folder:

| Command | What it does |
|---|---|
| `npm run kafka:watch` | Shows activity events live as they arrive |
| `npm run activity:import` | Adds interviews from before activities were recorded. Safe to repeat |

---

## 🚀 Deploy

One server runs both the website and the API. On Render, or a similar host:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Start command | `npm start` |
| Environment | Everything from both `.env.example` files, with `NODE_ENV=production`, `NEXT_PUBLIC_API_URL=/api` and your website's address as `APP_URL` |

If you use Inngest, tell it your address once, and again whenever the address changes:

```bash
curl -X PUT https://<your-website>/api/inngest
```

---

## 🤝 Contributing

Found a bug or have an idea? Feel free to open an issue or a pull request.

## 📄 License

This project has a **custom license**. Please read the [LICENSE](./License) file before using the code.

## ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub.
