// PAYMENT_ITEM (Table 4.34): links one payment to each offence it settles.
const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class PaymentItem extends Model {
    static associate(models) {
      PaymentItem.belongsTo(models.Payment, { foreignKey: 'payment_id', as: 'payment' });
      PaymentItem.belongsTo(models.Offence, { foreignKey: 'offence_id', as: 'offence' });
    }
  }

  PaymentItem.init(
    {
      payment_item_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      payment_id: { type: DataTypes.INTEGER, allowNull: false },
      offence_id: { type: DataTypes.INTEGER, allowNull: false },
      amount: { type: DataTypes.DECIMAL(8, 2), allowNull: false },
    },
    { sequelize, modelName: 'PaymentItem', tableName: 'payment_item', timestamps: false }
  );

  return PaymentItem;
};
