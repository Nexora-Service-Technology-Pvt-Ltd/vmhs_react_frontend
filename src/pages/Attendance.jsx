import { useState } from "react";
import { STUDENTS, CLASSES, STATUS_LIST, TODAY, getStatus, getInitials } from "../data/students";
import { STATUS_COLORS } from "../components/ui";

// Admin can correct / mark attendance of a class for any date.
export default function Attendance({ attendance, setAttendance, showMessage }) {
  const [className, setClassName] = useState("5A");
  const [date, setDate] = useState(TODAY);
  // "changes" keeps what the admin clicked but has not saved yet. Example: { STU2026001: "Absent" }
  const [changes, setChanges] = useState({});

  const students = STUDENTS.filter((s) => s.cls === className);

  // Status to show: the new click if any, otherwise the saved/demo status
  function currentStatus(student) {
    return changes[student.id] || getStatus(attendance, date, student);
  }

  function changeClass(newClass) {
    setClassName(newClass);
    setChanges({});
  }

  function changeDate(newDate) {
    setDate(newDate || TODAY);
    setChanges({});
  }

  function markAllPresent() {
    const all = {};
    for (const student of students) all[student.id] = "Present";
    setChanges(all);
  }

  function save() {
    const savedDay = { ...attendance[date] };
    for (const student of students) {
      savedDay[student.id] = currentStatus(student);
    }
    setAttendance({ ...attendance, [date]: savedDay });
    setChanges({});
    showMessage("Attendance saved for Class " + className + " · " + date);
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Mark Attendance</h2>

      <div className="row" style={{ marginBottom: 12 }}>
        <select style={{ maxWidth: 190 }} value={className} onChange={(e) => changeClass(e.target.value)}>
          {CLASSES.map((c) => (
            <option key={c} value={c}>Class {c[0]}th – Section {c[1]}</option>
          ))}
        </select>
        <input type="date" style={{ maxWidth: 170 }} value={date} max={TODAY} onChange={(e) => changeDate(e.target.value)} />
        <span className="sp" />
        <button className="btn s sm" onClick={markAllPresent}>Mark All Present</button>
        <button className="btn s sm" onClick={() => setChanges({})}>Reset</button>
        <button className="btn sm" onClick={save}>Save Attendance</button>
      </div>

      <div className="tw">
        <table>
          <thead>
            <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
          </thead>
          <tbody>
            {students.map(function (student) {
              return (
                <tr key={student.id}>
                  <td>{student.roll}</td>
                  <td>
                    <span className="av" style={{ width: 30, height: 30, fontSize: 12, marginRight: 8 }}>
                      {getInitials(student.name)}
                    </span>
                    {student.name}
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {STATUS_LIST.map(function (status) {
                        const isSelected = currentStatus(student) === status;
                        return (
                          <button
                            key={status}
                            className={isSelected ? "btn sm" : "btn s sm"}
                            style={isSelected ? { background: STATUS_COLORS[status] } : {}}
                            onClick={() => setChanges({ ...changes, [student.id]: status })}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}