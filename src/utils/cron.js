// Tiny cron helper: 5 fields -> minute hour day-of-month month day-of-week
// Supports  *   */n   a   a-b   a-b/n   and comma lists (1,15,30).

const RANGES = [
    [0, 59], // minute
    [0, 23], // hour
    [1, 31], // day of month
    [1, 12], // month
    [0, 6], // day of week (0 = Sunday)
];

function parseField(text, min, max) {
    const values = new Set();
    for (const part of text.split(",")) {
        const [rangeText, stepText] = part.split("/");
        const step = stepText === undefined ? 1 : Number(stepText);
        if (!Number.isInteger(step) || step < 1) return null;
        let from, to;
        if (rangeText === "*") {
            from = min;
            to = max;
        } else if (/^\d+$/.test(rangeText)) {
            from = Number(rangeText);
            to = stepText === undefined ? from : max;
        } else if (/^\d+-\d+$/.test(rangeText)) {
            [from, to] = rangeText.split("-").map(Number);
        } else {
            return null;
        }
        if (from < min || to > max || from > to) return null;
        for (let v = from; v <= to; v += step) values.add(v);
    }
    return values;
}

// Returns an array of 5 Sets, or null when the expression is not valid.
export function parseCron(expression) {
    const parts = String(expression || "").trim().split(/\s+/);
    if (parts.length !== 5) return null;
    const fields = parts.map((p, i) => parseField(p, RANGES[i][0], RANGES[i][1]));
    return fields.some((f) => f === null) ? null : fields;
}

export const isValidCron = (expression) => parseCron(expression) !== null;

// Next time (ms) after "fromMs" that the expression fires. null if none within a year.
export function getNextRun(expression, fromMs = Date.now()) {
    const fields = parseCron(expression);
    if (!fields) return null;
    const [mins, hours, days, months, weekdays] = fields;
    const dayIsAny = expression.trim().split(/\s+/)[2] === "*";
    const weekdayIsAny = expression.trim().split(/\s+/)[4] === "*";

    const d = new Date(fromMs);
    d.setSeconds(0, 0);
    d.setMinutes(d.getMinutes() + 1);

    const limit = fromMs + 366 * 24 * 60 * 60 * 1000;
    while (d.getTime() <= limit) {
        if (!months.has(d.getMonth() + 1)) {
            d.setMonth(d.getMonth() + 1, 1);
            d.setHours(0, 0, 0, 0);
            continue;
        }
        // Standard cron rule: if both day fields are restricted, either may match.
        const dayOk = days.has(d.getDate());
        const weekdayOk = weekdays.has(d.getDay());
        const dateOk = dayIsAny || weekdayIsAny ? dayOk && weekdayOk : dayOk || weekdayOk;
        if (!dateOk) {
            d.setDate(d.getDate() + 1);
            d.setHours(0, 0, 0, 0);
            continue;
        }
        if (!hours.has(d.getHours())) {
            d.setHours(d.getHours() + 1, 0, 0, 0);
            continue;
        }
        if (!mins.has(d.getMinutes())) {
            d.setMinutes(d.getMinutes() + 1, 0, 0);
            continue;
        }
        return d.getTime();
    }
    return null;
}

export const CRON_PRESETS = [
    { label: "Every minute", value: "* * * * *" },
    { label: "Every 5 minutes", value: "*/5 * * * *" },
    { label: "Every hour", value: "0 * * * *" },
    { label: "Every day at 8:00 AM", value: "0 8 * * *" },
    { label: "Weekdays at 9:00 AM", value: "0 9 * * 1-5" },
    { label: "Every Sunday at 6:00 PM", value: "0 18 * * 0" },
    { label: "1st of every month", value: "0 0 1 * *" },
];

export function describeCron(expression) {
    const preset = CRON_PRESETS.find((p) => p.value === expression.trim());
    if (preset) return preset.label;
    return isValidCron(expression) ? "Custom schedule" : "Invalid schedule";
}

// "in 5 min", "in 2 h 10 min", "in 3 d"
export function formatCountdown(targetMs, nowMs = Date.now()) {
    const s = Math.max(0, Math.round((targetMs - nowMs) / 1000));
    if (s < 60) return "in " + s + " s";
    const m = Math.floor(s / 60);
    if (m < 60) return "in " + m + " min " + (s % 60) + " s";
    const h = Math.floor(m / 60);
    if (h < 24) return "in " + h + " h " + (m % 60) + " min";
    return "in " + Math.floor(h / 24) + " d " + (h % 24) + " h";
}

export function formatDateTime(ms) {
    if (!ms) return "—";
    return new Date(ms).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}
