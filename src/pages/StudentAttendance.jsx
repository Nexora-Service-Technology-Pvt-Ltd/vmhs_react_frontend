import { memo, useState, useMemo, useDeferredValue } from "react";
import {
    DEMO_STUDENTS, STUDENTS_BY_ID, CLASS_SECTIONS, ATTENDANCE_STATUSES,
    getAttendanceStatus, getDateDaysAgo, getWeekdayName, isSunday, formatReadableDate, getInitials, countsAsPresent,
} from "../data/students";
import { StatusTag, EmptyState, Icon, Avatar, STATUS_COLORS } from "../components/ui";

// One student in the left list. memo() keeps the other 17 buttons still when you click one.
const StudentListItem = memo(function StudentListItem({ student, isSelected, onSelect }) {
    return (
        <button className={isSelected ? "nav-item is-active" : "nav-item"} aria-current={isSelected ? "true" : undefined} onClick={() => onSelect(student.id)}>
            <Avatar initials={getInitials(student.name)} size="small" />
            <span style={{ textAlign: "left" }}>
                {student.name}
                <div style={{ fontSize: 11, opacity: 0.8 }}>{student.cls} · {student.id}</div>
            </span>
        </button>
    );
});

// Student wise attendance: pick a student on the left, see the record on the right.
function StudentAttendance({ attendance }) {
    const [searchText, setSearchText] = useState("");
    const [classSectionFilter, setClassSectionFilter] = useState("");
    const [selectedStudentId, setSelectedStudentId] = useState(DEMO_STUDENTS[0].id);
    const [periodDays, setPeriodDays] = useState(30);
    const [statusFilter, setStatusFilter] = useState("");

    // Typing stays instant; the list catches up a moment later
    const deferredSearchText = useDeferredValue(searchText);

    // Students shown in the left list
    const filteredStudents = useMemo(function () {
        const searchWords = deferredSearchText.trim().toLowerCase();
        return DEMO_STUDENTS.filter(function (student) {
            const matchesClassSection = classSectionFilter === "" || student.cls === classSectionFilter;
            const matchesSearch = searchWords === "" || (student.name + " " + student.id).toLowerCase().includes(searchWords);
            return matchesClassSection && matchesSearch;
        });
    }, [deferredSearchText, classSectionFilter]);

    const selectedStudent = STUDENTS_BY_ID[selectedStudentId];

    // Attendance rows for the last "periodDays" days (Sundays are skipped)
    const attendanceRows = useMemo(function () {
        const rowList = [];
        for (let daysBack = 0; daysBack < periodDays; daysBack++) {
            const date = getDateDaysAgo(daysBack);
            if (isSunday(date)) continue;

            const status = getAttendanceStatus(attendance, date, selectedStudent);
            let checkIn = "—";
            if (status === "Present") checkIn = "07:52";
            if (status === "Late") checkIn = "08:42";

            rowList.push({ date: date, day: getWeekdayName(date, "long"), status: status, checkIn: checkIn });
        }
        return rowList;
    }, [attendance, selectedStudent, periodDays]);

    // Count each status and the attendance rate
    const { statusCounts, attendancePercent } = useMemo(function () {
        const counts = {};
        for (const status of ATTENDANCE_STATUSES) counts[status] = 0;
        let cameToSchoolDays = 0;
        for (const row of attendanceRows) {
            counts[row.status]++;
            if (countsAsPresent(row.status)) cameToSchoolDays++;
        }
        return {
            statusCounts: counts,
            attendancePercent: attendanceRows.length ? Math.round((cameToSchoolDays / attendanceRows.length) * 100) : 0,
        };
    }, [attendanceRows]);

    // Rows after applying the status filter
    const filteredRows = useMemo(() => attendanceRows.filter((row) => statusFilter === "" || row.status === statusFilter), [attendanceRows, statusFilter]);

    return (
        <div className="split-layout">
            {/* ----- Left: list of students ----- */}
            <div className="card">
                <h3 style={{ marginBottom: 12 }}>Students</h3>

                <div className="input-with-icon" style={{ marginBottom: 8 }}>
                    <span className="input-icon-leading"><Icon name="search" /></span>
                    <input placeholder="Search name or ID" aria-label="Search students" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
                </div>

                <select style={{ marginBottom: 10 }} aria-label="Class" value={classSectionFilter} onChange={(event) => setClassSectionFilter(event.target.value)}>
                    <option value="">All classes &amp; sections</option>
                    {CLASS_SECTIONS.map((classSection) => (
                        <option key={classSection} value={classSection}>Class {classSection[0]} – Section {classSection[1]}</option>
                    ))}
                </select>

                <div style={{ maxHeight: 460, overflowY: "auto" }}>
                    {filteredStudents.length === 0 && <EmptyState title="No students found" hint="Try a different name or class." />}
                    {filteredStudents.map((student) => (
                        <StudentListItem key={student.id} student={student} isSelected={student.id === selectedStudentId} onSelect={setSelectedStudentId} />
                    ))}
                </div>
            </div>

            {/* ----- Right: record of the selected student ----- */}
            <div className="content-stack">
                {/* Profile */}
                <div className="card">
                    <div className="flex-row">
                        <Avatar initials={getInitials(selectedStudent.name)} size="large" />
                        <div className="flex-grow" style={{ minWidth: 200 }}>
                            <h2>{selectedStudent.name}</h2>
                            <div className="text-muted">{selectedStudent.id} · Class {selectedStudent.cls[0]} – Section {selectedStudent.cls[1]} · Roll {selectedStudent.roll}</div>
                            <div className="text-muted">Parent: {selectedStudent.parent} · {selectedStudent.phone}</div>
                        </div>
                        <select className="width-medium" aria-label="Period" value={periodDays} onChange={(event) => setPeriodDays(Number(event.target.value))}>
                            <option value={30}>Last 30 days</option>
                            <option value={60}>Last 60 days</option>
                            <option value={90}>Last 90 days</option>
                        </select>
                    </div>
                </div>

                {/* Summary numbers */}
                <div className="card">
                    <div className="flex-row" style={{ gap: 24 }}>
                        <div style={{ textAlign: "center", minWidth: 120 }}>
                            <div className="stat-value" style={{ fontSize: 40 }}>{attendancePercent}%</div>
                            <div className="text-muted">Attendance rate</div>
                        </div>
                        <div className="two-column-grid" style={{ flex: 1 }}>
                            {ATTENDANCE_STATUSES.map(function (status) {
                                return (
                                    <div key={status} className="flex-row" style={{ flexWrap: "nowrap" }}>
                                        <span className="legend-dot" style={{ background: STATUS_COLORS[status], margin: 0 }} />
                                        <span className="flex-grow">{status}</span>
                                        <b style={{ fontSize: 20 }}>{statusCounts[status]}</b>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* One small coloured box per day (oldest first) */}
                    <h3 style={{ margin: "18px 0 10px" }}>Daily pattern</h3>
                    <div className="daily-pattern">
                        {[...attendanceRows].reverse().map(function (row) {
                            return <i key={row.date} className="daily-pattern-box" title={formatReadableDate(row.date) + " · " + row.status} style={{ background: STATUS_COLORS[row.status] }} />;
                        })}
                    </div>
                </div>

                {/* History table */}
                <div className="card">
                    <div className="section-header" style={{ marginBottom: 8 }}>
                        <h3 className="flex-grow">Attendance history</h3>
                        <select className="width-medium" aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                            <option value="">All status</option>
                            {ATTENDANCE_STATUSES.map((status) => <option key={status}>{status}</option>)}
                        </select>
                    </div>

                    {filteredRows.length === 0 && <EmptyState title="No records match this filter" hint="Choose “All status” to see every day." />}
                    {filteredRows.length > 0 && (
                        <div className="table-wrapper scroll-vertical">
                            <table className="table-cards-mobile">
                                <thead>
                                    <tr><th>Date</th><th>Day</th><th>Check-in</th><th>Status</th></tr>
                                </thead>
                                <tbody>
                                    {filteredRows.map(function (row) {
                                        return (
                                            <tr key={row.date}>
                                                <td data-label="Date">{row.date}</td>
                                                <td data-label="Day">{row.day}</td>
                                                <td data-label="Check-in">{row.checkIn}</td>
                                                <td data-label="Status"><StatusTag status={row.status} /></td>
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
