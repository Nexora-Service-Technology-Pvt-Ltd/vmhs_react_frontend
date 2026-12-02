// Admin profile and dark mode switch.
export default function Settings({ theme, setTheme }) {
    const isDark = theme === "dark";

    return (
        <div className="card">
            <h2 style={{ marginTop: 0 }}>Settings</h2>

            <div className="row" style={{ marginBottom: 20 }}>
                <span className="av" style={{ width: 70, height: 70, fontSize: 24 }}>A</span>
                <div>
                    <b>Admin</b>
                    <div className="mu">ADM2026001 · School Administrator</div>
                </div>
            </div>

            <div className="row">
                <span className="sp">Dark theme</span>
                <button
                    className={isDark ? "tg on" : "tg"}
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                />
            </div>
        </div>
    );
}