import { memo, useState, useMemo } from "react";
import { STUDENTS_BY_CLASS, CLASSES, TODAY, daysAgo, weekdayName, getStatus, getClassSummary } from "../data/students";
import { StatusTag, EmptyBox, ProgressBar, SimpleBars, STATUS_COLORS } from "../components/ui";

// Class & Section wise attendance.
// startClass = class opened from the dashboard (example "5A")
function ClassAttendance({ attendance, startClass }) {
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
    const current = visibleClasses.includes(selected) ? selected : visibleClasses[0];

    // One summary per visible class for the chosen date
    const summaries = useMemo(
        () => visibleClasses.map((className) => ({ className, s: getClassSummary(attendance, className, date) })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [attendance, date, classFilter, sectionFilter]
    );

    // Attendance % of the selected class for the last 7 days
    const weekData = useMemo(function () {
        if (!current) return [];
        const data = [];
        for (let i = 6; i >= 0; i--) {
            const day = daysAgo(i);
            data.push({ label: weekdayName(day), value: getClassSummary(attendance, current, day).percent });
        }
        return data;
    }, [attendance, current]);

    // The filter boxes at the top
    const filterBar = (
        <div className="head" style={{ marginBottom: 0 }}>
            <div className="sp">
                <h2>Class &amp; section attendance</h2>
                <div className="mu">See how every class and section is doing</div>
            </div>
            <select className="w-s" aria-label="Class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="All">All classes</option>
                <option value="5">Class 5</option>
                <option value="6">Class 6</option>
                <option value="7">Class 7</option>
            </select>
            <select className="w-s" aria-label="Section" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
                <option value="All">All sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
            </select>
            <input type="date" className="w-s" aria-label="Date" value={date} max={TODAY} onChange={(e) => setDate(!e.target.value || e.target.value > TODAY ? TODAY : e.target.value)} />
        </div>
    );

    // Nothing matches the filters
    if (!current) {
        return (
            <div className="card">
                {filterBar}
                <EmptyBox text="No class matches these filters" hint="Choose “All classes” or “All sections” to see more." />
            </div>
        );
    }

    return (
        <>
            <div className="card">{filterBar}</div>

            {/* One card for each class-section. Click a card to see its details below */}
            <div className="g4">
                {summaries.map(function ({ className, s }) {
                    const numbers = [
                        { label: "Present", status: "Present", value: s.present },
                        { label: "Late", status: "Late", value: s.late },
                        { label: "Absent", status: "Absent", value: s.absent },
                        { label: "Leave", status: "On Leave", value: s.leave },
                    ];
                    return (
                        <button
                            key={className}
                            className="card pick"
                            aria-pressed={current === className}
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
                                            <b style={{ fontSize: 18, color: STATUS_COLORS[n.status] }}>{n.value}</b>
                                            <div className="mu" style={{ fontSize: 11 }}>{n.label}</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <ProgressBar percent={s.percent} />
                        </button>
                    );
                })}
            </div>

            {/* Details of the selected class */}
            <div className="g2">
                <div className="card">
                    <h3 style={{ marginBottom: 12 }}>Class {current[0]} – Section {current[1]} · last 7 days</h3>
                    <SimpleBars data={weekData} />
                </div>

                <div className="card">
                    <h3 style={{ marginBottom: 8 }}>Students on {date}</h3>
                    <div className="tw">
                        <table>
                            <thead>
                                <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                {STUDENTS_BY_CLASS[current].map(function (student) {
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

export default memo(ClassAttendance);
