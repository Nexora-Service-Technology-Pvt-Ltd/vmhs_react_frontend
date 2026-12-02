import { Icon } from "../components/ui";

// List of messages for the admin. Pending leave requests are added at the top.
export default function Notifications({ leaves }) {
    const messages = [];

    for (const leave of leaves) {
        if (leave.status === "Pending") {
            messages.push(leave.student + " requested leave (" + leave.from + ").");
        }
    }
    messages.push("Attendance for Class 6B is pending today.");
    messages.push("Staff meeting at 3:30 PM.");
    messages.push("Half-Yearly Exams begin 20 Dec.");

    return (
        <div className="card">
            <h2 style={{ marginTop: 0 }}>Notifications</h2>
            {messages.map(function (text, index) {
                return (
                    <div key={index} className="row" style={{ padding: "10px 0", borderBottom: "1px solid var(--bd)" }}>
                        <span style={{ color: "var(--pr)", display: "flex" }}><Icon name="bell" /></span>
                        <span>{text}</span>
                    </div>
                );
            })}
        </div>
    );
}