'use strict';
// Sprint 1: creates the 12 tables of the data dictionary (Chapter 4.6.2).
// Later changes to the schema go in NEW migration files; do not edit this one
// after it has been run.

const {
  ROLE_LIST,
  USER_STATUS,
  VEHICLE_TYPE,
  VEHICLE_REG_STATUS,
  PENALTY_TYPE,
  PENALTY_STATUS,
  OFFENCE_STATUS,
  EVIDENCE_FILE_TYPE,
  APPEAL_STATUS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPE,
} = require('../../constants/enums');

const now = (Sequelize) => ({ type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') });
const fk = (Sequelize, table, column, allowNull = false, type = Sequelize.INTEGER) => ({
  type,
  allowNull,
  references: { model: table, key: column },
  onUpdate: 'CASCADE',
  onDelete: 'RESTRICT', // disciplinary records are never deleted together with their parent
});

module.exports = {
  async up(queryInterface, Sequelize) {
    const S = Sequelize;
    const id = { type: S.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false };

    await queryInterface.createTable('user', {
      user_id: id,
      email: { type: S.STRING(100), allowNull: false, unique: true },
      password_hash: { type: S.STRING(255), allowNull: false },
      full_name: { type: S.STRING(100), allowNull: false },
      role: { type: S.ENUM(...ROLE_LIST), allowNull: false },
      status: { type: S.ENUM(...USER_STATUS), allowNull: false, defaultValue: 'ACTIVE' },
      created_at: now(S),
    });

    await queryInterface.createTable('student', {
      student_id: { type: S.STRING(10), primaryKey: true, allowNull: false },
      user_id: { ...fk(S, 'user', 'user_id'), unique: true },
      ic_no: { type: S.STRING(12), allowNull: false, unique: true },
      programme: { type: S.STRING(100), allowNull: false },
      faculty: { type: S.STRING(50), allowNull: false },
      phone_no: { type: S.STRING(15), allowNull: false },
    });

    await queryInterface.createTable('staff', {
      staff_id: { type: S.STRING(10), primaryKey: true, allowNull: false },
      user_id: { ...fk(S, 'user', 'user_id'), unique: true },
      department: { type: S.STRING(100), allowNull: false },
      position: { type: S.STRING(50), allowNull: false },
    });

    await queryInterface.createTable('vehicle', {
      vehicle_id: id,
      student_id: fk(S, 'student', 'student_id', false, S.STRING(10)),
      plate_no: { type: S.STRING(15), allowNull: false },
      vehicle_type: { type: S.ENUM(...VEHICLE_TYPE), allowNull: false },
      vep_no: { type: S.STRING(20), allowNull: true },
      reg_card_path: { type: S.STRING(255), allowNull: false },
      reg_status: { type: S.ENUM(...VEHICLE_REG_STATUS), allowNull: false, defaultValue: 'PENDING' },
      reviewed_by: fk(S, 'user', 'user_id', true),
      review_remarks: { type: S.STRING(255), allowNull: true },
      created_at: now(S),
      reviewed_at: { type: S.DATE, allowNull: true },
    });
    await queryInterface.addIndex('vehicle', ['plate_no']);

    await queryInterface.createTable('offence_category', {
      category_id: id,
      category_name: { type: S.STRING(50), allowNull: false, unique: true },
      description: { type: S.TEXT, allowNull: false },
      responsible_department: { type: S.STRING(100), allowNull: false },
      default_penalty_type: { type: S.ENUM(...PENALTY_TYPE), allowNull: false },
      default_penalty: { type: S.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      payment_due_days: { type: S.INTEGER, allowNull: false, defaultValue: 14 },
      allow_appeal: { type: S.BOOLEAN, allowNull: false, defaultValue: true },
      appeal_period_days: { type: S.INTEGER, allowNull: false, defaultValue: 7 },
      repeat_alert_threshold: { type: S.INTEGER, allowNull: false, defaultValue: 3 },
      is_active: { type: S.BOOLEAN, allowNull: false, defaultValue: true },
    });

    await queryInterface.createTable('offence', {
      offence_id: id,
      student_id: fk(S, 'student', 'student_id', true, S.STRING(10)),
      category_id: fk(S, 'offence_category', 'category_id'),
      reported_by: fk(S, 'user', 'user_id'),
      semester: { type: S.STRING(15), allowNull: false },
      offence_date: { type: S.DATEONLY, allowNull: false },
      offence_time: { type: S.TIME, allowNull: false },
      location: { type: S.STRING(100), allowNull: false },
      course_code: { type: S.STRING(10), allowNull: true },
      description: { type: S.TEXT, allowNull: false },
      vehicle_plate_no: { type: S.STRING(15), allowNull: true },
      is_clamped: { type: S.BOOLEAN, allowNull: false, defaultValue: false },
      penalty_type: { type: S.ENUM(...PENALTY_TYPE), allowNull: false },
      penalty_amount: { type: S.DECIMAL(8, 2), allowNull: false, defaultValue: 0 },
      due_date: { type: S.DATEONLY, allowNull: true },
      penalty_status: { type: S.ENUM(...PENALTY_STATUS), allowNull: false },
      offence_status: { type: S.ENUM(...OFFENCE_STATUS), allowNull: false, defaultValue: 'OPEN' },
      released_by: fk(S, 'user', 'user_id', true),
      released_at: { type: S.DATE, allowNull: true },
      update_remarks: { type: S.STRING(255), allowNull: true },
      created_at: now(S),
      updated_at: { type: S.DATE, allowNull: true },
    });
    await queryInterface.addIndex('offence', ['vehicle_plate_no']);
    await queryInterface.addIndex('offence', ['semester']);

    await queryInterface.createTable('evidence', {
      evidence_id: id,
      offence_id: fk(S, 'offence', 'offence_id'),
      file_path: { type: S.STRING(255), allowNull: false },
      file_type: { type: S.ENUM(...EVIDENCE_FILE_TYPE), allowNull: false },
      uploaded_by: fk(S, 'user', 'user_id'),
      uploaded_at: now(S),
    });

    await queryInterface.createTable('appeal', {
      appeal_id: id,
      offence_id: fk(S, 'offence', 'offence_id'),
      reason: { type: S.TEXT, allowNull: false },
      attachment_path: { type: S.STRING(255), allowNull: true },
      appeal_status: { type: S.ENUM(...APPEAL_STATUS), allowNull: false, defaultValue: 'PENDING' },
      reviewed_by: fk(S, 'user', 'user_id', true),
      review_remarks: { type: S.TEXT, allowNull: true },
      submitted_at: now(S),
      reviewed_at: { type: S.DATE, allowNull: true },
    });

    await queryInterface.createTable('payment', {
      payment_id: id,
      student_id: fk(S, 'student', 'student_id', false, S.STRING(10)),
      total_amount: { type: S.DECIMAL(8, 2), allowNull: false },
      payment_method: { type: S.STRING(30), allowNull: true },
      gateway_session_id: { type: S.STRING(255), allowNull: true },
      payment_status: { type: S.ENUM(...PAYMENT_STATUS), allowNull: false, defaultValue: 'PENDING' },
      paid_at: { type: S.DATE, allowNull: true },
    });
    await queryInterface.addIndex('payment', ['gateway_session_id']);

    await queryInterface.createTable('payment_item', {
      payment_item_id: id,
      payment_id: fk(S, 'payment', 'payment_id'),
      offence_id: fk(S, 'offence', 'offence_id'),
      amount: { type: S.DECIMAL(8, 2), allowNull: false },
    });

    await queryInterface.createTable('receipt', {
      receipt_id: id,
      payment_id: { ...fk(S, 'payment', 'payment_id'), unique: true },
      receipt_no: { type: S.STRING(20), allowNull: false, unique: true },
      file_path: { type: S.STRING(255), allowNull: false },
      issued_at: now(S),
    });

    await queryInterface.createTable('notification', {
      notification_id: id,
      recipient_id: fk(S, 'user', 'user_id'),
      sender_id: fk(S, 'user', 'user_id', true),
      offence_id: fk(S, 'offence', 'offence_id', true),
      title: { type: S.STRING(100), allowNull: false },
      message: { type: S.TEXT, allowNull: false },
      type: { type: S.ENUM(...NOTIFICATION_TYPE), allowNull: false },
      is_read: { type: S.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: now(S),
    });
    await queryInterface.addIndex('notification', ['recipient_id', 'is_read']);
  },

  async down(queryInterface) {
    // Drop in reverse order of the foreign keys.
    const tables = [
      'notification',
      'receipt',
      'payment_item',
      'payment',
      'appeal',
      'evidence',
      'offence',
      'offence_category',
      'vehicle',
      'staff',
      'student',
      'user',
    ];
    for (const table of tables) {
      await queryInterface.dropTable(table);
    }
  },
};
