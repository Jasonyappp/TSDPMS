// STAFF (Table 4.27): profile for staff and security guards.
// department is matched with OFFENCE_CATEGORY.responsible_department.
const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class Staff extends Model {
    static associate(models) {
      Staff.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }

  Staff.init(
    {
      staff_id: { type: DataTypes.STRING(10), primaryKey: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      department: { type: DataTypes.STRING(100), allowNull: false },
      position: { type: DataTypes.STRING(50), allowNull: false },
    },
    { sequelize, modelName: 'Staff', tableName: 'staff', timestamps: false }
  );

  return Staff;
};
