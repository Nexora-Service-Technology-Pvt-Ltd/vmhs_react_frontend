import { useState } from "react";
import { STUDENTS, CLASSES, STATUS_LIST, TODAY, getStatus, getInitials } from "../data/students";
import { StatusTag, EmptyBox } from "../components/ui";

// List of all students with search, filters and a details popup.
export default function StudentDirectory({ attendance }) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [openStudent, setOpenStudent] = useState(null); // student shown in the popup

  const students = STUDENTS.filter(function (s) {
    const classOk = classFilter === "" || s.cls === classFilter;
    const statusOk = statusFilter === "" || getStatus(attendance, TODAY, s) === statusFilter;
    const text = (s.name + s.id).toLowerCase();
    const searchOk = search === "" || text.includes(search.toLowerCase());
    return classOk && statusOk && searchOk;
  });

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Student Directory</h2>

      <div className="row" style={{ marginBottom: 12 }}>
        <input style={{ maxWidth: 240 }} placeholder="Search student…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select style={{ maxWidth: 150 }} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="">All classes</option>
          {CLASSES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select style={{ maxWidth: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All status</option>
          {STATUS_LIST.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {students.length === 0 && <EmptyBox text="No students found" />}

      {students.length > 0 && (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>ID</th><th>Class</th><th>Roll</th><th>Parent</th><th>Today</th><th></th>
              </tr>
            </thead>
            <tbody>
              {students.map(function (s) {
                return (
                  <tr key={s.id}>
                    <td>
                      <span className="av" style={{ width: 30, height: 30, fontSize: 12, marginRight: 8 }}>{getInitials(s.name)}</span>
                      {s.name}
                    </td>
                    <td>{s.id}</td>
                    <td>{s.cls}</td>
                    <td>{s.roll}</td>
                    <td>{s.parent}</td>
                    <td><StatusTag status={getStatus(attendance, TODAY, s)} /></td>
                    <td><button className="btn sm s" onClick={() => setOpenStudent(s)}>View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Popup with student details */}
      {openStudent && (
        <div className="mod" onClick={() => setOpenStudent(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <span className="av" style={{ width: 60, height: 60 }}>{getInitials(openStudent.name)}</span>
              <div>
                <h3 style={{ margin: 0 }}>{openStudent.name}</h3>
                <div className="mu">{openStudent.id}</div>
              </div>
            </div>
            <p>
              Class {openStudent.cls} · Roll {openStudent.roll}
              <br />Parent: {openStudent.parent}
              <br />Contact: {openStudent.phone}
            </p>
            <StatusTag status={getStatus(attendance, TODAY, openStudent)} />
            <div style={{ marginTop: 14 }}>
              <button className="btn" onClick={() => setOpenStudent(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}