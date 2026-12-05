# Naming guide

Names in this project are written so that a developer with ~2 years of experience can read the code without a dictionary.

## Folder map
| Path | What is inside |
|---|---|
| `src/App.jsx` | Layout shell: sidebar, top bar, page switch, toast, saved state |
| `src/pages/` | One file per screen (`MarkAttendance`, `ClassMaster`, `AddStudent` ...) |
| `src/components/ui.jsx` | Small reusable pieces (`Icon`, `Modal`, `StatusTag`, `AttendanceBarChart` ...) |
| `src/data/students.js` | Demo students, date helpers, attendance helpers |
| `src/data/classMaster.js` | Class + section master helpers |
| `src/utils/` | `storage.js` (localStorage), `image.js` (photo compression) |
| `src/index.css` | App-wide styles |
| `src/styles/student-forms.css` | Styles for Class Master, Add Student, directory photos |

## Rules
- **Functions** start with a verb: `getAttendanceStatus`, `saveNewStudent`, `toggleSectionLink`, `validateForm`.
- **Yes/no values** start with `is` / `has`: `isMenuOpen`, `isProcessingPhotos`, `isLinked`.
- **Constants** are `UPPER_SNAKE_CASE`: `CLASS_SECTIONS`, `ATTENDANCE_STATUSES`.
- **Page ids** equal the page component name in camelCase: `markAttendance`, `studentDirectory`, `classMaster`.
- **"class section"** means class + section together, e.g. `"5A"`. **"class name"** means only the class, e.g. `"5"`.
- **CSS classes** are lowercase-kebab and describe what the thing *is*: `sidebar`, `nav-item`, `status-tag`, `class-card`.
  - parts of a block: `block__part` (`class-card__header`, `photo-tile__caption`)
  - variants: `block--variant` (`btn--danger`, `avatar--large`)
  - state: `is-active`, `is-open`, `is-visible`

## Data fields that keep their short names
Students and leave requests are already saved in browsers (localStorage) with these keys, so they were **not** renamed (renaming would hide old data):
`cls` (class + section, "5A"), `roll`, `parent`, `from`/`to`, and the form keys `emerName`, `admDate`, `prevSchool`. They are explained in the comments at the top of `src/data/students.js`.

## Old CSS class -> new CSS class
| Old | New | Old | New |
|---|---|---|---|
| `app` | `app-layout` | `side` | `sidebar` |
| `brand` | `sidebar-brand` | `nv` / `on` / `cnt` | `nav-item` / `is-active` / `nav-badge` |
| `scrim` | `sidebar-backdrop` | `main` | `main-content` |
| `top` | `top-bar` | `pg` | `page-content` |
| `g4` / `g2` | `card-grid` / `two-column-grid` | `split` / `stack` | `split-layout` / `content-stack` |
| `row` | `flex-row` | `sp` | `flex-grow` |
| `mu` | `text-muted` | `head` | `section-header` |
| `pick` | `selectable-card` | `card flat` | `card card--flat` |
| `btn s` / `sm` | `btn btn--secondary` / `btn--small` | `red` / `grn` | `btn--danger` / `btn--success` |
| `ib` / `ham` / `bd` | `icon-button` / `menu-toggle` / `notification-badge` | `fx` / `lead` | `input-with-icon` / `input-icon-leading` |
| `w-s` / `w-m` | `width-small` / `width-medium` | `tag` | `status-tag` |
| `av` (`sm`/`lg`) | `avatar` (`avatar--small`/`--large`) | `ico` | `icon-badge` |
| `stat` | `stat-value` | `bar` (+ `<i>`) | `progress-bar` (+ `progress-bar-fill`) |
| `stackbar` | `stacked-bar` | `legend` / `dot` | `status-legend` / `legend-dot` |
| `chart` / `col` | `bar-chart` / `bar-chart-column` | `days` | `daily-pattern` |
| `seg` | `status-toggle-group` | `tw` / `stk` | `table-wrapper` / `table-stacked-mobile` |
| `scroll-y` | `scroll-vertical` | `mod` | `modal-overlay` + `modal-dialog` |
| `bad` (toast) | `toast--error` | `tg` | `toggle-switch` |
| `banner` | `welcome-banner` | `login` | `login-page` |
| `hide-m` | `hide-on-mobile` | `stats` | `stats-grid` |
| `sr` | `visually-hidden` | `[data-s]` | `[data-status]` |

`pm-*` classes (Class Master / Add Student) became: `page-hero`, `hero-stats`, `hero-stat`, `add-form-card`, `section-pill`, `class-grid`, `class-card`, `class-badge`, `section-chip`, `add-student-layout`, `form-grid`, `form-field`, `field-error`, `input-with-prefix`, `photo-grid`, `photo-tile`, `admission-card`, `form-action-bar`, `student-photo-avatar`, `student-photo-gallery` (and their `__parts`). `btn pm-cta` is now `btn btn--gradient`.

## Old function / variable -> new
| Old | New |
|---|---|
| `loadData` / `saveData` | `loadFromStorage` / `saveToStorage` |
| `goToPage` / `showMessage` | `navigateToPage` / `showToast` |
| `addStudent` (App) | `saveNewStudent` |
| `getStatus` | `getAttendanceStatus` |
| `getClassSummary` | `getClassAttendanceSummary` |
| `isClassSaved` | `isClassAttendanceSaved` |
| `isPresent` | `countsAsPresent` |
| `daysAgo` / `toISO` | `getDateDaysAgo` / `toIsoDate` |
| `weekdayName` / `prettyDate` | `getWeekdayName` / `formatReadableDate` |
| `STUDENTS` / `CLASSES` / `STATUS_LIST` | `DEMO_STUDENTS` / `CLASS_SECTIONS` / `ATTENDANCE_STATUSES` |
| `STUDENTS_BY_CLASS` / `STUDENT_BY_ID` | `STUDENTS_BY_CLASS_SECTION` / `STUDENTS_BY_ID` |
| `classLabel` / `classBadge` / `cleanName` | `getClassLabel` / `getClassBadgeText` / `normalizeWhitespace` |
| `studentClass` / `studentSection` | `getStudentClassName` / `getStudentSectionName` |
| `DEFAULT_MASTER` (`data/master.js`) | `DEFAULT_CLASS_MASTER` (`data/classMaster.js`) |
| `EmptyBox` / `SimpleBars` / `percentColor` | `EmptyState` / `AttendanceBarChart` / `getPercentColor` |
| `Attendance` page | `MarkAttendance` |
| `extraStudents` / `newStudents` | `addedStudents` |
| `master` / `setMaster` (props) | `classMaster` / `setClassMaster` |
| `leaves` / `setLeaves` (props) | `leaveRequests` / `setLeaveRequests` |
| AddStudent: `set` / `bind` / `digits` | `updateField` / `getInputProps` / `getDigitsOnlyInputProps` |
| AddStudent: `validate` / `save` / `changeClass` | `validateForm` / `saveStudent` / `handleClassChange` |
| ClassMaster: `askDelete` / `confirmDelete` / `toggleLink` | `requestDeleteClass` / `confirmDeleteClass` / `toggleSectionLink` |
| Dashboard: `downloadCsv` / `csvCell` | `exportTodayAttendanceCsv` / `escapeCsvValue` |
| Icon names `grad`, `gear`, `tick`, `x`, `trend`, `xcircle`, `pin` ... | `graduationCap`, `sliders`, `checkMark`, `close`, `trendUp`, `crossCircle`, `mapPin` ... |
