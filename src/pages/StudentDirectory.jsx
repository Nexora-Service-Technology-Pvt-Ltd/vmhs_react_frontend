import { memo, useState, useMemo, useCallback, useDeferredValue } from "react";
import { STUDENTS, CLASSES, STATUS_LIST, TODAY, getStatus, getInitials } from "../data/students";
import { StatusTag, EmptyBox, Avatar, Icon, Modal } from "../components/ui";

// List of all students with search, filters and a details popup.
function StudentDirectory({ attendance }) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [openStudent, setOpenStudent] = useState(null); // student shown in the popup
  const deferredSearch = useDeferredValue(search);
  const closePopup = useCallback(() => setOpenStudent(null), []);

  const students = useMemo(function () {
    const q = deferredSearch.trim().toLowerCase();
    return STUDENTS.filter(function (s) {
      const classOk = classFilter === "" || s.cls === classFilter;
      const statusOk = statusFilter === "" || getStatus(attendance, TODAY, s) === statusFilter;
      const searchOk = q === "" || (s.name + " " + s.id).toLowerCase().includes(q);
      return classOk && statusOk && searchOk;
    });
  }, [attendance, deferredSearch, classFilter, statusFilter]);

  return (
    <div className="card">
      <div className="head">
        <div className="sp">
          <h2>Student directory</h2>
          <div className="mu">{students.length} of {STUDENTS.length} students · status is for today</div>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <div className="fx" style={{ maxWidth: 260, flex: 1, minWidth: 180 }}>
          <span className="lead"><Icon name="search" /></span>
          <input placeholder="Search name or ID" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="w-s" aria-label="Class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="">All classes</option>
          {CLASSES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="w-s" aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All status</option>
          {STATUS_LIST.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {students.length === 0 && <EmptyBox text="No students found" hint="Try a different name, class or status." />}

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
                      <div className="row" style={{ flexWrap: "nowrap" }}>
                        <Avatar text={getInitials(s.name)} size="sm" />
                        {s.name}
                      </div>
                    </td>
                    <td>{s.id}</td>
                    <td>{s.cls}</td>
                    <td>{s.roll}</td>
                    <td>{s.parent}</td>
                    <td><StatusTag status={getStatus(attendance, TODAY, s)} /></td>
                    <td><button className="btn sm s" aria-label={"View " + s.name} onClick={() => setOpenStudent(s)}>View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Popup with student details */}
      {openStudent && (
        <Modal title={openStudent.name} onClose={closePopup}>
          <div className="row">
            <Avatar text={getInitials(openStudent.name)} size="lg" />
            <div>
              <h3>{openStudent.name}</h3>
              <div className="mu">{openStudent.id}</div>
            </div>
          </div>
          <p style={{ lineHeight: 1.7 }}>
            Class {openStudent.cls[0]} – Section {openStudent.cls[1]} · Roll {openStudent.roll}
            <br />Parent: {openStudent.parent}
            <br />Contact: {openStudent.phone}
          </p>
          <div className="row">
            <span className="mu">Today</span>
            <StatusTag status={getStatus(attendance, TODAY, openStudent)} />
          </div>
          <div style={{ marginTop: 16 }}>
            <button className="btn" onClick={closePopup}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default memo(StudentDirectory);
