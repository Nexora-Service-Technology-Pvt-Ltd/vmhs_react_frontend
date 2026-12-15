import { memo, useState, useEffect, useMemo, useCallback } from "react";
import { Icon, Modal, EmptyState } from "../components/ui";
import { CRON_PRESETS, describeCron, formatCountdown, formatDateTime, getNextRun, isValidCron } from "../utils/cron";
import "../styles/cron.css";

const CUSTOM = "custom";

// Re-draws every second so the "next run" countdown stays live (only while jobs are running).
function useNow(active) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(
        function () {
            if (!active) return;
            setNow(Date.now());
            const timer = setInterval(() => setNow(Date.now()), 1000);
            return () => clearInterval(timer);
        },
        [active]
    );
    return now;
}

const JobCard = memo(function JobCard({ job, now, onStart, onStop, onDelete }) {
    const status = job.running ? "Running" : "Stopped";
    return (
        <article className="card cron-job" data-running={job.running}>
            <div className="cron-job__head">
                <div className="cron-job__title">
                    <h3>{job.name}</h3>
                    <div className="text-muted">{job.task}</div>
                </div>
                <span className="cron-status" data-running={job.running}>
                    <i aria-hidden="true" />
                    {status}
                </span>
            </div>

            <div className="cron-job__schedule">
                <code>{job.schedule}</code>
                <span className="text-muted">{describeCron(job.schedule)}</span>
            </div>

            <dl className="cron-job__stats">
                <div>
                    <dt>Next run</dt>
                    <dd>{job.running && job.nextRun ? formatCountdown(job.nextRun, now) : "—"}</dd>
                </div>
                <div>
                    <dt>Last run</dt>
                    <dd>{formatDateTime(job.lastRun)}</dd>
                </div>
                <div>
                    <dt>Runs</dt>
                    <dd>{job.runCount || 0}</dd>
                </div>
            </dl>

            <div className="cron-job__actions">
                <button className="btn btn--success flex-grow" onClick={() => onStart(job.id)} disabled={job.running}>
                    <Icon name="play" size={14} /> Start
                </button>
                <button className="btn btn--danger flex-grow" onClick={() => onStop(job.id)} disabled={!job.running}>
                    <Icon name="stop" size={14} /> End
                </button>
                <button className="icon-button" aria-label={"Delete " + job.name} onClick={() => onDelete(job)}>
                    <Icon name="trash" />
                </button>
            </div>
        </article>
    );
});

function AddJobModal({ onSave, onClose }) {
    const [name, setName] = useState("");
    const [task, setTask] = useState("");
    const [preset, setPreset] = useState(CRON_PRESETS[3].value);
    const [custom, setCustom] = useState("");

    const schedule = preset === CUSTOM ? custom.trim() : preset;
    const valid = isValidCron(schedule);
    const nextRun = valid ? getNextRun(schedule) : null;
    const canSave = name.trim() && valid;

    function handleSubmit(event) {
        event.preventDefault();
        if (canSave) onSave({ name: name.trim(), task: task.trim() || "Custom job", schedule });
    }

    return (
        <Modal title="New cron job" onClose={onClose}>
            <form className="cron-form" onSubmit={handleSubmit}>
                <h3>New cron job</h3>
                <label className="form-label">
                    Job name
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Fee reminder" maxLength={60} />
                </label>
                <label className="form-label">
                    What it does (optional)
                    <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="e.g. Send fee due messages" maxLength={100} />
                </label>
                <label className="form-label">
                    Schedule
                    <select value={preset} onChange={(e) => setPreset(e.target.value)}>
                        {CRON_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>
                                {p.label}
                            </option>
                        ))}
                        <option value={CUSTOM}>Custom cron expression…</option>
                    </select>
                </label>
                {preset === CUSTOM && (
                    <label className="form-label">
                        Cron expression
                        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="min hour day month weekday  e.g. 30 7 * * 1-5" aria-invalid={custom !== "" && !valid} spellCheck={false} />
                    </label>
                )}
                <div className="text-muted cron-form__hint" aria-live="polite">
                    {valid ? (
                        <>
                            <code>{schedule}</code> · next run {formatDateTime(nextRun)}
                        </>
                    ) : (
                        <span style={{ color: "var(--r-tx)" }}>Enter 5 fields: minute hour day month weekday</span>
                    )}
                </div>
                <div className="flex-row">
                    <button type="submit" className="btn flex-grow" disabled={!canSave}>
                        Add job
                    </button>
                    <button type="button" className="btn btn--secondary flex-grow" onClick={onClose}>
                        Cancel
                    </button>
                </div>
            </form>
        </Modal>
    );
}

// Cron Jobs: list of scheduled jobs, each with Start and End buttons.
function CronJobs({ jobs, setJobs, logs, setLogs, controls, showToast }) {
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [jobToDelete, setJobToDelete] = useState(null);

    const runningCount = useMemo(() => jobs.filter((j) => j.running).length, [jobs]);
    const now = useNow(runningCount > 0);

    const { start, stop, startAll, stopAll } = controls;
    const handleStart = useCallback((id) => { start(id); showToast("Job started"); }, [start, showToast]);
    const handleStop = useCallback((id) => { stop(id); showToast("Job ended"); }, [stop, showToast]);
    const closeAdd = useCallback(() => setIsAddOpen(false), []);
    const closeDelete = useCallback(() => setJobToDelete(null), []);

    function handleAdd(data) {
        setJobs((prev) => prev.concat({ id: "job-" + Date.now(), ...data, running: false, nextRun: null, lastRun: null, runCount: 0 }));
        setIsAddOpen(false);
        showToast("Job added. Press Start to run it.");
    }

    function handleDelete() {
        setJobs((prev) => prev.filter((j) => j.id !== jobToDelete.id));
        setLogs((prev) => prev.filter((l) => l.jobId !== jobToDelete.id));
        setJobToDelete(null);
    }

    return (
        <>
            <div className="card">
                <div className="section-header" style={{ marginBottom: 0 }}>
                    <div className="flex-grow">
                        <h2>Cron Jobs</h2>
                        <div className="text-muted" aria-live="polite">
                            {runningCount} of {jobs.length} running · jobs run while this app is open
                        </div>
                    </div>
                    <div className="cron-toolbar">
                        <button className="btn btn--success btn--small" onClick={startAll} disabled={jobs.length === 0 || runningCount === jobs.length}>
                            <Icon name="play" size={13} /> Start all
                        </button>
                        <button className="btn btn--danger btn--small" onClick={stopAll} disabled={runningCount === 0}>
                            <Icon name="stop" size={13} /> End all
                        </button>
                        <button className="btn btn--small" onClick={() => setIsAddOpen(true)}>
                            <Icon name="plus" size={14} /> New job
                        </button>
                    </div>
                </div>
            </div>

            {jobs.length === 0 ? (
                <div className="card">
                    <EmptyState title="No cron jobs yet" hint="Press “New job” to schedule one." />
                </div>
            ) : (
                <div className="cron-grid">
                    {jobs.map((job) => (
                        <JobCard key={job.id} job={job} now={now} onStart={handleStart} onStop={handleStop} onDelete={setJobToDelete} />
                    ))}
                </div>
            )}

            <div className="card">
                <div className="section-header">
                    <div className="flex-grow">
                        <h3>Recent runs</h3>
                    </div>
                    {logs.length > 0 && (
                        <button className="btn btn--secondary btn--small" onClick={() => setLogs([])}>
                            Clear
                        </button>
                    )}
                </div>
                {logs.length === 0 ? (
                    <div className="text-muted">Nothing has run yet. Start a job and its runs will show here.</div>
                ) : (
                    <ul className="cron-log">
                        {logs.map((log) => (
                            <li key={log.id}>
                                <span className="cron-log__dot" aria-hidden="true" />
                                <span className="cron-log__name">{log.name}</span>
                                <span className="text-muted">{formatDateTime(log.at)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {isAddOpen && <AddJobModal onSave={handleAdd} onClose={closeAdd} />}
            {jobToDelete && (
                <Modal title="Delete job" onClose={closeDelete}>
                    <h3>Delete “{jobToDelete.name}”?</h3>
                    <p className="text-muted">This removes the job and its run history.</p>
                    <div className="flex-row">
                        <button className="btn btn--danger flex-grow" onClick={handleDelete}>Delete</button>
                        <button className="btn btn--secondary flex-grow" onClick={closeDelete}>Cancel</button>
                    </div>
                </Modal>
            )}
        </>
    );
}

export default memo(CronJobs);
