const { matchedData } = require('express-validator');
const userService = require('../services/user.service');

// GET /api/users
// matchedData returns the validated and converted query values (in Express 5,
// req.query itself is read-only, so the sanitized values only live here).
async function list(req, res) {
  const { search, role, status, page = 1, pageSize = 20 } = matchedData(req, { locations: ['query'] });
  res.json(await userService.list({ search, role, status, page, pageSize }));
}

// GET /api/users/:id
async function get(req, res) {
  res.json({ user: await userService.get(req.params.id) });
}

// POST /api/users
async function create(req, res) {
  res.status(201).json(await userService.create(req.body, req.user));
}

// PUT /api/users/:id
async function update(req, res) {
  res.json({ user: await userService.update(req.params.id, req.body, req.user) });
}

// PATCH /api/users/:id/status
async function setStatus(req, res) {
  res.json({ user: await userService.setStatus(req.params.id, req.body.status, req.user) });
}

// POST /api/users/:id/reset-password
async function resetPassword(req, res) {
  res.json(await userService.resetPassword(req.params.id, req.user));
}

// GET /api/users/:id/history
async function history(req, res) {
  res.json({ history: await userService.history(req.params.id) });
}

module.exports = { list, get, create, update, setStatus, resetPassword, history };
