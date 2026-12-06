# Vistula Task Manager Extended

**Student ID:** 79726
**Deployed application:** https://79726-rida.github.io/vistula-task-manager-extended/
**Repository:** https://github.com/79726-rida/vistula-task-manager-extended

An extended version of the basic Vistula Task Manager assignment, adding
task categories, filtering, and a statistics page. The backend is a
Supabase project accessed directly from the browser via the Supabase REST
API (PostgREST) — there is no separate application server.

## Database structure

Two tables, in the `public` schema:

```sql
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean not null default false,
  category_id bigint references public.categories(id) on delete set null
);
```

The full schema, including Row Level Security policies and seed data, is in
[`database.sql`](database.sql).

### Tasks / categories relationship

Each task optionally belongs to one category via the `tasks.category_id`
foreign key. A task may also have no category (`category_id = null`). A
category can have any number of tasks. Deleting a category sets
`category_id` to `null` on any tasks that referenced it (`on delete set
null`) rather than deleting those tasks.

## Features

- Create, edit, complete/uncomplete, and delete tasks.
- Assign a category to a task when creating or editing it.
- Create new categories.
- Filter the task list by category, by completion status, or both at once.
- A [statistics page](statistics.html) showing total/completed/incomplete
  task counts, percentage completed, and a per-category task count — all
  computed live from the Supabase REST API, with a "Refresh Statistics"
  button.

## Example REST API requests

All requests go directly to Supabase's PostgREST endpoint using the
publishable (anon) key from `config.json`. Replace `<SUPABASE_URL>` and
`<PUBLISHABLE_KEY>` with the values from that file.

List all tasks with their category name joined in:

```bash
curl "<SUPABASE_URL>/rest/v1/tasks?select=*,categories(name)" \
  -H "apikey: <PUBLISHABLE_KEY>" \
  -H "Authorization: Bearer <PUBLISHABLE_KEY>"
```

Filter tasks by category and completion status:

```bash
curl "<SUPABASE_URL>/rest/v1/tasks?category_id=eq.1&completed=eq.false" \
  -H "apikey: <PUBLISHABLE_KEY>" \
  -H "Authorization: Bearer <PUBLISHABLE_KEY>"
```

Create a task:

```bash
curl "<SUPABASE_URL>/rest/v1/tasks" \
  -X POST \
  -H "apikey: <PUBLISHABLE_KEY>" \
  -H "Authorization: Bearer <PUBLISHABLE_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Finish report","category_id":1}'
```

Create a category:

```bash
curl "<SUPABASE_URL>/rest/v1/categories" \
  -X POST \
  -H "apikey: <PUBLISHABLE_KEY>" \
  -H "Authorization: Bearer <PUBLISHABLE_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"name":"University"}'
```

Get a count of completed tasks (uses `Prefer: count=exact` and reads the
`Content-Range` response header, as done in `statistics.js`):

```bash
curl -i "<SUPABASE_URL>/rest/v1/tasks?select=id&completed=eq.true" \
  -H "apikey: <PUBLISHABLE_KEY>" \
  -H "Authorization: Bearer <PUBLISHABLE_KEY>" \
  -H "Prefer: count=exact" \
  -H "Range: 0-0"
```

## Running locally

This is a static site with no build step. Serve the folder with any static
file server, e.g.:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Team collaboration (pull requests)

This assignment's statistics-page requirement calls for a partner to
implement `statistics.html` in a pull request on this repository (reviewed
and merged by me), and for me to open an equivalent pull request on the
partner's own repository — with both merged PRs linked here as evidence of
the collaboration.

I built `statistics.html` myself so the feature exists and works, but I do
not currently have a confirmed partner for this exercise. The two required
pull-request links below are a genuine open item, not something that can be
fabricated:

- Partner's PR into this repo: _pending_
- My PR into partner's repo: _pending_

## Tech stack

- Vanilla HTML/CSS/JavaScript (no framework, no build step)
- [Supabase](https://supabase.com) (PostgREST REST API) for data storage
- Hosted on GitHub Pages
