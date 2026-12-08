// STUDENT (Table 4.26): profile linked to a STUDENT user account.
const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class Student extends Model {
    static associate(models) {
      Student.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      Student.hasMany(models.Vehicle, { foreignKey: 'student_id', as: 'vehicles' });
      Student.hasMany(models.Offence, { foreignKey: 'student_id', as: 'offences' });
      Student.hasMany(models.Payment, { foreignKey: 'student_id', as: 'payments' });
    }
  }

  Student.init(
    {
      student_id: { type: DataTypes.STRING(10), primaryKey: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      ic_no: { type: DataTypes.STRING(12), allowNull: false, unique: true },
      programme: { type: DataTypes.STRING(100), allowNull: false },
      faculty: { type: DataTypes.STRING(50), allowNull: false },
      phone_no: { type: DataTypes.STRING(15), allowNull: false },
    },
    { sequelize, modelName: 'Student', tableName: 'student', timestamps: false }
  );

  return Student;
};
