# AI Writing Workspace

A full-stack take-home implementation of an AI-assisted writing workspace. It combines a document editor, selected-text AI transformations, and a conversational assistant whose responses can be inserted into the document.

## Features

- Responsive editor + chat workspace.
- Text selection actions: Summarize, Expand, Shorten, and Fix Grammar.
- Replace selected editor text with AI-generated transformations.
- Conversational assistant with session history.
- Insert assistant responses into the editor.
- Loading and error states for every AI request.
- Local document auto-save and chat persistence across refreshes.
- Session usage stats for AI requests and generated words.
- Mock AI fallback when `OPENAI_API_KEY` is not configured, so the app remains testable locally.

## Tech Stack

- Next.js App Router
- React + TypeScript
- OpenAI Node SDK
- CSS modules via global stylesheet for a lightweight UI

## Installation

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the project root:

```bash
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
```

`OPENAI_MODEL` is optional and defaults to `gpt-4o-mini`. If no API key is provided, the backend returns deterministic mock responses for local UX testing.

## Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build

```bash
npm run build
```

## API Routes

- `POST /api/chat` — accepts `{ messages: [{ role, content }] }` and returns `{ content }`.
- `POST /api/editor/summarize` — accepts `{ text }` and returns `{ result }`.
- `POST /api/editor/expand` — accepts `{ text }` and returns `{ result }`.
- `POST /api/editor/shorten` — accepts `{ text }` and returns `{ result }`.
- `POST /api/editor/fix-grammar` — accepts `{ text }` and returns `{ result }`.

## Architecture Notes

The app is intentionally small and organized around the product workflow:

- `app/page.tsx` owns the interactive workspace state: editor content, selection ranges, chat messages, local persistence, usage stats, and insert/replace actions.
- `app/api/chat/route.ts` provides the assistant endpoint and validates chat input.
- `app/api/editor/[action]/route.ts` centralizes all editor transformation endpoints behind one dynamic route while preserving the requested URL shape.
- `app/lib/ai.ts` isolates LLM concerns, prompts, model configuration, OpenAI calls, and mock fallback behavior.
- `app/globals.css` contains responsive layout and component styling.

## Design Decisions and Trade-offs

- A textarea is used instead of a heavier rich text framework to keep the implementation focused on the requested AI workflow. It still supports text creation, editing, selecting, replacing, and appending AI output.
- Local storage is used for document and chat persistence to avoid requiring database setup for a take-home project.
- API routes validate inputs and return consistent JSON errors, keeping frontend error handling simple.
- Mock responses make the UI and backend paths reviewable without credentials, but production usage should configure a real OpenAI API key.

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Add `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in Vercel project settings.
4. Deploy using the default Next.js settings.

Deployed link: _Add your Vercel URL here after deployment._
