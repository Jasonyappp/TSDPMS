// Runs in every test file.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';

const { sequelize } = require('../src/models');

afterAll(() => sequelize.close());
