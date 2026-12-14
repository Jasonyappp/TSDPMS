// In-app notifications (NOTIFICATION table). The student sees them in
// "Notifications" (UC16, Sprint 3); for now they are only stored.
const { Notification, Student } = require('../models');

// Notifies the student of an offence. Offences without a student (vehicle
// not yet identified, UC06 A1) notify nobody.
async function notifyStudentOfOffence(offence, { title, message, senderId }, transaction) {
  if (!offence.student_id) return null;
  const student = await Student.findByPk(offence.student_id, { transaction });
  if (!student) return null;
  return Notification.create(
    {
      recipient_id: student.user_id,
      sender_id: senderId ?? null,
      offence_id: offence.offence_id,
      title,
      message,
      type: 'OFFENCE',
    },
    { transaction }
  );
}

module.exports = { notifyStudentOfOffence };
