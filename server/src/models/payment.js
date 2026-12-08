// PAYMENT (Table 4.33): a Stripe payment that can settle several fines.
const { DataTypes, Model } = require('sequelize');
const { PAYMENT_STATUS } = require('../constants/enums');

module.exports = (sequelize) => {
  class Payment extends Model {
    static associate(models) {
      Payment.belongsTo(models.Student, { foreignKey: 'student_id', as: 'student' });
      Payment.hasMany(models.PaymentItem, { foreignKey: 'payment_id', as: 'items' });
      Payment.hasOne(models.Receipt, { foreignKey: 'payment_id', as: 'receipt' });
    }
  }

  Payment.init(
    {
      payment_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      student_id: { type: DataTypes.STRING(10), allowNull: false },
      total_amount: { type: DataTypes.DECIMAL(8, 2), allowNull: false },
      payment_method: { type: DataTypes.STRING(30), allowNull: true },
      gateway_session_id: { type: DataTypes.STRING(255), allowNull: true },
      payment_status: { type: DataTypes.ENUM(...PAYMENT_STATUS), allowNull: false, defaultValue: 'PENDING' },
      paid_at: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'Payment', tableName: 'payment', timestamps: false }
  );

  return Payment;
};
