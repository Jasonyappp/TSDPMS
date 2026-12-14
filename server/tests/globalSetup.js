// Runs once before all tests: rebuilds the separate test database
// (DB_NAME + "_test", e.g. tsdpms_test) from the migrations and seeders,
// so the tests never touch your development data.
const { execFileSync } = require('child_process');
const path = require('path');

const cli = require.resolve('sequelize-cli/lib/sequelize');

function run(...args) {
  execFileSync(process.execPath, [cli, ...args], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, NODE_ENV: 'test' },
    stdio: 'pipe',
  });
}

module.exports = async () => {
  try {
    run('db:drop');
  } catch {
    // the test database does not exist yet
  }
  run('db:create');
  run('db:migrate');
  run('db:seed:all');
};
