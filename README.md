# 🚀 IntelliView – Real-Time Coding Interview & Practice Platform

**IntelliView** helps you prepare for technical interviews in one place: live one-on-one coding interviews with video, coding practice in the browser, and AI mock interviews that give you a detailed report.

👉 **Live demo:** https://intelliview.prakharshahi.me

---

## ✨ Features

### 🎥 Live interview rooms
- One-on-one rooms with **video, chat and a shared code editor**
- Join with an **8-character room code**
- Run code together and see the same output
- Rejoin from the dashboard if you close the tab

### 🧩 Coding practice
- Editor based on **Monaco**, the editor inside VS Code
- Run **Python, Java and C++** in an online sandbox
- Your output is compared with the expected output
- **AI hints** that go from vague to detailed, without giving away the answer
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

### 🔥 Activity
- A daily streak, a calendar of your last 6 months, and the problems you have solved

### ✉️ Emails
- Invite a candidate to your interview room by email
- Get your mock interview report in your inbox

### 📚 And more
- Upcoming Codeforces contests
- Popular developer articles from dev.to
- AI-generated problems for your own interview rooms
- Admin tools to manage problems, and to watch or end running sessions

---

## 📸 Screenshots

### Home page
![Home page](https://github.com/user-attachments/assets/7ad71a68-a837-4121-8eb4-0a28180f1834)

### Sign up
![Sign-up page](https://github.com/user-attachments/assets/cbf34ca4-3e05-48d9-8b33-9677ea0dbe64)

### Dashboard
<img width="1328" height="785" alt="Dashboard" src="https://github.com/user-attachments/assets/56794249-831c-49d1-820c-72b7eb44b2a4" />

### Live interview session
<img width="2880" height="1800" alt="Live interview session" src="https://github.com/user-attachments/assets/7200fb8c-63f7-45c1-b2a4-63b60335693f" />

### Coding practice
<img width="1292" height="779" alt="Coding practice page" src="https://github.com/user-attachments/assets/65891bff-9c04-4548-8b70-269bbfd46d57" />

### Video help
![Practice page with a YouTube video](https://github.com/user-attachments/assets/6fcb828e-69fc-49af-a172-be290086874e)

### AI hints
![Practice page with AI hints](https://github.com/user-attachments/assets/585af2dd-57d1-44f6-9044-c352663da75c)

### AI debugging
![Practice page with AI debugging](https://github.com/user-attachments/assets/6afed974-90d2-42be-85fa-43a7c4bdf987)

### Contests
![Contests page](https://github.com/user-attachments/assets/a0b89bf3-e626-4343-9c08-2f1194871605)

### Resources
![Resources page](https://github.com/user-attachments/assets/7b8ed631-184c-4998-9c86-a878b0587eba)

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
| Background events | Inngest, and Kafka for the activity events |
| Emails | Resend |
| Hosting | Render |

See [system_architecture.md](system_architecture.md) for how it all fits together, including every API endpoint.

---

## 💻 Run it on your computer

You need **Node.js 20.11 or newer**, a MongoDB database, and free accounts at [Clerk](https://clerk.com), [Stream](https://getstream.io) and [Groq](https://console.groq.com). Gemini, YouTube, Inngest, Resend and Kafka keys are optional. To run code you also need [Origin Compiler](https://github.com/prakhar-1310/OriginComplier), which is free on Vercel.

**1. Get the code and install the packages**

```bash
git clone https://github.com/prakhar-1310/IntelliView.git
cd IntelliView
npm install --prefix backend
npm install --prefix frontend
```

**2. Add your keys**

Copy `backend/.env.example` to `backend/.env`, and `frontend/.env.example` to `frontend/.env`. Then fill in the values. Put your own email in `ADMIN_EMAILS` to get the admin tools.

**3. Start both parts, each in its own terminal**

```bash
npm run dev --prefix backend     # API on http://localhost:3000
npm run dev --prefix frontend    # Website on http://localhost:5173
```

Open http://localhost:5173 and sign up. A new database has no problems yet, so add some as an admin on the **Problems** page.

---

## 🚀 Deploy

One server runs both the website and the API. On Render, or a similar host:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Start command | `npm start` |
| Environment | Everything from both `.env.example` files, with `NODE_ENV=production`, `NEXT_PUBLIC_API_URL=/api` and your website's address as `APP_URL` |

---

## 🤝 Contributing

Found a bug or have an idea? Feel free to open an issue or a pull request.

## 📄 License

This project has a **custom license**. Please read the [LICENSE](./License) file before using the code.

## ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub.
