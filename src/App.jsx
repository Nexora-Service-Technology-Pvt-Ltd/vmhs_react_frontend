import { useState, useEffect } from "react";
import { loadData, saveData } from "./utils/storage";
import { TODAY } from "./data/students";
import { Icon } from "./components/ui";
import logo from "./assets/logo.webp";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import ClassAttendance from "./pages/ClassAttendance";
import StudentAttendance from "./pages/StudentAttendance";
import Attendance from "./pages/Attendance";
import StudentDirectory from "./pages/StudentDirectory";
import LeaveRequests from "./pages/LeaveRequests";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";

// Left side menu. Add a new line here to add a new page.
const MENU = [
    { page: "dashboard", icon: "home", label: "Dashboard" },
    { page: "classes", icon: "layers", label: "Class & Section" },
    { page: "students", icon: "usercheck", label: "Student Wise" },
    { page: "mark", icon: "check", label: "Mark Attendance" },
    { page: "directory", icon: "grad", label: "Student Directory" },
    { page: "leaves", icon: "file", label: "Leave Approvals" },
    { page: "notifications", icon: "bell", label: "Notifications" },
    { page: "settings", icon: "gear", label: "Settings" },
];

// Demo leave requests (later these will come from the API)
const DEMO_LEAVES = [
    { id: 1, student: "Aarav Sharma", cls: "5A", from: "2026-11-10", to: "2026-11-11", reason: "Fever and rest", status: "Approved", remark: "Get well soon" },
    { id: 2, student: "Diya Patel", cls: "5A", from: TODAY, to: TODAY, reason: "Family function", status: "Pending", remark: "" },
    { id: 3, student: "Kabir Mehta", cls: "6B", from: TODAY, to: TODAY, reason: "Doctor appointment", status: "Pending", remark: "" },
];

export default function App() {
    // ----- State: values that can change and update the screen -----
    const [loggedIn, setLoggedIn] = useState(false);
    const [page, setPage] = useState("dashboard");
    const [selectedClass, setSelectedClass] = useState(""); // class opened from dashboard
    const [theme, setTheme] = useState(loadData("theme", "light"));
    const [menuOpen, setMenuOpen] = useState(false); // side menu on mobile
    const [showLogout, setShowLogout] = useState(false);
    const [message, setMessage] = useState(null); // small popup message
    const [attendance, setAttendance] = useState(loadData("attendance", {}));
    const [leaves, setLeaves] = useState(loadData("leaves", DEMO_LEAVES));

    // ----- Save data in the browser whenever it changes -----
    useEffect(function () {
        document.documentElement.dataset.theme = theme;
        saveData("theme", theme);
    }, [theme]);

    useEffect(function () {
        saveData("attendance", attendance);
    }, [attendance]);

    useEffect(function () {
        saveData("leaves", leaves);
    }, [leaves]);

    // ----- Small helper functions -----
    function goToPage(pageName, className) {
        if (className) setSelectedClass(className);
        setPage(pageName);
        setMenuOpen(false);
    }

    function showMessage(text, isError) {
        setMessage({ text: text, isError: isError });
        setTimeout(() => setMessage(null), 2500);
    }

    // ----- Not logged in: show only the login page -----
    if (!loggedIn) {
        return <Login onLogin={() => { setLoggedIn(true); setPage("dashboard"); }} />;
    }

    // ----- Choose which page to show -----
    let content;
    if (page === "dashboard") {
        content = <AdminDashboard attendance={attendance} goToPage={goToPage} />;
    } else if (page === "classes") {
        content = <ClassAttendance attendance={attendance} startClass={selectedClass} />;
    } else if (page === "students") {
        content = <StudentAttendance attendance={attendance} />;
    } else if (page === "mark") {
        content = <Attendance attendance={attendance} setAttendance={setAttendance} showMessage={showMessage} />;
    } else if (page === "directory") {
        content = <StudentDirectory attendance={attendance} />;
    } else if (page === "leaves") {
        content = <LeaveRequests leaves={leaves} setLeaves={setLeaves} showMessage={showMessage} />;
    } else if (page === "notifications") {
        content = <Notifications leaves={leaves} />;
    } else {
        content = <Settings theme={theme} setTheme={setTheme} />;
    }

    const pendingLeaves = leaves.filter((leave) => leave.status === "Pending").length;

    return (
        <div className="app">
            {/* ----- Left side menu ----- */}
            <aside className={menuOpen ? "side open" : "side"}>
                <div className="row" style={{ padding: "0 8px 16px" }}>
                    <img src={logo} alt="Smart School" width="40" height="40" />
                    <b style={{ fontSize: 18 }}>Smart School</b>
                </div>

                {MENU.map(function (item) {
                    return (
                        <button
                            key={item.page}
                            className={page === item.page ? "nv on" : "nv"}
                            onClick={() => goToPage(item.page)}
                        >
                            <Icon name={item.icon} />
                            {item.label}
                        </button>
                    );
                })}
            </aside>

            <div className="main">
                {/* ----- Top bar ----- */}
                <header className="top">
                    <button className="ib ham" onClick={() => setMenuOpen(!menuOpen)}>
                        <Icon name="menu" />
                    </button>
                    <div className="sp">
                        <b>Admin</b>
                        <div className="mu hide-m">Smart Public School</div>
                    </div>
                    <button className="ib" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                        <Icon name={theme === "dark" ? "sun" : "moon"} />
                    </button>
                    <button className="ib" onClick={() => goToPage("notifications")}>
                        <Icon name="bell" />
                        {pendingLeaves > 0 && <span className="bd">{pendingLeaves}</span>}
                    </button>
                    <button className="btn s sm" onClick={() => setShowLogout(true)}>
                        <Icon name="logout" size={16} /> Logout
                    </button>
                </header>

                {/* ----- Page content ----- */}
                <main className="pg">{content}</main>
            </div>

            {/* ----- Logout confirmation popup ----- */}
            {showLogout && (
                <div className="mod">
                    <div className="card">
                        <h3 style={{ marginTop: 0 }}>Log out?</h3>
                        <p className="mu">You will return to the login screen.</p>
                        <div className="row">
                            <button className="btn red sp" onClick={() => { setLoggedIn(false); setShowLogout(false); }}>Logout</button>
                            <button className="btn s sp" onClick={() => setShowLogout(false)}>Stay</button>
                        </div>
                    </div>
                </div>
            )}

            {/* ----- Small message popup ----- */}
            {message && (
                <div className="toast" style={message.isError ? { background: "var(--r)" } : {}}>
                    {message.text}
                </div>
            )}
        </div>
    );
}