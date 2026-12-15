// Starting list of cron jobs. "running: false" means the job is stopped until you press Start.
// Later this can be loaded from the API instead.
export const DEFAULT_CRON_JOBS = [
    { id: "daily-attendance-reminder", name: "Attendance reminder", task: "Remind teachers to mark attendance", schedule: "0 9 * * 1-5", running: false, nextRun: null, lastRun: null, runCount: 0 },
    { id: "absent-alerts", name: "Absent student alerts", task: "Notify parents of absent students", schedule: "30 10 * * 1-5", running: false, nextRun: null, lastRun: null, runCount: 0 },
    { id: "weekly-report", name: "Weekly attendance report", task: "Prepare the weekly summary", schedule: "0 18 * * 0", running: false, nextRun: null, lastRun: null, runCount: 0 },
    { id: "data-backup", name: "Data backup", task: "Back up school data", schedule: "0 2 * * *", running: false, nextRun: null, lastRun: null, runCount: 0 },
];
