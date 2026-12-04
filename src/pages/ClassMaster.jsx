import { memo, useState, useMemo, useCallback } from "react";
import "../styles/premium.css";
import { STUDENTS } from "../data/students";
import { classLabel, classBadge, cleanName, studentClass, studentSection } from "../data/master";
import { Icon, Modal, EmptyBox } from "../components/ui";

// Class & Section master.
// 1) Create classes   2) Create sections   3) Link the sections each class really has.
function ClassMaster({ master, setMaster, extraStudents, showMessage }) {
  const [className, setClassName] = useState("");
  const [sectionName, setSectionName] = useState("");
  const [toDelete, setToDelete] = useState(null); // class waiting for delete confirmation
  const closeDelete = useCallback(() => setToDelete(null), []);

  // How many students are in each class and in each class-section
  const counts = useMemo(
    function () {
      const byClass = {};
      const bySection = {};
      for (const s of STUDENTS.concat(extraStudents)) {
        const c = studentClass(s);
        const key = c + "|" + studentSection(s);
        byClass[c] = (byClass[c] || 0) + 1;
        bySection[key] = (bySection[key] || 0) + 1;
      }
      return { byClass: byClass, bySection: bySection };
    },
    [extraStudents]
  );

  const totalLinks = master.classes.reduce((sum, c) => sum + c.sections.length, 0);

  // ----- Classes -----
  function addClass(e) {
    e.preventDefault();
    const name = cleanName(className).replace(/^class\s+/i, ""); // "Class 8" -> "8"
    if (!name) return showMessage("Type a class name first, for example 8 or Nursery.", true);
    if (name.length > 20) return showMessage("Class name can be up to 20 characters.", true);
    if (master.classes.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      return showMessage(classLabel(name) + " already exists.", true);
    }
    setMaster((m) => ({ ...m, classes: [...m.classes, { id: "c" + Date.now(), name: name, sections: [] }] }));
    setClassName("");
    showMessage(classLabel(name) + " added. Link its sections below.");
  }

  function askDelete(c) {
    const n = counts.byClass[c.name] || 0;
    if (n > 0) return showMessage(classLabel(c.name) + " has " + n + " students. Move them before deleting it.", true);
    setToDelete(c);
  }

  function confirmDelete() {
    const c = toDelete;
    setMaster((m) => ({ ...m, classes: m.classes.filter((x) => x.id !== c.id) }));
    setToDelete(null);
    showMessage(classLabel(c.name) + " deleted.");
  }

  // ----- Sections -----
  function addSection(e) {
    e.preventDefault();
    const name = cleanName(sectionName).replace(/^section\s+/i, "").replace(/\s/g, "").toUpperCase();
    if (!name) return showMessage("Type a section name first, for example C.", true);
    if (name.length > 8) return showMessage("Section name can be up to 8 characters.", true);
    if (master.sections.includes(name)) return showMessage("Section " + name + " already exists.", true);
    setMaster((m) => ({ ...m, sections: [...m.sections, name] }));
    setSectionName("");
    showMessage("Section " + name + " added. Link it to a class below.");
  }

  function removeSection(name) {
    const used = master.classes.filter((c) => c.sections.includes(name));
    if (used.length > 0) return showMessage("Section " + name + " is linked to " + used.length + " class" + (used.length > 1 ? "es" : "") + ". Unlink it first.", true);
    setMaster((m) => ({ ...m, sections: m.sections.filter((s) => s !== name) }));
  }

  // ----- Link / unlink a section on a class -----
  function toggleLink(c, section) {
    const linked = c.sections.includes(section);
    const n = counts.bySection[c.name + "|" + section] || 0;
    if (linked && n > 0) {
      return showMessage(n + " students are in " + classLabel(c.name) + " – " + section + ". Move them before unlinking.", true);
    }
    setMaster((m) => ({
      ...m,
      classes: m.classes.map(function (x) {
        if (x.id !== c.id) return x;
        // keep the same order as the section list
        return { ...x, sections: m.sections.filter((s) => (s === section ? !linked : x.sections.includes(s))) };
      }),
    }));
  }

  return (
    <>
      <div className="pm-hero">
        <div className="pm-hero-row">
          <div>
            <h2>Class &amp; section master</h2>
            <p>Create your classes and sections once, then link the sections each class has. The Add Student form uses these.</p>
          </div>
          <div className="pm-stats">
            <div className="pm-stat"><b>{master.classes.length}</b><span>Classes</span></div>
            <div className="pm-stat"><b>{master.sections.length}</b><span>Sections</span></div>
            <div className="pm-stat"><b>{totalLinks}</b><span>Class-section links</span></div>
          </div>
        </div>
      </div>

      <div className="pm-adders">
        <section className="card pm-add" aria-labelledby="add-class-h">
          <h3 id="add-class-h">Add a class</h3>
          <div className="mu">Type a number (8) or a name (Nursery, LKG).</div>
          <form onSubmit={addClass}>
            <input aria-label="Class name" placeholder="Class name" maxLength={20} value={className} onChange={(e) => setClassName(e.target.value)} />
            <button className="btn pm-cta"><Icon name="plus" size={16} /> Add class</button>
          </form>
        </section>

        <section className="card pm-add" aria-labelledby="add-sec-h">
          <h3 id="add-sec-h">Add a section</h3>
          <div className="mu">Sections are shared, so you can link A to many classes.</div>
          <form onSubmit={addSection}>
            <input aria-label="Section name" placeholder="Section name" maxLength={8} value={sectionName} onChange={(e) => setSectionName(e.target.value)} />
            <button className="btn pm-cta"><Icon name="plus" size={16} /> Add section</button>
          </form>
          <div className="pm-pool" aria-label="All sections">
            {master.sections.length === 0 && <span className="mu">No sections yet.</span>}
            {master.sections.map((s) => (
              <span className="pm-pill" key={s}>
                Section {s}
                <button type="button" aria-label={"Delete section " + s} onClick={() => removeSection(s)}>
                  <Icon name="x" size={14} />
                </button>
              </span>
            ))}
          </div>
        </section>
      </div>

      {master.classes.length === 0 && (
        <div className="card">
          <EmptyBox text="No classes yet" hint="Add your first class above, then link its sections." />
        </div>
      )}

      <div className="pm-classes">
        {master.classes.map(function (c) {
          const students = counts.byClass[c.name] || 0;
          return (
            <section className="card pm-class" key={c.id} aria-label={classLabel(c.name)}>
              <div className="pm-class-head">
                <span className="pm-num" aria-hidden="true">{classBadge(c.name)}</span>
                <div className="sp">
                  <h3>{classLabel(c.name)}</h3>
                  <div className="mu">
                    {c.sections.length === 0 ? "No sections linked" : c.sections.length + (c.sections.length === 1 ? " section" : " sections")} · {students} {students === 1 ? "student" : "students"}
                  </div>
                </div>
              </div>

              <div>
                <div className="mu" id={"sec-" + c.id} style={{ marginBottom: 8 }}>Tap a section to link or unlink it</div>
                {master.sections.length === 0 ? (
                  <div className="mu">Create a section above to link it here.</div>
                ) : (
                  <div className="pm-chips" role="group" aria-labelledby={"sec-" + c.id}>
                    {master.sections.map(function (s) {
                      const on = c.sections.includes(s);
                      return (
                        <button key={s} type="button" className="pm-chip" aria-pressed={on} onClick={() => toggleLink(c, s)}>
                          {on && <Icon name="tick" size={14} />}
                          Section {s}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pm-foot">
                <span className="mu sp">
                  {c.sections.length > 0 ? c.sections.map((s) => c.name + "-" + s).join(", ") : "Link at least one section to enrol students"}
                </span>
                <button type="button" className="pm-trash" aria-label={"Delete " + classLabel(c.name)} onClick={() => askDelete(c)}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {toDelete && (
        <Modal title="Delete class" onClose={closeDelete}>
          <h3>Delete {classLabel(toDelete.name)}?</h3>
          <p className="mu">Its section links will be removed. This class has no students, so nothing else changes.</p>
          <div className="row">
            <button className="btn red sp" onClick={confirmDelete}>Delete class</button>
            <button className="btn s sp" onClick={closeDelete}>Keep it</button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default memo(ClassMaster);
