// Shared helpers for the API tests.
const request = require('supertest');
const app = require('../src/app');

const PASSWORD = 'Password123!'; // demo seed accounts

const api = () => request(app);

async function login(identifier, password = PASSWORD) {
  const res = await api().post('/api/auth/login').send({ identifier, password });
  if (res.status !== 200) throw new Error(`Login as ${identifier} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.token;
}

// Logs in once per account and returns { get, post, put, patch } that send the token.
async function as(identifier) {
  const token = await login(identifier);
  const auth = (req) => req.set('Authorization', `Bearer ${token}`);
  return {
    get: (url) => auth(api().get(url)),
    post: (url, body) => auth(api().post(url)).send(body),
    put: (url, body) => auth(api().put(url)).send(body),
    patch: (url, body) => auth(api().patch(url)).send(body),
  };
}

// A unique suffix so tests can create records without clashing.
let counter = 0;
function unique() {
  counter += 1;
  return `${Date.now() % 100000}${counter}`;
}

module.exports = { api, login, as, unique, PASSWORD };
