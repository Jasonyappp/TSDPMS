// RECEIPT (Table 4.35): PDF receipt issued for a successful payment.
const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class Receipt extends Model {
    static associate(models) {
      Receipt.belongsTo(models.Payment, { foreignKey: 'payment_id', as: 'payment' });
    }
  }

  Receipt.init(
    {
      receipt_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      payment_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      receipt_no: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      file_path: { type: DataTypes.STRING(255), allowNull: false },
    },
    {
      sequelize,
      modelName: 'Receipt',
      tableName: 'receipt',
      timestamps: true,
      createdAt: 'issued_at',
      updatedAt: false,
    }
  );

  return Receipt;
};
