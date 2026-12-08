// VEHICLE (Table 4.28): vehicles registered by students, approved by the Security Department.
const { DataTypes, Model } = require('sequelize');
const { VEHICLE_TYPE, VEHICLE_REG_STATUS } = require('../constants/enums');

module.exports = (sequelize) => {
  class Vehicle extends Model {
    static associate(models) {
      Vehicle.belongsTo(models.Student, { foreignKey: 'student_id', as: 'student' });
      Vehicle.belongsTo(models.User, { foreignKey: 'reviewed_by', as: 'reviewer' });
    }
  }

  Vehicle.init(
    {
      vehicle_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      student_id: { type: DataTypes.STRING(10), allowNull: false },
      plate_no: { type: DataTypes.STRING(15), allowNull: false },
      vehicle_type: { type: DataTypes.ENUM(...VEHICLE_TYPE), allowNull: false },
      vep_no: { type: DataTypes.STRING(20), allowNull: true },
      reg_card_path: { type: DataTypes.STRING(255), allowNull: false },
      reg_status: { type: DataTypes.ENUM(...VEHICLE_REG_STATUS), allowNull: false, defaultValue: 'PENDING' },
      reviewed_by: { type: DataTypes.INTEGER, allowNull: true },
      review_remarks: { type: DataTypes.STRING(255), allowNull: true },
      reviewed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'Vehicle', tableName: 'vehicle', timestamps: true, updatedAt: false }
  );

  return Vehicle;
};
