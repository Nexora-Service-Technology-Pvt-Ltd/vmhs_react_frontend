// ---------- Student data and small helper functions ----------
//
// Naming used in this file:
//   "class section" = class + section written together, example "5A" (class 5, section A).
//   A student object looks like:
//   { id, name, cls: "5A", roll, parent, phone, index }
//   (cls / roll / parent keep their short names because students added from the form
//    are already saved in the browser with these names.)

const DEMO_STUDENT_NAMES = [
  // Class 5A
  "Aarav Sharma", "Ananya Gupta", "Vihaan Verma", "Diya Patel", "Arjun Singh", "Ishita Rao",
  // Class 6B
  "Kabir Mehta", "Saanvi Iyer", "Reyansh Nair", "Myra Kapoor", "Aditya Joshi", "Kiara Bansal",
  // Class 7A
  "Vivaan Malhotra", "Anika Reddy", "Krish Chopra", "Navya Agarwal", "Rohan Das", "Tara Menon",
];

const STUDENTS_PER_CLASS_SECTION = 6;

export const CLASS_SECTIONS = ["5A", "6B", "7A"];
export const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "On Leave"];

// ---------- Dates ----------
// All dates are plain "YYYY-MM-DD" text in the user's LOCAL time zone.
// (The old code used toISOString(), which is UTC, so between 12:00 AM and 5:30 AM
//  in India "today" was still yesterday.)
function padTwoDigits(number) {
  return String(number).padStart(2, "0");
}

// Date object -> "2026-12-03" (local time zone)
export function toIsoDate(date) {
  return date.getFullYear() + "-" + padTwoDigits(date.getMonth() + 1) + "-" + padTwoDigits(date.getDate());
}

// Today's date as text, example: "2026-12-03"
export const TODAY = toIsoDate(new Date());

// Date of "daysBack" days ago, example: getDateDaysAgo(1) = yesterday
export function getDateDaysAgo(daysBack) {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  return toIsoDate(date);
}

// A "YYYY-MM-DD" text is always read as UTC so the weekday never shifts with the time zone.
function parseAsUtcDate(isoDate) {
  return new Date(isoDate + "T00:00:00Z");
}

// "2026-12-03" -> "Thu" (style "short") or "Thursday" (style "long")
export function getWeekdayName(isoDate, style) {
  return parseAsUtcDate(isoDate).toLocaleDateString("en-IN", { weekday: style || "short", timeZone: "UTC" });
}

export function isSunday(isoDate) {
  return parseAsUtcDate(isoDate).getUTCDay() === 0;
}

// "2026-12-03" -> "3 Dec 2026"
export function formatReadableDate(isoDate) {
  return parseAsUtcDate(isoDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// ---------- Students ----------
// Build the demo student list (6 students in every class section)
export const DEMO_STUDENTS = DEMO_STUDENT_NAMES.map(function (name, index) {
  return {
    id: "STU2026" + String(index + 1).padStart(3, "0"),
    name: name,
    cls: CLASS_SECTIONS[Math.floor(index / STUDENTS_PER_CLASS_SECTION)],
    roll: (index % STUDENTS_PER_CLASS_SECTION) + 12,
    parent: "Mr. " + name.split(" ")[1] + " Sr.",
    phone: "+91 98" + String(10000000 + index * 377311).slice(0, 8),
    index: index,
  };
});
DEMO_STUDENTS[0].parent = "Rajesh Sharma";

// Ready-made lookups so pages do not filter the same list again and again
export const STUDENTS_BY_CLASS_SECTION = {};
for (const classSection of CLASS_SECTIONS) {
  STUDENTS_BY_CLASS_SECTION[classSection] = DEMO_STUDENTS.filter((student) => student.cls === classSection);
}
export const STUDENTS_BY_ID = {};
for (const student of DEMO_STUDENTS) STUDENTS_BY_ID[student.id] = student;

// "Aarav Sharma" -> "AS"
export function getInitials(name) {
  return name
    .split(" ")
    .map(function (word) {
      return word[0];
    })
    .join("");
}

// Present and Late both count as "came to school"
export function countsAsPresent(status) {
  return status === "Present" || status === "Late";
}

// Demo data: gives a fixed status for a student on a date (until real API is added)
function getDemoStatus(studentIndex, isoDate) {
  const dayOfMonth = Number(isoDate.slice(8, 10));
  const pseudoRandomNumber = (studentIndex * 7 + dayOfMonth * 3) % 17;
  if (pseudoRandomNumber === 0) return "Absent";
  if (pseudoRandomNumber === 5) return "Late";
  if (pseudoRandomNumber === 9 && studentIndex % 2 === 1) return "On Leave";
  return "Present";
}

// Status of one student on one date.
// "attendance" holds the attendance saved by the admin: { "2026-12-03": { STU2026001: "Absent" } }
// If nothing is saved, demo data is used.
export function getAttendanceStatus(attendance, isoDate, student) {
  const savedDay = attendance[isoDate];
  if (savedDay && savedDay[student.id]) {
    return savedDay[student.id];
  }
  return getDemoStatus(student.index, isoDate);
}

// true when the admin has saved attendance for every student of the class section on that date
export function isClassAttendanceSaved(attendance, classSection, isoDate) {
  const savedDay = attendance[isoDate];
  if (!savedDay) return false;
  return STUDENTS_BY_CLASS_SECTION[classSection].every((student) => savedDay[student.id]);
}

// Numbers for one class section on one date (present, late, absent, leave, percent)
export function getClassAttendanceSummary(attendance, classSection, isoDate) {
  const students = STUDENTS_BY_CLASS_SECTION[classSection];
  let present = 0;
  let late = 0;
  let absent = 0;
  let leave = 0;
  for (const student of students) {
    const status = getAttendanceStatus(attendance, isoDate, student);
    if (status === "Present") present++;
    if (status === "Late") late++;
    if (status === "Absent") absent++;
    if (status === "On Leave") leave++;
  }
  return {
    total: students.length,
    present: present,
    late: late,
    absent: absent,
    leave: leave,
    percent: students.length ? Math.round(((present + late) / students.length) * 100) : 0,
  };
}
