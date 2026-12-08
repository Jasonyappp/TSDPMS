const authService = require('../services/auth.service');

// POST /api/auth/login
async function login(req, res) {
  const { identifier, password } = req.body;
  const result = await authService.login(identifier, password);
  res.json(result);
}

// GET /api/auth/me
async function me(req, res) {
  const user = await authService.getProfile(req.user.userId);
  res.json({ user });
}

module.exports = { login, me };
