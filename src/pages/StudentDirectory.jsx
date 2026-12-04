import { memo, useState, useMemo, useCallback, useDeferredValue } from "react";
import { STUDENTS, CLASSES, STATUS_LIST, TODAY, getStatus, getInitials } from "../data/students";
import { StatusTag, EmptyBox, Avatar, Icon, Modal } from "../components/ui";
import { classLabel } from "../data/master";
import "../styles/premium.css";

// Students added from the form have no demo attendance, so show "Not marked" until it is saved.
function statusOf(attendance, student) {
  if (student.addedOn) {
    const saved = attendance[TODAY] && attendance[TODAY][student.id];
    return saved || "Not marked";
  }
  return getStatus(attendance, TODAY, student);
}

// Round photo for students that have one, initials for everyone else
function StudentFace({ student, size }) {
  if (student.photos && student.photos[0]) {
    return <img className={size ? "pm-av " + size : "pm-av"} src={student.photos[0]} alt="" />;
  }
  return <Avatar text={getInitials(student.name)} size={size} />;
}

// List of all students with search, filters and a details popup.
function StudentDirectory({ attendance, goToPage, extraStudents }) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [openStudent, setOpenStudent] = useState(null); // student shown in the popup
  const deferredSearch = useDeferredValue(search);
  const closePopup = useCallback(() => setOpenStudent(null), []);

  // Demo students first, then the ones added from the "Add student" form
  const everyone = useMemo(() => STUDENTS.concat(extraStudents || []), [extraStudents]);
  const classOptions = useMemo(function () {
    const list = CLASSES.slice();
    for (const s of extraStudents || []) if (!list.includes(s.cls)) list.push(s.cls);
    return list;
  }, [extraStudents]);

  const students = useMemo(function () {
    const q = deferredSearch.trim().toLowerCase();
    return everyone.filter(function (s) {
      const classOk = classFilter === "" || s.cls === classFilter;
      const statusOk = statusFilter === "" || statusOf(attendance, s) === statusFilter;
      const searchOk = q === "" || (s.name + " " + s.id).toLowerCase().includes(q);
      return classOk && statusOk && searchOk;
    });
  }, [everyone, attendance, deferredSearch, classFilter, statusFilter]);

  return (
    <div className="card">
      <div className="head">
        <div className="sp">
          <h2>Student directory</h2>
          <div className="mu">{students.length} of {everyone.length} students · status is for today</div>
        </div>
        {goToPage && (
          <button className="btn pm-cta" onClick={() => goToPage("addStudent")}>
            <Icon name="userplus" size={16} /> Add student
          </button>
        )}
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <div className="fx" style={{ maxWidth: 260, flex: 1, minWidth: 180 }}>
          <span className="lead"><Icon name="search" /></span>
          <input placeholder="Search name or ID" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="w-s" aria-label="Class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
          <option value="">All classes</option>
          {classOptions.map((c) => <option key={c}>{c}</option>)}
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
                        <StudentFace student={s} size="sm" />
                        {s.name}
                      </div>
                    </td>
                    <td>{s.id}</td>
                    <td>{s.cls}</td>
                    <td>{s.roll}</td>
                    <td>{s.parent}</td>
                    <td><StatusTag status={statusOf(attendance, s)} /></td>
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
            <StudentFace student={openStudent} size="lg" />
            <div>
              <h3>{openStudent.name}</h3>
              <div className="mu">{openStudent.id}</div>
            </div>
          </div>
          <p style={{ lineHeight: 1.7 }}>
            {openStudent.className !== undefined
              ? classLabel(openStudent.className) + " – Section " + openStudent.section
              : "Class " + openStudent.cls[0] + " – Section " + openStudent.cls[1]} · Roll {openStudent.roll}
            <br />Parent: {openStudent.parent}
            <br />Contact: {openStudent.phone}
            {openStudent.dob && <><br />Born: {openStudent.dob}{openStudent.gender ? " · " + openStudent.gender : ""}{openStudent.blood ? " · " + openStudent.blood : ""}</>}
            {openStudent.address && <><br />Address: {[openStudent.address, openStudent.city, openStudent.pin].filter(Boolean).join(", ")}</>}
          </p>
          {openStudent.photos && (
            <div className="pm-gallery">
              {openStudent.photos.filter(Boolean).map((p, i) => <img key={i} src={p} alt={"Photo " + (i + 1) + " of " + openStudent.name} />)}
            </div>
          )}
          <div className="row">
            <span className="mu">Today</span>
            <StatusTag status={statusOf(attendance, openStudent)} />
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
