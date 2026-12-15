import { memo, useEffect, useRef } from "react";

// Small reusable pieces used on many pages.

// ----- Icons -----  Use like:  <Icon name="home" />
const ICON_PATHS = {
    user: (
        <>
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </>
    ),
    shield: (
        <>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
        </>
    ),
    eye: (
        <>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
        </>
    ),
    eyeOff: (
        <>
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        </>
    ),
    home: (
        <>
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <path d="M9 22V12h6v10" />
        </>
    ),
    layers: (
        <>
            <path d="m12 2 10 5-10 5L2 7z" />
            <path d="m2 17 10 5 10-5" />
            <path d="m2 12 10 5 10-5" />
        </>
    ),
    userCheck: (
        <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="m16 11 2 2 4-4" />
        </>
    ),
    graduationCap: (
        <>
            <path d="M22 10 12 5 2 10l10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </>
    ),
    document: (
        <>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M8 13h8M8 17h8" />
        </>
    ),
    bell: (
        <>
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </>
    ),
    sliders: <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />,
    checkCircle: (
        <>
            <circle cx="12" cy="12" r="10" />
            <path d="m9 12 2 2 4-4" />
        </>
    ),
    crossCircle: (
        <>
            <circle cx="12" cy="12" r="10" />
            <path d="m15 9-6 6M9 9l6 6" />
        </>
    ),
    trendUp: (
        <>
            <path d="m22 7-8.5 8.5-5-5L2 17" />
            <path d="M16 7h6v6" />
        </>
    ),
    download: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />,
    menu: <path d="M3 6h18M3 12h18M3 18h18" />,
    sun: (
        <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
    ),
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
    inbox: (
        <>
            <path d="M22 12h-6l-2 3h-4l-2-3H2" />
            <path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z" />
        </>
    ),
    search: (
        <>
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
        </>
    ),
    close: <path d="M18 6 6 18M6 6l12 12" />,
    logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
    plus: <path d="M12 5v14M5 12h14" />,
    checkMark: <path d="m5 12 5 5L20 7" />,
    trash: <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />,
    arrowLeft: <path d="M19 12H5M12 19l-7-7 7-7" />,
    camera: (
        <>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
        </>
    ),
    upload: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />,
    book: (
        <>
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </>
    ),
    userPlus: (
        <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M19 8v6M22 11h-6" />
        </>
    ),
    users: (
        <>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
        </>
    ),
    mapPin: (
        <>
            <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </>
    ),
    clock: (
        <>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
        </>
    ),
    play: <path d="M6 4l14 8-14 8z" />,
    stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />,
};

export const Icon = memo(function Icon({ name, size = 18 }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flex: "none" }}
            aria-hidden="true"
            focusable="false"
        >
            {ICON_PATHS[name]}
        </svg>
    );
});

// ----- Colors for every status (used for charts, dots and boxes) -----
export const STATUS_COLORS = {
    Present: "var(--g)",
    Absent: "var(--r)",
    Late: "var(--o)",
    "On Leave": "var(--b)",
    Pending: "var(--y)",
    Approved: "var(--g)",
    Rejected: "var(--r)",
};

// Small coloured label, example: <StatusTag status="Present" />
// The colour comes from CSS ([data-status="..."]) so there is no inline style per tag.
export const StatusTag = memo(function StatusTag({ status }) {
    return (
        <span className="status-tag" data-status={status}>
            {status}
        </span>
    );
});

// Round badge with the student's initials. size = "small" | "large" (default size if omitted)
export const Avatar = memo(function Avatar({ initials, size }) {
    return <span className={size ? "avatar avatar--" + size : "avatar"}>{initials}</span>;
});

// Card with icon + number, example: Total Students 18
export const StatCard = memo(function StatCard({ icon, label, value, iconColor }) {
    return (
        <div className="card">
            <div className="flex-row" style={{ flexWrap: "nowrap" }}>
                <span className="icon-badge" style={{ background: iconColor }}>
                    <Icon name={icon} />
                </span>
                <div>
                    <div className="text-muted">{label}</div>
                    <div className="stat-value">{value}</div>
                </div>
            </div>
        </div>
    );
});

// Colour for an attendance percent: green (85+), orange (75+), red (below 75)
export function getPercentColor(percent) {
    if (percent >= 85) return "var(--g)";
    if (percent >= 75) return "var(--o)";
    return "var(--r)";
}

// Horizontal progress bar (0 to 100)
export const ProgressBar = memo(function ProgressBar({ percent }) {
    return (
        <div className="progress-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <i className="progress-bar-fill" style={{ width: percent + "%", background: getPercentColor(percent) }} />
        </div>
    );
});

// Simple bar chart. data = [{ label: "Mon", value: 90 }, ...]
export const AttendanceBarChart = memo(function AttendanceBarChart({ data }) {
    return (
        <div className="bar-chart" role="img" aria-label={"Attendance percent: " + data.map((item) => item.label + " " + item.value + "%").join(", ")}>
            {data.map(function (item, index) {
                return (
                    <div key={index} className="bar-chart-item">
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{item.value}%</div>
                        <div className="bar-chart-column" style={{ height: item.value * 1.2 }} />
                        <div className="text-muted">{item.label}</div>
                    </div>
                );
            })}
        </div>
    );
});

// Shown when a list is empty
export function EmptyState({ title, hint }) {
    return (
        <div className="text-muted" style={{ textAlign: "center", padding: 30 }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
                <Icon name="inbox" size={40} />
            </div>
            <div style={{ fontWeight: 600, color: "var(--tx)" }}>{title}</div>
            {hint && <div>{hint}</div>}
        </div>
    );
}

// Popup window. Closes with the Escape key or a click on the dark area,
// keeps keyboard focus inside while open and gives focus back when closed.
export function Modal({ title, onClose, children }) {
    const dialogRef = useRef(null);

    useEffect(function () {
        const previouslyFocusedElement = document.activeElement;
        const firstFocusable = dialogRef.current.querySelector("button, input, select");
        if (firstFocusable) firstFocusable.focus();

        function handleKeyDown(event) {
            if (event.key === "Escape") onClose();

            // Keep Tab / Shift+Tab inside the popup
            if (event.key === "Tab") {
                const focusableItems = dialogRef.current.querySelectorAll("button, input, select, a[href]");
                if (focusableItems.length === 0) return;
                const firstItem = focusableItems[0];
                const lastItem = focusableItems[focusableItems.length - 1];
                if (event.shiftKey && document.activeElement === firstItem) {
                    event.preventDefault();
                    lastItem.focus();
                } else if (!event.shiftKey && document.activeElement === lastItem) {
                    event.preventDefault();
                    firstItem.focus();
                }
            }
        }
        document.addEventListener("keydown", handleKeyDown);
        return function () {
            document.removeEventListener("keydown", handleKeyDown);
            if (previouslyFocusedElement && previouslyFocusedElement.focus) previouslyFocusedElement.focus();
        };
    }, [onClose]);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="card modal-dialog" role="dialog" aria-modal="true" aria-label={title} ref={dialogRef} onClick={(event) => event.stopPropagation()}>
                {children}
            </div>
        </div>
    );
}
