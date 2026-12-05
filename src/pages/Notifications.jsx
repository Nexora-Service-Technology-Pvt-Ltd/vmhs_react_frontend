import { memo, useMemo } from "react";
import { CLASS_SECTIONS, TODAY, isClassAttendanceSaved } from "../data/students";
import { Icon, EmptyState } from "../components/ui";

// List of messages for the admin. Pending leave requests and classes without attendance come first.
function Notifications({ leaveRequests, attendance }) {
    const notificationMessages = useMemo(function () {
        const messages = [];

        for (const leave of leaveRequests) {
            if (leave.status === "Pending") {
                messages.push(leave.student + " (Class " + leave.cls + ") requested leave on " + leave.from + ".");
            }
        }
        // The old version always said "Class 6B is pending" even after it was saved.
        for (const classSection of CLASS_SECTIONS) {
            if (!isClassAttendanceSaved(attendance, classSection, TODAY)) {
                messages.push("Attendance for Class " + classSection[0] + " – Section " + classSection[1] + " is not saved yet today.");
            }
        }
        messages.push("Staff meeting at 3:30 PM.");
        messages.push("Half-Yearly Exams begin 20 Dec.");
        return messages;
    }, [leaveRequests, attendance]);

    return (
        <div className="card">
            <div className="section-header">
                <div className="flex-grow">
                    <h2>Notifications</h2>
                    <div className="text-muted">{notificationMessages.length} updates</div>
                </div>
            </div>
            {notificationMessages.length === 0 && <EmptyState title="You are all caught up" />}
            {notificationMessages.map(function (text, index) {
                return (
                    <div key={index} className="flex-row" style={{ padding: "11px 0", borderTop: "1px solid var(--bd)", flexWrap: "nowrap", alignItems: "flex-start" }}>
                        <span style={{ color: "var(--pr)", display: "flex", marginTop: 1 }}><Icon name="bell" /></span>
                        <span>{text}</span>
                    </div>
                );
            })}
        </div>
    );
}

export default memo(Notifications);
