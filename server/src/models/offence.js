// OFFENCE (Table 4.30): each recorded disciplinary offence.
// student_id is null until the owner of a vehicle recorded by plate number is identified.
const { DataTypes, Model } = require('sequelize');
const { PENALTY_TYPE, PENALTY_STATUS, OFFENCE_STATUS } = require('../constants/enums');

module.exports = (sequelize) => {
  class Offence extends Model {
    static associate(models) {
      Offence.belongsTo(models.Student, { foreignKey: 'student_id', as: 'student' });
      Offence.belongsTo(models.OffenceCategory, { foreignKey: 'category_id', as: 'category' });
      Offence.belongsTo(models.User, { foreignKey: 'reported_by', as: 'reporter' });
      Offence.belongsTo(models.User, { foreignKey: 'released_by', as: 'releaser' });
      Offence.hasMany(models.Evidence, { foreignKey: 'offence_id', as: 'evidence' });
      Offence.hasMany(models.Appeal, { foreignKey: 'offence_id', as: 'appeals' });
      Offence.hasMany(models.PaymentItem, { foreignKey: 'offence_id', as: 'paymentItems' });
      Offence.hasMany(models.Notification, { foreignKey: 'offence_id', as: 'notifications' });
    }
  }

  Offence.init(
    {
      offence_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      student_id: { type: DataTypes.STRING(10), allowNull: true },
      category_id: { type: DataTypes.INTEGER, allowNull: false },
      reported_by: { type: DataTypes.INTEGER, allowNull: false },
      semester: { type: DataTypes.STRING(15), allowNull: false },
      offence_date: { type: DataTypes.DATEONLY, allowNull: false },
      offence_time: { type: DataTypes.TIME, allowNull: false },
      location: { type: DataTypes.STRING(100), allowNull: false },
      course_code: { type: DataTypes.STRING(10), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: false },
      vehicle_plate_no: { type: DataTypes.STRING(15), allowNull: true },
      is_clamped: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      penalty_type: { type: DataTypes.ENUM(...PENALTY_TYPE), allowNull: false },
      penalty_amount: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      due_date: { type: DataTypes.DATEONLY, allowNull: true },
      penalty_status: { type: DataTypes.ENUM(...PENALTY_STATUS), allowNull: false },
      offence_status: { type: DataTypes.ENUM(...OFFENCE_STATUS), allowNull: false, defaultValue: 'OPEN' },
      released_by: { type: DataTypes.INTEGER, allowNull: true },
      released_at: { type: DataTypes.DATE, allowNull: true },
      update_remarks: { type: DataTypes.STRING(255), allowNull: true },
    },
    { sequelize, modelName: 'Offence', tableName: 'offence', timestamps: true }
  );

  return Offence;
};
