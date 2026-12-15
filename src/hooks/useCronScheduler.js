import { useEffect, useCallback, useRef } from "react";
import { getNextRun } from "../utils/cron";

const MAX_LOG = 40;
const MISSED_GRACE_MS = 60 * 1000; // a run missed by more than 1 min (tab closed) is skipped, not replayed

// Runs the schedule of every job whose "running" flag is true, for as long as the app is open.
// State lives in App (so jobs keep running while you visit other pages).
export function useCronScheduler(jobs, setJobs, setLogs, onRun) {
    const jobsRef = useRef(jobs);
    jobsRef.current = jobs;

    useEffect(
        function () {
            const timer = setInterval(function () {
                const now = Date.now();
                const fired = []; // jobs that must run now
                const updates = new Map(); // id -> new nextRun (and run info)

                // Decide what to do from the latest jobs (not inside the state updater, which React runs later).
                for (const job of jobsRef.current) {
                    if (!job.running) continue;
                    if (!job.nextRun) {
                        updates.set(job.id, { nextRun: getNextRun(job.schedule, now) });
                    } else if (job.nextRun <= now) {
                        if (now - job.nextRun > MISSED_GRACE_MS) {
                            updates.set(job.id, { nextRun: getNextRun(job.schedule, now) });
                        } else {
                            fired.push(job);
                            updates.set(job.id, { nextRun: getNextRun(job.schedule, now), lastRun: now, runCount: (job.runCount || 0) + 1 });
                        }
                    }
                }
                if (updates.size === 0) return;

                // Apply only to jobs that are still running (the user may have pressed End a moment ago).
                setJobs((prev) => prev.map((j) => (j.running && updates.has(j.id) ? { ...j, ...updates.get(j.id) } : j)));

                if (fired.length) {
                    setLogs((prev) => fired.map((j) => ({ id: now + "-" + j.id, jobId: j.id, name: j.name, at: now })).concat(prev).slice(0, MAX_LOG));
                    fired.forEach(onRun);
                }
            }, 1000);
            return () => clearInterval(timer);
        },
        [setJobs, setLogs, onRun]
    );

    const start = useCallback(
        (id) => setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, running: true, nextRun: getNextRun(j.schedule) } : j))),
        [setJobs]
    );
    const stop = useCallback((id) => setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, running: false, nextRun: null } : j))), [setJobs]);
    const startAll = useCallback(() => setJobs((prev) => prev.map((j) => (j.running ? j : { ...j, running: true, nextRun: getNextRun(j.schedule) }))), [setJobs]);
    const stopAll = useCallback(() => setJobs((prev) => prev.map((j) => ({ ...j, running: false, nextRun: null }))), [setJobs]);

    return { start, stop, startAll, stopAll };
}
