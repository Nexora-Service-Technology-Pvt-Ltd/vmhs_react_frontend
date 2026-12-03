import { memo, useMemo } from "react";
import { CLASSES, TODAY, isClassSaved } from "../data/students";
import { Icon, EmptyBox } from "../components/ui";

// List of messages for the admin. Pending leave requests and classes without attendance come first.
function Notifications({ leaves, attendance }) {
    const messages = useMemo(function () {
        const list = [];

        for (const leave of leaves) {
            if (leave.status === "Pending") {
                list.push(leave.student + " (Class " + leave.cls + ") requested leave on " + leave.from + ".");
            }
        }
        // The old version always said "Class 6B is pending" even after it was saved.
        for (const className of CLASSES) {
            if (!isClassSaved(attendance, className, TODAY)) {
                list.push("Attendance for Class " + className[0] + " – Section " + className[1] + " is not saved yet today.");
            }
        }
        list.push("Staff meeting at 3:30 PM.");
        list.push("Half-Yearly Exams begin 20 Dec.");
        return list;
    }, [leaves, attendance]);

    return (
        <div className="card">
            <div className="head">
                <div className="sp">
                    <h2>Notifications</h2>
                    <div className="mu">{messages.length} updates</div>
                </div>
            </div>
            {messages.length === 0 && <EmptyBox text="You are all caught up" />}
            {messages.map(function (text, index) {
                return (
                    <div key={index} className="row" style={{ padding: "11px 0", borderTop: "1px solid var(--bd)", flexWrap: "nowrap", alignItems: "flex-start" }}>
                        <span style={{ color: "var(--pr)", display: "flex", marginTop: 1 }}><Icon name="bell" /></span>
                        <span>{text}</span>
                    </div>
                );
            })}
        </div>
    );
}

export default memo(Notifications);
