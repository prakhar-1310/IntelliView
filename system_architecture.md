# IntelliView: System Architecture

IntelliView is a web app for live coding interviews, coding practice and AI mock interviews.
This document explains how it is built. To run it, see [README.md](README.md) and
[frontend/README.md](frontend/README.md).

## 1. Overview

```mermaid
flowchart LR
    BROWSER["Browser<br/>Next.js + React"]

    subgraph SERVER["One Node.js server (Render)"]
        EXPRESS["Express API<br/>/api/*"]
        NEXT["Next.js pages<br/>everything else"]
    end

    DB[("MongoDB Atlas")]
    CLERK["Clerk<br/>login"]
    STREAM["Stream<br/>video and chat"]
    INNGEST["Inngest<br/>background events"]
    COMPILER["Origin Compiler<br/>(Vercel)"]
    RESEND["Resend<br/>emails"]
    KAFKA["Kafka<br/>activity events"]
    OTHER["Groq, Gemini, YouTube,<br/>LeetCode, Codeforces"]

    BROWSER --> NEXT
    BROWSER --> EXPRESS
    BROWSER <--> STREAM
    BROWSER --> CLERK
    EXPRESS --> DB
    EXPRESS --> CLERK
    EXPRESS --> STREAM
    EXPRESS --> COMPILER
    EXPRESS --> RESEND
    EXPRESS <--> KAFKA
    EXPRESS --> OTHER
    CLERK --> INNGEST --> EXPRESS
```

- **Production:** one server does everything. Express answers `/api/*` and passes every other request to Next.js.
- **Development:** two servers. The backend runs on port 3000 and the frontend on port 5173.
- **Live video, chat and code syncing** go directly between the browser and Stream, not through our server.
- **The Contests and Resources pages** fetch their lists from Codeforces and dev.to directly in the browser.

## 2. Folder structure

```
backend/src/
├── server.js         Starts everything: middleware, routes, Next.js
├── routes/           URLs, and who may call them
├── controllers/      What each request does
├── models/           MongoDB collections
├── middleware/       Login, admin check, rate limit, error handling
└── lib/              External services and shared logic

frontend/src/
├── app/              One folder per URL; (protected)/ needs login
├── views/            The content of each page
├── components/       Shared parts of the interface
├── hooks/            Data loading and shared behaviour
├── api/              Calls to our backend
└── lib/              Helpers without any interface
```

## 3. What happens to a request

```mermaid
flowchart LR
    REQ["Request"] --> CORS["CORS"] --> BODY["Read JSON"] --> CLERK["Clerk<br/>who is it?"]
    CLERK --> PROTECT["protectRoute<br/>signed in?"] --> ADMIN["requireAdmin<br/>some routes"]
    ADMIN --> LIMIT["rateLimit<br/>some routes"] --> CTRL["Controller"]
    CTRL -- "error" --> ERR["errorHandler"]
```

| Middleware | What it does |
|---|---|
| [protectRoute](backend/src/middleware/protectRoute.js) | Answers 401 without a login. Otherwise loads the user as `req.user`, and creates them on their first visit |
| [requireAdmin](backend/src/middleware/adminMiddleware.js) | Answers 403 unless the user's email is in `ADMIN_EMAILS` |
| [rateLimit](backend/src/middleware/rateLimit.js) | Limits each user. Counts are kept in memory, so they reset when the server restarts |
| [errorHandler](backend/src/middleware/errorHandler.js) | Handles every error a route did not handle: 400 for invalid data, otherwise 500 without details |

CORS allows only the addresses in `CLIENT_URL`, plus `localhost` in development.

## 4. API

Every endpoint needs a login, except `/api/inngest`, which checks Inngest's signature instead.

### Sessions (live interviews)
| Method | Endpoint | Who | What |
|---|---|---|---|
| POST | `/api/sessions` | Anyone | Create a room for a problem (`problemId`). One active room per host |
| GET | `/api/sessions/active` | Anyone | Number of active rooms |
| GET | `/api/sessions/my-active` | Anyone | Active rooms I host or joined |
| GET | `/api/sessions/my-recent` | Anyone | My last 20 finished rooms |
| POST | `/api/sessions/join/code/:code` | Anyone | Join with the 8-character code |
| GET | `/api/sessions/:id` | Anyone | Room details, including its problem |
| POST | `/api/sessions/:id/join` | Anyone | Join by link |
| POST | `/api/sessions/:id/invite` | Host | Email the join link to a candidate (`email`). 10 per day per user |
| POST | `/api/sessions/:id/leave` | Participant | Leave the room |
| POST | `/api/sessions/:id/end` | Host | End the room |
| GET | `/api/sessions/admin/active` | Admin | All active rooms |
| POST | `/api/sessions/admin/:id/cancel` | Admin | End any room |
| POST | `/api/sessions/admin/:id/observe` | Admin | Watch without taking the candidate's seat |

### Problems
| Method | Endpoint | Who | What |
|---|---|---|---|
| GET | `/api/problems` | Anyone | Public problems, and my own private ones |
| GET | `/api/problems/:id` | Anyone | One problem |
| POST | `/api/problems` | Anyone | Create. Public for admins, private for everyone else |
| PUT | `/api/problems/:id` | Admin | Edit |
| DELETE | `/api/problems/:id` | Admin | Delete |

### AI (40 requests per hour per user, shared by all of these)
| Method | Endpoint | What |
|---|---|---|
| POST | `/api/grok/hint` | Three hints for a problem |
| POST | `/api/grok/debug` | Explains mistakes in the code |
| POST | `/api/grok/problem/generate` | Writes a new problem |
| POST | `/api/grok/interview/questions` | Questions for a mock interview |
| POST | `/api/grok/interview/evaluate` | Scores the answers, and the camera pictures if there are any |

### Everything else
| Method | Endpoint | What |
|---|---|---|
| POST | `/api/execute` | Run code. With a `problemId`, the answer says whether the output is right (`isAccepted`). 10 runs per minute and 100 per day, per user |
| GET | `/api/activity` | My streaks, calendar and counters. `?timezone=` decides when a day begins |
| POST | `/api/interview/save` | Save a mock interview report |
| GET | `/api/interview/history` | My last 20 reports |
| GET | `/api/interview/:id` | One of my reports |
| GET | `/api/codefolio/platform` | Statistics for `?platform=leetcode` or `codeforces`, `&username=` |
| GET, POST | `/api/codefolio/usernames` | Read or save my platform usernames |
| GET | `/api/youtube/search` | Best video for `?q=`. 15 searches per hour per user |
| GET | `/api/chat/token` | My Stream login token, valid for one hour |
| GET | `/api/users/me` | Whether I am an admin |
| GET, POST, PUT | `/api/inngest` | Called by Inngest. All other methods are refused on purpose, see [server.js](backend/src/server.js) |

## 5. How the main features work

### Accounts
Clerk handles sign-up and login. When someone signs up, Clerk sends an event through Inngest and we save
the user in MongoDB and Stream ([inngest.js](backend/src/lib/inngest.js)). If that event is late or lost,
`protectRoute` creates the user on their first request ([users.js](backend/src/lib/users.js)).

When someone who is not signed in opens a link, for example from an invitation, the browser tab remembers the page
and opens it after they sign in ([returnPage.js](frontend/src/lib/returnPage.js)).

### Live interviews

```mermaid
sequenceDiagram
    participant H as Host
    participant API as Our API
    participant S as Stream
    participant C as Candidate

    H->>API: Create session
    API->>S: Create video call and chat
    API-->>H: 8-character code
    H-->>C: Shares the code, or sends an invitation by email
    C->>API: Join with the code
    API->>S: Add candidate to the chat
    H->>S: Code changes, sent as hidden chat messages
    S-->>C: Code changes
    H->>API: End session
    API->>S: Delete call and chat
```

- **Two people at most.** The seat is taken in a single database update, so two people cannot both get it.
- **Code syncing** ([codeSync.js](frontend/src/lib/codeSync.js)) uses hidden chat messages. Stream allows about
  5 KB per message, so longer code is sent in parts. Someone who joins late reads the latest code from the chat history.
- **If both people type at the same moment, the last change wins.**
- **The page checks every 5 seconds** whether the session has ended.
- **Forgotten rooms** are closed after 24 hours ([sessionCleanup.js](backend/src/lib/sessionCleanup.js)).

### Running code
Code is never run on this server. [compiler.js](backend/src/lib/compiler.js) sends it with a key to
[Origin Compiler](https://github.com/prakhar-1310/OriginComplier), our own service on Vercel. For each run, that service starts a new, empty sandbox with
Python 3.14, Java 21 and C++20, without internet access, and deletes it afterwards. A run usually takes 1 to 3 seconds
and stops after 10. The backend then compares the output with the problem's expected output ([acceptance.js](backend/src/lib/acceptance.js)), ignoring differences in
spacing.

### Activity and streaks

```mermaid
flowchart LR
    RUN["Code run, live interview,<br/>mock interview"] --> REC["recordActivity"]
    REC -->|event, key = user ID| TOPIC[["Kafka topic<br/>3 partitions"]]
    TOPIC --> CON["activityConsumer"] --> SAVE["saveActivity"] --> DB[("MongoDB")]
    REC -.->|no Kafka| SAVE
```

- **The producer** ([kafka.js](backend/src/lib/kafka.js)) and **the consumer** ([activityConsumer.js](backend/src/lib/activityConsumer.js))
  both run inside this backend. The consumer has its own file, so it could also run as a separate program.
- **Kafka is optional.** If it is not set up or does not confirm an event within 5 seconds, the event is saved directly
  ([activity.js](backend/src/lib/activity.js)). The user never waits for either.
- **Counted once.** Kafka can deliver an event twice. The event's ID is the ID in the database, so the second time changes nothing.
- **In order.** The user's ID is the key, so all events of one user go to the same partition.
- **Trouble.** If the database is away, Kafka delivers the event again. Events that can never be saved are skipped and logged.
- The live site uses the topic `activity`, our own computers `activity-dev`. `npm run kafka:watch` shows events as they arrive,
  and `npm run activity:import` adds interviews from before this existed.

At this size, saving directly would be enough. Kafka is here to learn it, and so that more readers can be added later.

### Mock interviews
Groq writes the questions. The browser records the camera, takes up to 5 small pictures and turns speech
into text. At the end, Groq scores the answers while Gemini looks at the pictures. Without a Gemini key, or if
Gemini fails, the report is simply made without camera feedback. The video never leaves the user's browser.

### Emails
[email.js](backend/src/lib/email.js) sends them through Resend, [emailTemplates.js](backend/src/lib/emailTemplates.js)
holds their content. Without a Resend key nothing is sent, and everything else works as usual.

| Email | When | If it cannot be sent |
|---|---|---|
| Invitation | The host enters an address on the session page | The host is asked to share the code instead |
| Mock interview report | A report is saved, at most 5 a day per user | Only logged |
| Welcome | After sign-up, through Inngest | Inngest tries again |

Titles of private problems are left out of invitations. Their authors choose them freely, so they could be used to
send any message to strangers.

### CodeFolio
Statistics come from LeetCode and Codeforces ([codingPlatforms.js](backend/src/lib/codingPlatforms.js)).
The browser keeps them for 30 minutes. CodeChef usernames can be saved, but have no statistics yet.

## 6. Data

```mermaid
erDiagram
    USER ||--o{ PROBLEM : creates
    USER ||--o{ SESSION : "hosts or joins"
    USER ||--o{ MOCK_INTERVIEW : takes
    USER ||--o{ ACTIVITY : does
    PROBLEM ||--o{ SESSION : "is used in"
```

| Collection | Main fields |
|---|---|
| [User](backend/src/models/User.js) | `name`, `email`, `clerkId`, `profileImage`, `codefolioUsernames` |
| [Problem](backend/src/models/Problem.js) | `id` (readable name), `title`, `difficulty`, `category`, `description`, `examples`, `constraints`, `starterCode`, `expectedOutput`, `isPublic`, `createdBy` |
| [Session](backend/src/models/Session.js) | `problemId`, `problem` (title), `difficulty`, `host`, `participant`, `status`, `callId` (Stream), `sessionCode` |
| [MockInterview](backend/src/models/MockInterview.js) | `user`, `topic`, `questions`, `answers`, `overallScore`, `grade`, `questionAnalysis`, `visualAnalysis` |
| [Activity](backend/src/models/Activity.js) | `_id` (the event ID), `user`, `type`, `at`, and for code runs `problem`, `language`, `isAccepted` |

## 7. External services

| Service | Used for | Settings |
|---|---|---|
| MongoDB Atlas | Database | `DB_URL` |
| Clerk | Login | `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` |
| Stream | Video and chat | `STREAM_API_KEY`, `STREAM_API_SECRET` |
| Inngest | Passing on Clerk's events | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` |
| Groq | AI text | `GROK_API_KEY` (named "Grok" for historical reasons) |
| Google Gemini | Camera feedback, optional | `GEMINI_API_KEY` |
| YouTube | Help videos | `YOUTUBE_API_KEY` |
| Resend | Emails, optional | `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` |
| Any Kafka provider | Activity events, optional | `KAFKA_BROKERS`, `KAFKA_USERNAME`, `KAFKA_PASSWORD`, `KAFKA_SASL_MECHANISM` |
| Origin Compiler, our own service | Running code | `COMPILER_URL`, `COMPILER_API_KEY` |
| LeetCode, Codeforces, dev.to | Statistics, contests, articles | No key needed |

All settings are listed in [backend/.env.example](backend/.env.example) and
[frontend/.env.example](frontend/.env.example). Frontend settings are visible to everyone, so never put secrets there.

## 8. Known limits

- **Resend's free plan allows 100 emails a day and 3,000 a month** for all users together.
- **Vercel's free plan allows 5,000 runs a month** for all users together. After that, code cannot be run until 30 days have passed.
- **Rate limits count per server.** With more than one server, each would count separately.
- **Problems are checked by comparing output**, not by running separate test cases.
- **Joining by link needs no code.** Anyone signed in who has a room's link can take a free seat.
