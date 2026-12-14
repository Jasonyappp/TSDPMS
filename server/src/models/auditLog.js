// AUDIT_LOG: history of changes (who, when, what, why) to offences, user
// accounts and offence categories. Rows are only ever added, never changed.
const { DataTypes, Model } = require('sequelize');

const AUDIT_ACTION = ['CREATE', 'UPDATE', 'ACTIVATE', 'DEACTIVATE', 'RESET_PASSWORD'];

module.exports = (sequelize) => {
  class AuditLog extends Model {
    static associate(models) {
      AuditLog.belongsTo(models.User, { foreignKey: 'changed_by', as: 'changedBy' });
    }
  }

  AuditLog.init(
    {
      audit_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      table_name: { type: DataTypes.STRING(30), allowNull: false },
      record_id: { type: DataTypes.STRING(20), allowNull: false },
      action: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: [AUDIT_ACTION] } },
      changed_by: { type: DataTypes.INTEGER, allowNull: true },
      // { field: { from, to } } for an update; the saved values for a create.
      changes: { type: DataTypes.JSON, allowNull: true },
      remarks: { type: DataTypes.STRING(255), allowNull: true },
    },
    { sequelize, modelName: 'AuditLog', tableName: 'audit_log', timestamps: true, updatedAt: false }
  );

  return AuditLog;
};
