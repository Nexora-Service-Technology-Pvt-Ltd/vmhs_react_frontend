import { useState } from "react";
import { STUDENTS, CLASSES, STATUS_LIST, getStatus, daysAgo, getInitials, isPresent } from "../data/students";
import { StatusTag, EmptyBox, Icon, STATUS_COLORS } from "../components/ui";

// Student wise attendance: pick a student on the left, see the record on the right.
export default function StudentAttendance({ attendance }) {
    const [search, setSearch] = useState("");
    const [classFilter, setClassFilter] = useState("");
    const [selectedId, setSelectedId] = useState(STUDENTS[0].id);
    const [days, setDays] = useState(30);
    const [statusFilter, setStatusFilter] = useState("");

    // Students shown in the left list
    const studentList = STUDENTS.filter(function (s) {
        const classOk = classFilter === "" || s.cls === classFilter;
        const text = (s.name + s.id).toLowerCase();
        const searchOk = search === "" || text.includes(search.toLowerCase());
        return classOk && searchOk;
    });

    const student = STUDENTS.find((s) => s.id === selectedId);

    // Attendance rows for the last "days" days (Sundays are skipped)
    const rows = [];
    for (let i = 0; i < days; i++) {
        const date = daysAgo(i);
        const dayDate = new Date(date);
        if (dayDate.getUTCDay() === 0) continue;

        const status = getStatus(attendance, date, student);
        let checkIn = "—";
        if (status === "Present") checkIn = "07:52";
        if (status === "Late") checkIn = "08:42";

        rows.push({
            date: date,
            day: dayDate.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" }),
            status: status,
            checkIn: checkIn,
        });
    }

    // Count each status
    const counts = {};
    for (const status of STATUS_LIST) counts[status] = 0;
    for (const row of rows) counts[row.status]++;

    let cameCount = 0;
    for (const row of rows) if (isPresent(row.status)) cameCount++;
    const percent = Math.round((cameCount / rows.length) * 100);

    // Rows after applying the status filter
    const shownRows = rows.filter((row) => statusFilter === "" || row.status === statusFilter);

    return (
        <div className="split">
            {/* ----- Left: list of students ----- */}
            <div className="card">
                <h3 style={{ marginTop: 0 }}>Students</h3>

                <div style={{ position: "relative", marginBottom: 8 }}>
                    <span style={{ position: "absolute", left: 12, top: 11, color: "var(--mu)", display: "flex" }}>
                        <Icon name="search" />
                    </span>
                    <input style={{ paddingLeft: 40 }} placeholder="Search name or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>

                <select style={{ marginBottom: 10 }} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                    <option value="">All classes &amp; sections</option>
                    {CLASSES.map((c) => (
                        <option key={c} value={c}>Class {c[0]} – Section {c[1]}</option>
                    ))}
                </select>

                <div style={{ maxHeight: 520, overflowY: "auto" }}>
                    {studentList.length === 0 && <EmptyBox text="No students found" />}
                    {studentList.map(function (s) {
                        return (
                            <button
                                key={s.id}
                                className={s.id === selectedId ? "nv on" : "nv"}
                                onClick={() => setSelectedId(s.id)}
                            >
                                <span className="av" style={{ width: 30, height: 30, fontSize: 12 }}>{getInitials(s.name)}</span>
                                <span style={{ textAlign: "left" }}>
                                    {s.name}
                                    <div style={{ fontSize: 11 }}>{s.cls} · {s.id}</div>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ----- Right: record of the selected student ----- */}
            <div style={{ display: "grid", gap: 16, alignContent: "start", minWidth: 0 }}>
                {/* Profile */}
                <div className="card">
                    <div className="row">
                        <span className="av" style={{ width: 56, height: 56, fontSize: 18 }}>{getInitials(student.name)}</span>
                        <div className="sp">
                            <h2 style={{ margin: 0 }}>{student.name}</h2>
                            <div className="mu">{student.id} · Class {student.cls[0]} – Section {student.cls[1]} · Roll {student.roll}</div>
                            <div className="mu">Parent: {student.parent} · {student.phone}</div>
                        </div>
                        <select style={{ maxWidth: 150 }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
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
                            <div style={{ fontSize: 40, fontWeight: 800 }}>{percent}%</div>
                            <div className="mu">Attendance rate</div>
                        </div>
                        <div className="g2" style={{ flex: 1 }}>
                            {STATUS_LIST.map(function (status) {
                                return (
                                    <div key={status} className="row">
                                        <span style={{ width: 12, height: 12, borderRadius: 4, background: STATUS_COLORS[status] }} />
                                        <span className="sp">{status}</span>
                                        <b style={{ fontSize: 20 }}>{counts[status]}</b>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* One small coloured box per day (oldest first) */}
                    <h3>Daily pattern</h3>
                    <div className="row" style={{ gap: 4 }}>
                        {[...rows].reverse().map(function (row) {
                            return (
                                <span
                                    key={row.date}
                                    title={row.date + " · " + row.status}
                                    style={{ width: 20, height: 20, borderRadius: 6, background: STATUS_COLORS[row.status] }}
                                />
                            );
                        })}
                    </div>
                </div>

                {/* History table */}
                <div className="card">
                    <div className="row">
                        <h3 className="sp" style={{ margin: 0 }}>Attendance history</h3>
                        <select style={{ maxWidth: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <option value="">All status</option>
                            {STATUS_LIST.map((s) => <option key={s}>{s}</option>)}
                        </select>
                    </div>

                    {shownRows.length === 0 && <EmptyBox text="No records match this filter" />}
                    {shownRows.length > 0 && (
                        <div className="tw" style={{ maxHeight: 360, overflowY: "auto", marginTop: 8 }}>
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