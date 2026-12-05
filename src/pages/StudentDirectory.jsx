import { memo, useState, useMemo, useCallback, useDeferredValue } from "react";
import { DEMO_STUDENTS, CLASS_SECTIONS, ATTENDANCE_STATUSES, TODAY, getAttendanceStatus, getInitials } from "../data/students";
import { StatusTag, EmptyState, Avatar, Icon, Modal } from "../components/ui";
import { getClassLabel } from "../data/classMaster";
import "../styles/student-forms.css";

// Students added from the form have no demo attendance, so show "Not marked" until it is saved.
function getTodayStatus(attendance, student) {
  if (student.addedOn) {
    const savedStatus = attendance[TODAY] && attendance[TODAY][student.id];
    return savedStatus || "Not marked";
  }
  return getAttendanceStatus(attendance, TODAY, student);
}

// Round photo for students that have one, initials for everyone else
function StudentAvatar({ student, size }) {
  if (student.photos && student.photos[0]) {
    return <img className={size ? "student-photo-avatar student-photo-avatar--" + size : "student-photo-avatar"} src={student.photos[0]} alt="" />;
  }
  return <Avatar initials={getInitials(student.name)} size={size} />;
}

// List of all students with search, filters and a details popup.
function StudentDirectory({ attendance, navigateToPage, addedStudents }) {
  const [searchText, setSearchText] = useState("");
  const [classSectionFilter, setClassSectionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null); // student shown in the details popup
  const deferredSearchText = useDeferredValue(searchText);
  const closeDetailsModal = useCallback(() => setSelectedStudent(null), []);

  // Demo students first, then the ones added from the "Add student" form
  const allStudents = useMemo(() => DEMO_STUDENTS.concat(addedStudents || []), [addedStudents]);
  const classSectionOptions = useMemo(function () {
    const options = CLASS_SECTIONS.slice();
    for (const student of addedStudents || []) if (!options.includes(student.cls)) options.push(student.cls);
    return options;
  }, [addedStudents]);

  const filteredStudents = useMemo(function () {
    const searchWords = deferredSearchText.trim().toLowerCase();
    return allStudents.filter(function (student) {
      const matchesClassSection = classSectionFilter === "" || student.cls === classSectionFilter;
      const matchesStatus = statusFilter === "" || getTodayStatus(attendance, student) === statusFilter;
      const matchesSearch = searchWords === "" || (student.name + " " + student.id).toLowerCase().includes(searchWords);
      return matchesClassSection && matchesStatus && matchesSearch;
    });
  }, [allStudents, attendance, deferredSearchText, classSectionFilter, statusFilter]);

  return (
    <div className="card">
      <div className="section-header">
        <div className="flex-grow">
          <h2>Student directory</h2>
          <div className="text-muted">{filteredStudents.length} of {allStudents.length} students · status is for today</div>
        </div>
        {navigateToPage && (
          <button className="btn btn--gradient" onClick={() => navigateToPage("addStudent")}>
            <Icon name="userPlus" size={16} /> Add student
          </button>
        )}
      </div>

      <div className="flex-row" style={{ marginBottom: 14 }}>
        <div className="input-with-icon" style={{ maxWidth: 260, flex: 1, minWidth: 180 }}>
          <span className="input-icon-leading"><Icon name="search" /></span>
          <input placeholder="Search name or ID" aria-label="Search students" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
        </div>
        <select className="width-small" aria-label="Class" value={classSectionFilter} onChange={(event) => setClassSectionFilter(event.target.value)}>
          <option value="">All classes</option>
          {classSectionOptions.map((classSection) => <option key={classSection}>{classSection}</option>)}
        </select>
        <select className="width-small" aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">All status</option>
          {ATTENDANCE_STATUSES.map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>

      {filteredStudents.length === 0 && <EmptyState title="No students found" hint="Try a different name, class or status." />}

      {filteredStudents.length > 0 && (
        <div className="table-wrapper">
          <table className="table-cards-mobile">
            <thead>
              <tr>
                <th>Student</th><th>ID</th><th>Class</th><th>Roll</th><th>Parent</th><th>Today</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(function (student) {
                return (
                  <tr key={student.id}>
                    <td data-label="Student">
                      <div className="flex-row" style={{ flexWrap: "nowrap" }}>
                        <StudentAvatar student={student} size="small" />
                        {student.name}
                      </div>
                    </td>
                    <td data-label="ID">{student.id}</td>
                    <td data-label="Class">{student.cls}</td>
                    <td data-label="Roll">{student.roll}</td>
                    <td data-label="Parent">{student.parent}</td>
                    <td data-label="Today"><StatusTag status={getTodayStatus(attendance, student)} /></td>
                    <td className="cell-action"><button className="btn btn--small btn--secondary" aria-label={"View " + student.name} onClick={() => setSelectedStudent(student)}>View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Popup with student details */}
      {selectedStudent && (
        <Modal title={selectedStudent.name} onClose={closeDetailsModal}>
          <div className="flex-row">
            <StudentAvatar student={selectedStudent} size="large" />
            <div>
              <h3>{selectedStudent.name}</h3>
              <div className="text-muted">{selectedStudent.id}</div>
            </div>
          </div>
          <p style={{ lineHeight: 1.7 }}>
            {selectedStudent.className !== undefined
              ? getClassLabel(selectedStudent.className) + " – Section " + selectedStudent.section
              : "Class " + selectedStudent.cls[0] + " – Section " + selectedStudent.cls[1]} · Roll {selectedStudent.roll}
            <br />Parent: {selectedStudent.parent}
            <br />Contact: {selectedStudent.phone}
            {selectedStudent.dob && <><br />Born: {selectedStudent.dob}{selectedStudent.gender ? " · " + selectedStudent.gender : ""}{selectedStudent.blood ? " · " + selectedStudent.blood : ""}</>}
            {selectedStudent.address && <><br />Address: {[selectedStudent.address, selectedStudent.city, selectedStudent.pin].filter(Boolean).join(", ")}</>}
          </p>
          {selectedStudent.photos && (
            <div className="student-photo-gallery">
              {selectedStudent.photos.filter(Boolean).map((photo, index) => <img key={index} src={photo} alt={"Photo " + (index + 1) + " of " + selectedStudent.name} />)}
            </div>
          )}
          <div className="flex-row">
            <span className="text-muted">Today</span>
            <StatusTag status={getTodayStatus(attendance, selectedStudent)} />
          </div>
          <div style={{ marginTop: 16 }}>
            <button className="btn" onClick={closeDetailsModal}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default memo(StudentDirectory);
