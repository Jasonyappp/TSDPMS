// Student lookup for the Record Offence form (UC06 steps 1–2): by Student ID,
// or by the plate number of an approved vehicle registration.
const ApiError = require('../utils/ApiError');
const { Student, User, Vehicle, Offence } = require('../models');

async function summary(student) {
  const previousOffences = await Offence.count({
    where: { student_id: student.student_id, offence_status: ['OPEN', 'UNDER_APPEAL', 'RESOLVED'] },
  });
  return {
    student_id: student.student_id,
    full_name: student.user.full_name,
    programme: student.programme,
    faculty: student.faculty,
    status: student.user.status,
    previous_offences: previousOffences,
  };
}

async function findById(studentId) {
  const student = await Student.findByPk(studentId.trim().toUpperCase(), {
    include: [{ model: User, as: 'user' }],
  });
  // UC06 A2
  if (!student) throw ApiError.notFound('No student found with this Student ID');
  return { student: await summary(student) };
}

// Plate numbers are compared without spaces, so "WXY 1234" matches "WXY1234".
function normalisePlate(plate) {
  return plate.replace(/\s+/g, '').toUpperCase();
}

async function findByPlate(plate) {
  const plateNo = normalisePlate(plate);
  const vehicle = await Vehicle.findOne({
    where: { plate_no: plateNo, reg_status: 'APPROVED' },
    include: [{ model: Student, as: 'student', include: [{ model: User, as: 'user' }] }],
  });
  // UC06 A1: no approved registration. The offence can still be recorded
  // with the plate only, and linked to the student later (UC10).
  if (!vehicle) return { student: null, plate_no: plateNo };
  return { student: await summary(vehicle.student), plate_no: plateNo };
}

module.exports = { findById, findByPlate, normalisePlate };
