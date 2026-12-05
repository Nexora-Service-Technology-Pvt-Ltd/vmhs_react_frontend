import { memo, useState, useCallback, useMemo } from "react";
import { STUDENTS_BY_CLASS_SECTION, CLASS_SECTIONS, ATTENDANCE_STATUSES, TODAY, getAttendanceStatus, getInitials } from "../data/students";
import { Avatar } from "../components/ui";

// One row of the table. memo() means only the row you click is drawn again.
const AttendanceRow = memo(function AttendanceRow({ student, status, onStatusChange }) {
    return (
        <tr>
            <td>{student.roll}</td>
            <td>
                <div className="flex-row" style={{ flexWrap: "nowrap" }}>
                    <Avatar initials={getInitials(student.name)} size="small" />
                    {student.name}
                </div>
            </td>
            <td>
                <div className="status-toggle-group" role="group" aria-label={"Status of " + student.name}>
                    {ATTENDANCE_STATUSES.map(function (statusOption) {
                        return (
                            <button
                                key={statusOption}
                                data-status={statusOption}
                                aria-pressed={status === statusOption}
                                onClick={() => onStatusChange(student.id, statusOption)}
                            >
                                {statusOption}
                            </button>
                        );
                    })}
                </div>
            </td>
        </tr>
    );
});

// Admin can correct / mark attendance of a class section for any date.
function MarkAttendance({ attendance, setAttendance, showToast }) {
    const [classSection, setClassSection] = useState("5A");
    const [date, setDate] = useState(TODAY);
    // "unsavedChanges" keeps what the admin clicked but has not saved yet. Example: { STU2026001: "Absent" }
    const [unsavedChanges, setUnsavedChanges] = useState({});

    const students = STUDENTS_BY_CLASS_SECTION[classSection];

    // Status of every student: the new click if any, otherwise the saved/demo status
    const statusByStudentId = useMemo(function () {
        const statuses = {};
        for (const student of students) {
            statuses[student.id] = unsavedChanges[student.id] || getAttendanceStatus(attendance, date, student);
        }
        return statuses;
    }, [students, unsavedChanges, attendance, date]);

    const statusCounts = useMemo(function () {
        const counts = { Present: 0, Absent: 0, Late: 0, "On Leave": 0 };
        for (const student of students) counts[statusByStudentId[student.id]]++;
        return counts;
    }, [students, statusByStudentId]);

    const unsavedChangeCount = Object.keys(unsavedChanges).length;

    // Called when the admin clicks a status button in a row
    const handleStatusChange = useCallback(function (studentId, newStatus) {
        setUnsavedChanges((previousChanges) => ({ ...previousChanges, [studentId]: newStatus }));
    }, []);

    function handleClassSectionChange(newClassSection) {
        setClassSection(newClassSection);
        setUnsavedChanges({});
    }

    function handleDateChange(newDate) {
        // the date box can be typed into, so make sure it is never in the future
        setDate(!newDate || newDate > TODAY ? TODAY : newDate);
        setUnsavedChanges({});
    }

    function markAllPresent() {
        const allPresent = {};
        for (const student of students) allPresent[student.id] = "Present";
        setUnsavedChanges(allPresent);
    }

    function saveAttendance() {
        const savedDay = { ...attendance[date] };
        for (const student of students) {
            savedDay[student.id] = statusByStudentId[student.id];
        }
        setAttendance({ ...attendance, [date]: savedDay });
        setUnsavedChanges({});
        showToast("Attendance saved for Class " + classSection + " on " + date);
    }

    return (
        <div className="card">
            <div className="section-header">
                <div className="flex-grow">
                    <h2>Mark attendance</h2>
                    <div className="text-muted">Pick a class and date, set each student's status, then save.</div>
                </div>
            </div>

            <div className="flex-row attendance-toolbar" style={{ marginBottom: 14 }}>
                <select className="width-medium" aria-label="Class" value={classSection} onChange={(event) => handleClassSectionChange(event.target.value)}>
                    {CLASS_SECTIONS.map((option) => (
                        <option key={option} value={option}>Class {option[0]} – Section {option[1]}</option>
                    ))}
                </select>
                <input type="date" className="width-medium" aria-label="Date" value={date} max={TODAY} onChange={(event) => handleDateChange(event.target.value)} />
                <span className="flex-grow" />
                <button className="btn btn--secondary btn--small" onClick={markAllPresent}>Mark all present</button>
                <button className="btn btn--secondary btn--small" onClick={() => setUnsavedChanges({})} disabled={unsavedChangeCount === 0}>Reset</button>
                <button className="btn btn--small" onClick={saveAttendance}>Save attendance</button>
            </div>

            <div className="status-legend" style={{ margin: "0 0 10px" }}>
                {ATTENDANCE_STATUSES.map((status) => (
                    <span key={status}><span className="legend-dot" data-status={status} />{status} <b>{statusCounts[status]}</b></span>
                ))}
                <span className="text-muted" aria-live="polite">{unsavedChangeCount > 0 ? unsavedChangeCount + " unsaved change" + (unsavedChangeCount > 1 ? "s" : "") : "No unsaved changes"}</span>
            </div>

            <div className="table-wrapper">
                <table className="table-stacked-mobile">
                    <thead>
                        <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        {students.map((student) => (
                            <AttendanceRow key={student.id} student={student} status={statusByStudentId[student.id]} onStatusChange={handleStatusChange} />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default memo(MarkAttendance);
