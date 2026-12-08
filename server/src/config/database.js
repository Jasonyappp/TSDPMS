// Database settings, shared by the app (models/index.js) and sequelize-cli.
const { db } = require('./env');

// MySQL 8.4 logs in with caching_sha2_password. Without TLS, the driver must
// fetch the server's public key, which mysql2 blocks by default because a
// network attacker could swap the key. A connection to this same computer
// never crosses the network, so we allow it only for localhost.
const isLocalhost = ['localhost', '127.0.0.1', '::1'].includes(db.host);

const base = {
  dialectOptions: isLocalhost ? { allowPublicKeyRetrieval: true } : {},
  username: db.user,
  password: db.password,
  database: db.name,
  host: db.host,
  port: db.port,
  dialect: 'mysql',
  timezone: '+08:00', // Malaysia time
  logging: false,
  seederStorage: 'sequelize', // remember which seeders ran, so db:seed never inserts twice
  define: {
    underscored: true, // snake_case columns, as in the data dictionary
    freezeTableName: true,
  },
};

module.exports = {
  development: base,
  test: { ...base, database: `${db.name}_test` },
  production: base,
};
