// Entry point: checks the database connection, then starts the API.
const env = require('./config/env');
const app = require('./app');
const { sequelize } = require('./models');

async function start() {
  try {
    await sequelize.authenticate();
    console.log(`Connected to MySQL database "${env.db.name}"`);
  } catch (err) {
    console.error('Could not connect to MySQL. Check DB_* in server/.env and that MySQL is running.');
    console.error(err.message);
    process.exit(1);
  }

  env.jwt.secret; // fail fast if JWT_SECRET is missing

  app.listen(env.port, () => {
    console.log(`TSDPMS API running at http://localhost:${env.port}/api`);
  });
}

start();
