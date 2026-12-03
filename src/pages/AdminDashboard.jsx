import { memo, useMemo } from "react";
import {
    STUDENTS, CLASSES, STATUS_LIST, TODAY,
    daysAgo, weekdayName, getStatus, isPresent, getClassSummary,
} from "../data/students";
import { Icon, StatCard, ProgressBar, SimpleBars, STATUS_COLORS, EmptyBox } from "../components/ui";

// Quote a value for CSV so names with commas or quotes do not break the file
function csvCell(value) {
    const text = String(value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function AdminDashboard({ attendance, goToPage }) {
    // All numbers are worked out once per attendance change (not on every render).
    const stats = useMemo(function () {
        const total = STUDENTS.length;

        // 1. Today's numbers
        const counts = { Present: 0, Absent: 0, Late: 0, "On Leave": 0 };
        for (const student of STUDENTS) counts[getStatus(attendance, TODAY, student)]++;
        const presentToday = counts.Present + counts.Late;

        // 2. Last 7 days attendance % (for the bar chart)
        const weekData = [];
        for (let i = 6; i >= 0; i--) {
            const date = daysAgo(i);
            let count = 0;
            for (const student of STUDENTS) {
                if (isPresent(getStatus(attendance, date, student))) count++;
            }
            weekData.push({ label: weekdayName(date), value: Math.round((count / total) * 100) });
        }

        // 3. Students with less than 75% attendance in the last 20 days (lowest first)
        const lowStudents = [];
        for (const student of STUDENTS) {
            let presentDays = 0;
            for (let i = 1; i <= 20; i++) {
                if (isPresent(getStatus(attendance, daysAgo(i), student))) presentDays++;
            }
            const percent = Math.round((presentDays / 20) * 100);
            if (percent < 75) {
                lowStudents.push({ id: student.id, name: student.name, cls: student.cls, percent: percent });
            }
        }
        lowStudents.sort((a, b) => a.percent - b.percent);

        // 4. One summary per class
        const classes = CLASSES.map((className) => ({ className, summary: getClassSummary(attendance, className, TODAY) }));

        return {
            total, counts, presentToday,
            absentToday: counts.Absent,
            rateToday: Math.round((presentToday / total) * 100),
            weekData, lowStudents, classes,
        };
    }, [attendance]);

    // Download today's attendance as a CSV file
    function downloadCsv() {
        let text = "Student ID,Name,Class,Roll,Status\n";
        for (const s of STUDENTS) {
            text += [s.id, s.name, s.cls, s.roll, getStatus(attendance, TODAY, s)].map(csvCell).join(",") + "\n";
        }
        const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "attendance-" + TODAY + ".csv";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000); // free the memory
    }

    const { total, counts, presentToday, absentToday, rateToday, weekData, lowStudents, classes } = stats;

    return (
        <>
            {/* Today at a glance */}
            <div className="card banner">
                <div className="row" style={{ marginBottom: 16 }}>
                    <div className="sp" style={{ minWidth: 240 }}>
                        <h2>Welcome, Admin</h2>
                        <div className="mu">{new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</div>
                    </div>
                    <button className="btn light" onClick={() => goToPage("mark")}>
                        <Icon name="check" /> Mark attendance
                    </button>
                    <button className="btn ghost" onClick={downloadCsv}>
                        <Icon name="download" /> Export CSV
                    </button>
                </div>
                <div className="stackbar" role="img" aria-label={STATUS_LIST.map((s) => counts[s] + " " + s).join(", ")}>
                    {STATUS_LIST.map((status) =>
                        counts[status] > 0 ? <i key={status} style={{ flex: counts[status], background: STATUS_COLORS[status] }} /> : null
                    )}
                </div>
                <div className="legend">
                    {STATUS_LIST.map((status) => (
                        <span key={status}>
                            <span className="dot" style={{ background: STATUS_COLORS[status] }} />
                            {status} <b style={{ color: "#fff" }}>{counts[status]}</b>
                        </span>
                    ))}
                </div>
            </div>

            {/* Four number cards */}
            <div className="g4 stats">
                <StatCard icon="grad" label="Total students" value={total} color="var(--pr)" />
                <StatCard icon="check" label="Present today" value={presentToday} color="var(--g)" />
                <StatCard icon="xcircle" label="Absent today" value={absentToday} color="var(--r)" />
                <StatCard icon="trend" label="Attendance rate" value={rateToday + "%"} color="var(--b)" />
            </div>

            <div className="g2">
                {/* Last 7 days chart */}
                <div className="card">
                    <h3 style={{ marginBottom: 12 }}>Last 7 days</h3>
                    <SimpleBars data={weekData} />
                </div>

                {/* Students with low attendance */}
                <div className="card">
                    <h3>Needs attention</h3>
                    <div className="mu" style={{ marginBottom: 8 }}>Below 75% attendance in the last 20 days</div>
                    {lowStudents.length === 0 && <EmptyBox text="No one is below 75%" />}
                    {lowStudents.map(function (s) {
                        return (
                            <div key={s.id} className="row" style={{ padding: "7px 0", borderTop: "1px solid var(--bd)" }}>
                                <span className="sp">{s.name} <span className="mu">Class {s.cls}</span></span>
                                <b style={{ color: "var(--r-tx)" }}>{s.percent}%</b>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* One card for every class and section */}
            <div className="card">
                <h3 style={{ marginBottom: 12 }}>Classes today</h3>
                <div className="g4">
                    {classes.map(function ({ className, summary }) {
                        return (
                            <div key={className} className="card flat">
                                <b>Class {className[0]} – Section {className[1]}</b>
                                <div className="mu" style={{ margin: "4px 0 10px" }}>
                                    {summary.present + summary.late} present · {summary.absent} absent · {summary.total} students
                                </div>
                                <ProgressBar percent={summary.percent} />
                                <div className="row" style={{ marginTop: 10 }}>
                                    <b className="sp">{summary.percent}%</b>
                                    <button className="btn sm s" onClick={() => goToPage("classes", className)}>View class</button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

export default memo(AdminDashboard);
