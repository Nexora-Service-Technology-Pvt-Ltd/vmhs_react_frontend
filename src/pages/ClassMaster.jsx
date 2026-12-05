import { memo, useState, useMemo, useCallback } from "react";
import "../styles/student-forms.css";
import { DEMO_STUDENTS } from "../data/students";
import { getClassLabel, getClassBadgeText, normalizeWhitespace, getStudentClassName, getStudentSectionName } from "../data/classMaster";
import { Icon, Modal, EmptyState } from "../components/ui";

// Class & Section master.
// 1) Create classes   2) Create sections   3) Link the sections each class really has.
//
// classMaster looks like:
//   { sections: ["A", "B"], classes: [{ id: "c5", name: "5", sections: ["A"] }, ...] }
function ClassMaster({ classMaster, setClassMaster, addedStudents, showToast }) {
  const [newClassName, setNewClassName] = useState("");
  const [newSectionName, setNewSectionName] = useState("");
  const [classPendingDelete, setClassPendingDelete] = useState(null); // class waiting for delete confirmation
  const cancelDelete = useCallback(() => setClassPendingDelete(null), []);

  // How many students are in each class and in each class-section
  const studentCounts = useMemo(
    function () {
      const byClassName = {};
      const byClassAndSection = {}; // key looks like "5|A"
      for (const student of DEMO_STUDENTS.concat(addedStudents)) {
        const className = getStudentClassName(student);
        const classAndSectionKey = className + "|" + getStudentSectionName(student);
        byClassName[className] = (byClassName[className] || 0) + 1;
        byClassAndSection[classAndSectionKey] = (byClassAndSection[classAndSectionKey] || 0) + 1;
      }
      return { byClassName: byClassName, byClassAndSection: byClassAndSection };
    },
    [addedStudents]
  );

  const totalSectionLinks = classMaster.classes.reduce((total, schoolClass) => total + schoolClass.sections.length, 0);

  // ----- Classes -----
  function addClass(event) {
    event.preventDefault();
    const className = normalizeWhitespace(newClassName).replace(/^class\s+/i, ""); // "Class 8" -> "8"
    if (!className) return showToast("Type a class name first, for example 8 or Nursery.", true);
    if (className.length > 20) return showToast("Class name can be up to 20 characters.", true);
    if (classMaster.classes.some((schoolClass) => schoolClass.name.toLowerCase() === className.toLowerCase())) {
      return showToast(getClassLabel(className) + " already exists.", true);
    }
    setClassMaster((previousMaster) => ({
      ...previousMaster,
      classes: [...previousMaster.classes, { id: "c" + Date.now(), name: className, sections: [] }],
    }));
    setNewClassName("");
    showToast(getClassLabel(className) + " added. Link its sections below.");
  }

  // Ask for confirmation before deleting. A class that still has students cannot be deleted.
  function requestDeleteClass(schoolClass) {
    const studentCount = studentCounts.byClassName[schoolClass.name] || 0;
    if (studentCount > 0) {
      return showToast(getClassLabel(schoolClass.name) + " has " + studentCount + " students. Move them before deleting it.", true);
    }
    setClassPendingDelete(schoolClass);
  }

  function confirmDeleteClass() {
    const deletedClass = classPendingDelete;
    setClassMaster((previousMaster) => ({
      ...previousMaster,
      classes: previousMaster.classes.filter((schoolClass) => schoolClass.id !== deletedClass.id),
    }));
    setClassPendingDelete(null);
    showToast(getClassLabel(deletedClass.name) + " deleted.");
  }

  // ----- Sections -----
  function addSection(event) {
    event.preventDefault();
    const sectionName = normalizeWhitespace(newSectionName).replace(/^section\s+/i, "").replace(/\s/g, "").toUpperCase();
    if (!sectionName) return showToast("Type a section name first, for example C.", true);
    if (sectionName.length > 8) return showToast("Section name can be up to 8 characters.", true);
    if (classMaster.sections.includes(sectionName)) return showToast("Section " + sectionName + " already exists.", true);
    setClassMaster((previousMaster) => ({ ...previousMaster, sections: [...previousMaster.sections, sectionName] }));
    setNewSectionName("");
    showToast("Section " + sectionName + " added. Link it to a class below.");
  }

  // Delete a section from the shared pool. Not allowed while a class still uses it.
  function deleteSection(sectionName) {
    const classesUsingSection = classMaster.classes.filter((schoolClass) => schoolClass.sections.includes(sectionName));
    if (classesUsingSection.length > 0) {
      const classCount = classesUsingSection.length;
      return showToast("Section " + sectionName + " is linked to " + classCount + " class" + (classCount > 1 ? "es" : "") + ". Unlink it first.", true);
    }
    setClassMaster((previousMaster) => ({ ...previousMaster, sections: previousMaster.sections.filter((section) => section !== sectionName) }));
  }

  // ----- Link / unlink a section on a class -----
  function toggleSectionLink(schoolClass, sectionName) {
    const isLinked = schoolClass.sections.includes(sectionName);
    const studentCount = studentCounts.byClassAndSection[schoolClass.name + "|" + sectionName] || 0;
    if (isLinked && studentCount > 0) {
      return showToast(studentCount + " students are in " + getClassLabel(schoolClass.name) + " – " + sectionName + ". Move them before unlinking.", true);
    }
    setClassMaster((previousMaster) => ({
      ...previousMaster,
      classes: previousMaster.classes.map(function (otherClass) {
        if (otherClass.id !== schoolClass.id) return otherClass;
        // keep the same order as the section list
        return {
          ...otherClass,
          sections: previousMaster.sections.filter((section) => (section === sectionName ? !isLinked : otherClass.sections.includes(section))),
        };
      }),
    }));
  }

  return (
    <>
      <div className="page-hero">
        <div className="page-hero__row">
          <div>
            <h2>Class &amp; section master</h2>
            <p>Create your classes and sections once, then link the sections each class has. The Add Student form uses these.</p>
          </div>
          <div className="hero-stats">
            <div className="hero-stat"><b>{classMaster.classes.length}</b><span>Classes</span></div>
            <div className="hero-stat"><b>{classMaster.sections.length}</b><span>Sections</span></div>
            <div className="hero-stat"><b>{totalSectionLinks}</b><span>Class-section links</span></div>
          </div>
        </div>
      </div>

      <div className="add-forms-grid">
        <section className="card add-form-card" aria-labelledby="add-class-heading">
          <h3 id="add-class-heading">Add a class</h3>
          <div className="text-muted">Type a number (8) or a name (Nursery, LKG).</div>
          <form onSubmit={addClass}>
            <input aria-label="Class name" placeholder="Class name" maxLength={20} value={newClassName} onChange={(event) => setNewClassName(event.target.value)} />
            <button className="btn btn--gradient"><Icon name="plus" size={16} /> Add class</button>
          </form>
        </section>

        <section className="card add-form-card" aria-labelledby="add-section-heading">
          <h3 id="add-section-heading">Add a section</h3>
          <div className="text-muted">Sections are shared, so you can link A to many classes.</div>
          <form onSubmit={addSection}>
            <input aria-label="Section name" placeholder="Section name" maxLength={8} value={newSectionName} onChange={(event) => setNewSectionName(event.target.value)} />
            <button className="btn btn--gradient"><Icon name="plus" size={16} /> Add section</button>
          </form>
          <div className="section-pill-list" aria-label="All sections">
            {classMaster.sections.length === 0 && <span className="text-muted">No sections yet.</span>}
            {classMaster.sections.map((section) => (
              <span className="section-pill" key={section}>
                Section {section}
                <button type="button" aria-label={"Delete section " + section} onClick={() => deleteSection(section)}>
                  <Icon name="close" size={14} />
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>

      {classMaster.classes.length === 0 && (
        <div className="card">
          <EmptyState title="No classes yet" hint="Add your first class above, then link its sections." />
        </div>
      )}

      <div className="class-grid">
        {classMaster.classes.map(function (schoolClass) {
          const studentCount = studentCounts.byClassName[schoolClass.name] || 0;
          return (
            <section className="card class-card" key={schoolClass.id} aria-label={getClassLabel(schoolClass.name)}>
              <div className="class-card__header">
                <span className="class-badge" aria-hidden="true">{getClassBadgeText(schoolClass.name)}</span>
                <div className="flex-grow">
                  <h3>{getClassLabel(schoolClass.name)}</h3>
                  <div className="text-muted">
                    {schoolClass.sections.length === 0 ? "No sections linked" : schoolClass.sections.length + (schoolClass.sections.length === 1 ? " section" : " sections")} · {studentCount} {studentCount === 1 ? "student" : "students"}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-muted" id={"sections-label-" + schoolClass.id} style={{ marginBottom: 8 }}>Tap a section to link or unlink it</div>
                {classMaster.sections.length === 0 ? (
                  <div className="text-muted">Create a section above to link it here.</div>
                ) : (
                  <div className="section-chip-list" role="group" aria-labelledby={"sections-label-" + schoolClass.id}>
                    {classMaster.sections.map(function (section) {
                      const isLinked = schoolClass.sections.includes(section);
                      return (
                        <button key={section} type="button" className="section-chip" aria-pressed={isLinked} onClick={() => toggleSectionLink(schoolClass, section)}>
                          {isLinked && <Icon name="checkMark" size={14} />}
                          Section {section}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="class-card__footer">
                <span className="text-muted flex-grow">
                  {schoolClass.sections.length > 0 ? schoolClass.sections.map((section) => schoolClass.name + "-" + section).join(", ") : "Link at least one section to enrol students"}
                </span>
                <button type="button" className="delete-icon-button" aria-label={"Delete " + getClassLabel(schoolClass.name)} onClick={() => requestDeleteClass(schoolClass)}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {classPendingDelete && (
        <Modal title="Delete class" onClose={cancelDelete}>
          <h3>Delete {getClassLabel(classPendingDelete.name)}?</h3>
          <p className="text-muted">Its section links will be removed. This class has no students, so nothing else changes.</p>
          <div className="flex-row">
            <button className="btn btn--danger flex-grow" onClick={confirmDeleteClass}>Delete class</button>
            <button className="btn btn--secondary flex-grow" onClick={cancelDelete}>Keep it</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default memo(ClassMaster);
