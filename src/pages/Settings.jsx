import { memo } from "react";
import { Avatar } from "../components/ui";

// Admin profile and dark mode switch.
function Settings({ theme, setTheme }) {
    const isDark = theme === "dark";

    return (
        <div className="card" style={{ maxWidth: 640 }}>
            <h2 style={{ marginBottom: 16 }}>Settings</h2>

            <div className="row" style={{ marginBottom: 20 }}>
                <Avatar text="A" size="lg" />
                <div>
                    <b>Admin</b>
                    <div className="mu">ADM2026001 · School Administrator</div>
                </div>
            </div>

            <div className="row" style={{ borderTop: "1px solid var(--bd)", paddingTop: 16 }}>
                <div className="sp">
                    <div id="dark-label">Dark theme</div>
                    <div className="mu">Easier on the eyes in a dim room</div>
                </div>
                <button
                    className="tg"
                    role="switch"
                    aria-checked={isDark}
                    aria-labelledby="dark-label"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                />
            </div>
        </div>
    );
}

export default memo(Settings);
