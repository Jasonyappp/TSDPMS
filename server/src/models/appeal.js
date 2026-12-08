// APPEAL (Table 4.32): appeal submitted by a student against an offence.
const { DataTypes, Model } = require('sequelize');
const { APPEAL_STATUS } = require('../constants/enums');

module.exports = (sequelize) => {
  class Appeal extends Model {
    static associate(models) {
      Appeal.belongsTo(models.Offence, { foreignKey: 'offence_id', as: 'offence' });
      Appeal.belongsTo(models.User, { foreignKey: 'reviewed_by', as: 'reviewer' });
    }
  }

  Appeal.init(
    {
      appeal_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      offence_id: { type: DataTypes.INTEGER, allowNull: false },
      reason: { type: DataTypes.TEXT, allowNull: false },
      attachment_path: { type: DataTypes.STRING(255), allowNull: true },
      appeal_status: { type: DataTypes.ENUM(...APPEAL_STATUS), allowNull: false, defaultValue: 'PENDING' },
      reviewed_by: { type: DataTypes.INTEGER, allowNull: true },
      review_remarks: { type: DataTypes.TEXT, allowNull: true },
      reviewed_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: 'Appeal',
      tableName: 'appeal',
      timestamps: true,
      createdAt: 'submitted_at',
      updatedAt: false,
    }
  );

  return Appeal;
};
