# CareerLens — AI-Powered Career Guidance Platform (MERN Stack)

CareerLens is a full-stack **MERN** web application that analyzes student resumes (PDF, TXT, Markdown, or pasted text), extracts verified skills, recommends matched early-career roles, computes prioritized skill gaps, generates personalized 12-week learning roadmaps, optimizes resume bullet points, and provides a context-aware AI Career Advisor.

## Architecture (MERN Stack)

| Layer | Technology | Responsibility |
| --- | --- | --- |
| **M — MongoDB** | MongoDB Atlas + Mongoose | Persists saved resume analyses, target role selections, roadmap task progress, and advisor chat threads |
| **E — Express.js** | Express 4 (`server.ts`) | Serves REST endpoints (`/api/analyze`, `/api/roadmap`, `/api/optimize-bullet`, `/api/chat`, `/api/analyses`, `/api/health`) and hosts the built React app in production |
| **R — React** | React 19 + TypeScript + Vite + Tailwind CSS v4 | Interactive workspace dashboard, SVG skill visualizations, drag-and-drop PDF upload, and printable reports |
| **N — Node.js** | Node.js runtime | Executes the Express server, secure Gemini API calls (`@google/genai`), validation, and database sync |

> Note: If `MONGODB_URI` is not set yet, CareerLens runs smoothly using browser `localStorage` so it can always be demoed immediately.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your keys:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   MONGODB_URI=your_mongodb_atlas_connection_string
   ```
3. Start the full-stack development server (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## MongoDB Atlas Setup (Free Tier)

1. Sign in to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with a username and password.
3. Under **Network Access**, add `0.0.0.0/0` so cloud hosting platforms can connect.
4. Click **Connect → Drivers**, copy your `mongodb+srv://...` URI, replace `<password>` with your database user's password, and set it as `MONGODB_URI`.

## Deploying to Render (Single Service)

CareerLens bundles both the React frontend and Express backend inside one Node.js service—you only deploy **once**.

1. Push your repository to GitHub (`.gitignore` keeps `.env` and `node_modules/` private).
2. On [render.com](https://render.com), select **New → Web Service** and connect your repository.
3. Configure:
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Start Command:** `npx tsx server.ts`
4. Add Environment Variables:
   - `GEMINI_API_KEY` — from [aistudio.google.com](https://aistudio.google.com) (**Get API key**)
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `NODE_ENV` — `production`
5. Click **Deploy Web Service**.

## Key Features

- **Resume Studio:** Upload PDF/TXT/MD resumes (up to 5 MB) or paste text directly; includes two sample student resumes and an ATS-friendly Bullet Point Optimizer.
- **Executive Overview:** Competency radar chart, top role match rankings, skill category distribution bar, open skill gaps, and next roadmap milestones.
- **Skills & Gap Matrix:** Searchable skill inventory with resume evidence quotes and a Matched / Partial / Missing comparison table against your target role.
- **Role Matches:** Ranked early-career recommendations with salary bands, growth outlook, skill overlap breakdown, and one-click **Target & Build Roadmap** switching.
- **12-Week Learning Roadmap:** Phase-by-phase action checklist with portfolio mini-projects, estimated hours, persistent completion tracking, **Regenerate for Role**, and Markdown/PDF export.
- **Career Advisor:** Context-aware coaching chat grounded in your resume, matched skills, and priority gaps.
