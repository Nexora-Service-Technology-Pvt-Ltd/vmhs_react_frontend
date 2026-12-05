import { memo, useMemo } from "react";
import {
    DEMO_STUDENTS, CLASS_SECTIONS, ATTENDANCE_STATUSES, TODAY,
    getDateDaysAgo, getWeekdayName, getAttendanceStatus, countsAsPresent, getClassAttendanceSummary,
} from "../data/students";
import { Icon, StatCard, ProgressBar, AttendanceBarChart, STATUS_COLORS, EmptyState } from "../components/ui";

const LOW_ATTENDANCE_LIMIT_PERCENT = 75;
const LOW_ATTENDANCE_CHECK_DAYS = 20;

// Quote a value for CSV so names with commas or quotes do not break the file
function escapeCsvValue(value) {
    const text = String(value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function AdminDashboard({ attendance, navigateToPage }) {
    // All numbers are worked out once per attendance change (not on every render).
    const dashboardStats = useMemo(function () {
        const totalStudents = DEMO_STUDENTS.length;

        // 1. Today's numbers
        const todayStatusCounts = { Present: 0, Absent: 0, Late: 0, "On Leave": 0 };
        for (const student of DEMO_STUDENTS) todayStatusCounts[getAttendanceStatus(attendance, TODAY, student)]++;
        const presentToday = todayStatusCounts.Present + todayStatusCounts.Late;

        // 2. Last 7 days attendance % (for the bar chart)
        const last7DaysAttendance = [];
        for (let daysBack = 6; daysBack >= 0; daysBack--) {
            const date = getDateDaysAgo(daysBack);
            let presentCount = 0;
            for (const student of DEMO_STUDENTS) {
                if (countsAsPresent(getAttendanceStatus(attendance, date, student))) presentCount++;
            }
            last7DaysAttendance.push({ label: getWeekdayName(date), value: Math.round((presentCount / totalStudents) * 100) });
        }

        // 3. Students below the attendance limit in the last 20 days (lowest first)
        const lowAttendanceStudents = [];
        for (const student of DEMO_STUDENTS) {
            let presentDays = 0;
            for (let daysBack = 1; daysBack <= LOW_ATTENDANCE_CHECK_DAYS; daysBack++) {
                if (countsAsPresent(getAttendanceStatus(attendance, getDateDaysAgo(daysBack), student))) presentDays++;
            }
            const percent = Math.round((presentDays / LOW_ATTENDANCE_CHECK_DAYS) * 100);
            if (percent < LOW_ATTENDANCE_LIMIT_PERCENT) {
                lowAttendanceStudents.push({ id: student.id, name: student.name, cls: student.cls, percent: percent });
            }
        }
        lowAttendanceStudents.sort((a, b) => a.percent - b.percent);

        // 4. One summary per class section
        const classSummaries = CLASS_SECTIONS.map((classSection) => ({
            classSection,
            summary: getClassAttendanceSummary(attendance, classSection, TODAY),
        }));

        return {
            totalStudents, todayStatusCounts, presentToday,
            absentToday: todayStatusCounts.Absent,
            attendanceRateToday: Math.round((presentToday / totalStudents) * 100),
            last7DaysAttendance, lowAttendanceStudents, classSummaries,
        };
    }, [attendance]);

    // Download today's attendance as a CSV file
    function exportTodayAttendanceCsv() {
        let csvText = "Student ID,Name,Class,Roll,Status\n";
        for (const student of DEMO_STUDENTS) {
            const row = [student.id, student.name, student.cls, student.roll, getAttendanceStatus(attendance, TODAY, student)];
            csvText += row.map(escapeCsvValue).join(",") + "\n";
        }
        const fileUrl = URL.createObjectURL(new Blob([csvText], { type: "text/csv" }));
        const downloadLink = document.createElement("a");
        downloadLink.href = fileUrl;
        downloadLink.download = "attendance-" + TODAY + ".csv";
        downloadLink.click();
        setTimeout(() => URL.revokeObjectURL(fileUrl), 1000); // free the memory
    }

    const {
        totalStudents, todayStatusCounts, presentToday, absentToday, attendanceRateToday,
        last7DaysAttendance, lowAttendanceStudents, classSummaries,
    } = dashboardStats;

    return (
        <>
            {/* Today at a glance */}
            <div className="card welcome-banner">
                <div className="flex-row" style={{ marginBottom: 16 }}>
                    <div className="flex-grow" style={{ minWidth: 240 }}>
                        <h2>Welcome, Admin 👋</h2>
                        <div className="text-muted">{new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}</div>
                    </div>
                    <button className="btn btn--light" onClick={() => navigateToPage("markAttendance")}>
                        <Icon name="checkCircle" /> Mark attendance
                    </button>
                    <button className="btn btn--ghost" onClick={exportTodayAttendanceCsv}>
                        <Icon name="download" /> Export CSV
                    </button>
                </div>
                <div className="stacked-bar" role="img" aria-label={ATTENDANCE_STATUSES.map((status) => todayStatusCounts[status] + " " + status).join(", ")}>
                    {ATTENDANCE_STATUSES.map((status) =>
                        todayStatusCounts[status] > 0 ? (
                            <i key={status} className="stacked-bar-segment" style={{ flex: todayStatusCounts[status], background: STATUS_COLORS[status] }} />
                        ) : null
                    )}
                </div>
                <div className="status-legend">
                    {ATTENDANCE_STATUSES.map((status) => (
                        <span key={status}>
                            <span className="legend-dot" style={{ background: STATUS_COLORS[status] }} />
                            {status} <b style={{ color: "#fff" }}>{todayStatusCounts[status]}</b>
                        </span>
                    ))}
                </div>
            </div>

            {/* Four number cards */}
            <div className="card-grid stats-grid">
                <StatCard icon="graduationCap" label="Total students" value={totalStudents} iconColor="var(--pr)" />
                <StatCard icon="checkCircle" label="Present today" value={presentToday} iconColor="var(--g)" />
                <StatCard icon="crossCircle" label="Absent today" value={absentToday} iconColor="var(--r)" />
                <StatCard icon="trendUp" label="Attendance rate" value={attendanceRateToday + "%"} iconColor="var(--b)" />
            </div>

            <div className="two-column-grid">
                {/* Last 7 days chart */}
                <div className="card">
                    <h3 style={{ marginBottom: 12 }}>Last 7 days</h3>
                    <AttendanceBarChart data={last7DaysAttendance} />
                </div>

                {/* Students with low attendance */}
                <div className="card">
                    <h3>Needs attention</h3>
                    <div className="text-muted" style={{ marginBottom: 8 }}>Below {LOW_ATTENDANCE_LIMIT_PERCENT}% attendance in the last {LOW_ATTENDANCE_CHECK_DAYS} days</div>
                    {lowAttendanceStudents.length === 0 && <EmptyState title={"No one is below " + LOW_ATTENDANCE_LIMIT_PERCENT + "%"} />}
                    {lowAttendanceStudents.map(function (student) {
                        return (
                            <div key={student.id} className="flex-row" style={{ padding: "7px 0", borderTop: "1px solid var(--bd)" }}>
                                <span className="flex-grow">{student.name} <span className="text-muted">Class {student.cls}</span></span>
                                <b style={{ color: "var(--r-tx)" }}>{student.percent}%</b>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* One card for every class and section */}
            <div className="card">
                <h3 style={{ marginBottom: 12 }}>Classes today</h3>
                <div className="card-grid">
                    {classSummaries.map(function ({ classSection, summary }) {
                        return (
                            <div key={classSection} className="card card--flat">
                                <b>Class {classSection[0]} – Section {classSection[1]}</b>
                                <div className="text-muted" style={{ margin: "4px 0 10px" }}>
                                    {summary.present + summary.late} present · {summary.absent} absent · {summary.total} students
                                </div>
                                <ProgressBar percent={summary.percent} />
                                <div className="flex-row" style={{ marginTop: 10 }}>
                                    <b className="flex-grow">{summary.percent}%</b>
                                    <button className="btn btn--small btn--secondary" onClick={() => navigateToPage("classAttendance", classSection)}>View class</button>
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
