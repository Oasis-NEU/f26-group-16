# NUMeet

A public event board for the Northeastern campus. Students and clubs post events like study sessions, club meetings, open mics, and pickup games. Everyone else can join, comment, and message the organizer.

Oasis F26, Group 16.

## Features

- **Event board**: a grid of upcoming events showing a cover picture (or the category emoji), date, organizer, and spots left. Filter by category and date range. Events that have ended are marked "Ended" for a day, then archived: they leave the homepage but still open by link.
- **Event pages**: description, location, and time (including all-day and multi-day events). Join or leave the event, with an optional headcount limit. Threaded comments, a "Who's going" list, and a button to message the organizer.
- **Posting and editing**: create, edit, and delete events with a category, an optional picture (compressed to WebP in the browser), a headcount limit, and an all-day option.
- **Personal schedule**: a week calendar of the events you joined or host, with overlap warnings and a list view. An optional "Suggest events" switch fills your free time with events you could join.
- **Messages**: direct chats, plus a group chat for each event (the organizer and everyone who joined). Unread badges and live updates.
- **Notifications**: someone joined your event, an event you joined changed or was deleted, and a reminder in the hour before an event starts.
- **Accounts**: email and password sign-up, profile picture and name, password change, and account deletion.
- **Light and dark mode**, and a mobile layout that works down to 375px wide.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19 (function components and hooks), Vite 8, Tailwind CSS v4 |
| Backend | Supabase: Postgres with row-level security, Auth, Realtime |
| Images | [`@jsquash/webp`](https://github.com/jamsinclair/jSquash) to encode WebP in the browser (works in Safari) |
| Linting | oxlint |

The project has no router library, state library, or UI kit. URL routing is a small module in `src/utils/routes.js`.

There is no app server. Every rule lives in the database as CHECK constraints, triggers, and row-level security (RLS) policies. That covers validation, permissions, headcount limits, notifications, and unread counts.

## Getting started

### Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 8)
- A Supabase project, either on [supabase.com](https://supabase.com) or a local one (needs Docker, see [Local Supabase](#local-supabase))

### 1. Install

```bash
git clone https://github.com/Oasis-NEU/f26-group-16.git
cd f26-group-16
npm install
```

### 2. Set up Supabase

1. In the dashboard, go to **Authentication → Sign In / Providers → Email**. Turn the Email provider **on** and **Confirm email off**. Supabase's built-in mailer only sends to project members, and only a few emails an hour. Turn confirmation back on after setting up a custom SMTP sender. The app handles both settings.
2. **If you want the example data**, create these two users in **Authentication → Users** *before* running the SQL:
   - `user@example.com` with the password `password` (the shared test login)
   - `user2@example.com` with any password
3. Run the SQL files in `docs/` in order:

   | File | Contents |
   |---|---|
   | `1-main_schema.sql` | Tables, RLS policies, triggers, functions, event categories, and Realtime setup. **It drops the existing tables first, so it deletes all data.** |
   | `2-example_images_rows.sql` | Optional: pictures for the example data (about 1.4 MB) |
   | `3-example_data.sql` | Optional: example users, events, comments, joins, and chats |

   You can paste `1-main_schema.sql` into the SQL Editor. For all three, pipe them into `psql` with your database's Postgres connection string (found under **Connect** in the dashboard):

   ```bash
   cat docs/*.sql | docker run -i --rm --network=host alpine/psql '<postgres connection string>'
   ```

   The example data uses fixed dates in late 2026. To get events dated from today, use the seed script in step 4.

See [`docs/README.md`](docs/README.md) and [`docs/auth-setup.md`](docs/auth-setup.md) for more detail and troubleshooting.

### 3. Add environment variables

Create a `.env` file in the project root (it's gitignored):

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

Both values are in the Supabase dashboard under **Project Settings → API Keys**. Use the **publishable** key, never the secret key: Vite builds it into the page, so anyone can read it.

### 4. Seed example events (optional)

```bash
node --env-file=.env scripts/seed_events.mjs
```

This logs in as `user@example.com` and posts example events dated from today, some with pictures, comments, and joins. The script goes through the same RLS rules as the app. It skips events that already exist, so you can run it more than once. Set `SEED_EMAIL` and `SEED_PASSWORD` to post as a different user.

### 5. Run

```bash
npm run dev
```

Open http://localhost:5173 and log in with `user@example.com` / `password`.

### Local Supabase

You can also run Supabase locally instead of creating a cloud project. This needs [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
npx supabase init    # first time only
npx supabase start   # prints the API URL and publishable key for .env
```

- Studio (the dashboard): http://localhost:54323
- Postgres: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server at http://localhost:5173 |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the built `dist/` locally |
| `npm run lint` | Runs oxlint |

## Project structure

```
index.html              page shell; applies the saved theme before first paint
src/
  App.jsx               session check, menu bar, picks the page for the URL
  api.jsx               every database read and write, with validation
  index.css             Tailwind import and theme color tokens (light and dark)
  pages/                one file per page (landing, login, homepage, event detail,
                        edit event, schedule, profile, settings, not found)
  components/           shared pieces (event cards, calendar, popups, menu bar, logo, ...)
  utils/                routing, date formatting, capacity, archiving, schedule math,
                        polling, Realtime, toasts, theme
scripts/
  seed_events.mjs       example events for testing
  seed_images/          WebP pictures for the example events
public/
  _redirects            Netlify rule: answer every path with index.html
docs/
  1-main_schema.sql     full current database schema
  2-…, 3-…              optional example data
  migrations/           dated changes for databases that already exist
```

## Database

| Table | Holds |
|---|---|
| `users` | Name, profile picture, and an `is_active` flag. The uid is the Supabase Auth id, and the row is created by a sign-up trigger |
| `event_categories` | Sports, Academic, Arts & Entertainment, Clubs, Social, Career |
| `events` | Title, description, picture, start and end time, location, organizer, category, headcount limit, all-day flag |
| `joined_events` | Who joined which event |
| `event_comments` | Comments and replies on events |
| `chats_list` | One row per user per chat (direct or event group chat): label, unread count, last message time |
| `chat_msgs` | Chat messages. The only table published to Realtime |
| `notifications` | Joins, event changes, deleted events, and reminders. Only database code creates them |

- Times are UNIX timestamps in seconds.
- Pictures are stored as `data:image/webp;base64,…` strings, 10 MB at most.
- Only logged-in users can read events. Logged-out visitors see just the landing page.
- Deleting an account sets `is_active` to false and removes the login, so the email can be used again. The person then shows as "Deleted account".

### Migrations

A new database gets everything from `1-main_schema.sql`. For a database that already exists, run any new files in `docs/migrations/` in name order in the SQL Editor. Each file is safe to run twice.

If the app shows *"The database is missing a recent update"*, the database is missing a migration that the code needs. Run the newest files in `docs/migrations/`.

## Deployment

`npm run build` produces a static site in `dist/`. The host must:

- **Answer every path with `index.html`**, or opening or refreshing a link like `/event/<id>` gives a 404. Netlify and Cloudflare Pages read `public/_redirects`, which Vite copies into `dist/`. Other hosts need the same rule in their own config (for example, `rewrites` in `vercel.json`).
- **Serve the site from the domain root.** A subfolder would need changes to Vite's `base` and to the path builders in `src/utils/routes.js`.
- **Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time.** Vite builds them into the files, so setting them only at runtime has no effect.

## Contributing

Teammates work on their own branches and merge into `main` through pull requests.

[`AGENTS.md`](AGENTS.md) is the full spec for features, database rules, and design. Read the relevant section before changing a feature. The main conventions:

- **Database access goes through `src/api.jsx`.** It is the only file that imports the Supabase client. Raw database errors never reach the page: `toError()` turns them into readable messages. When you add a CHECK constraint, add its message to `CHECK_MESSAGES`.
- **Schema changes go in two places**: update `docs/1-main_schema.sql`, and add a dated file to `docs/migrations/` (for example, `2026-11-30_drop_category_pictures.sql`) that is safe to run twice. Never edit a migration after it has run on the shared project. Add a new one that fixes it instead.
- **Use the theme color tokens** (`bg-page`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `brand-*`, `danger`, `success`) so dark mode keeps working. Don't hard-code `slate-*`, `gray-*`, `bg-white`, or hex colors in components.
- **Confirm successful actions** with `showToast(message)` from `src/utils/toast.js`. Show failures next to the form with `ErrorMessage` instead.
- **No new dependencies** unless the task needs one.

Before you open a pull request:

1. `npm run build` passes.
2. You checked the page in light and dark mode, at desktop width and at 375px.
3. This finds no new hard-coded neutral colors:

   ```bash
   grep -rnE '(text|bg|border|ring|from|to)-(slate|gray)-[0-9]|bg-white' src
   ```

   `bg-white` and `text-white` are allowed only on top of the fixed red brand fills.

## Further reading

- [`AGENTS.md`](AGENTS.md): the complete spec for features, database, routes, and design
- [`docs/README.md`](docs/README.md): applying the SQL files and running Supabase locally
- [`docs/auth-setup.md`](docs/auth-setup.md): how auth works, deleting and restoring accounts, and troubleshooting

## Credits

The example event pictures come from Wikimedia Commons. See [`scripts/seed_images/CREDITS.md`](scripts/seed_images/CREDITS.md) for authors and licenses.
