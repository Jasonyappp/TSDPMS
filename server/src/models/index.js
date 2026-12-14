// Creates the Sequelize connection, loads every model and sets up the
// relationships shown in the ERD (Figure 4.41).
const { Sequelize } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv] || require('../config/database').development;

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, dbConfig);

const db = {
  User: require('./user')(sequelize),
  Student: require('./student')(sequelize),
  Staff: require('./staff')(sequelize),
  Vehicle: require('./vehicle')(sequelize),
  OffenceCategory: require('./offenceCategory')(sequelize),
  Offence: require('./offence')(sequelize),
  Evidence: require('./evidence')(sequelize),
  Appeal: require('./appeal')(sequelize),
  Payment: require('./payment')(sequelize),
  PaymentItem: require('./paymentItem')(sequelize),
  Receipt: require('./receipt')(sequelize),
  Notification: require('./notification')(sequelize),
  AuditLog: require('./auditLog')(sequelize),
};

Object.values(db).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(db);
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
