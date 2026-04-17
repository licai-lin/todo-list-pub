# Todo List With Next.js

A Supabase-powered todo workspace built with Next.js, TypeScript, and Tailwind CSS.

## Features

### Authentication and session handling
- Email/password sign up and sign in with Supabase Auth.
- Sign up flow shows a confirmation message for email verification.
- Live auth session tracking with `onAuthStateChange`.
- Conditional dashboard rendering:
  - Signed out: auth form.
  - Signed in: full task workspace.
- One-click logout button in the app header.

### Task management
- Create tasks with:
  - Title
  - Description
  - Optional image attachment
- New tasks appear at the top (sorted by newest `created_at` first).
- Edit task descriptions inline.
- Delete tasks.
- Timestamps shown for both `created_at` and `updated_at`.
- Per-task local edit drafts so each card can be edited independently.

### Realtime collaboration behavior
- Subscribes to Supabase realtime `postgres_changes` on the `tasks` table.
- Handles `INSERT`, `UPDATE`, and `DELETE` events to keep the UI in sync.
- Prevents duplicate task entries when realtime and local writes arrive together.

### Image upload and viewing
- Uploads task images to Supabase Storage under a per-user path:
  - `<user-id>/<timestamp>-<sanitized-file-name>`
- File names are normalized and sanitized before upload.
- Creates 1-hour signed URLs for private image access.
- Supports parsing both public and signed URL formats into storage paths.
- Task cards show image thumbnails when available.
- Full-screen image viewer overlay includes:
  - Close on backdrop click
  - Close on `Esc`
  - Zoom in / zoom out
  - Reset to 100%
  - Fit-to-screen
  - Display of natural image dimensions
  - Body scroll lock while overlay is open

### UX and UI
- Responsive layout optimized for mobile and desktop.
- Styled with Tailwind CSS and custom global styles.
- Consistent input/button styling across auth and task flows.
- Custom scrollbar styles for the image viewer overlay.

### Runtime safeguards
- Detects missing Supabase env vars and shows an in-app setup warning.
- Graceful no-op behavior when Supabase client is unavailable.

## Tech stack
- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- Supabase JS (`@supabase/supabase-js`)

## Required environment variables

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET=tasks-images
```

## Expected Supabase resources

This app expects:
- A `tasks` table in `public` with columns:
  - `id` (numeric primary key)
  - `title` (text)
  - `description` (text)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
  - `image_url` (text, nullable)
  - `user_id` (UUID/text tied to auth user)
- A storage bucket named `tasks-images`.
- Realtime enabled for the `tasks` table.
- Appropriate RLS/storage policies so authenticated users can create/read/update/delete their own tasks and upload/read their images.

## Getting started

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.
