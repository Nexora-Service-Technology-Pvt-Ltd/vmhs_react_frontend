import { memo, useState, useMemo, useDeferredValue } from "react";
import { STUDENTS, STUDENT_BY_ID, CLASSES, STATUS_LIST, getStatus, daysAgo, weekdayName, isSunday, prettyDate, getInitials, isPresent } from "../data/students";
import { StatusTag, EmptyBox, Icon, Avatar, STATUS_COLORS } from "../components/ui";

// One student in the left list. memo() keeps the other 17 buttons still when you click one.
const StudentButton = memo(function StudentButton({ student, active, onPick }) {
    return (
        <button className={active ? "nv on" : "nv"} aria-current={active ? "true" : undefined} onClick={() => onPick(student.id)}>
            <Avatar text={getInitials(student.name)} size="sm" />
            <span style={{ textAlign: "left" }}>
                {student.name}
                <div style={{ fontSize: 11, opacity: 0.8 }}>{student.cls} · {student.id}</div>
            </span>
        </button>
    );
});

// Student wise attendance: pick a student on the left, see the record on the right.
function StudentAttendance({ attendance }) {
    const [search, setSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [selectedId, setSelectedId] = useState(STUDENTS[0].id);
    const [days, setDays] = useState(30);
    const [statusFilter, setStatusFilter] = useState("");

    // Typing stays instant; the list catches up a moment later
    const deferredSearch = useDeferredValue(search);

    // Students shown in the left list
    const studentList = useMemo(function () {
        const q = deferredSearch.trim().toLowerCase();
        return STUDENTS.filter(function (s) {
            const classOk = classFilter === "" || s.cls === classFilter;
            const searchOk = q === "" || (s.name + " " + s.id).toLowerCase().includes(q);
            return classOk && searchOk;
        });
    }, [deferredSearch, classFilter]);

    const student = STUDENT_BY_ID[selectedId];

    // Attendance rows for the last "days" days (Sundays are skipped)
    const rows = useMemo(function () {
        const list = [];
        for (let i = 0; i < days; i++) {
            const date = daysAgo(i);
            if (isSunday(date)) continue;

            const status = getStatus(attendance, date, student);
            let checkIn = "—";
            if (status === "Present") checkIn = "07:52";
            if (status === "Late") checkIn = "08:42";

            list.push({ date: date, day: weekdayName(date, "long"), status: status, checkIn: checkIn });
        }
        return list;
    }, [attendance, student, days]);

    // Count each status and the attendance rate
    const { counts, percent } = useMemo(function () {
        const c = {};
        for (const status of STATUS_LIST) c[status] = 0;
        let came = 0;
        for (const row of rows) {
            c[row.status]++;
            if (isPresent(row.status)) came++;
        }
        return { counts: c, percent: rows.length ? Math.round((came / rows.length) * 100) : 0 };
    }, [rows]);

    // Rows after applying the status filter
    const shownRows = useMemo(() => rows.filter((row) => statusFilter === "" || row.status === statusFilter), [rows, statusFilter]);

    return (
        <div className="split">
            {/* ----- Left: list of students ----- */}
            <div className="card">
                <h3 style={{ marginBottom: 12 }}>Students</h3>

                <div className="fx" style={{ marginBottom: 8 }}>
                    <span className="lead"><Icon name="search" /></span>
                    <input placeholder="Search name or ID" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>

                <select style={{ marginBottom: 10 }} aria-label="Class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                    <option value="">All classes &amp; sections</option>
                    {CLASSES.map((c) => (
                        <option key={c} value={c}>Class {c[0]} – Section {c[1]}</option>
                    ))}
                </select>

                <div style={{ maxHeight: 460, overflowY: "auto" }}>
                    {studentList.length === 0 && <EmptyBox text="No students found" hint="Try a different name or class." />}
                    {studentList.map((s) => (
                        <StudentButton key={s.id} student={s} active={s.id === selectedId} onPick={setSelectedId} />
                    ))}
                </div>
            </div>

            {/* ----- Right: record of the selected student ----- */}
            <div className="stack">
                {/* Profile */}
                <div className="card">
                    <div className="row">
                        <Avatar text={getInitials(student.name)} size="lg" />
                        <div className="sp" style={{ minWidth: 200 }}>
                            <h2>{student.name}</h2>
                            <div className="mu">{student.id} · Class {student.cls[0]} – Section {student.cls[1]} · Roll {student.roll}</div>
                            <div className="mu">Parent: {student.parent} · {student.phone}</div>
                        </div>
                        <select className="w-m" aria-label="Period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                            <option value={30}>Last 30 days</option>
                            <option value={60}>Last 60 days</option>
                            <option value={90}>Last 90 days</option>
                        </select>
                    </div>
                </div>

                {/* Summary numbers */}
                <div className="card">
                    <div className="row" style={{ gap: 24 }}>
                        <div style={{ textAlign: "center", minWidth: 120 }}>
                            <div className="stat" style={{ fontSize: 40 }}>{percent}%</div>
                            <div className="mu">Attendance rate</div>
                        </div>
                        <div className="g2" style={{ flex: 1 }}>
                            {STATUS_LIST.map(function (status) {
                                return (
                                    <div key={status} className="row" style={{ flexWrap: "nowrap" }}>
                                        <span className="dot" style={{ background: STATUS_COLORS[status], margin: 0 }} />
                                        <span className="sp">{status}</span>
                                        <b style={{ fontSize: 20 }}>{counts[status]}</b>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* One small coloured box per day (oldest first) */}
                    <h3 style={{ margin: "18px 0 10px" }}>Daily pattern</h3>
                    <div className="days">
                        {[...rows].reverse().map(function (row) {
                            return <i key={row.date} title={prettyDate(row.date) + " · " + row.status} style={{ background: STATUS_COLORS[row.status] }} />;
                        })}
                    </div>
                </div>

                {/* History table */}
                <div className="card">
                    <div className="head" style={{ marginBottom: 8 }}>
                        <h3 className="sp">Attendance history</h3>
                        <select className="w-m" aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="">All status</option>
                            {STATUS_LIST.map((s) => <option key={s}>{s}</option>)}
                        </select>
                    </div>

                    {shownRows.length === 0 && <EmptyBox text="No records match this filter" hint="Choose “All status” to see every day." />}
                    {shownRows.length > 0 && (
                        <div className="tw scroll-y">
                            <table>
                                <thead>
                                    <tr><th>Date</th><th>Day</th><th>Check-in</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {shownRows.map(function (row) {
                                        return (
                                            <tr key={row.date}>
                                                <td>{row.date}</td>
                                                <td>{row.day}</td>
                                                <td>{row.checkIn}</td>
                                                <td><StatusTag status={row.status} /></td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default memo(StudentAttendance);
