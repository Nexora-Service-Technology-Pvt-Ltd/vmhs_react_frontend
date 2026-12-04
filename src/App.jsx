import { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from "react";
import { loadData, saveData } from "./utils/storage";
import { TODAY } from "./data/students";
import { Icon, Modal } from "./components/ui";
import logo from "./assets/logo.webp";
import Login from "./pages/Login";
import { DEFAULT_MASTER } from "./data/master";

// Pages are loaded only when they are opened, so the first screen loads faster.
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const ClassAttendance = lazy(() => import("./pages/ClassAttendance"));
const StudentAttendance = lazy(() => import("./pages/StudentAttendance"));
const Attendance = lazy(() => import("./pages/Attendance"));
const StudentDirectory = lazy(() => import("./pages/StudentDirectory"));
const LeaveRequests = lazy(() => import("./pages/LeaveRequests"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Settings = lazy(() => import("./pages/Settings"));
const ClassMaster = lazy(() => import("./pages/ClassMaster"));
const AddStudent = lazy(() => import("./pages/AddStudent"));

// Left side menu. Add a new line here to add a new page.
const MENU = [
    { page: "dashboard", icon: "home", label: "Dashboard" },
    { page: "classes", icon: "layers", label: "Class & Section" },
    { page: "students", icon: "usercheck", label: "Student Wise" },
    { page: "mark", icon: "check", label: "Mark Attendance" },
    { page: "directory", icon: "grad", label: "Student Directory" },
    { page: "master", icon: "book", label: "Class Master" },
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

function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function PageLoading() {
    return <div className="mu" style={{ padding: 24 }}>Loading…</div>;
}

export default function App() {
    // ----- State: values that can change and update the screen -----
    // Each value is read from the browser ONCE (a function is passed to useState).
    // The old code read and parsed localStorage on every single render.
    const [loggedIn, setLoggedIn] = useState(() => loadData("loggedIn", false));
    const [page, setPage] = useState("dashboard");
    const [selectedClass, setSelectedClass] = useState(""); // class opened from dashboard
    const [theme, setTheme] = useState(() => loadData("theme", systemTheme()));
    const [menuOpen, setMenuOpen] = useState(false); // side menu on mobile
    const [showLogout, setShowLogout] = useState(false);
    const [message, setMessage] = useState(null); // small popup message
    const [attendance, setAttendance] = useState(() => loadData("attendance", {}));
    const [leaves, setLeaves] = useState(() => loadData("leaves", DEMO_LEAVES));
    const [classMaster, setClassMaster] = useState(() => loadData("classMaster", DEFAULT_MASTER)); // classes + linked sections
    const [newStudents, setNewStudents] = useState(() => loadData("newStudents", [])); // students added from the form
    const messageTimer = useRef(null);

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

    useEffect(function () {
        saveData("loggedIn", loggedIn);
    }, [loggedIn]);

    useEffect(function () {
        saveData("classMaster", classMaster);
    }, [classMaster]);

    useEffect(function () {
        saveData("newStudents", newStudents);
    }, [newStudents]);

    // Close the mobile menu with the Escape key
    useEffect(function () {
        if (!menuOpen) return;
        function onKey(e) {
            if (e.key === "Escape") setMenuOpen(false);
        }
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    // ----- Small helper functions (stable, so pages are not re-drawn needlessly) -----
    const goToPage = useCallback(function (pageName, className) {
        setSelectedClass(className || ""); // forget the old class when opened from the menu
        setPage(pageName);
        setMenuOpen(false);
        window.scrollTo(0, 0);
    }, []);

    const showMessage = useCallback(function (text, isError) {
        clearTimeout(messageTimer.current); // the old code let earlier timers hide newer messages
        setMessage({ text: text, isError: isError });
        messageTimer.current = setTimeout(() => setMessage(null), 2500);
    }, []);

    useEffect(() => () => clearTimeout(messageTimer.current), []);

    // Save a new student. Photos make the data large, so check that the browser can really store it.
    const addStudent = useCallback(
        function (student) {
            const next = newStudents.concat(student);
            try {
                localStorage.setItem("newStudents", JSON.stringify(next));
            } catch (error) {
                showMessage("Browser storage is full. Remove a student or use smaller photos.", true);
                return false;
            }
            setNewStudents(next);
            showMessage(student.name + " added (" + student.id + ")");
            return true;
        },
        [newStudents, showMessage]
    );

    const closeLogout = useCallback(() => setShowLogout(false), []);
    const handleLogin = useCallback(function () {
        setLoggedIn(true);
        setPage("dashboard");
    }, []);
    const handleLogout = useCallback(function () {
        setLoggedIn(false);
        setShowLogout(false);
        setPage("dashboard");
    }, []);

    const pendingLeaves = useMemo(() => leaves.filter((leave) => leave.status === "Pending").length, [leaves]);

    // ----- Not logged in: show only the login page -----
    if (!loggedIn) {
        return <Login onLogin={handleLogin} />;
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
        content = <StudentDirectory attendance={attendance} goToPage={goToPage} extraStudents={newStudents} />;
    } else if (page === "master") {
        content = <ClassMaster master={classMaster} setMaster={setClassMaster} extraStudents={newStudents} showMessage={showMessage} />;
    } else if (page === "addStudent") {
        content = <AddStudent master={classMaster} extraStudents={newStudents} onSave={addStudent} goToPage={goToPage} showMessage={showMessage} />;
    } else if (page === "leaves") {
        content = <LeaveRequests leaves={leaves} setLeaves={setLeaves} showMessage={showMessage} />;
    } else if (page === "notifications") {
        content = <Notifications leaves={leaves} attendance={attendance} />;
    } else {
        content = <Settings theme={theme} setTheme={setTheme} />;
    }

    const current = MENU.find((item) => item.page === page);
    const pageTitle = current ? current.label : page === "addStudent" ? "Add Student" : "Smart School";

    return (
        <div className="app">
            {/* ----- Left side menu ----- */}
            <aside className={menuOpen ? "side open" : "side"} aria-label="Main menu">
                <div className="brand">
                    <img src={logo} alt="" width="38" height="38" />
                    Smart School
                </div>

                <nav>
                    {MENU.map(function (item) {
                        // "Add Student" belongs to the Student Directory menu item
                        const isOn = page === item.page || (page === "addStudent" && item.page === "directory");
                        return (
                            <button
                                key={item.page}
                                className={isOn ? "nv on" : "nv"}
                                aria-current={isOn ? "page" : undefined}
                                onClick={() => goToPage(item.page)}
                            >
                                <Icon name={item.icon} />
                                {item.label}
                                {item.page === "leaves" && pendingLeaves > 0 && <span className="cnt">{pendingLeaves}</span>}
                            </button>
                        );
                    })}
                </nav>
            </aside>
            <div className={menuOpen ? "scrim show" : "scrim"} onClick={() => setMenuOpen(false)} />

            <div className="main">
                {/* ----- Top bar ----- */}
                <header className="top">
                    <button className="ib ham" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
                        <Icon name={menuOpen ? "x" : "menu"} />
                    </button>
                    <div className="sp">
                        <h1>{pageTitle}</h1>
                        <div className="mu hide-m">Smart Public School · Admin</div>
                    </div>
                    <button
                        className="ib"
                        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    >
                        <Icon name={theme === "dark" ? "sun" : "moon"} />
                    </button>
                    <button className="ib" aria-label={"Notifications" + (pendingLeaves ? ", " + pendingLeaves + " pending" : "")} onClick={() => goToPage("notifications")}>
                        <Icon name="bell" />
                        {pendingLeaves > 0 && <span className="bd">{pendingLeaves}</span>}
                    </button>
                    <button className="btn s sm" onClick={() => setShowLogout(true)}>
                        <Icon name="logout" size={16} /> <span className="hide-m">Log out</span>
                    </button>
                </header>

                {/* ----- Page content ----- */}
                <main className="pg" key={page}>
                    <Suspense fallback={<PageLoading />}>{content}</Suspense>
                </main>
            </div>

            {/* ----- Logout confirmation popup ----- */}
            {showLogout && (
                <Modal title="Log out" onClose={closeLogout}>
                    <h3>Log out?</h3>
                    <p className="mu">You will return to the login screen. Your saved attendance stays on this device.</p>
                    <div className="row">
                        <button className="btn red sp" onClick={handleLogout}>Log out</button>
                        <button className="btn s sp" onClick={closeLogout}>Stay signed in</button>
                    </div>
                </Modal>
            )}

            {/* ----- Small message popup ----- */}
            {message && (
                <div className={message.isError ? "toast bad" : "toast"} role="status" aria-live="polite">
                    {message.text}
                </div>
            )}
        </div>
    );
}
