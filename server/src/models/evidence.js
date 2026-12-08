// EVIDENCE (Table 4.31): photo, video or document attached to an offence.
const { DataTypes, Model } = require('sequelize');
const { EVIDENCE_FILE_TYPE } = require('../constants/enums');

module.exports = (sequelize) => {
  class Evidence extends Model {
    static associate(models) {
      Evidence.belongsTo(models.Offence, { foreignKey: 'offence_id', as: 'offence' });
      Evidence.belongsTo(models.User, { foreignKey: 'uploaded_by', as: 'uploader' });
    }
  }

  Evidence.init(
    {
      evidence_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      offence_id: { type: DataTypes.INTEGER, allowNull: false },
      file_path: { type: DataTypes.STRING(255), allowNull: false },
      file_type: { type: DataTypes.ENUM(...EVIDENCE_FILE_TYPE), allowNull: false },
      uploaded_by: { type: DataTypes.INTEGER, allowNull: false },
    },
    {
      sequelize,
      modelName: 'Evidence',
      tableName: 'evidence',
      timestamps: true,
      createdAt: 'uploaded_at',
      updatedAt: false,
    }
  );

  return Evidence;
};
