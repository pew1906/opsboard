const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test_secret';

const app = require('../app');

let mongod;
let admin;   // first registered user, becomes admin
let member;  // second user
let project;

const register = (name, email) =>
  request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });
const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  admin = (await register('Asha Admin', 'asha@example.com')).body;
  member = (await register('Mohan Member', 'mohan@example.com')).body;
  project = (await request(app).post('/api/projects').set(auth(admin)).send({ name: 'Website' })).body.project;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Auth', () => {
  test('first user becomes admin, second becomes member', () => {
    expect(admin.user.role).toBe('admin');
    expect(member.user.role).toBe('member');
  });

  test('password is never returned', () => {
    expect(admin.user.password).toBeUndefined();
  });

  test('rejects invalid registration input with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('rejects duplicate email with 409', async () => {
    const res = await register('Copy', 'asha@example.com');
    expect(res.status).toBe(409);
  });

  test('login fails with wrong password (401) and works with the right one', async () => {
    const bad = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrongpass' });
    expect(bad.status).toBe(401);
    const good = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'secret123' });
    expect(good.status).toBe(200);
    expect(good.body.token).toBeDefined();
  });

  test('protected routes need a token', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});

describe('Tasks', () => {
  let task;

  test('creating a task without a title returns 400', async () => {
    const res = await request(app).post('/api/tasks').set(auth(admin)).send({ project: project._id });
    expect(res.status).toBe(400);
  });

  test('creating a task with an unknown project returns 404', async () => {
    const res = await request(app).post('/api/tasks').set(auth(admin))
      .send({ title: 'Ghost', project: new mongoose.Types.ObjectId().toString() });
    expect(res.status).toBe(404);
  });

  test('creates a task, assigned to the member', async () => {
    const res = await request(app).post('/api/tasks').set(auth(admin))
      .send({ title: 'Fix login bug', project: project._id, priority: 'high', assignee: member.user._id });
    expect(res.status).toBe(201);
    expect(res.body.task.status).toBe('todo');
    expect(res.body.task.assignee.name).toBe('Mohan Member');
    task = res.body.task;
  });

  test('changing status updates the database and writes an activity entry', async () => {
    const res = await request(app).patch(`/api/tasks/${task._id}/status`).set(auth(member)).send({ status: 'in-progress' });
    expect(res.status).toBe(200);
    expect(res.body.task.status).toBe('in-progress');

    const activity = await request(app).get(`/api/tasks/${task._id}/activity`).set(auth(admin));
    expect(activity.body.activity.some((a) => a.action.includes('in-progress'))).toBe(true);
  });

  test('rejects an invalid status value', async () => {
    const res = await request(app).patch(`/api/tasks/${task._id}/status`).set(auth(admin)).send({ status: 'finished' });
    expect(res.status).toBe(400);
  });

  test('a member who is not creator or assignee cannot edit the task', async () => {
    const other = await register('Third Person', 'third@example.com');
    const res = await request(app).put(`/api/tasks/${task._id}`).set(auth(other.body)).send({ title: 'Hacked' });
    expect(res.status).toBe(403);
  });

  test('comments can be added and listed', async () => {
    const add = await request(app).post(`/api/tasks/${task._id}/comments`).set(auth(member)).send({ text: 'On it' });
    expect(add.status).toBe(201);
    const list = await request(app).get(`/api/tasks/${task._id}/comments`).set(auth(admin));
    expect(list.body.comments).toHaveLength(1);
  });

  test('a malformed task id returns 400, not a server error', async () => {
    const res = await request(app).get('/api/tasks/not-an-id').set(auth(admin));
    expect(res.status).toBe(400);
  });
});

describe('Dashboard and permissions', () => {
  test('stats reflect the data', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.stats.total).toBe(1);
    expect(res.body.stats.byStatus['in-progress']).toBe(1);
    expect(res.body.stats.byPriority.high).toBe(1);
    expect(res.body.stats.byAssignee[0].name).toBe('Mohan Member');
  });

  test('only an admin can delete a project', async () => {
    const denied = await request(app).delete(`/api/projects/${project._id}`).set(auth(member));
    expect(denied.status).toBe(403);
    const ok = await request(app).delete(`/api/projects/${project._id}`).set(auth(admin));
    expect(ok.status).toBe(200);
  });

  test('deleting a project also removes its tasks', async () => {
    const res = await request(app).get('/api/dashboard/stats').set(auth(admin));
    expect(res.body.stats.total).toBe(0);
  });
});

describe('Overdue filter', () => {
  const day = 24 * 60 * 60 * 1000;
  let proj;
  const make = (body) =>
    request(app).post('/api/tasks').set(auth(admin)).send({ project: proj._id, ...body });

  beforeAll(async () => {
    proj = (await request(app).post('/api/projects').set(auth(admin)).send({ name: 'Overdue test' })).body.project;
    await make({ title: 'Late task', dueDate: new Date(Date.now() - 2 * day).toISOString() });
    await make({ title: 'Future task', dueDate: new Date(Date.now() + 2 * day).toISOString() });
    await make({ title: 'Late but done', status: 'done', dueDate: new Date(Date.now() - 2 * day).toISOString() });
  });

  test('overdue=true returns only unfinished tasks past their due date', async () => {
    const res = await request(app).get(`/api/tasks?project=${proj._id}&overdue=true`).set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.tasks.map((t) => t.title)).toEqual(['Late task']);
  });

  test('status=done with overdue=true returns nothing', async () => {
    const res = await request(app).get(`/api/tasks?project=${proj._id}&status=done&overdue=true`).set(auth(admin));
    expect(res.body.tasks).toHaveLength(0);
  });

  test('an invalid overdue value returns 400', async () => {
    const res = await request(app).get('/api/tasks?overdue=maybe').set(auth(admin));
    expect(res.status).toBe(400);
  });
});