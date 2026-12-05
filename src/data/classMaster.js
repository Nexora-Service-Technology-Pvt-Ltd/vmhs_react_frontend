// ---------- Class & Section master ----------
// "sections" is the pool of sections the school uses (A, B, C ...).
// Every class links to the sections it really has, example: Class 5 -> A, B.
// The first time the app opens, it starts with the classes already used in the demo data.

export const DEFAULT_CLASS_MASTER = {
  sections: ["A", "B"],
  classes: [
    { id: "c5", name: "5", sections: ["A"] },
    { id: "c6", name: "6", sections: ["B"] },
    { id: "c7", name: "7", sections: ["A"] },
  ],
};

// "5" -> "Class 5", "Nursery" -> "Nursery"
export function getClassLabel(className) {
  return /^\d+$/.test(className) ? "Class " + className : className;
}

// Short text for the big badge: "5" -> "5", "Nursery" -> "NU"
export function getClassBadgeText(className) {
  return /^\d{1,3}$/.test(className) ? className : className.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
}

// Demo students only have cls = "5A" (class + section together).
// Students added from the form also carry separate className + section fields.
// (The field is still called "cls" because it is already saved in users' browsers.)
export function getStudentClassName(student) {
  return student.className !== undefined ? student.className : student.cls.slice(0, -1);
}
export function getStudentSectionName(student) {
  return student.section !== undefined ? student.section : student.cls.slice(-1);
}

// Trim and collapse spaces: "  Class   8 " -> "Class 8"
export function normalizeWhitespace(text) {
  return text.trim().replace(/\s+/g, " ");
}
