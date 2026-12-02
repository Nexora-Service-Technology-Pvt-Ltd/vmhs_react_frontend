import { useState } from "react";
import { StatusTag, EmptyBox } from "../components/ui";

// Admin approves or rejects leave requests (requests will come from the parent mobile app).
export default function LeaveRequests({ leaves, setLeaves, showMessage }) {
    const [remarks, setRemarks] = useState({}); // remark typed for each request id

    function updateLeave(id, newStatus) {
        const updatedList = leaves.map(function (leave) {
            if (leave.id === id) {
                return { ...leave, status: newStatus, remark: remarks[id] || "" };
            }
            return leave;
        });
        setLeaves(updatedList);
        showMessage("Request " + newStatus.toLowerCase());
    }

    return (
        <div className="card">
            <h2 style={{ marginTop: 0 }}>Leave Approvals</h2>

            {leaves.length === 0 && <EmptyBox text="No leave requests yet" />}

            {leaves.length > 0 && (
                <div className="tw">
                    <table>
                        <thead>
                            <tr>
                                <th>Student</th><th>Class</th><th>Dates</th><th>Reason</th><th>Status</th><th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {leaves.map(function (leave) {
                                return (
                                    <tr key={leave.id}>
                                        <td>{leave.student}</td>
                                        <td>{leave.cls}</td>
                                        <td>{leave.from} → {leave.to}</td>
                                        <td>
                                            {leave.reason}
                                            {leave.remark && <div className="mu">Remark: {leave.remark}</div>}
                                        </td>
                                        <td><StatusTag status={leave.status} /></td>
                                        <td>
                                            {leave.status === "Pending" ? (
                                                <div className="row">
                                                    <input
                                                        style={{ width: 130 }}
                                                        placeholder="Remark"
                                                        onChange={(e) => setRemarks({ ...remarks, [leave.id]: e.target.value })}
                                                    />
                                                    <button className="btn sm grn" onClick={() => updateLeave(leave.id, "Approved")}>Approve</button>
                                                    <button className="btn sm red" onClick={() => updateLeave(leave.id, "Rejected")}>Reject</button>
                                                </div>
                                            ) : (
                                                "—"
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