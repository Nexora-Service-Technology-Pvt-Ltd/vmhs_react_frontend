import {
    STUDENTS, CLASSES, TODAY,
    daysAgo, getStatus, isPresent, getClassSummary,
} from "../data/students";
import { Icon, StatCard, ProgressBar, SimpleBars } from "../components/ui";

export default function AdminDashboard({ attendance, goToPage }) {
    // 1. Today's numbers
    const total = STUDENTS.length;
    let presentToday = 0;
    let absentToday = 0;

    for (const student of STUDENTS) {
        const status = getStatus(attendance, TODAY, student);
        if (isPresent(status)) presentToday++;
        if (status === "Absent") absentToday++;
    }
    const rateToday = Math.round((presentToday / total) * 100);

    // 2. Last 7 days attendance % (for the bar chart)
    const weekData = [];
    for (let i = 6; i >= 0; i--) {
        const date = daysAgo(i);
        let count = 0;
        for (const student of STUDENTS) {
            if (isPresent(getStatus(attendance, date, student))) count++;
        }
        weekData.push({
            label: new Date(date).toLocaleDateString("en-IN", { weekday: "short" }),
            value: Math.round((count / total) * 100),
        });
    }

    // 3. Students with less than 75% attendance in the last 20 days
    const lowStudents = [];
    for (const student of STUDENTS) {
        let presentDays = 0;
        for (let i = 1; i <= 20; i++) {
            if (isPresent(getStatus(attendance, daysAgo(i), student))) presentDays++;
        }
        const percent = Math.round((presentDays / 20) * 100);
        if (percent < 75) {
            lowStudents.push({ name: student.name, cls: student.cls, percent: percent });
        }
    }

    // 4. Download today's attendance as a CSV file
    function downloadCsv() {
        let text = "Student ID,Name,Class,Roll,Status\n";
        for (const s of STUDENTS) {
            text += [s.id, s.name, s.cls, s.roll, getStatus(attendance, TODAY, s)].join(",") + "\n";
        }
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
        link.download = "attendance-" + TODAY + ".csv";
        link.click();
    }

    return (
        <>
            {/* Welcome banner */}
            <div className="card" style={{ background: "linear-gradient(120deg,#1e1b4b,#4f46e5 55%,#06b6d4)", color: "#fff", padding: 26 }}>
                <div className="row">
                    <div className="sp" style={{ minWidth: 240 }}>
                        <h2 style={{ margin: "0 0 6px" }}>Welcome, Admin</h2>
                        <div>{new Date().toLocaleDateString("en-IN", { dateStyle: "full" })} · School Administrator</div>
                    </div>
                    <button className="btn" style={{ background: "#fff", color: "#312e81" }} onClick={() => goToPage("classes")}>
                        <Icon name="layers" /> Class Attendance
                    </button>
                    <button className="btn" style={{ background: "#ffffff30" }} onClick={() => goToPage("students")}>
                        <Icon name="usercheck" /> Student Wise
                    </button>
                    <button className="btn" style={{ background: "#ffffff30" }} onClick={downloadCsv}>
                        <Icon name="download" /> Export CSV
                    </button>
                </div>
            </div>

            {/* Four number cards */}
            <div className="g4">
                <StatCard icon="grad" label="Total Students" value={total} color="var(--pr)" />
                <StatCard icon="check" label="Present Today" value={presentToday} color="var(--g)" />
                <StatCard icon="xcircle" label="Absent Today" value={absentToday} color="var(--r)" />
                <StatCard icon="trend" label="Attendance Rate" value={rateToday + "%"} color="var(--b)" />
            </div>

            {/* Last 7 days chart */}
            <div className="card">
                <h3 style={{ marginTop: 0 }}>Last 7 Days Attendance</h3>
                <SimpleBars data={weekData} />
            </div>

            {/* One card for every class and section */}
            <div className="card">
                <h3 style={{ marginTop: 0 }}>Classes &amp; Sections · Today</h3>
                <div className="g4">
                    {CLASSES.map(function (className) {
                        const summary = getClassSummary(attendance, className, TODAY);
                        return (
                            <div key={className} className="card" style={{ boxShadow: "none" }}>
                                <b>Class {className[0]} – Section {className[1]}</b>
                                <div className="mu" style={{ margin: "4px 0 10px" }}>
                                    {summary.present + summary.late} present · {summary.absent} absent · {summary.total} students
                                </div>
                                <ProgressBar percent={summary.percent} />
                                <div className="row" style={{ marginTop: 10 }}>
                                    <b className="sp">{summary.percent}%</b>
                                    <button className="btn sm" onClick={() => goToPage("classes", className)}>View Class</button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Students with low attendance */}
            <div className="card">
                <h3 style={{ marginTop: 0 }}>Needs Attention (below 75% attendance)</h3>
                {lowStudents.length === 0 && (
                    <div className="mu">All students are above 75%</div>
                )}
                {lowStudents.map(function (s) {
                    return (
                        <div key={s.name} className="row" style={{ padding: "6px 0" }}>
                            <span className="sp">{s.name} <span className="mu">({s.cls})</span></span>
                            <b style={{ color: "var(--r)" }}>{s.percent}%</b>
                        </div>
                    );
                })}
            </div>
        </>
    );
}