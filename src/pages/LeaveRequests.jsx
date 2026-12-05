import { memo, useState, useMemo } from "react";
import { StatusTag, EmptyState } from "../components/ui";

// Admin approves or rejects leave requests (requests will come from the parent mobile app).
function LeaveRequests({ leaveRequests, setLeaveRequests, showToast }) {
    const [remarksByLeaveId, setRemarksByLeaveId] = useState({}); // remark typed for each request id

    // Pending requests first, then the rest (newest id first)
    const sortedLeaveRequests = useMemo(function () {
        const sortRank = (leave) => (leave.status === "Pending" ? 0 : 1);
        return [...leaveRequests].sort((a, b) => sortRank(a) - sortRank(b) || b.id - a.id);
    }, [leaveRequests]);
    const pendingCount = leaveRequests.filter((leave) => leave.status === "Pending").length;

    // Approve or reject one request and save the admin's remark with it
    function updateLeaveStatus(leaveId, newStatus) {
        const updatedLeaveRequests = leaveRequests.map(function (leave) {
            if (leave.id === leaveId) {
                return { ...leave, status: newStatus, remark: (remarksByLeaveId[leaveId] || "").trim() };
            }
            return leave;
        });
        setLeaveRequests(updatedLeaveRequests);
        showToast("Request " + newStatus.toLowerCase());
    }

    return (
        <div className="card">
            <div className="section-header">
                <div className="flex-grow">
                    <h2>Leave approvals</h2>
                    <div className="text-muted">{pendingCount === 0 ? "Nothing is waiting for you" : pendingCount + " waiting for a decision"}</div>
                </div>
            </div>

            {leaveRequests.length === 0 && <EmptyState title="No leave requests yet" hint="Requests from parents will appear here." />}

            {leaveRequests.length > 0 && (
                <div className="table-wrapper">
                    <table className="table-cards-mobile" style={{ minWidth: 720 }}>
                        <thead>
                            <tr>
                                <th>Student</th><th>Class</th><th>Dates</th><th>Reason</th><th>Status</th><th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedLeaveRequests.map(function (leave) {
                                return (
                                    <tr key={leave.id}>
                                        <td data-label="Student">{leave.student}</td>
                                        <td data-label="Class">{leave.cls}</td>
                                        <td data-label="Dates" style={{ whiteSpace: "nowrap" }}>{leave.from === leave.to ? leave.from : leave.from + " to " + leave.to}</td>
                                        <td data-label="Reason">
                                            {leave.reason}
                                            {leave.remark && <div className="text-muted">Remark: {leave.remark}</div>}
                                        </td>
                                        <td data-label="Status"><StatusTag status={leave.status} /></td>
                                        <td className="cell-action">
                                            {leave.status === "Pending" ? (
                                                <div className="flex-row leave-actions">
                                                    <input
                                                        style={{ width: 140 }}
                                                        placeholder="Remark (optional)"
                                                        aria-label={"Remark for " + leave.student}
                                                        value={remarksByLeaveId[leave.id] || ""}
                                                        onChange={(event) => setRemarksByLeaveId({ ...remarksByLeaveId, [leave.id]: event.target.value })}
                                                    />
                                                    <button className="btn btn--small btn--success" onClick={() => updateLeaveStatus(leave.id, "Approved")}>Approve</button>
                                                    <button className="btn btn--small btn--danger" onClick={() => updateLeaveStatus(leave.id, "Rejected")}>Reject</button>
                                                </div>
                                            ) : (
                                                <span className="text-muted">Done</span>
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
