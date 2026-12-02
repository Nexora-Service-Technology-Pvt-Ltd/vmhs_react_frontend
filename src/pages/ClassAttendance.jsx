import { useState } from "react";
import { STUDENTS, CLASSES, TODAY, daysAgo, getStatus, getClassSummary } from "../data/students";
import { StatusTag, EmptyBox, ProgressBar, SimpleBars, STATUS_COLORS } from "../components/ui";

// Class & Section wise attendance.
// startClass = class opened from the dashboard (example "5A")
export default function ClassAttendance({ attendance, startClass }) {
    const [date, setDate] = useState(TODAY);
    const [classFilter, setClassFilter] = useState("All"); // "5", "6", "7" or "All"
    const [sectionFilter, setSectionFilter] = useState("All"); // "A", "B" or "All"
    const [selected, setSelected] = useState(startClass || CLASSES[0]);

    // Classes that match the two filters
    const visibleClasses = CLASSES.filter(function (className) {
        const classOk = classFilter === "All" || className[0] === classFilter;
        const sectionOk = sectionFilter === "All" || className[1] === sectionFilter;
        return classOk && sectionOk;
    });

    // The class whose details are shown below the cards
    let current = visibleClasses[0];
    if (visibleClasses.includes(selected)) {
        current = selected;
    }

    // The three filter boxes at the top
    const filterBar = (
        <div className="row">
            <div className="sp" style={{ minWidth: 220 }}>
                <h2 style={{ margin: 0 }}>Class &amp; Section Attendance</h2>
                <div className="mu">Track attendance of every class and section</div>
            </div>
            <select style={{ maxWidth: 140 }} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="All">All classes</option>
                <option value="5">Class 5</option>
                <option value="6">Class 6</option>
                <option value="7">Class 7</option>
            </select>
            <select style={{ maxWidth: 150 }} value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
                <option value="All">All sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
            </select>
            <input type="date" style={{ maxWidth: 160 }} value={date} max={TODAY} onChange={(e) => setDate(e.target.value || TODAY)} />
        </div>
    );

    // Nothing matches the filters
    if (visibleClasses.length === 0) {
        return (
            <div className="card">
                {filterBar}
                <EmptyBox text="No class found for this filter" />
            </div>
        );
    }

    // Attendance % of the selected class for the last 7 days
    const weekData = [];
    for (let i = 6; i >= 0; i--) {
        const day = daysAgo(i);
        weekData.push({
            label: new Date(day).toLocaleDateString("en-IN", { weekday: "short" }),
            value: getClassSummary(attendance, current, day).percent,
        });
    }

    const studentsOfClass = STUDENTS.filter((s) => s.cls === current);

    return (
        <>
            <div className="card">
                {filterBar}
            </div>

            {/* One card for each class-section. Click a card to see its details below */}
            <div className="g4">
                {visibleClasses.map(function (className) {
                    const s = getClassSummary(attendance, className, date);
                    const numbers = [
                        { label: "Present", value: s.present },
                        { label: "Late", value: s.late },
                        { label: "Absent", value: s.absent },
                        { label: "Leave", value: s.leave },
                    ];
                    return (
                        <div
                            key={className}
                            className="card"
                            style={{ cursor: "pointer", outline: current === className ? "2px solid var(--pr)" : "none" }}
                            onClick={() => setSelected(className)}
                        >
                            <div className="row">
                                <b className="sp">Class {className[0]} – Section {className[1]}</b>
                                <b style={{ fontSize: 20 }}>{s.percent}%</b>
                            </div>
                            <div className="mu">{s.total} students</div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", textAlign: "center", margin: "12px 0" }}>
                                {numbers.map(function (n) {
                                    return (
                                        <div key={n.label}>
                                            <b style={{ fontSize: 18, color: STATUS_COLORS[n.label === "Leave" ? "On Leave" : n.label] }}>{n.value}</b>
                                            <div className="mu" style={{ fontSize: 11 }}>{n.label}</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <ProgressBar percent={s.percent} />
                        </div>
                    );
                })}
            </div>

            {/* Details of the selected class */}
            <div className="g2">
                <div className="card">
                    <h3 style={{ marginTop: 0 }}>Class {current[0]} – Section {current[1]} · Last 7 days</h3>
                    <SimpleBars data={weekData} />
                </div>

                <div className="card">
                    <h3 style={{ marginTop: 0 }}>Students · {date}</h3>
                    <div className="tw">
                        <table>
                            <thead>
                                <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                {studentsOfClass.map(function (student) {
                                    return (
                                        <tr key={student.id}>
                                            <td>{student.roll}</td>
                                            <td>{student.name}</td>
                                            <td><StatusTag status={getStatus(attendance, date, student)} /></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
}