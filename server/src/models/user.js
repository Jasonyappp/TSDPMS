// USER (Table 4.25): login account for every role.
const { DataTypes, Model } = require('sequelize');
const { ROLE_LIST, USER_STATUS } = require('../constants/enums');

module.exports = (sequelize) => {
  class User extends Model {
    static associate(models) {
      User.hasOne(models.Student, { foreignKey: 'user_id', as: 'student' });
      User.hasOne(models.Staff, { foreignKey: 'user_id', as: 'staff' });
      User.hasMany(models.Offence, { foreignKey: 'reported_by', as: 'reportedOffences' });
      User.hasMany(models.Notification, { foreignKey: 'recipient_id', as: 'notifications' });
    }

    // Never send the password hash to the client.
    toJSON() {
      const values = { ...this.get() };
      delete values.password_hash;
      return values;
    }
  }

  User.init(
    {
      user_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      email: { type: DataTypes.STRING(100), allowNull: false, unique: true, validate: { isEmail: true } },
      password_hash: { type: DataTypes.STRING(255), allowNull: false },
      full_name: { type: DataTypes.STRING(100), allowNull: false },
      role: { type: DataTypes.ENUM(...ROLE_LIST), allowNull: false },
      status: { type: DataTypes.ENUM(...USER_STATUS), allowNull: false, defaultValue: 'ACTIVE' },
    },
    { sequelize, modelName: 'User', tableName: 'user', timestamps: true, updatedAt: false }
  );

  return User;
};
