// NOTIFICATION (Table 4.36): in-system notifications and reminders.
const { DataTypes, Model } = require('sequelize');
const { NOTIFICATION_TYPE } = require('../constants/enums');

module.exports = (sequelize) => {
  class Notification extends Model {
    static associate(models) {
      Notification.belongsTo(models.User, { foreignKey: 'recipient_id', as: 'recipient' });
      Notification.belongsTo(models.User, { foreignKey: 'sender_id', as: 'sender' });
      Notification.belongsTo(models.Offence, { foreignKey: 'offence_id', as: 'offence' });
    }
  }

  Notification.init(
    {
      notification_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      recipient_id: { type: DataTypes.INTEGER, allowNull: false },
      sender_id: { type: DataTypes.INTEGER, allowNull: true },
      offence_id: { type: DataTypes.INTEGER, allowNull: true },
      title: { type: DataTypes.STRING(100), allowNull: false },
      message: { type: DataTypes.TEXT, allowNull: false },
      type: { type: DataTypes.ENUM(...NOTIFICATION_TYPE), allowNull: false },
      is_read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { sequelize, modelName: 'Notification', tableName: 'notification', timestamps: true, updatedAt: false }
  );

  return Notification;
};
