import { memo, useState, useMemo, useCallback } from "react";
import "../styles/premium.css";
import { STUDENTS, TODAY, getInitials } from "../data/students";
import { classLabel, cleanName, studentClass, studentSection } from "../data/master";
import { compressImage } from "../utils/image";
import { Icon } from "../components/ui";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// The five photos every student needs (used later for face recognition and ID cards)
const PHOTO_SLOTS = [
  { label: "Front", hint: "Face the camera" },
  { label: "Left side", hint: "Turn head left" },
  { label: "Right side", hint: "Turn head right" },
  { label: "Smiling", hint: "Natural smile" },
  { label: "Full length", hint: "Head to toe" },
];

const EMPTY = {
  firstName: "", lastName: "", gender: "", dob: "", blood: "",
  className: "", section: "", roll: "", admDate: TODAY, prevSchool: "",
  father: "", mother: "", phone: "", altPhone: "", email: "",
  address: "", city: "", state: "", pin: "",
  emerName: "", emerPhone: "", medical: "",
};

// Order used to jump to the first problem
const FIELD_ORDER = [
  "firstName", "gender", "dob", "photos", "className", "section", "roll",
  "father", "phone", "altPhone", "email", "pin",
];

const PHONE_OK = /^[6-9]\d{9}$/;

// One label + input + error line
function Field({ id, label, required, error, hint, span, children }) {
  return (
    <div className={span ? "pm-field pm-span" : "pm-field"} data-err={error ? "true" : "false"}>
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true">*</i>}
      </label>
      {children}
      {error ? <div className="pm-err" id={id + "-e"} role="alert">{error}</div> : hint ? <div className="pm-hint">{hint}</div> : null}
    </div>
  );
}

function SectionHead({ icon, title, sub, children }) {
  return (
    <div className="pm-sec-head">
      <span className="ico"><Icon name={icon} /></span>
      <div className="sp">
        <h3>{title}</h3>
        <div className="mu">{sub}</div>
      </div>
      {children}
    </div>
  );
}

// Add a new student: details, five photos, class and section from the master.
function AddStudent({ master, extraStudents, onSave, goToPage, showMessage }) {
  const [form, setForm] = useState(EMPTY);
  const [photos, setPhotos] = useState([null, null, null, null, null]);
  const [errors, setErrors] = useState({});
  const [dragSlot, setDragSlot] = useState(-1);
  const [busy, setBusy] = useState(false);

  const allStudents = useMemo(() => STUDENTS.concat(extraStudents), [extraStudents]);

  // Next free student ID, following the existing pattern STU2026001
  const nextId = useMemo(function () {
    let max = 0;
    for (const s of allStudents) max = Math.max(max, Number(s.id.slice(7)) || 0);
    return "STU2026" + String(max + 1).padStart(3, "0");
  }, [allStudents]);

  const chosenClass = master.classes.find((c) => c.name === form.className);
  const sectionOptions = chosenClass ? chosenClass.sections : [];

  // Next free roll number in the chosen class + section
  const nextRoll = useMemo(function () {
    if (!form.className || !form.section) return null;
    let max = 0;
    for (const s of allStudents) {
      if (studentClass(s) === form.className && studentSection(s) === form.section) max = Math.max(max, Number(s.roll) || 0);
    }
    return max + 1;
  }, [allStudents, form.className, form.section]);

  const photoCount = photos.filter(Boolean).length;

  // ----- Form helpers -----
  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }
  const bind = (key) => ({
    id: "f-" + key,
    value: form[key],
    onChange: (e) => set(key, e.target.value),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? "f-" + key + "-e" : undefined,
  });
  const digits = (key, max) => ({
    ...bind(key),
    inputMode: "numeric",
    onChange: (e) => set(key, e.target.value.replace(/\D/g, "").slice(0, max)),
  });

  function changeClass(value) {
    const c = master.classes.find((x) => x.name === value);
    setForm((f) => ({ ...f, className: value, section: c && c.sections.includes(f.section) ? f.section : c && c.sections.length === 1 ? c.sections[0] : "" }));
    setErrors((e) => ({ ...e, className: undefined, section: undefined }));
  }

  // ----- Photos -----
  // Put the chosen files in the tapped slot first, then in the next empty slots.
  const fillPhotos = useCallback(
    async function (fileList, startSlot) {
      const files = Array.from(fileList).filter((f) => f.type && f.type.startsWith("image/"));
      if (files.length === 0) {
        showMessage("Choose image files (JPG, PNG or WebP).", true);
        return;
      }
      setBusy(true);
      try {
        const done = await Promise.all(files.slice(0, 5).map((f) => compressImage(f).catch(() => null)));
        const images = done.filter(Boolean);
        if (images.length < files.slice(0, 5).length) showMessage("One photo could not be read. Try another file.", true);
        setPhotos(function (old) {
          const next = old.slice();
          const order = [];
          if (startSlot >= 0) order.push(startSlot);
          for (let i = 0; i < 5; i++) if (!next[i] && i !== startSlot) order.push(i);
          images.forEach((img, k) => {
            if (k < order.length) next[order[k]] = img;
          });
          return next;
        });
        setErrors((e) => (e.photos ? { ...e, photos: undefined } : e));
      } finally {
        setBusy(false);
      }
    },
    [showMessage]
  );

  function removePhoto(i) {
    setPhotos((old) => old.map((p, k) => (k === i ? null : p)));
  }

  // ----- Validation + save -----
  function validate() {
    const e = {};
    if (!cleanName(form.firstName)) e.firstName = "Enter the student's first name.";
    if (!form.gender) e.gender = "Choose a gender.";
    if (!form.dob) e.dob = "Enter the date of birth.";
    else {
      const age = (new Date(TODAY) - new Date(form.dob)) / 31557600000;
      if (form.dob > TODAY || age < 2 || age > 25) e.dob = "Check the date of birth. Age must be between 2 and 25.";
    }
    if (photoCount < 5) e.photos = "Add all 5 photos. " + (5 - photoCount) + " still missing.";
    if (!form.className) e.className = "Choose a class.";
    if (!form.section) e.section = form.className && sectionOptions.length === 0 ? "This class has no sections. Link one in Class Master." : "Choose a section.";
    if (!form.roll) e.roll = "Enter a roll number.";
    else if (Number(form.roll) < 1) e.roll = "Roll number must be 1 or more.";
    else if (form.className && form.section && allStudents.some((s) => studentClass(s) === form.className && studentSection(s) === form.section && Number(s.roll) === Number(form.roll))) {
      e.roll = "Roll " + form.roll + " is taken in " + classLabel(form.className) + " – " + form.section + ".";
    }
    if (!cleanName(form.father)) e.father = "Enter the father's name.";
    if (!PHONE_OK.test(form.phone)) e.phone = "Enter a 10-digit mobile number.";
    if (form.altPhone && !PHONE_OK.test(form.altPhone)) e.altPhone = "Enter a 10-digit mobile number or leave it empty.";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email, like name@example.com.";
    if (form.pin && !/^\d{6}$/.test(form.pin)) e.pin = "PIN code has 6 digits.";
    return e;
  }

  function save(addAnother) {
    const e = validate();
    setErrors(e);
    const firstBad = FIELD_ORDER.find((k) => e[k]);
    if (firstBad) {
      showMessage("Fix the highlighted fields to continue.", true);
      const el = document.getElementById(firstBad === "photos" ? "photos" : "f-" + firstBad);
      if (el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.focus({ preventScroll: true });
      }
      return;
    }

    const first = cleanName(form.firstName);
    const last = cleanName(form.lastName);
    const student = {
      id: nextId,
      name: (first + " " + last).trim(),
      cls: form.className + form.section,
      className: form.className,
      section: form.section,
      roll: Number(form.roll),
      parent: cleanName(form.father),
      phone: "+91 " + form.phone,
      index: allStudents.length,
      gender: form.gender,
      dob: form.dob,
      blood: form.blood,
      admDate: form.admDate || TODAY,
      prevSchool: cleanName(form.prevSchool),
      father: cleanName(form.father),
      mother: cleanName(form.mother),
      altPhone: form.altPhone ? "+91 " + form.altPhone : "",
      email: form.email.trim(),
      address: form.address.trim(),
      city: cleanName(form.city),
      state: cleanName(form.state),
      pin: form.pin,
      emerName: cleanName(form.emerName),
      emerPhone: form.emerPhone ? "+91 " + form.emerPhone : "",
      medical: form.medical.trim(),
      photos: photos,
      addedOn: TODAY,
    };

    if (!onSave(student)) return; // App shows the reason (for example browser storage is full)

    if (addAnother) {
      setForm({ ...EMPTY, className: form.className, section: form.section });
      setPhotos([null, null, null, null, null]);
      setErrors({});
      window.scrollTo(0, 0);
    } else {
      goToPage("directory");
    }
  }

  // ----- Nothing to choose from yet -----
  if (master.classes.length === 0 || master.classes.every((c) => c.sections.length === 0)) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <div className="pm-num" style={{ margin: "0 auto 14px" }} aria-hidden="true"><Icon name="layers" size={26} /></div>
        <h2>Set up a class and section first</h2>
        <p className="mu" style={{ maxWidth: 420, margin: "8px auto 18px" }}>
          Every student joins a class and a section. Create them in Class Master, then come back to add the student.
        </p>
        <button className="btn pm-cta" onClick={() => goToPage("master")}>Open Class Master</button>
      </div>
    );
  }

  const fullName = (cleanName(form.firstName) + " " + cleanName(form.lastName)).trim();

  return (
    <>
      <div className="pm-hero">
        <button type="button" className="btn ghost sm pm-back" onClick={() => goToPage("directory")}>
          <Icon name="arrowleft" size={16} /> Back to directory
        </button>
        <div className="pm-hero-row">
          <div>
            <h2>New student admission</h2>
            <p>Fill in the details and add five photos. Fields marked * are required. The student will appear in the directory right away.</p>
          </div>
          <div className="pm-stats">
            <div className="pm-stat"><b style={{ fontSize: 18, lineHeight: "26px" }}>{nextId}</b><span>Student ID</span></div>
            <div className="pm-stat"><b>{photoCount}/5</b><span>Photos added</span></div>
          </div>
        </div>
      </div>

      <form className="pm-layout" noValidate onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <div className="pm-form">
          {/* ----- Student details ----- */}
          <section className="card" aria-label="Student details">
            <SectionHead icon="user" title="Student details" sub="Name, gender and date of birth as on the birth certificate" />
            <div className="pm-grid">
              <Field id="f-firstName" label="First name" required error={errors.firstName}>
                <input {...bind("firstName")} autoComplete="off" maxLength={40} placeholder="Aarav" />
              </Field>
              <Field id="f-lastName" label="Last name">
                <input {...bind("lastName")} autoComplete="off" maxLength={40} placeholder="Sharma" />
              </Field>
              <Field id="f-gender" label="Gender" required error={errors.gender}>
                <select {...bind("gender")}>
                  <option value="">Select</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field id="f-dob" label="Date of birth" required error={errors.dob}>
                <input type="date" {...bind("dob")} max={TODAY} />
              </Field>
              <Field id="f-blood" label="Blood group">
                <select {...bind("blood")}>
                  <option value="">Not known</option>
                  {BLOOD_GROUPS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </Field>
            </div>
          </section>

          {/* ----- Photos ----- */}
          <section className="card" aria-label="Student photos">
            <SectionHead icon="camera" title="Student photos" sub="Five clear photos with good light. Drop files on a tile or pick several at once.">
              <label className="btn s sm" style={{ cursor: "pointer" }}>
                <Icon name="upload" size={16} /> Choose photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr"
                  aria-label="Choose up to five photos at once"
                  onChange={(e) => { fillPhotos(e.target.files, -1); e.target.value = ""; }}
                />
              </label>
            </SectionHead>

            <div className="pm-meter">
              <div className="bar" role="progressbar" aria-valuenow={photoCount * 20} aria-valuemin={0} aria-valuemax={100} aria-label="Photos added">
                <i style={{ width: photoCount * 20 + "%", background: photoCount === 5 ? "var(--g)" : "var(--pr)" }} />
              </div>
              <b>{busy ? "Preparing…" : photoCount + " of 5 added"}</b>
            </div>

            <div id="photos" className="pm-photos-wrap" tabIndex={-1}>
              <div className="pm-photos">
                {PHOTO_SLOTS.map(function (slot, i) {
                  const src = photos[i];
                  return (
                    <div className="pm-slot" key={slot.label}>
                      <label
                        className="pm-ph"
                        data-has={src ? "true" : "false"}
                        data-drag={dragSlot === i ? "true" : "false"}
                        onDragOver={(e) => { e.preventDefault(); setDragSlot(i); }}
                        onDragLeave={() => setDragSlot(-1)}
                        onDrop={(e) => { e.preventDefault(); setDragSlot(-1); fillPhotos(e.dataTransfer.files, i); }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr"
                          aria-label={(src ? "Replace " : "Add ") + slot.label + " photo"}
                          onChange={(e) => { fillPhotos(e.target.files, i); e.target.value = ""; }}
                        />
                        {src ? (
                          <>
                            <img src={src} alt={slot.label + " photo"} />
                            <span className="pm-ok" aria-hidden="true"><Icon name="tick" size={14} /></span>
                            <span className="pm-cap">{slot.label}</span>
                          </>
                        ) : (
                          <span className="pm-empty">
                            <span className="pm-camera"><Icon name="camera" size={20} /></span>
                            <b>{slot.label}</b>
                            <small>{slot.hint}</small>
                          </span>
                        )}
                      </label>
                      {src && (
                        <button type="button" className="pm-x" aria-label={"Remove " + slot.label + " photo"} onClick={() => removePhoto(i)}>
                          <Icon name="x" size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {errors.photos && <div className="pm-err pm-photos-err" role="alert">{errors.photos}</div>}
            </div>
          </section>

          {/* ----- Class and admission ----- */}
          <section className="card" aria-label="Class and admission">
            <SectionHead icon="layers" title="Class and admission" sub="Classes and sections come from Class Master">
              <button type="button" className="btn s sm" onClick={() => goToPage("master")}>
                <Icon name="book" size={16} /> Manage classes
              </button>
            </SectionHead>
            <div className="pm-grid">
              <Field id="f-className" label="Class" required error={errors.className}>
                <select {...bind("className")} onChange={(e) => changeClass(e.target.value)}>
                  <option value="">Select class</option>
                  {master.classes.map((c) => <option key={c.id} value={c.name}>{classLabel(c.name)}</option>)}
                </select>
              </Field>
              <Field id="f-section" label="Section" required error={errors.section}>
                <select {...bind("section")} disabled={!chosenClass || sectionOptions.length === 0}>
                  <option value="">{chosenClass ? (sectionOptions.length ? "Select section" : "No sections linked") : "Choose a class first"}</option>
                  {sectionOptions.map((s) => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </Field>
              <Field id="f-roll" label="Roll number" required error={errors.roll} hint={nextRoll ? "Next free roll number: " + nextRoll : "Pick class and section to see the next free roll"}>
                <input {...digits("roll", 4)} placeholder={nextRoll ? String(nextRoll) : "e.g. 18"} />
              </Field>
              <Field id="f-admDate" label="Admission date">
                <input type="date" {...bind("admDate")} max={TODAY} />
              </Field>
              <Field id="f-prevSchool" label="Previous school" span>
                <input {...bind("prevSchool")} maxLength={80} placeholder="Leave empty for a new admission" />
              </Field>
            </div>
          </section>

          {/* ----- Parents ----- */}
          <section className="card" aria-label="Parents and contact">
            <SectionHead icon="users" title="Parents and contact" sub="The primary mobile number receives attendance alerts" />
            <div className="pm-grid">
              <Field id="f-father" label="Father's name" required error={errors.father}>
                <input {...bind("father")} maxLength={60} autoComplete="off" />
              </Field>
              <Field id="f-mother" label="Mother's name">
                <input {...bind("mother")} maxLength={60} autoComplete="off" />
              </Field>
              <Field id="f-phone" label="Primary mobile" required error={errors.phone}>
                <div className="pm-pre"><span>+91</span><input {...digits("phone", 10)} type="tel" autoComplete="off" placeholder="98765 43210" /></div>
              </Field>
              <Field id="f-altPhone" label="Alternate mobile" error={errors.altPhone}>
                <div className="pm-pre"><span>+91</span><input {...digits("altPhone", 10)} type="tel" autoComplete="off" /></div>
              </Field>
              <Field id="f-email" label="Parent email" error={errors.email} span>
                <input {...bind("email")} type="email" maxLength={80} autoComplete="off" placeholder="name@example.com" />
              </Field>
            </div>
          </section>

          {/* ----- Address ----- */}
          <section className="card" aria-label="Address">
            <SectionHead icon="pin" title="Address" sub="Home address of the student" />
            <div className="pm-grid">
              <Field id="f-address" label="Address" span>
                <textarea {...bind("address")} className="pm-ta" maxLength={200} placeholder="House number, street, area" />
              </Field>
              <Field id="f-city" label="City">
                <input {...bind("city")} maxLength={40} autoComplete="off" />
              </Field>
              <Field id="f-state" label="State">
                <input {...bind("state")} maxLength={40} autoComplete="off" />
              </Field>
              <Field id="f-pin" label="PIN code" error={errors.pin}>
                <input {...digits("pin", 6)} autoComplete="off" />
              </Field>
            </div>
          </section>

          {/* ----- Emergency and health ----- */}
          <section className="card" aria-label="Emergency and health">
            <SectionHead icon="heart" title="Emergency and health" sub="Optional, but useful if the school needs to act quickly" />
            <div className="pm-grid">
              <Field id="f-emerName" label="Emergency contact name">
                <input {...bind("emerName")} maxLength={60} autoComplete="off" />
              </Field>
              <Field id="f-emerPhone" label="Emergency mobile">
                <div className="pm-pre"><span>+91</span><input {...digits("emerPhone", 10)} type="tel" autoComplete="off" /></div>
              </Field>
              <Field id="f-medical" label="Allergies or medical notes" span>
                <textarea {...bind("medical")} className="pm-ta" maxLength={300} placeholder="For example: allergic to peanuts" />
              </Field>
            </div>
          </section>

          <div className="pm-actions">
            <span className="mu sp">
              {photoCount < 5 ? 5 - photoCount + " more " + (5 - photoCount === 1 ? "photo" : "photos") + " needed" : "All 5 photos added"}
            </span>
            <button type="button" className="btn s" onClick={() => goToPage("directory")}>Cancel</button>
            <button type="button" className="btn s" onClick={() => save(true)} disabled={busy}>Save and add another</button>
            <button className="btn pm-cta" disabled={busy}><Icon name="userplus" size={16} /> Add student</button>
          </div>
        </div>

        {/* ----- Live admission card ----- */}
        <aside className="pm-aside" aria-label="Admission card preview">
          <div className="pm-id">
            <div className="pm-id-top" />
            <div className="pm-id-photo">
              {photos[0] ? <img src={photos[0]} alt="" /> : fullName ? getInitials(fullName).slice(0, 2).toUpperCase() : <Icon name="user" size={36} />}
            </div>
            <div className="pm-id-body">
              <h3>{fullName || "Student name"}</h3>
              <div className="mu">{nextId}</div>
              <div className="pm-id-tags">
                <span>{form.className ? classLabel(form.className) : "Class"}</span>
                <span>{form.section ? "Section " + form.section : "Section"}</span>
                {form.roll && <span>Roll {form.roll}</span>}
              </div>
              <dl>
                <div><dt>Father</dt><dd>{cleanName(form.father) || "—"}</dd></div>
                <div><dt>Mobile</dt><dd>{form.phone ? "+91 " + form.phone : "—"}</dd></div>
                <div><dt>Born</dt><dd>{form.dob || "—"}</dd></div>
              </dl>
              <div className="pm-dots" aria-hidden="true">
                {photos.map((p, i) => <i key={i} data-on={p ? "true" : "false"} />)}
              </div>
            </div>
          </div>
        </aside>
      </form>
    </>
  );
}

export default memo(AddStudent);
