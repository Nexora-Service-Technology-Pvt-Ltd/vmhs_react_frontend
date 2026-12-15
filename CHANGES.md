# Changes

## Bugs fixed
1. **Wrong "today" in India (12:00–5:30 AM).** Dates were built with `toISOString()` (UTC). Now local-date based (`toISO`, `daysAgo`); weekday names are read in UTC so they never shift.
2. **localStorage was read and parsed on every render** (`useState(loadData(...))`). Now read once with lazy initial state.
3. **Toast messages vanished early.** Old timers were never cleared, so a second message was hidden by the first timer. Fixed with a cleared/ref timer.
4. **Notifications always said "Class 6B attendance pending"**, even after saving. Now computed from saved attendance for every class.
5. **Opening "Class & Section" from the menu reused the last class** opened from the dashboard. Fixed.
6. **Date boxes accepted future dates when typed.** Clamped to today.
7. **CSV export** broke on names with commas/quotes and leaked the blob URL. Quoted + URL released.
8. **Session lost on refresh.** Login is now kept (cleared on logout). Login also trims/ignores case in User ID.
9. **Theme flash:** dark theme is applied before first paint; first-time visitors follow the system theme.
10. `.On Leave` CSS class could never match (space in class name); status colours now use `data-s`.
11. Empty-list edge cases (NaN %) guarded; remark inputs in Leave Approvals are now controlled.

## Performance (why it felt laggy)
- Removed `backdrop-filter: blur()` from every card, the sidebar and the sticky top bar (the biggest scroll/GPU cost).
- Removed the 0.5 s slide-in animation that replayed on every card on every page; one 0.18 s fade on page change remains.
- Replaced `transition: all` with transitions on colour/opacity/transform only; mobile menu slides with `transform`.
- Pages are lazy-loaded (code-split) – first load ships only the shell + login.
- `React.memo` on pages/rows, stable callbacks (`useCallback`), `useMemo` for dashboard/class/student calculations.
- Mark Attendance: only the clicked row re-renders (was the whole table).
- Search boxes use `useDeferredValue`, so typing stays instant.
- Pre-built lookups (`STUDENTS_BY_CLASS`, `STUDENT_BY_ID`) instead of re-filtering lists.
- Toast changes no longer re-render the open page.

## UI / UX
- One consistent design system (tokens for light + dark), solid surfaces, dark navy sidebar.
- Dashboard: "today" stacked status bar, Needs-attention list sorted lowest first, quick "Mark attendance" action.
- Top bar shows the current page; pending-leave count on the menu and bell.
- Mark Attendance: live counts, unsaved-changes counter, segmented status buttons, phone layout without sideways scrolling.
- Mobile menu with backdrop, Escape to close; modals trap focus and close with Escape.
- Better empty states, clearer button/error wording, accessible labels, visible keyboard focus, reduced-motion support.
- Login page kept exactly as the original design.

## Cron Jobs menu
- New **Cron Jobs** menu item/page (`src/pages/CronJobs.jsx`, `src/styles/cron.css`).
- Each job has **Start** and **End** buttons, plus **Start all / End all**, add (presets or custom 5-field cron) and delete.
- Scheduler (`src/hooks/useCronScheduler.js`, `src/utils/cron.js`) lives in App, so jobs keep running while other pages are open. State is saved in localStorage; a run missed while the tab was closed is skipped, not replayed.
- Jobs currently run in the browser and show a toast + "Recent runs" entry. To run real work, put your API call in `handleCronRun` in App.jsx.
