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

// Today's date as text, example: "2026-12-02"
export const TODAY = new Date().toISOString().slice(0, 10);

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

// Date of "n" days ago, example: daysAgo(1) = yesterday
export function daysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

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
  const h = (studentIndex * 7 + new Date(date).getDate() * 3) % 17;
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

// Numbers for one class on one date (present, late, absent, leave, percent)
export function getClassSummary(attendance, className, date) {
  const students = STUDENTS.filter(function (s) {
    return s.cls === className;
  });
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
    percent: Math.round(((present + late) / students.length) * 100),
  };
}