const { matchedData } = require('express-validator');
const categoryService = require('../services/category.service');

// GET /api/categories?includeInactive=true
async function list(req, res) {
  const { includeInactive } = matchedData(req, { locations: ['query'] });
  res.json({ categories: await categoryService.list(req.user, { includeInactive }) });
}

// GET /api/categories/:id
async function get(req, res) {
  res.json({ category: await categoryService.get(req.params.id) });
}

// POST /api/categories
async function create(req, res) {
  res.status(201).json({ category: await categoryService.create(req.body, req.user) });
}

// PUT /api/categories/:id
async function update(req, res) {
  res.json({ category: await categoryService.update(req.params.id, req.body, req.user) });
}

// PATCH /api/categories/:id/status
async function setActive(req, res) {
  res.json({ category: await categoryService.setActive(req.params.id, req.body.is_active, req.user) });
}

module.exports = { list, get, create, update, setActive };
