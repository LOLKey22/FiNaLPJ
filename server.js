const express = require('express');
const path = require('path');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Use Prisma client for persistence
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(session({
  secret: 'change-this-to-a-secure-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // secure should be true behind HTTPS in production
}));

// Serve static files from project root (login.html, styles.css, script.js)
app.use(express.static(path.join(__dirname)));

// API: login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ ok: false, error: 'Missing credentials' });

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.password !== password) return res.status(401).json({ ok: false, error: 'Invalid credentials' });

    req.session.user = { id: user.id, email: user.email, role: user.role, name: user.name };
    res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// API: get current user
app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.json({ ok: false, user: null });
  return res.json({ ok: true, user: req.session.user });
});

// API: add a task for logged-in user
app.post('/api/tasks', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });

  const { title, description } = req.body || {};
  if (!title) return res.status(400).json({ ok: false, error: 'Missing title' });

  try {
    const task = await prisma.task.create({ data: { title, description: description || '', ownerId: user.id } });
    res.json({ ok: true, task });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Update a task (only owner)
app.patch('/api/tasks/:id', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  const id = parseInt(req.params.id, 10);
  const { title, description } = req.body || {};
  try {
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Not found' });
    if (existing.ownerId !== user.id) return res.status(403).json({ ok: false, error: 'Forbidden' });
    const updated = await prisma.task.update({ where: { id }, data: { title: title ?? existing.title, description: description ?? existing.description } });
    res.json({ ok: true, task: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Toggle completed
app.patch('/api/tasks/:id/toggle', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  const id = parseInt(req.params.id, 10);
  try {
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Not found' });
    if (existing.ownerId !== user.id) return res.status(403).json({ ok: false, error: 'Forbidden' });
    const updated = await prisma.task.update({ where: { id }, data: { completed: !existing.completed } });
    res.json({ ok: true, task: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Delete task
app.delete('/api/tasks/:id', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  const id = parseInt(req.params.id, 10);
  try {
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Not found' });
    if (existing.ownerId !== user.id) return res.status(403).json({ ok: false, error: 'Forbidden' });
    await prisma.task.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// API: get tasks for current user
app.get('/api/tasks', (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  const own = tasks.filter(t => t.owner === user.email);
  res.json({ ok: true, tasks: own });
});

// API: admin view of all tasks
app.get('/api/admin/tasks', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden' });
  try {
    const all = await prisma.task.findMany({ include: { owner: true }, orderBy: { id: 'asc' } });
    res.json({ ok: true, tasks: all });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Admin: create assignment
app.post('/api/admin/assignments', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden' });

  const { name, description, deadline, totalMark } = req.body || {};
  if (!name || !deadline || totalMark == null) return res.status(400).json({ ok: false, error: 'Missing fields' });

  try {
    const asn = await prisma.assignment.create({
      data: {
        name,
        description: description || '',
        deadline: new Date(deadline),
        totalMark: parseInt(totalMark, 10),
        createdById: user.id
      }
    });
    res.json({ ok: true, assignment: asn });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Admin: list assignments
app.get('/api/admin/assignments', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden' });
  try {
    const all = await prisma.assignment.findMany({ include: { createdBy: true }, orderBy: { createdAt: 'desc' } });
    res.json({ ok: true, assignments: all });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Public (authenticated) assignments list for regular users
app.get('/api/assignments', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  try {
    const all = await prisma.assignment.findMany({ include: { createdBy: true }, orderBy: { createdAt: 'desc' } });
    res.json({ ok: true, assignments: all });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Admin: update assignment
app.patch('/api/admin/assignments/:id', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden' });
  const id = parseInt(req.params.id, 10);
  const { name, description, deadline, totalMark } = req.body || {};
  try {
    const existing = await prisma.assignment.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Not found' });
    const updated = await prisma.assignment.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        description: description ?? existing.description,
        deadline: deadline ? new Date(deadline) : existing.deadline,
        totalMark: totalMark != null ? parseInt(totalMark, 10) : existing.totalMark
      }
    });
    res.json({ ok: true, assignment: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// Admin: delete assignment
app.delete('/api/admin/assignments/:id', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Forbidden' });
  const id = parseInt(req.params.id, 10);
  try {
    const existing = await prisma.assignment.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ ok: false, error: 'Not found' });
    await prisma.assignment.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// API: logout
app.post('/api/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ ok: false, error: 'Failed to logout' });
    res.json({ ok: true });
  });
});

// Ensure the Prisma client is disconnected on process exit
process.on('SIGINT', async () => { await prisma.$disconnect(); process.exit(0); });
process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0); });

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
