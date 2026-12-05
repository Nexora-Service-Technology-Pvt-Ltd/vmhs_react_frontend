import { memo, useState, useMemo, useCallback } from "react";
import "../styles/student-forms.css";
import { DEMO_STUDENTS, TODAY, getInitials } from "../data/students";
import { getClassLabel, normalizeWhitespace, getStudentClassName, getStudentSectionName } from "../data/classMaster";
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
const REQUIRED_PHOTO_COUNT = PHOTO_SLOTS.length;

function createEmptyPhotos() {
  return new Array(REQUIRED_PHOTO_COUNT).fill(null);
}

// Starting (empty) values of the form. The keys are also the field names used in validateForm().
const EMPTY_FORM = {
  firstName: "", lastName: "", gender: "", dob: "", blood: "",
  className: "", section: "", roll: "", admDate: TODAY, prevSchool: "",
  father: "", mother: "", phone: "", altPhone: "", email: "",
  address: "", city: "", state: "", pin: "",
  emerName: "", emerPhone: "", medical: "",
};

// Order used to jump to the first problem
const FIELD_FOCUS_ORDER = [
  "firstName", "gender", "dob", "photos", "className", "section", "roll",
  "father", "phone", "altPhone", "email", "pin",
];

// Indian mobile number: 10 digits, starts with 6-9
const VALID_PHONE_PATTERN = /^[6-9]\d{9}$/;

// One label + input + error line
function FormField({ id, label, required, error, hint, fullWidth, children }) {
  return (
    <div className={fullWidth ? "form-field form-grid__full-width" : "form-field"} data-err={error ? "true" : "false"}>
      <label htmlFor={id}>
        {label}
        {required && <i aria-hidden="true">*</i>}
      </label>
      {children}
      {error ? <div className="field-error" id={id + "-error"} role="alert">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  );
}

// Icon + title + sub text at the top of every form section card
function FormSectionHeader({ icon, title, subtitle, children }) {
  return (
    <div className="form-section-header">
      <span className="icon-badge"><Icon name={icon} /></span>
      <div className="flex-grow">
        <h3>{title}</h3>
        <div className="text-muted">{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

// Add a new student: details, five photos, class and section from the class master.
function AddStudent({ classMaster, addedStudents, onSave, navigateToPage, showToast }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [photos, setPhotos] = useState(createEmptyPhotos);
  const [errors, setErrors] = useState({}); // { fieldName: "error text" }
  const [dragOverSlot, setDragOverSlot] = useState(-1); // photo tile under a dragged file, -1 = none
  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);

  const allStudents = useMemo(() => DEMO_STUDENTS.concat(addedStudents), [addedStudents]);

  // Next free student ID, following the existing pattern STU2026001
  const nextStudentId = useMemo(function () {
    let highestNumber = 0;
    for (const student of allStudents) highestNumber = Math.max(highestNumber, Number(student.id.slice(7)) || 0);
    return "STU2026" + String(highestNumber + 1).padStart(3, "0");
  }, [allStudents]);

  const selectedClass = classMaster.classes.find((schoolClass) => schoolClass.name === form.className);
  const availableSections = selectedClass ? selectedClass.sections : [];

  // Next free roll number in the chosen class + section
  const nextRollNumber = useMemo(function () {
    if (!form.className || !form.section) return null;
    let highestRoll = 0;
    for (const student of allStudents) {
      if (getStudentClassName(student) === form.className && getStudentSectionName(student) === form.section) {
        highestRoll = Math.max(highestRoll, Number(student.roll) || 0);
      }
    }
    return highestRoll + 1;
  }, [allStudents, form.className, form.section]);

  const photoCount = photos.filter(Boolean).length;

  // ----- Form helpers -----

  // Change one form field and clear its error message
  function updateField(fieldName, value) {
    setForm((previousForm) => ({ ...previousForm, [fieldName]: value }));
    setErrors((previousErrors) => (previousErrors[fieldName] ? { ...previousErrors, [fieldName]: undefined } : previousErrors));
  }

  // Props every input needs (id, value, change handler, accessibility links to the error text)
  const getInputProps = (fieldName) => ({
    id: "f-" + fieldName,
    value: form[fieldName],
    onChange: (event) => updateField(fieldName, event.target.value),
    "aria-invalid": errors[fieldName] ? true : undefined,
    "aria-describedby": errors[fieldName] ? "f-" + fieldName + "-error" : undefined,
  });

  // Same as getInputProps, but only digits are accepted (mobile numbers, roll number, PIN code)
  const getDigitsOnlyInputProps = (fieldName, maxLength) => ({
    ...getInputProps(fieldName),
    inputMode: "numeric",
    onChange: (event) => updateField(fieldName, event.target.value.replace(/\D/g, "").slice(0, maxLength)),
  });

  // When the class changes, keep the section if the new class has it,
  // pick it automatically if the class has only one section, otherwise clear it.
  function handleClassChange(newClassName) {
    const newClass = classMaster.classes.find((schoolClass) => schoolClass.name === newClassName);
    setForm(function (previousForm) {
      let section = "";
      if (newClass && newClass.sections.includes(previousForm.section)) section = previousForm.section;
      else if (newClass && newClass.sections.length === 1) section = newClass.sections[0];
      return { ...previousForm, className: newClassName, section: section };
    });
    setErrors((previousErrors) => ({ ...previousErrors, className: undefined, section: undefined }));
  }

  // ----- Photos -----
  // Put the chosen files in the tapped slot first, then in the next empty slots.
  const fillPhotos = useCallback(
    async function (fileList, startSlot) {
      const imageFiles = Array.from(fileList).filter((file) => file.type && file.type.startsWith("image/"));
      if (imageFiles.length === 0) {
        showToast("Choose image files (JPG, PNG or WebP).", true);
        return;
      }
      setIsProcessingPhotos(true);
      try {
        const filesToUse = imageFiles.slice(0, REQUIRED_PHOTO_COUNT);
        const compressedResults = await Promise.all(filesToUse.map((file) => compressImage(file).catch(() => null)));
        const compressedImages = compressedResults.filter(Boolean);
        if (compressedImages.length < filesToUse.length) showToast("One photo could not be read. Try another file.", true);
        setPhotos(function (previousPhotos) {
          const updatedPhotos = previousPhotos.slice();
          // Slots to fill, in order: the tapped slot first, then every empty slot
          const slotsToFill = [];
          if (startSlot >= 0) slotsToFill.push(startSlot);
          for (let slotIndex = 0; slotIndex < REQUIRED_PHOTO_COUNT; slotIndex++) {
            if (!updatedPhotos[slotIndex] && slotIndex !== startSlot) slotsToFill.push(slotIndex);
          }
          compressedImages.forEach((image, imageIndex) => {
            if (imageIndex < slotsToFill.length) updatedPhotos[slotsToFill[imageIndex]] = image;
          });
          return updatedPhotos;
        });
        setErrors((previousErrors) => (previousErrors.photos ? { ...previousErrors, photos: undefined } : previousErrors));
      } finally {
        setIsProcessingPhotos(false);
      }
    },
    [showToast]
  );

  function removePhoto(slotIndex) {
    setPhotos((previousPhotos) => previousPhotos.map((photo, index) => (index === slotIndex ? null : photo)));
  }

  // ----- Validation + save -----

  // Returns an object like { phone: "Enter a 10-digit mobile number." }. Empty object = form is valid.
  function validateForm() {
    const newErrors = {};
    if (!normalizeWhitespace(form.firstName)) newErrors.firstName = "Enter the student's first name.";
    if (!form.gender) newErrors.gender = "Choose a gender.";
    if (!form.dob) newErrors.dob = "Enter the date of birth.";
    else {
      const ageInYears = (new Date(TODAY) - new Date(form.dob)) / 31557600000;
      if (form.dob > TODAY || ageInYears < 2 || ageInYears > 25) newErrors.dob = "Check the date of birth. Age must be between 2 and 25.";
    }
    if (photoCount < REQUIRED_PHOTO_COUNT) {
      newErrors.photos = "Add all " + REQUIRED_PHOTO_COUNT + " photos. " + (REQUIRED_PHOTO_COUNT - photoCount) + " still missing.";
    }
    if (!form.className) newErrors.className = "Choose a class.";
    if (!form.section) {
      newErrors.section = form.className && availableSections.length === 0 ? "This class has no sections. Link one in Class Master." : "Choose a section.";
    }
    if (!form.roll) newErrors.roll = "Enter a roll number.";
    else if (Number(form.roll) < 1) newErrors.roll = "Roll number must be 1 or more.";
    else if (
      form.className && form.section &&
      allStudents.some(
        (student) =>
          getStudentClassName(student) === form.className &&
          getStudentSectionName(student) === form.section &&
          Number(student.roll) === Number(form.roll)
      )
    ) {
      newErrors.roll = "Roll " + form.roll + " is taken in " + getClassLabel(form.className) + " – " + form.section + ".";
    }
    if (!normalizeWhitespace(form.father)) newErrors.father = "Enter the father's name.";
    if (!VALID_PHONE_PATTERN.test(form.phone)) newErrors.phone = "Enter a 10-digit mobile number.";
    if (form.altPhone && !VALID_PHONE_PATTERN.test(form.altPhone)) newErrors.altPhone = "Enter a 10-digit mobile number or leave it empty.";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) newErrors.email = "Enter a valid email, like name@example.com.";
    if (form.pin && !/^\d{6}$/.test(form.pin)) newErrors.pin = "PIN code has 6 digits.";
    return newErrors;
  }

  // Validate, build the student object and hand it to App through onSave().
  // addAnother = true keeps the form open (class and section stay selected) for the next student.
  function saveStudent(addAnother) {
    const newErrors = validateForm();
    setErrors(newErrors);
    const firstInvalidField = FIELD_FOCUS_ORDER.find((fieldName) => newErrors[fieldName]);
    if (firstInvalidField) {
      showToast("Fix the highlighted fields to continue.", true);
      const element = document.getElementById(firstInvalidField === "photos" ? "photos" : "f-" + firstInvalidField);
      if (element) {
        element.scrollIntoView({ block: "center", behavior: "smooth" });
        element.focus({ preventScroll: true });
      }
      return;
    }

    const firstName = normalizeWhitespace(form.firstName);
    const lastName = normalizeWhitespace(form.lastName);
    const student = {
      id: nextStudentId,
      name: (firstName + " " + lastName).trim(),
      cls: form.className + form.section,
      className: form.className,
      section: form.section,
      roll: Number(form.roll),
      parent: normalizeWhitespace(form.father),
      phone: "+91 " + form.phone,
      index: allStudents.length,
      gender: form.gender,
      dob: form.dob,
      blood: form.blood,
      admDate: form.admDate || TODAY,
      prevSchool: normalizeWhitespace(form.prevSchool),
      father: normalizeWhitespace(form.father),
      mother: normalizeWhitespace(form.mother),
      altPhone: form.altPhone ? "+91 " + form.altPhone : "",
      email: form.email.trim(),
      address: form.address.trim(),
      city: normalizeWhitespace(form.city),
      state: normalizeWhitespace(form.state),
      pin: form.pin,
      emerName: normalizeWhitespace(form.emerName),
      emerPhone: form.emerPhone ? "+91 " + form.emerPhone : "",
      medical: form.medical.trim(),
      photos: photos,
      addedOn: TODAY,
    };

    if (!onSave(student)) return; // App shows the reason (for example browser storage is full)

    if (addAnother) {
      setForm({ ...EMPTY_FORM, className: form.className, section: form.section });
      setPhotos(createEmptyPhotos());
      setErrors({});
      window.scrollTo(0, 0);
    } else {
      navigateToPage("studentDirectory");
    }
  }

  // ----- Nothing to choose from yet -----
  if (classMaster.classes.length === 0 || classMaster.classes.every((schoolClass) => schoolClass.sections.length === 0)) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 36 }}>
        <div className="class-badge" style={{ margin: "0 auto 14px" }} aria-hidden="true"><Icon name="layers" size={26} /></div>
        <h2>Set up a class and section first</h2>
        <p className="text-muted" style={{ maxWidth: 420, margin: "8px auto 18px" }}>
          Every student joins a class and a section. Create them in Class Master, then come back to add the student.
        </p>
        <button className="btn btn--gradient" onClick={() => navigateToPage("classMaster")}>Open Class Master</button>
      </div>
    );
  }

  const fullName = (normalizeWhitespace(form.firstName) + " " + normalizeWhitespace(form.lastName)).trim();
  const photosLeft = REQUIRED_PHOTO_COUNT - photoCount;

  return (
    <>
      <div className="page-hero">
        <button type="button" className="btn btn--ghost btn--small hero-back-button" onClick={() => navigateToPage("studentDirectory")}>
          <Icon name="arrowLeft" size={16} /> Back to directory
        </button>
        <div className="page-hero__row">
          <div>
            <h2>New student admission</h2>
            <p>Fill in the details and add five photos. Fields marked * are required. The student will appear in the directory right away.</p>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><b style={{ fontSize: 18, lineHeight: "26px" }}>{nextStudentId}</b><span>Student ID</span></div>
            <div className="hero-stat"><b>{photoCount}/{REQUIRED_PHOTO_COUNT}</b><span>Photos added</span></div>
          </div>
        </div>
      </div>

      <form className="add-student-layout" noValidate onSubmit={(event) => { event.preventDefault(); saveStudent(false); }}>
        <div className="add-student-form">
          {/* ----- Student details ----- */}
          <section className="card" aria-label="Student details">
            <FormSectionHeader icon="user" title="Student details" subtitle="Name, gender and date of birth as on the birth certificate" />
            <div className="form-grid">
              <FormField id="f-firstName" label="First name" required error={errors.firstName}>
                <input {...getInputProps("firstName")} autoComplete="off" maxLength={40} placeholder="Aarav" />
              </FormField>
              <FormField id="f-lastName" label="Last name">
                <input {...getInputProps("lastName")} autoComplete="off" maxLength={40} placeholder="Sharma" />
              </FormField>
              <FormField id="f-gender" label="Gender" required error={errors.gender}>
                <select {...getInputProps("gender")}>
                  <option value="">Select</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </FormField>
              <FormField id="f-dob" label="Date of birth" required error={errors.dob}>
                <input type="date" {...getInputProps("dob")} max={TODAY} />
              </FormField>
              <FormField id="f-blood" label="Blood group">
                <select {...getInputProps("blood")}>
                  <option value="">Not known</option>
                  {BLOOD_GROUPS.map((bloodGroup) => <option key={bloodGroup}>{bloodGroup}</option>)}
                </select>
              </FormField>
            </div>
          </section>

          {/* ----- Photos ----- */}
          <section className="card" aria-label="Student photos">
            <FormSectionHeader icon="camera" title="Student photos" subtitle="Five clear photos with good light. Drop files on a tile or pick several at once.">
              <label className="btn btn--secondary btn--small" style={{ cursor: "pointer" }}>
                <Icon name="upload" size={16} /> Choose photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="visually-hidden"
                  aria-label="Choose up to five photos at once"
                  onChange={(event) => { fillPhotos(event.target.files, -1); event.target.value = ""; }}
                />
              </label>
            </FormSectionHeader>

            <div className="photo-progress">
              <div className="progress-bar" role="progressbar" aria-valuenow={(photoCount * 100) / REQUIRED_PHOTO_COUNT} aria-valuemin={0} aria-valuemax={100} aria-label="Photos added">
                <i className="progress-bar-fill" style={{ width: (photoCount * 100) / REQUIRED_PHOTO_COUNT + "%", background: photoCount === REQUIRED_PHOTO_COUNT ? "var(--g)" : "var(--pr)" }} />
              </div>
              <b>{isProcessingPhotos ? "Preparing…" : photoCount + " of " + REQUIRED_PHOTO_COUNT + " added"}</b>
            </div>

            <div id="photos" className="photo-grid-wrapper" tabIndex={-1}>
              <div className="photo-grid">
                {PHOTO_SLOTS.map(function (slot, slotIndex) {
                  const photoSrc = photos[slotIndex];
                  return (
                    <div className="photo-slot" key={slot.label}>
                      <label
                        className="photo-tile"
                        data-has={photoSrc ? "true" : "false"}
                        data-drag={dragOverSlot === slotIndex ? "true" : "false"}
                        onDragOver={(event) => { event.preventDefault(); setDragOverSlot(slotIndex); }}
                        onDragLeave={() => setDragOverSlot(-1)}
                        onDrop={(event) => { event.preventDefault(); setDragOverSlot(-1); fillPhotos(event.dataTransfer.files, slotIndex); }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="visually-hidden"
                          aria-label={(photoSrc ? "Replace " : "Add ") + slot.label + " photo"}
                          onChange={(event) => { fillPhotos(event.target.files, slotIndex); event.target.value = ""; }}
                        />
                        {photoSrc ? (
                          <>
                            <img src={photoSrc} alt={slot.label + " photo"} />
                            <span className="photo-tile__check" aria-hidden="true"><Icon name="checkMark" size={14} /></span>
                            <span className="photo-tile__caption">{slot.label}</span>
                          </>
                        ) : (
                          <span className="photo-tile__empty">
                            <span className="photo-tile__camera"><Icon name="camera" size={20} /></span>
                            <b>{slot.label}</b>
                            <small>{slot.hint}</small>
                          </span>
                        )}
                      </label>
                      {photoSrc && (
                        <button type="button" className="photo-tile__remove" aria-label={"Remove " + slot.label + " photo"} onClick={() => removePhoto(slotIndex)}>
                          <Icon name="close" size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {errors.photos && <div className="field-error photo-grid-error" role="alert">{errors.photos}</div>}
            </div>
          </section>

          {/* ----- Class and admission ----- */}
          <section className="card" aria-label="Class and admission">
            <FormSectionHeader icon="layers" title="Class and admission" subtitle="Classes and sections come from Class Master">
              <button type="button" className="btn btn--secondary btn--small" onClick={() => navigateToPage("classMaster")}>
                <Icon name="book" size={16} /> Manage classes
              </button>
            </FormSectionHeader>
            <div className="form-grid">
              <FormField id="f-className" label="Class" required error={errors.className}>
                <select {...getInputProps("className")} onChange={(event) => handleClassChange(event.target.value)}>
                  <option value="">Select class</option>
                  {classMaster.classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.name}>{getClassLabel(schoolClass.name)}</option>)}
                </select>
              </FormField>
              <FormField id="f-section" label="Section" required error={errors.section}>
                <select {...getInputProps("section")} disabled={!selectedClass || availableSections.length === 0}>
                  <option value="">{selectedClass ? (availableSections.length ? "Select section" : "No sections linked") : "Choose a class first"}</option>
                  {availableSections.map((section) => <option key={section} value={section}>Section {section}</option>)}
                </select>
              </FormField>
              <FormField id="f-roll" label="Roll number" required error={errors.roll} hint={nextRollNumber ? "Next free roll number: " + nextRollNumber : "Pick class and section to see the next free roll"}>
                <input {...getDigitsOnlyInputProps("roll", 4)} placeholder={nextRollNumber ? String(nextRollNumber) : "e.g. 18"} />
              </FormField>
              <FormField id="f-admDate" label="Admission date">
                <input type="date" {...getInputProps("admDate")} max={TODAY} />
              </FormField>
              <FormField id="f-prevSchool" label="Previous school" fullWidth>
                <input {...getInputProps("prevSchool")} maxLength={80} placeholder="Leave empty for a new admission" />
              </FormField>
            </div>
          </section>

          {/* ----- Parents ----- */}
          <section className="card" aria-label="Parents and contact">
            <FormSectionHeader icon="users" title="Parents and contact" subtitle="The primary mobile number receives attendance alerts" />
            <div className="form-grid">
              <FormField id="f-father" label="Father's name" required error={errors.father}>
                <input {...getInputProps("father")} maxLength={60} autoComplete="off" />
              </FormField>
              <FormField id="f-mother" label="Mother's name">
                <input {...getInputProps("mother")} maxLength={60} autoComplete="off" />
              </FormField>
              <FormField id="f-phone" label="Primary mobile" required error={errors.phone}>
                <div className="input-with-prefix"><span>+91</span><input {...getDigitsOnlyInputProps("phone", 10)} type="tel" autoComplete="off" placeholder="98765 43210" /></div>
              </FormField>
              <FormField id="f-altPhone" label="Alternate mobile" error={errors.altPhone}>
                <div className="input-with-prefix"><span>+91</span><input {...getDigitsOnlyInputProps("altPhone", 10)} type="tel" autoComplete="off" /></div>
              </FormField>
              <FormField id="f-email" label="Parent email" error={errors.email} fullWidth>
                <input {...getInputProps("email")} type="email" maxLength={80} autoComplete="off" placeholder="name@example.com" />
              </FormField>
            </div>
          </section>

          {/* ----- Address ----- */}
          <section className="card" aria-label="Address">
            <FormSectionHeader icon="mapPin" title="Address" subtitle="Home address of the student" />
            <div className="form-grid">
              <FormField id="f-address" label="Address" fullWidth>
                <textarea {...getInputProps("address")} className="form-textarea" maxLength={200} placeholder="House number, street, area" />
              </FormField>
              <FormField id="f-city" label="City">
                <input {...getInputProps("city")} maxLength={40} autoComplete="off" />
              </FormField>
              <FormField id="f-state" label="State">
                <input {...getInputProps("state")} maxLength={40} autoComplete="off" />
              </FormField>
              <FormField id="f-pin" label="PIN code" error={errors.pin}>
                <input {...getDigitsOnlyInputProps("pin", 6)} autoComplete="off" />
              </FormField>
            </div>
          </section>

          {/* ----- Emergency and health ----- */}
          <section className="card" aria-label="Emergency and health">
            <FormSectionHeader icon="heart" title="Emergency and health" subtitle="Optional, but useful if the school needs to act quickly" />
            <div className="form-grid">
              <FormField id="f-emerName" label="Emergency contact name">
                <input {...getInputProps("emerName")} maxLength={60} autoComplete="off" />
              </FormField>
              <FormField id="f-emerPhone" label="Emergency mobile">
                <div className="input-with-prefix"><span>+91</span><input {...getDigitsOnlyInputProps("emerPhone", 10)} type="tel" autoComplete="off" /></div>
              </FormField>
              <FormField id="f-medical" label="Allergies or medical notes" fullWidth>
                <textarea {...getInputProps("medical")} className="form-textarea" maxLength={300} placeholder="For example: allergic to peanuts" />
              </FormField>
            </div>
          </section>

          <div className="form-action-bar">
            <span className="text-muted flex-grow">
              {photosLeft > 0 ? photosLeft + " more " + (photosLeft === 1 ? "photo" : "photos") + " needed" : "All " + REQUIRED_PHOTO_COUNT + " photos added"}
            </span>
            <button type="button" className="btn btn--secondary" onClick={() => navigateToPage("studentDirectory")}>Cancel</button>
            <button type="button" className="btn btn--secondary" onClick={() => saveStudent(true)} disabled={isProcessingPhotos}>Save and add another</button>
            <button className="btn btn--gradient" disabled={isProcessingPhotos}><Icon name="userPlus" size={16} /> Add student</button>
          </div>
        </div>

        {/* ----- Live admission card ----- */}
        <aside className="admission-preview" aria-label="Admission card preview">
          <div className="admission-card">
            <div className="admission-card__banner" />
            <div className="admission-card__photo">
              {photos[0] ? <img src={photos[0]} alt="" /> : fullName ? getInitials(fullName).slice(0, 2).toUpperCase() : <Icon name="user" size={36} />}
            </div>
            <div className="admission-card__body">
              <h3>{fullName || "Student name"}</h3>
              <div className="text-muted">{nextStudentId}</div>
              <div className="admission-card__tags">
                <span>{form.className ? getClassLabel(form.className) : "Class"}</span>
                <span>{form.section ? "Section " + form.section : "Section"}</span>
                {form.roll && <span>Roll {form.roll}</span>}
              </div>
              <dl>
                <div><dt>Father</dt><dd>{normalizeWhitespace(form.father) || "—"}</dd></div>
                <div><dt>Mobile</dt><dd>{form.phone ? "+91 " + form.phone : "—"}</dd></div>
                <div><dt>Born</dt><dd>{form.dob || "—"}</dd></div>
              </dl>
              <div className="admission-card__photo-dots" aria-hidden="true">
                {photos.map((photo, index) => <i key={index} className="photo-dot" data-on={photo ? "true" : "false"} />)}
              </div>
            </div>
          </div>
        </aside>
      </form>
    </>
  );
}

export default memo(AddStudent);
