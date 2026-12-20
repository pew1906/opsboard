# OpsBoard

A team issue and task management app. Teams create projects, add tasks, assign them, move them across a Kanban board, discuss them in comments, and track progress on a dashboard.

**Problem it solves:** small development teams often track bugs and tasks across chats and spreadsheets. OpsBoard keeps tasks, owners, discussion and history in one place.

## Features

- **Authentication and roles**: register and log in with JWT. The first account becomes `admin`; everyone after is a `member`.
- **Projects**: any user can create one; only an admin can delete one (this also removes its tasks, comments and activity).
- **Tasks**: create, edit, delete, assign, set priority (low, medium, high), status and due date.
- **Kanban board**: To do, In progress, Done. Drag cards between columns, or open a card and change its status. Filter by assignee and priority.
- **Comments** on each task.
- **Activity history**: every create, assign, status, priority and comment event is recorded automatically.
- **Dashboard**: totals, completion rate, overdue count, and breakdowns by status, priority and assignee (MongoDB aggregation), filterable by project.
- **Validation and error handling** on both sides, with a central error handler on the API.

### Permission rules
| Action | Who can do it |
|---|---|
| Create project or task | Any logged-in user |
| Edit a task | Admin, the task's creator, or its assignee |
| Delete a task | Admin or the task's creator |
| Edit a project | Admin or its creator |
| Delete a project | Admin only |

## Technologies

MongoDB (Mongoose), Express.js, React 18 (Vite, React Router, Axios), Node.js, JWT, bcryptjs, express-validator, Jest, Supertest, mongodb-memory-server.

## Architecture

```
opsboard/
├── server/
│   ├── config/        database connection
│   ├── models/        User, Project, Task, Comment, Activity
│   ├── controllers/   business logic
│   ├── routes/        URL mapping and input validation rules
│   ├── middleware/    auth (JWT + roles), validate, error handler
│   ├── utils/         AppError, asyncHandler, logActivity
│   ├── tests/         API tests
│   ├── app.js         Express app (exported for tests)
│   └── server.js      starts DB + server
└── client/
    └── src/
        ├── pages/       AuthPage, Projects, Board, Dashboard
        ├── components/  Navbar, TaskCard, TaskForm, TaskDrawer
        ├── context/     AuthContext (login state)
        └── api.js       Axios instance with token handling
```

Request flow: React → Axios (adds JWT) → Express route → validation → controller → Mongoose → MongoDB. Any thrown error reaches the central error handler, which returns clean JSON.

### API summary
```
POST   /api/auth/register          POST /api/auth/login
GET    /api/auth/me                GET  /api/auth/users
GET/POST /api/projects             GET/PUT/DELETE /api/projects/:id
GET/POST /api/tasks (?project=&status=&priority=&assignee=)
GET/PUT/DELETE /api/tasks/:id      PATCH /api/tasks/:id/status
GET/POST /api/tasks/:id/comments   GET /api/tasks/:id/activity
GET    /api/dashboard/stats (?project=)
```

## Setup and installation

Requirements: Node.js 18+, and either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local MongoDB.

```bash
git clone <your-repo-url>
cd opsboard
npm run install:all
```

Create `server/.env` from the example and fill it in:

```bash
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
```
```
PORT=5000
MONGO_URI=<your MongoDB connection string>
JWT_SECRET=<a long random string>
```

## Running the app

Use two terminals:

```bash
npm run server     # API on http://localhost:5000
npm run client     # app on http://localhost:5173
```

Open http://localhost:5173, create an account (the first one is the admin), create a project, and add tasks.

## Running the tests

```bash
npm test
```
The tests start an in-memory MongoDB (downloaded on first run), so they never touch your real data. They cover registration and login, validation errors, duplicate emails, auth and role checks, task creation, status changes with activity logging, comments, dashboard numbers, and cascade deletes.

## Screenshots

_Add screenshots here (login, projects, board, task drawer, dashboard) and a link to your demo video._

## AI development experience (Code0)

_Fill this in with your own experience. For each task: what you asked Code0, how it helped, what you verified yourself, and the outcome. Use the notes in `code0-log.md`._

1. **Task:** …
   - How Code0 helped: …
   - What I verified independently: …
   - Outcome: …

## Known limitations

- Every logged-in user can see all projects (no per-project membership).
- Tokens are stored in `localStorage` (simple, but not the most secure option); there is no password reset or email verification.
- No pagination on task lists; fine for small teams.
- Drag and drop uses the browser's native API, so it does not work on touch screens (use the task drawer to change status there).
- No real-time updates; the board refreshes after your own actions.
