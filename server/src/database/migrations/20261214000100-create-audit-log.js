'use strict';
// Sprint 2: AUDIT_LOG keeps the full history of changes to offences, user
// accounts and offence categories: who changed what, when, and why.
// OFFENCE.update_remarks only keeps the latest reason; this table keeps all.

module.exports = {
  async up(queryInterface, Sequelize) {
    const S = Sequelize;
    await queryInterface.createTable('audit_log', {
      audit_id: { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
      table_name: { type: S.STRING(30), allowNull: false },
      record_id: { type: S.STRING(20), allowNull: false },
      action: { type: S.STRING(30), allowNull: false },
      changed_by: {
        type: S.INTEGER,
        allowNull: true, // null for changes made by the system
        references: { model: 'user', key: 'user_id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      changes: { type: S.JSON, allowNull: true },
      remarks: { type: S.STRING(255), allowNull: true },
      created_at: { type: S.DATE, allowNull: false, defaultValue: S.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('audit_log', ['table_name', 'record_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('audit_log');
  },
};
