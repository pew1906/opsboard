# OpsBoard

OpsBoard is a team issue and task management app built with the MERN stack. Development teams use it to create projects, add and assign tasks, move them across a Kanban board, discuss them in comments, and track progress on a dashboard.

**Problem it solves:** small teams often track bugs and tasks across chats and spreadsheets, so ownership, discussion and history get lost. OpsBoard keeps tasks, owners, comments and a change history in one place.

**Repository:** https://github.com/pew1906/opsboard
**Demo video:** [ADD YOUR DEMO LINK HERE]

---

## Screenshots

| Login | Projects |
|---|---|
| ![Login](screenshots/login.png) | ![Projects](screenshots/projects.png) |

| Kanban board | Dashboard |
|---|---|
| ![Board](screenshots/board.png) | ![Dashboard](screenshots/dashboard.png) |

---

## Features

- **Authentication and roles:** register and log in with JWT. The first account becomes `admin`; every account after that is a `member`.
- **Projects:** any user can create one; only an admin can delete one (this also deletes its tasks, comments and activity).
- **Tasks:** create, edit, delete, assign, and set priority (low, medium, high), status and due date.
- **Kanban board:** To do, In progress and Done columns. Drag cards between columns, or open a task and change its status. Filter by assignee and priority.
- **Overdue filter:** `GET /api/tasks?overdue=true` returns only unfinished tasks past their due date. Overdue tasks are highlighted on the board.
- **Comments** on every task.
- **Activity history:** task creation, assignment, status, priority and comment events are recorded automatically.
- **Dashboard:** total tasks, completion rate, overdue count, and breakdowns by status, priority and assignee (MongoDB aggregation), filterable by project.
- **Validation and error handling:** input validation on every route and a central error handler that returns clean JSON errors; the UI shows clear messages and loading and empty states.

### Permission rules

| Action | Who can do it |
|---|---|
| Create a project or task | Any logged-in user |
| Edit a task | Admin, the task's creator, or its assignee |
| Delete a task | Admin or the task's creator |
| Edit a project | Admin or its creator |
| Delete a project | Admin only |

---

## Technologies used

- **MongoDB** with Mongoose (hosted on MongoDB Atlas)
- **Express.js** and **Node.js** for the REST API
- **React 18** with Vite, React Router and Axios
- **JWT** and **bcryptjs** for authentication
- **express-validator** for request validation
- **Jest**, **Supertest** and **mongodb-memory-server** for API tests

---

## Application architecture

```
opsboard/
├── server/
│   ├── config/        database connection
│   ├── models/        User, Project, Task, Comment, Activity
│   ├── controllers/   business logic
│   ├── routes/        URL mapping and validation rules
│   ├── middleware/    auth (JWT and roles), validate, central error handler
│   ├── utils/         AppError, asyncHandler, logActivity
│   ├── tests/         API tests
│   ├── app.js         Express app (exported for tests)
│   └── server.js      connects to the database and starts the server
└── client/
    └── src/
        ├── pages/       AuthPage, Projects, Board, Dashboard
        ├── components/  Navbar, TaskCard, TaskForm, TaskDrawer
        ├── context/     AuthContext (login state)
        └── api.js       Axios instance that attaches the token
```

**Request flow:** React page, then Axios (adds the JWT), then an Express route with validation, then a controller, then Mongoose, then MongoDB. Any error thrown along the way reaches the central error handler, which sends a clean JSON response.

### API summary

```
POST   /api/auth/register            POST /api/auth/login
GET    /api/auth/me                  GET  /api/auth/users

GET/POST        /api/projects
GET/PUT/DELETE  /api/projects/:id

GET/POST        /api/tasks   (?project= &status= &priority= &assignee= &overdue=)
GET/PUT/DELETE  /api/tasks/:id
PATCH           /api/tasks/:id/status
GET/POST        /api/tasks/:id/comments
GET             /api/tasks/:id/activity

GET             /api/dashboard/stats   (?project=)
```

---

## Setup and installation

**Requirements:** Node.js 18 or newer, and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or local MongoDB).

```bash
git clone https://github.com/pew1906/opsboard.git
cd opsboard
npm run install:all
```

Create the server environment file from the example:

```bash
# Windows
copy server\.env.example server\.env
# macOS / Linux
cp server/.env.example server/.env
```

Open `server/.env` and fill in:

```
PORT=5000
MONGO_URI=<your MongoDB connection string, e.g. mongodb+srv://user:password@cluster.mongodb.net/opsboard>
JWT_SECRET=<any long random string>
```

If you use Atlas, allow your IP address under **Network Access**.

---

## Running the application

Use two terminals from the project root.

```bash
npm run server    # API on http://localhost:5000
npm run client    # app on http://localhost:5173
```

Open http://localhost:5173, create an account (the first one becomes the admin), create a project and add tasks.

### Running the tests

```bash
npm test
```

The tests start a temporary in-memory MongoDB (downloaded on the first run), so they never touch real data. **20 tests pass**, covering registration and login, validation errors, duplicate emails, authentication and role checks, task creation, status changes with activity logging, comments, dashboard figures, cascade deletes, and the overdue filter.

---

## AI development experience (Code0)

I used the **Code0 VS Code extension** (set to "asks first", so every change needed my approval) for planning and for extending and testing the app. The initial project scaffold was generated with Claude, and I then reviewed it, ran it, tested it and extended it myself. The three Code0 tasks below are the work I did with Code0.

### 1. Planning the full project

- **What I asked:** to plan the OpsBoard project (auth with roles, task CRUD, Kanban board, comments and activity, dashboard, tests).
- **How Code0 helped:** it asked clarifying questions about the scope (backend only or full stack, how roles work, what counts as done) and produced a written plan.
- **What I verified myself:** I checked the plan against the assessment requirements. Code0 could not start building because it expected a cloned GitHub repository, so I did not rely on it for the full build and used it for smaller, checkable tasks instead.
- **Outcome:** a clear scope that I used to guide the project.

### 2. Adding an overdue filter to the task list

- **What I asked:** add `GET /api/tasks?overdue=true` (tasks past their due date and not done), validate the query parameter, and add a test. I asked for a plan first.
- **How Code0 helped:** it proposed a six-step plan, waited for my approval, then edited `taskController.js` and `taskRoutes.js`.
- **What I verified myself:** I read the diff and found two bugs. The filter overwrote any `status` filter the user passed, so `status=done&overdue=true` returned the wrong tasks. The validator also accepted values such as `1` that the controller ignored. I fixed both and removed an extra `overdue=false` branch I had not asked for.
- **Outcome:** the filter works and is covered by tests for the normal case, the done-but-late case, the combined status case and invalid input.

### 3. Generating API tests

- **What I asked:** write tests for the overdue filter in `server/tests/api.test.js`.
- **How Code0 helped:** it generated the test cases.
- **What I verified myself:** running `npm test` failed with a syntax error, because the line numbers from Code0's diff view had been saved into the file. I replaced the file with a clean version and re-ran it.
- **Outcome:** all 20 tests pass. Lesson learned: always run and read AI-generated code before trusting it.

---

## Known limitations

- Every logged-in user can see all projects; there is no per-project membership.
- The JWT is stored in `localStorage`, which is simple but not the most secure option. There is no password reset or email verification.
- Task lists are not paginated, which is fine for small teams.
- Drag and drop uses the browser's native API and does not work on touch screens; use the task panel to change status there.
- There are no real-time updates; the board refreshes after your own actions.
- `npm audit` reports warnings in development dependencies, which I left unchanged to avoid breaking upgrades.
