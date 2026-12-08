// OFFENCE_CATEGORY (Table 4.29): offence types with default penalty and appeal settings.
const { DataTypes, Model } = require('sequelize');
const { PENALTY_TYPE } = require('../constants/enums');

module.exports = (sequelize) => {
  class OffenceCategory extends Model {
    static associate(models) {
      OffenceCategory.hasMany(models.Offence, { foreignKey: 'category_id', as: 'offences' });
    }
  }

  OffenceCategory.init(
    {
      category_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      category_name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      description: { type: DataTypes.TEXT, allowNull: false },
      responsible_department: { type: DataTypes.STRING(100), allowNull: false },
      default_penalty_type: { type: DataTypes.ENUM(...PENALTY_TYPE), allowNull: false },
      default_penalty: { type: DataTypes.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      payment_due_days: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 14 },
      allow_appeal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      appeal_period_days: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 7 },
      repeat_alert_threshold: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 3 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { sequelize, modelName: 'OffenceCategory', tableName: 'offence_category', timestamps: false }
  );

  return OffenceCategory;
};
