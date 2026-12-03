import { memo, useState, useMemo } from "react";
import { StatusTag, EmptyBox } from "../components/ui";

// Admin approves or rejects leave requests (requests will come from the parent mobile app).
function LeaveRequests({ leaves, setLeaves, showMessage }) {
    const [remarks, setRemarks] = useState({}); // remark typed for each request id

    // Pending requests first, then the rest (newest id first)
    const sorted = useMemo(function () {
        const rank = (l) => (l.status === "Pending" ? 0 : 1);
        return [...leaves].sort((a, b) => rank(a) - rank(b) || b.id - a.id);
    }, [leaves]);
    const pendingCount = leaves.filter((l) => l.status === "Pending").length;

    function updateLeave(id, newStatus) {
        const updatedList = leaves.map(function (leave) {
            if (leave.id === id) {
                return { ...leave, status: newStatus, remark: (remarks[id] || "").trim() };
            }
            return leave;
        });
        setLeaves(updatedList);
        showMessage("Request " + newStatus.toLowerCase());
    }

    return (
        <div className="card">
            <div className="head">
                <div className="sp">
                    <h2>Leave approvals</h2>
                    <div className="mu">{pendingCount === 0 ? "Nothing is waiting for you" : pendingCount + " waiting for a decision"}</div>
                </div>
            </div>

            {leaves.length === 0 && <EmptyBox text="No leave requests yet" hint="Requests from parents will appear here." />}

            {leaves.length > 0 && (
                <div className="tw">
                    <table style={{ minWidth: 720 }}>
                        <thead>
                            <tr>
                                <th>Student</th><th>Class</th><th>Dates</th><th>Reason</th><th>Status</th><th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sorted.map(function (leave) {
                                return (
                                    <tr key={leave.id}>
                                        <td>{leave.student}</td>
                                        <td>{leave.cls}</td>
                                        <td style={{ whiteSpace: "nowrap" }}>{leave.from === leave.to ? leave.from : leave.from + " to " + leave.to}</td>
                                        <td>
                                            {leave.reason}
                                            {leave.remark && <div className="mu">Remark: {leave.remark}</div>}
                                        </td>
                                        <td><StatusTag status={leave.status} /></td>
                                        <td>
                                            {leave.status === "Pending" ? (
                                                <div className="row" style={{ flexWrap: "nowrap" }}>
                                                    <input
                                                        style={{ width: 140 }}
                                                        placeholder="Remark (optional)"
                                                        aria-label={"Remark for " + leave.student}
                                                        value={remarks[leave.id] || ""}
                                                        onChange={(e) => setRemarks({ ...remarks, [leave.id]: e.target.value })}
                                                    />
                                                    <button className="btn sm grn" onClick={() => updateLeave(leave.id, "Approved")}>Approve</button>
                                                    <button className="btn sm red" onClick={() => updateLeave(leave.id, "Rejected")}>Reject</button>
                                                </div>
                                            ) : (
                                                <span className="mu">Done</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default memo(LeaveRequests);
