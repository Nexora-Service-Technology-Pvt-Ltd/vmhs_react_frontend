import { useState } from "react";
import { Icon } from "../components/ui";
import logo from "../assets/logo.webp";

export default function Login({ onLogin }) {
    const [userId, setUserId] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    function handleSubmit(event) {
        event.preventDefault(); // stop page reload

        const normalizedUserId = userId.trim().toLowerCase();

        if (normalizedUserId === "" || password === "") {
            setError("Please enter both User ID and Password.");
        } else if (normalizedUserId === "admin" && password === "1234") {
            onLogin();
        } else {
            setError("Invalid credentials. Use admin / 1234.");
        }
    }

    return (
        <div className="login-page">
            <form className="card" onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 420, padding: 30, display: "grid", gap: 14 }}>
                {/* Logo and title */}
                <div style={{ textAlign: "center" }}>
                    <img src={logo} alt="Smart School logo" width="84" height="84" />
                    <h1 style={{ margin: "6px 0 0" }}>Smart School</h1>
                    <div className="text-muted">Smart Attendance Management System</div>
                </div>

                {/* Admin badge */}
                <div className="flex-row" style={{ justifyContent: "center", fontWeight: 600 }}>
                    <Icon name="shield" /> Admin Login
                </div>

                {/* User ID */}
                <label>
                    User ID
                    <div style={{ position: "relative" }}>
                        <span style={{ position: "absolute", left: 12, top: 11, color: "var(--mu)", display: "flex" }}>
                            <Icon name="user" />
                        </span>
                        <input
                            style={{ paddingLeft: 40 }}
                            value={userId}
                            onChange={(event) => setUserId(event.target.value)}
                            placeholder="admin"
                            autoComplete="username"
                        />
                    </div>
                </label>

                {/* Password */}
                <label>
                    Password
                    <div style={{ position: "relative" }}>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder="••••"
                            autoComplete="current-password"
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            onClick={() => setShowPassword(!showPassword)}
                            style={{ position: "absolute", right: 8, top: 8, border: 0, background: "none", cursor: "pointer", color: "var(--mu)", display: "flex", padding: 4 }}
                        >
                            <Icon name={showPassword ? "eyeOff" : "eye"} />
                        </button>
                    </div>
                </label>

                {error && <div style={{ color: "var(--r)", fontSize: 13 }}>{error}</div>}

                <button className="btn">Login as Admin</button>
                <div className="text-muted" style={{ textAlign: "center" }}>Demo: admin / 1234</div>
            </form>
        </div>
    );
}