import { memo, useState, useCallback, useMemo } from "react";
import { STUDENTS_BY_CLASS, CLASSES, STATUS_LIST, TODAY, getStatus, getInitials } from "../data/students";
import { Avatar } from "../components/ui";

// One row of the table. memo() means only the row you click is drawn again.
const StudentRow = memo(function StudentRow({ student, status, onPick }) {
    return (
        <tr>
            <td>{student.roll}</td>
            <td>
                <div className="row" style={{ flexWrap: "nowrap" }}>
                    <Avatar text={getInitials(student.name)} size="sm" />
                    {student.name}
                </div>
            </td>
            <td>
                <div className="seg" role="group" aria-label={"Status of " + student.name}>
                    {STATUS_LIST.map(function (item) {
                        return (
                            <button
                                key={item}
                                data-s={item}
                                aria-pressed={status === item}
                                onClick={() => onPick(student.id, item)}
                            >
                                {item}
                            </button>
                        );
                    })}
                </div>
            </td>
        </tr>
    );
});

// Admin can correct / mark attendance of a class for any date.
function Attendance({ attendance, setAttendance, showMessage }) {
    const [className, setClassName] = useState("5A");
    const [date, setDate] = useState(TODAY);
    // "changes" keeps what the admin clicked but has not saved yet. Example: { STU2026001: "Absent" }
    const [changes, setChanges] = useState({});

    const students = STUDENTS_BY_CLASS[className];

    // Status of every student: the new click if any, otherwise the saved/demo status
    const statusOf = useMemo(function () {
        const map = {};
        for (const s of students) map[s.id] = changes[s.id] || getStatus(attendance, date, s);
        return map;
    }, [students, changes, attendance, date]);

    const counts = useMemo(function () {
        const c = { Present: 0, Absent: 0, Late: 0, "On Leave": 0 };
        for (const s of students) c[statusOf[s.id]]++;
        return c;
    }, [students, statusOf]);

    const changedCount = Object.keys(changes).length;

    const pick = useCallback(function (id, status) {
        setChanges((old) => ({ ...old, [id]: status }));
    }, []);

    function changeClass(newClass) {
        setClassName(newClass);
        setChanges({});
    }

    function changeDate(newDate) {
        // the date box can be typed into, so make sure it is never in the future
        setDate(!newDate || newDate > TODAY ? TODAY : newDate);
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
            savedDay[student.id] = statusOf[student.id];
        }
        setAttendance({ ...attendance, [date]: savedDay });
        setChanges({});
        showMessage("Attendance saved for Class " + className + " on " + date);
    }

    return (
        <div className="card">
            <div className="head">
                <div className="sp">
                    <h2>Mark attendance</h2>
                    <div className="mu">Pick a class and date, set each student's status, then save.</div>
                </div>
            </div>

            <div className="row" style={{ marginBottom: 14 }}>
                <select className="w-m" aria-label="Class" value={className} onChange={(e) => changeClass(e.target.value)}>
                    {CLASSES.map((c) => (
                        <option key={c} value={c}>Class {c[0]} – Section {c[1]}</option>
                    ))}
                </select>
                <input type="date" className="w-m" aria-label="Date" value={date} max={TODAY} onChange={(e) => changeDate(e.target.value)} />
                <span className="sp" />
                <button className="btn s sm" onClick={markAllPresent}>Mark all present</button>
                <button className="btn s sm" onClick={() => setChanges({})} disabled={changedCount === 0}>Reset</button>
                <button className="btn sm" onClick={save}>Save attendance</button>
            </div>

            <div className="legend" style={{ margin: "0 0 10px" }}>
                {STATUS_LIST.map((s) => (
                    <span key={s}><span className="dot" data-s={s} />{s} <b>{counts[s]}</b></span>
                ))}
                <span className="mu" aria-live="polite">{changedCount > 0 ? changedCount + " unsaved change" + (changedCount > 1 ? "s" : "") : "No unsaved changes"}</span>
            </div>

            <div className="tw">
                <table className="stk">
                    <thead>
                        <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                        {students.map((student) => (
                            <StudentRow key={student.id} student={student} status={statusOf[student.id]} onPick={pick} />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default memo(Attendance);
