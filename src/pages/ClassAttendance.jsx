import { memo, useState, useMemo } from "react";
import { STUDENTS_BY_CLASS_SECTION, CLASS_SECTIONS, TODAY, getDateDaysAgo, getWeekdayName, getAttendanceStatus, getClassAttendanceSummary } from "../data/students";
import { StatusTag, EmptyState, ProgressBar, AttendanceBarChart, STATUS_COLORS } from "../components/ui";

// Class & Section wise attendance.
// initialClassSection = class section opened from the dashboard (example "5A")
function ClassAttendance({ attendance, initialClassSection }) {
    const [date, setDate] = useState(TODAY);
    const [classFilter, setClassFilter] = useState("All"); // "5", "6", "7" or "All"
    const [sectionFilter, setSectionFilter] = useState("All"); // "A", "B" or "All"
    const [selectedClassSection, setSelectedClassSection] = useState(initialClassSection || CLASS_SECTIONS[0]);

    // Class sections that match the two filters. "5A"[0] is the class, "5A"[1] is the section.
    const visibleClassSections = CLASS_SECTIONS.filter(function (classSection) {
        const matchesClass = classFilter === "All" || classSection[0] === classFilter;
        const matchesSection = sectionFilter === "All" || classSection[1] === sectionFilter;
        return matchesClass && matchesSection;
    });

    // The class section whose details are shown below the cards
    const activeClassSection = visibleClassSections.includes(selectedClassSection) ? selectedClassSection : visibleClassSections[0];

    // One summary per visible class section for the chosen date
    const classSummaries = useMemo(
        () => visibleClassSections.map((classSection) => ({ classSection, summary: getClassAttendanceSummary(attendance, classSection, date) })),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [attendance, date, classFilter, sectionFilter]
    );

    // Attendance % of the selected class section for the last 7 days
    const last7DaysAttendance = useMemo(function () {
        if (!activeClassSection) return [];
        const chartData = [];
        for (let daysBack = 6; daysBack >= 0; daysBack--) {
            const day = getDateDaysAgo(daysBack);
            chartData.push({ label: getWeekdayName(day), value: getClassAttendanceSummary(attendance, activeClassSection, day).percent });
        }
        return chartData;
    }, [attendance, activeClassSection]);

    // The filter boxes at the top
    const filterControls = (
        <div className="section-header" style={{ marginBottom: 0 }}>
            <div className="flex-grow">
                <h2>Class &amp; section attendance</h2>
                <div className="text-muted">See how every class and section is doing</div>
            </div>
            <select className="width-small" aria-label="Class" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
                <option value="All">All classes</option>
                <option value="5">Class 5</option>
                <option value="6">Class 6</option>
                <option value="7">Class 7</option>
            </select>
            <select className="width-small" aria-label="Section" value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)}>
                <option value="All">All sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
            </select>
            <input
                type="date"
                className="width-small"
                aria-label="Date"
                value={date}
                max={TODAY}
                onChange={(event) => setDate(!event.target.value || event.target.value > TODAY ? TODAY : event.target.value)}
            />
        </div>
    );

    // Nothing matches the filters
    if (!activeClassSection) {
        return (
            <div className="card">
                {filterControls}
                <EmptyState title="No class matches these filters" hint="Choose “All classes” or “All sections” to see more." />
            </div>
        );
    }

    return (
        <>
            <div className="card">{filterControls}</div>

            {/* One card for each class-section. Click a card to see its details below */}
            <div className="card-grid">
                {classSummaries.map(function ({ classSection, summary }) {
                    const statusNumbers = [
                        { label: "Present", status: "Present", value: summary.present },
                        { label: "Late", status: "Late", value: summary.late },
                        { label: "Absent", status: "Absent", value: summary.absent },
                        { label: "Leave", status: "On Leave", value: summary.leave },
                    ];
                    return (
                        <button
                            key={classSection}
                            className="card selectable-card"
                            aria-pressed={activeClassSection === classSection}
                            onClick={() => setSelectedClassSection(classSection)}
                        >
                            <div className="flex-row">
                                <b className="flex-grow">Class {classSection[0]} – Section {classSection[1]}</b>
                                <b style={{ fontSize: 20 }}>{summary.percent}%</b>
                            </div>
                            <div className="text-muted">{summary.total} students</div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", textAlign: "center", margin: "12px 0" }}>
                                {statusNumbers.map(function (item) {
                                    return (
                                        <div key={item.label}>
                                            <b style={{ fontSize: 18, color: STATUS_COLORS[item.status] }}>{item.value}</b>
                                            <div className="text-muted" style={{ fontSize: 11 }}>{item.label}</div>
                                        </div>
                                    );
                                })}
                            </div>
                            <ProgressBar percent={summary.percent} />
                        </button>
                    );
                })}
            </div>

            {/* Details of the selected class section */}
            <div className="two-column-grid">
                <div className="card">
                    <h3 style={{ marginBottom: 12 }}>Class {activeClassSection[0]} – Section {activeClassSection[1]} · last 7 days</h3>
                    <AttendanceBarChart data={last7DaysAttendance} />
                </div>

                <div className="card">
                    <h3 style={{ marginBottom: 8 }}>Students on {date}</h3>
                    <div className="table-wrapper">
                        <table className="table-cards-mobile">
                            <thead>
                                <tr><th>Roll</th><th>Student</th><th>Status</th></tr>
                            </thead>
                            <tbody>
                                {STUDENTS_BY_CLASS_SECTION[activeClassSection].map(function (student) {
                                    return (
                                        <tr key={student.id}>
                                            <td data-label="Roll">{student.roll}</td>
                                            <td data-label="Student">{student.name}</td>
                                            <td data-label="Status"><StatusTag status={getAttendanceStatus(attendance, date, student)} /></td>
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
