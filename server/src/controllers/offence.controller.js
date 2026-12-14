const { matchedData } = require('express-validator');
const offenceService = require('../services/offence.service');
const studentService = require('../services/student.service');

// GET /api/students?id= or ?plate=
async function findStudent(req, res) {
  const { id, plate } = matchedData(req, { locations: ['query'] });
  res.json(id ? await studentService.findById(id) : await studentService.findByPlate(plate));
}

// GET /api/offences
async function list(req, res) {
  const filters = matchedData(req, { locations: ['query'] });
  res.json(await offenceService.list(filters, req.user));
}

// GET /api/offences/semesters
async function semesters(req, res) {
  res.json({ semesters: await offenceService.semesters(req.user) });
}

// GET /api/offences/:id
async function get(req, res) {
  res.json({ offence: await offenceService.get(req.params.id, req.user) });
}

// POST /api/offences
async function create(req, res) {
  res.status(201).json({ offence: await offenceService.create(req.body, req.user) });
}

// PUT /api/offences/:id
async function update(req, res) {
  res.json({ offence: await offenceService.update(req.params.id, req.body, req.user) });
}

// GET /api/offences/:id/history
async function history(req, res) {
  res.json(await offenceService.history(req.params.id, req.user));
}

module.exports = { findStudent, list, semesters, get, create, update, history };
