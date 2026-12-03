// ---------- Student data and small helper functions ----------

const NAMES = [
  // Class 5A
  "Aarav Sharma", "Ananya Gupta", "Vihaan Verma", "Diya Patel", "Arjun Singh", "Ishita Rao",
  // Class 6B
  "Kabir Mehta", "Saanvi Iyer", "Reyansh Nair", "Myra Kapoor", "Aditya Joshi", "Kiara Bansal",
  // Class 7A
  "Vivaan Malhotra", "Anika Reddy", "Krish Chopra", "Navya Agarwal", "Rohan Das", "Tara Menon",
];

export const CLASSES = ["5A", "6B", "7A"];
export const STATUS_LIST = ["Present", "Absent", "Late", "On Leave"];

// ---------- Dates ----------
// All dates are plain "YYYY-MM-DD" text in the user's LOCAL time zone.
// (The old code used toISOString(), which is UTC, so between 12:00 AM and 5:30 AM
//  in India "today" was still yesterday.)
function pad(n) {
  return String(n).padStart(2, "0");
}

export function toISO(date) {
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

// Today's date as text, example: "2026-12-03"
export const TODAY = toISO(new Date());

// Date of "n" days ago, example: daysAgo(1) = yesterday
export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISO(d);
}

// A "YYYY-MM-DD" text is always read as UTC so the weekday never shifts with the time zone.
function asUTC(date) {
  return new Date(date + "T00:00:00Z");
}

// "2026-12-03" -> "Thu" (style "short") or "Thursday" (style "long")
export function weekdayName(date, style) {
  return asUTC(date).toLocaleDateString("en-IN", { weekday: style || "short", timeZone: "UTC" });
}

export function isSunday(date) {
  return asUTC(date).getUTCDay() === 0;
}

// "2026-12-03" -> "3 Dec 2026"
export function prettyDate(date) {
  return asUTC(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// ---------- Students ----------
// Build the student list (6 students in every class)
export const STUDENTS = NAMES.map(function (name, index) {
  return {
    id: "STU2026" + String(index + 1).padStart(3, "0"),
    name: name,
    cls: CLASSES[Math.floor(index / 6)],
    roll: (index % 6) + 12,
    parent: "Mr. " + name.split(" ")[1] + " Sr.",
    phone: "+91 98" + String(10000000 + index * 377311).slice(0, 8),
    index: index,
  };
});
STUDENTS[0].parent = "Rajesh Sharma";

// Ready-made lookups so pages do not filter the same list again and again
export const STUDENTS_BY_CLASS = {};
for (const className of CLASSES) {
  STUDENTS_BY_CLASS[className] = STUDENTS.filter((s) => s.cls === className);
}
export const STUDENT_BY_ID = {};
for (const s of STUDENTS) STUDENT_BY_ID[s.id] = s;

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
export function isPresent(status) {
  return status === "Present" || status === "Late";
}

// Demo data: gives a fixed status for a student on a date (until real API is added)
function demoStatus(studentIndex, date) {
  const day = Number(date.slice(8, 10));
  const h = (studentIndex * 7 + day * 3) % 17;
  if (h === 0) return "Absent";
  if (h === 5) return "Late";
  if (h === 9 && studentIndex % 2 === 1) return "On Leave";
  return "Present";
}

// Status of one student on one date.
// "attendance" holds the attendance saved by the admin. If nothing is saved, demo data is used.
export function getStatus(attendance, date, student) {
  const savedDay = attendance[date];
  if (savedDay && savedDay[student.id]) {
    return savedDay[student.id];
  }
  return demoStatus(student.index, date);
}

// true when the admin has saved attendance for every student of the class on that date
export function isClassSaved(attendance, className, date) {
  const savedDay = attendance[date];
  if (!savedDay) return false;
  return STUDENTS_BY_CLASS[className].every((s) => savedDay[s.id]);
}

// Numbers for one class on one date (present, late, absent, leave, percent)
export function getClassSummary(attendance, className, date) {
  const students = STUDENTS_BY_CLASS[className];
  let present = 0;
  let late = 0;
  let absent = 0;
  let leave = 0;
  for (const student of students) {
    const status = getStatus(attendance, date, student);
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
