# MiniSocial

A small full-stack social media app: user profiles, posts, comments, likes, and a follow system.

## Stack
- **Backend:** Node.js + Express.js, REST API under `/api`
- **Database:** SQLite (via `better-sqlite3`), file created automatically at `db/social.db`
- **Frontend:** Plain HTML, CSS, JavaScript (no framework/build step) served from `public/`
- **Auth:** JWT tokens (stored in `localStorage`), passwords hashed with bcrypt

## Folder structure
```
social-app/
├── server.js              # Express app entry point
├── package.json
├── db/
│   └── database.js        # SQLite connection + schema (creates social.db)
├── middleware/
│   └── auth.js            # JWT verification middleware
├── routes/
│   ├── auth.js             # /api/auth/register, /api/auth/login
│   ├── users.js            # /api/users/... (profile, follow/unfollow)
│   ├── posts.js             # /api/posts/... (feed, create, delete, like)
│   └── comments.js          # /api/posts/:postId/comments
└── public/
    ├── index.html          # single HTML page
    ├── css/
    │   └── style.css       # all styling
    └── js/
        ├── api.js          # fetch() wrapper for the backend
        └── app.js           # UI logic, rendering, event handlers
```

## Setup
This project was written in a sandbox with no internet access, so the
dependencies are **not** installed yet. On your own machine, run:

```bash
cd social-app
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

The SQLite database file is created automatically on first run at
`db/social.db` — no separate database server needed.

## API overview

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create an account |
| POST | `/api/auth/login` | – | Log in, get a JWT |
| GET | `/api/users/:id` | optional | View a profile |
| PUT | `/api/users/me` | required | Update your bio/avatar |
| POST | `/api/users/:id/follow` | required | Follow a user |
| DELETE | `/api/users/:id/follow` | required | Unfollow a user |
| GET | `/api/users/:id/followers` | – | List followers |
| GET | `/api/users/:id/following` | – | List who they follow |
| GET | `/api/posts` | optional | Global feed |
| POST | `/api/posts` | required | Create a post |
| DELETE | `/api/posts/:id` | required | Delete your own post |
| POST | `/api/posts/:id/like` | required | Like a post |
| DELETE | `/api/posts/:id/like` | required | Unlike a post |
| GET | `/api/posts/:id/comments` | – | List comments |
| POST | `/api/posts/:id/comments` | required | Add a comment |

Protected routes expect `Authorization: Bearer <token>`, using the token
returned by register/login (the frontend handles this automatically).

## Notes / possible next steps
- Swap SQLite for Postgres/MySQL by replacing `db/database.js` — the
  route files only use plain SQL via `db.prepare(...)`, so the query
  logic mostly carries over.
- Add image uploads for avatars/posts (e.g. `multer` + static folder).
- Add pagination to `/api/posts` (currently capped at 100 latest posts).
