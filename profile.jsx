// PROMEZA CRM — Profile pages (Person + Entity)

// ─── WhatsApp: número en formato internacional para wa.me ───
// wa.me exige el número CON código de país y sin símbolos. Muchos registros guardan
// solo 10 dígitos (EE. UU. sin el "1"), lo que hacía que el enlace no abriera. Aquí,
// si el número tiene 10 dígitos se asume EE. UU. (+1); si trae 11 con "1" inicial o ya
// incluye código de país (más de 11 dígitos), se respeta tal cual.
const waNum = (v) => {
  let d = (v || "").replace(/\D/g, "");
  if (d.length === 10) d = "1" + d;
  return d;
};

// ─── Smart alerts ───
const getPersonAlerts = (p, lang) => {
  const today = new Date().toISOString().slice(0, 10);
  const es = lang === "es";
  const out = [];

  if (p.emailStatus === "bad")
    out.push({ level: "error", key: "ebad", icon: "alert", msg: es ? "Email no funciona o rebota" : "Email bouncing or invalid" });
  if (p.phoneStatus === "bad")
    out.push({ level: "error", key: "pbad", icon: "alert", msg: es ? "Teléfono fuera de servicio" : "Phone not reachable" });
  if (!p.email)
    out.push({ level: "warn", key: "noemail", icon: "mail", msg: es ? "Sin dirección de email" : "No email address" });
  if (!p.phone)
    out.push({ level: "warn", key: "nophone", icon: "phone", msg: es ? "Sin número de teléfono" : "No phone number" });
  if (p.nextAction && p.nextAction < today && p.status !== "inactivo") {
    const d = Math.round((new Date(today) - new Date(p.nextAction)) / 86400000);
    out.push({ level: "error", key: "overdue", icon: "calendar", msg: es ? `Acción vencida hace ${d} día${d !== 1 ? "s" : ""}` : `Action overdue by ${d} day${d !== 1 ? "s" : ""}` });
  }
  if (!p.nextAction && p.status !== "inactivo" && p.stage !== "inhabilitado")
    out.push({ level: "info", key: "noact", icon: "calendar", msg: es ? "Sin próxima acción programada" : "No next action set" });
  if (p.lastContact && p.status !== "inactivo") {
    const d = Math.round((new Date(today) - new Date(p.lastContact)) / 86400000);
    if (d > 180) out.push({ level: "warn", key: "stale", icon: "clock", msg: es ? `Sin contacto en ${d} días` : `No contact in ${d} days` });
  } else if (!p.lastContact && p.status !== "inactivo") {
    out.push({ level: "info", key: "nolast", icon: "clock", msg: es ? "Sin registro de contacto previo" : "No contact history" });
  }
  if (p.birthday) {
    const bday = new Date(p.birthday);
    const yr = new Date(today).getFullYear();
    let bdThis = new Date(yr, bday.getMonth(), bday.getDate()).toISOString().slice(0, 10);
    if (bdThis < today) bdThis = new Date(yr + 1, bday.getMonth(), bday.getDate()).toISOString().slice(0, 10);
    const d = Math.round((new Date(bdThis) - new Date(today)) / 86400000);
    if (d <= 14) out.push({ level: "good", key: "bday", icon: "star", msg: es ? (d === 0 ? "🎂 ¡Cumpleaños hoy!" : `Cumpleaños en ${d} días`) : (d === 0 ? "🎂 Birthday today!" : `Birthday in ${d} days`) });
  }
  if (!p.city && !p.country)
    out.push({ level: "info", key: "noloc", icon: "pin", msg: es ? "Sin ubicación registrada" : "No location recorded" });
  return out;
};

const getCompleteness = (p) => {
  const checks = [!!p.email, !!p.phone, !!p.address, !!p.city, !!p.country, !!p.birthday, !!p.lastContact, (p.entities || []).length > 0, (p.tags || []).length > 0];
  return Math.round(checks.filter(Boolean).length / checks.length * 100);
};

const Tabs = ({ tabs, active, onChange }) => (
  <div className="tabs">
    {tabs.map(t => (
      <div key={t.id} className={"tab " + (active === t.id ? "on" : "")} onClick={() => onChange(t.id)}>{t.label}</div>
    ))}
  </div>
);

const SocialRow = ({ social }) => {
  const items = [
    { k: "ig", icon: "ig", label: "Instagram" },
    { k: "fb", icon: "fb", label: "Facebook" },
    { k: "tiktok", icon: "tt", label: "TikTok" },
    { k: "x", icon: "x-tw", label: "X" },
  ];
  const has = items.some(i => social[i.k]);
  if (!has) return <span className="muted">—</span>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {items.map(i => social[i.k] ? (
        <div key={i.k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
          <Icon name={i.icon} /><span>{social[i.k]}</span>
        </div>
      ) : null)}
    </div>
  );
};

const Comments = ({ items, t, lang, onAdd, onEdit, onDelete }) => {
  const [val, setVal] = React.useState("");
  const [editIdx, setEditIdx] = React.useState(-1);
  const [editVal, setEditVal] = React.useState("");
  const startEdit = (i, text) => { setEditIdx(i); setEditVal(text); };
  const saveEdit = () => {
    if (editVal.trim() && onEdit) onEdit(editIdx, editVal.trim());
    setEditIdx(-1); setEditVal("");
  };
  return (
    <div>
      <div className="comment-form">
        <textarea
          value={val}
          onChange={e => setVal(e.target.value)}
          placeholder={t.common.writeComment}
        />
        <div className="row">
          <button className="btn btn-sm" onClick={() => setVal("")}>{t.common.cancel}</button>
          <button className="btn btn-sm btn-primary" disabled={!val.trim()}
            onClick={() => { if (val.trim()) { onAdd(val.trim()); setVal(""); } }}>
            <Icon name="plus" /> {t.common.post}
          </button>
        </div>
      </div>
      <div style={{ height: 14 }} />
      <div className="timeline">
        {items.length === 0 && <div className="empty">{t.common.noComments}</div>}
        {items.map((c, i) => (
          <div key={c.id || i} className="comment">
            <div className="av-circle" style={{ background: "#0f1530" }}>{initials(c.author)}</div>
            <div className="body">
              <div className="head">
                <span className="who">{c.author}</span>
                <span className="when">{fmtDate(c.date, lang)}{c.edited ? (lang === "es" ? " · editado" : " · edited") : ""}</span>
                {editIdx !== i && (
                  <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                    <button className="icon-btn" title={lang === "es" ? "Editar" : "Edit"} style={{ padding: 3 }}
                      onClick={() => startEdit(i, c.text)}><Icon name="edit" size={13} /></button>
                    <button className="icon-btn" title={lang === "es" ? "Borrar" : "Delete"} style={{ padding: 3, color: "var(--bad)" }}
                      onClick={() => { if (window.confirm(lang === "es" ? "¿Borrar este comentario?" : "Delete this comment?")) onDelete && onDelete(i); }}><Icon name="trash" size={13} /></button>
                  </span>
                )}
              </div>
              {editIdx === i ? (
                <div className="comment-form" style={{ marginTop: 6 }}>
                  <textarea value={editVal} onChange={e => setEditVal(e.target.value)} autoFocus />
                  <div className="row">
                    <button className="btn btn-sm" onClick={() => { setEditIdx(-1); setEditVal(""); }}>{t.common.cancel}</button>
                    <button className="btn btn-sm btn-primary" disabled={!editVal.trim()} onClick={saveEdit}>
                      <Icon name="check" /> {lang === "es" ? "Guardar" : "Save"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text">{c.text}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── PERSON PROFILE ───

const ChangelogTab = ({ changelog, lang }) => {
  const entries = changelog || [];
  const fmtDate = (iso) => {
    try { return new Date(iso).toLocaleString(lang === "en" ? "en-US" : "es-ES", { dateStyle: "medium", timeStyle: "short" }); }
    catch { return iso; }
  };
  return (
    <div className="section">
      <h3>
        {lang === "es" ? "Historial de cambios" : "Change history"}
        <span className="muted mono" style={{ fontSize: 11, marginLeft: 8 }}>{entries.length}</span>
      </h3>
      <div className="section-body">
        {entries.length === 0 && <div className="empty">{lang === "es" ? "Sin cambios registrados" : "No changes recorded"}</div>}
        <div className="timeline">
          {entries.map((entry, i) => (
            <div key={entry.id || i} className="comment">
              <div className="av-circle" style={{ background: "#0f1530" }}>{initials(entry.author)}</div>
              <div className="body">
                <div className="head">
                  <span className="who">{entry.author}</span>
                  <span className="when">{fmtDate(entry.date)}</span>
                </div>
                <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 3 }}>
                  {entry.changes.map((ch, j) => (
                    <div key={j} style={{ fontSize: 12.5, color: "var(--ink-2)" }}>
                      {ch.type === "created" ? (
                        <span style={{ fontWeight: 600, color: "var(--good)" }}>✓ {lang === "es" ? "Registro creado" : "Record created"}</span>
                      ) : ch.type === "merge" ? (
                        <span style={{ fontWeight: 600, color: "#7c3aed" }}>⟵ {lang === "es" ? "Fusionado con" : "Merged with"}: {ch.with}</span>
                      ) : ch.type === "tags" || ch.type === "entities" ? (
                        <span><span style={{ fontWeight: 600 }}>{ch.field}</span><span style={{ color: "var(--accent)", marginLeft: 6 }}>{lang === "es" ? "actualizado" : "updated"}</span></span>
                      ) : (
                        <span>
                          <span style={{ fontWeight: 600 }}>{ch.field}:</span>
                          <span style={{ color: "var(--ink-4)", margin: "0 5px" }}>{ch.old || "—"}</span>
                          <span style={{ color: "var(--ink-4)" }}>→</span>
                          <span style={{ color: "var(--good)", marginLeft: 5 }}>{ch.new || "—"}</span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Parentesco (family ties between contacts) ───
// Stored on the contact as relations: [{ id, type, typeOther }] and read as
// "<the other contact> is the <type> of this one". Both records are written, so the
// tie shows up on either profile. Labels follow the OTHER contact's "Sexo" field when
// it is set (Padre/Madre, Hijo/Hija…) and fall back to a neutral form when it is not.
const RELATION_TYPES = [
  { key: "conyuge",  inv: "conyuge",  es: { m: "Esposo", f: "Esposa", n: "Cónyuge" },              en: { m: "Husband", f: "Wife", n: "Spouse" } },
  { key: "pareja",   inv: "pareja",   es: { m: "Pareja", f: "Pareja", n: "Pareja" },               en: { m: "Partner", f: "Partner", n: "Partner" } },
  { key: "padre",    inv: "hijo",     es: { m: "Padre", f: "Madre", n: "Padre / Madre" },          en: { m: "Father", f: "Mother", n: "Parent" } },
  { key: "hijo",     inv: "padre",    es: { m: "Hijo", f: "Hija", n: "Hijo / Hija" },              en: { m: "Son", f: "Daughter", n: "Child" } },
  { key: "hermano",  inv: "hermano",  es: { m: "Hermano", f: "Hermana", n: "Hermano / Hermana" },  en: { m: "Brother", f: "Sister", n: "Sibling" } },
  { key: "abuelo",   inv: "nieto",    es: { m: "Abuelo", f: "Abuela", n: "Abuelo / Abuela" },      en: { m: "Grandfather", f: "Grandmother", n: "Grandparent" } },
  { key: "nieto",    inv: "abuelo",   es: { m: "Nieto", f: "Nieta", n: "Nieto / Nieta" },          en: { m: "Grandson", f: "Granddaughter", n: "Grandchild" } },
  { key: "tio",      inv: "sobrino",  es: { m: "Tío", f: "Tía", n: "Tío / Tía" },                  en: { m: "Uncle", f: "Aunt", n: "Uncle / Aunt" } },
  { key: "sobrino",  inv: "tio",      es: { m: "Sobrino", f: "Sobrina", n: "Sobrino / Sobrina" },  en: { m: "Nephew", f: "Niece", n: "Nephew / Niece" } },
  { key: "primo",    inv: "primo",    es: { m: "Primo", f: "Prima", n: "Primo / Prima" },          en: { m: "Cousin", f: "Cousin", n: "Cousin" } },
  { key: "suegro",   inv: "yerno",    es: { m: "Suegro", f: "Suegra", n: "Suegro / Suegra" },      en: { m: "Father-in-law", f: "Mother-in-law", n: "Parent-in-law" } },
  { key: "yerno",    inv: "suegro",   es: { m: "Yerno", f: "Nuera", n: "Yerno / Nuera" },          en: { m: "Son-in-law", f: "Daughter-in-law", n: "Child-in-law" } },
  { key: "cunado",   inv: "cunado",   es: { m: "Cuñado", f: "Cuñada", n: "Cuñado / Cuñada" },      en: { m: "Brother-in-law", f: "Sister-in-law", n: "Sibling-in-law" } },
  { key: "familiar", inv: "familiar", es: { m: "Familiar", f: "Familiar", n: "Familiar" },         en: { m: "Relative", f: "Relative", n: "Relative" } },
  { key: "otro",     inv: "otro",     es: { m: "Otro", f: "Otro", n: "Otro" },                     en: { m: "Other", f: "Other", n: "Other" } },
];
const RELATION_BY_KEY = {};
RELATION_TYPES.forEach(r => { RELATION_BY_KEY[r.key] = r; });
const relationLabel = (type, other, lang, typeOther) => {
  const def = RELATION_BY_KEY[type];
  if (!def) return typeOther || type || "";
  if (type === "otro") return (typeOther || "").trim() || (lang === "es" ? "Otro" : "Other");
  const set = def[lang === "es" ? "es" : "en"];
  const g = (other && other.gender) || "";
  return g === "F" ? set.f : g === "M" ? set.m : set.n;
};

const PersonProfile = ({ id, t, lang, data, go, goBack, addComment, onEditComment, onDeleteComment, onUpdatePerson, onEditPerson, onDeletePerson,
  interactions, onAddInteraction, onDeleteInteraction,
  tasks, onAddTask, onToggleTask, onDeleteTask, onResolveDuplicate, inDupPair, changelog, users, currentUser,
  attachments, onAddAttachment, onDeleteAttachment }) => {
  const p = data.personas.find(x => x.id === id);
  const [tab, setTab] = React.useState("details");
  const [copiedId, setCopiedId] = React.useState(false);
  const [linking, setLinking] = React.useState(false);
  const [linkEntityId, setLinkEntityId] = React.useState("");
  const [linkRole, setLinkRole] = React.useState("miembro");
  const [entitySearch, setEntitySearch] = React.useState("");
  const [addingRel, setAddingRel] = React.useState(false);
  const [relSearch, setRelSearch] = React.useState("");
  const [relPersonId, setRelPersonId] = React.useState("");
  const [relPersonName, setRelPersonName] = React.useState("");
  const [relType, setRelType] = React.useState("conyuge");
  const [relTypeOther, setRelTypeOther] = React.useState("");
  const [showRelDrop, setShowRelDrop] = React.useState(false);
  const [showEntityDrop, setShowEntityDrop] = React.useState(false);
  const [showCallMenu, setShowCallMenu] = React.useState(false);
  const [showAllTags, setShowAllTags] = React.useState(false);
  const callMenuRef = React.useRef(null);
  React.useEffect(() => {
    if (!showCallMenu) return;
    const handler = (e) => { if (callMenuRef.current && !callMenuRef.current.contains(e.target)) setShowCallMenu(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showCallMenu]);
  if (!p) return <div className="empty">Not found</div>;

  const pEntities = p.entities || [];
  const availableEntities = data.entities.filter(e => !pEntities.some(le => le.id === e.id)).sort((a, b) => window.nameCmp(a.name, b.name));

  const doLinkEntity = () => {
    if (!linkEntityId) return;
    onUpdatePerson && onUpdatePerson(p.id, { entities: [...pEntities, { id: linkEntityId, role: linkRole, roleOther: "" }] });
    setLinking(false);
    setLinkEntityId("");
    setLinkRole("miembro");
  };
  const doUnlinkEntity = (entityId) => {
    onUpdatePerson && onUpdatePerson(p.id, { entities: pEntities.filter(le => le.id !== entityId) });
  };

  const linkedEntities = pEntities.map(le => ({
    link: le, entity: data.entities.find(e => e.id === le.id),
  })).filter(x => x.entity);

  // ─── Parentesco ───
  const pRelations = p.relations || [];
  const relatives = pRelations
    .map(r => ({ rel: r, person: data.personas.find(x => x.id === r.id) }))
    .filter(x => x.person);
  // The base has ~18k contacts, so the picker only searches once something is typed
  // and never renders more than 10 rows.
  const relCandidates = React.useMemo(() => {
    const q = relSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const taken = new Set([p.id, ...pRelations.map(r => r.id)]);
    const out = [];
    for (const o of (data.personas || [])) {
      if (taken.has(o.id)) continue;
      const nm = window.fullName(o).toLowerCase();
      if (nm.includes(q) || (o.email || "").toLowerCase().includes(q)) {
        out.push(o);
        if (out.length >= 60) break;
      }
    }
    return out.sort((a, b) => window.nameCmp(window.fullName(a), window.fullName(b))).slice(0, 10);
  }, [relSearch, data.personas, p.id, pRelations.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetRelForm = () => {
    setAddingRel(false); setShowRelDrop(false); setRelSearch("");
    setRelPersonId(""); setRelPersonName(""); setRelType("conyuge"); setRelTypeOther("");
  };
  const doAddRelation = () => {
    const other = data.personas.find(x => x.id === relPersonId);
    if (!other) return;
    const def = RELATION_BY_KEY[relType] || RELATION_BY_KEY.familiar;
    const extra = relType === "otro" ? relTypeOther.trim() : "";
    onUpdatePerson && onUpdatePerson(p.id, {
      relations: [...pRelations.filter(r => r.id !== other.id), { id: other.id, type: relType, typeOther: extra }],
    });
    // Mirror it on the other contact so the tie is visible from either side.
    onUpdatePerson && onUpdatePerson(other.id, {
      relations: [...(other.relations || []).filter(r => r.id !== p.id), { id: p.id, type: def.inv, typeOther: extra }],
    });
    resetRelForm();
  };
  const doRemoveRelation = (otherId) => {
    const other = data.personas.find(x => x.id === otherId);
    onUpdatePerson && onUpdatePerson(p.id, { relations: pRelations.filter(r => r.id !== otherId) });
    if (other && (other.relations || []).some(r => r.id === p.id))
      onUpdatePerson && onUpdatePerson(other.id, { relations: (other.relations || []).filter(r => r.id !== p.id) });
  };

  // Does this contact have a real duplicate? Computed live (shares email or phone with
  // another contact) so it's always accurate and doesn't depend on a tag having synced.
  const hasDupRaw = React.useMemo(() => {
    const em = (p.email || "").toLowerCase().trim();
    const ph = (p.phone || "").replace(/\D/g, "");
    if (!em && ph.length < 7) return false;
    return (data.personas || []).some(o => o.id !== p.id && (
      (em && (o.email || "").toLowerCase().trim() === em) ||
      (ph.length >= 7 && (o.phone || "").replace(/\D/g, "") === ph)
    ));
  }, [p.id, p.email, p.phone, data.personas]);
  // Show the task if it shares email/phone OR is in a pending duplicate pair (incl.
  // manually-marked). Hide once the user marks it resolved.
  const hasDup = (hasDupRaw || inDupPair) && !p.dupResolved;
  const pendingTasks = (tasks || []).filter(tk => !tk.done).length + (hasDup ? 1 : 0);
  const personProjectCount = (data.projects || []).filter(pr => (pr.members || []).some(m => m.personaId === p.id)).length;
  const tabs = [
    { id: "details", label: t.common.details },
    { id: "links", label: t.common.relatedEntities + " (" + linkedEntities.length + ")" },
    { id: "family", label: (lang === "es" ? "Parentesco" : "Family") + (relatives.length > 0 ? " (" + relatives.length + ")" : "") },
    { id: "projects", label: (lang === "es" ? "Proyectos" : "Projects") + (personProjectCount > 0 ? " (" + personProjectCount + ")" : "") },
    { id: "interactions", label: (lang === "es" ? "Interacciones" : "Interactions") + " (" + (interactions || []).length + ")" },
    { id: "tasks", label: (lang === "es" ? "Tareas" : "Tasks") + (pendingTasks > 0 ? " (" + pendingTasks + ")" : "") },
    { id: "comments", label: t.common.comments + " (" + (data.comments[p.id] || []).length + ")" },
    { id: "files", label: (lang === "es" ? "Archivos" : "Files") + ((attachments || []).length > 0 ? " (" + (attachments || []).length + ")" : "") },
    { id: "history", label: lang === "es" ? "Cambios" : "Changes" },
    { id: "map", label: t.common.map },
  ];

  const personAlerts = getPersonAlerts(p, lang);
  const completeness = getCompleteness(p);
  const today = new Date().toISOString().slice(0, 10);
  const daysSinceContact = p.lastContact ? Math.round((new Date(today) - new Date(p.lastContact)) / 86400000) : null;

  const cycleEmailStatus = () => {
    const cycle = { "": "ok", "ok": "bad", "bad": "" };
    onUpdatePerson && onUpdatePerson(p.id, { emailStatus: cycle[p.emailStatus || ""] });
  };
  const cyclePhoneStatus = () => {
    const cycle = { "": "ok", "ok": "bad", "bad": "" };
    onUpdatePerson && onUpdatePerson(p.id, { phoneStatus: cycle[p.phoneStatus || ""] });
  };

  const alertColors = {
    error: { bg: "var(--t-bad)", border: "var(--t-bad-line)", text: "#dc2626" },
    warn:  { bg: "var(--t-amb)", border: "var(--t-amb-line)", text: "#b45309" },
    info:  { bg: "#f0f9ff", border: "#bae6fd", text: "#0369a1" },
    good:  { bg: "var(--t-good)", border: "#bbf7d0", text: "#166534" },
  };

  return (
    <div style={{ animation: "fadeIn .2s ease-out" }}>
      <div style={{ marginBottom: 8 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => goBack ? goBack({ name: "personas" }) : go({ name: "personas" })}>
          ← {t.common.back}
        </button>
      </div>

      <div className="profile-head">
        <div style={{ position: "relative", flexShrink: 0 }}>
          <div className="av-circle xl" style={{ background: p.color }}>{initials(fullName(p))}</div>
          {completeness < 100 && (
            <div title={`Perfil ${completeness}% completo`} style={{ position: "absolute", bottom: -2, right: -2, width: 20, height: 20, borderRadius: "50%", background: completeness >= 80 ? "var(--good)" : completeness >= 50 ? "var(--warn)" : "var(--bad)", border: "2px solid var(--bg)", display: "grid", placeItems: "center", fontSize: 8, fontWeight: 800, color: "#fff", cursor: "default" }}>
              {completeness < 50 ? "!" : ""}
            </div>
          )}
        </div>
        <div className="meta">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
            <h1 className="name" style={{ margin: 0 }} title={fullName(p)}>{fullName(p)}</h1>
            <button
              title={p.favorite ? (lang === "es" ? "Quitar de favoritos" : "Remove from favorites") : (lang === "es" ? "Agregar a favoritos" : "Add to favorites")}
              onClick={() => onUpdatePerson && onUpdatePerson(p.id, { favorite: !p.favorite })}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 2, fontSize: 22, lineHeight: 1, color: p.favorite ? "#f59e0b" : "var(--ink-4)", flexShrink: 0 }}>
              {p.favorite ? "★" : "☆"}
            </button>
            <span
              title={lang === "es" ? "Clic para copiar el código" : "Click to copy code"}
              onClick={() => { try { navigator.clipboard.writeText(p.id); setCopiedId(true); setTimeout(() => setCopiedId(false), 1200); } catch (e) {} }}
              style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--accent)", background: "var(--accent-50)", padding: "3px 10px", borderRadius: 6, letterSpacing: ".04em", flexShrink: 0, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 5 }}>
              #{window.getUID ? window.getUID(p.id) : p.id}
              <Icon name="copy" size={11} />
              {copiedId && <span style={{ fontSize: 10, color: "var(--good)", fontWeight: 700 }}>{lang === "es" ? "¡copiado!" : "copied!"}</span>}
            </span>
          </div>
          <div className="sub">
            <span className="role-pill">
              {p.roles
                ? p.roles.map(r => r === "otro" ? (p.roleOther || t.roles.otro) : (t.roles[r] || r)).join(" · ")
                : (p.role === "otro" ? (p.roleOther || t.roles.otro) : (t.roles[p.role] || p.role))}
            </span>
            {(() => {
              const stageId = p.stage || (p.status === "inactivo" ? "inhabilitado" : "activo");
              const st = (window.PIPELINE_STAGES || []).find(s => s.id === stageId);
              return st ? <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 11.5, fontWeight: 700, letterSpacing: ".01em", background: st.bg, color: st.color, border: "1px solid " + st.color + "40" }}>{st.label}</span> : null;
            })()}
            {p.city && <span><Icon name="pin" /> {p.city}{p.county ? " · " + p.county : ""}{p.country ? ", " + p.country : ""}</span>}
            {daysSinceContact !== null && (
              <span style={{ fontSize: 12, color: daysSinceContact > 180 ? "var(--bad)" : daysSinceContact > 90 ? "var(--warn)" : "var(--ink-3)" }}>
                <Icon name="calendar" size={12} /> {daysSinceContact === 0 ? (lang === "es" ? "contactado hoy" : "contacted today") : lang === "es" ? `${daysSinceContact}d sin contacto` : `${daysSinceContact}d no contact`}
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
            <div className="vid">VID {p.id.toUpperCase()}-{Math.abs(p.id.charCodeAt(1) * 7919) % 999999}</div>
            {completeness < 100 && (
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 60, height: 4, background: "var(--line)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ width: completeness + "%", height: "100%", background: completeness >= 80 ? "var(--good)" : completeness >= 50 ? "var(--warn)" : "var(--bad)", borderRadius: 4, transition: "width .3s" }} />
                </div>
                <span style={{ fontSize: 10.5, color: "var(--ink-4)", fontFamily: "var(--font-mono)" }}>{completeness}%</span>
              </div>
            )}
          </div>
        </div>
        <div className="actions">
          {/* Email */}
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <button className="btn"
              style={p.emailStatus === "bad" ? { color: "var(--bad)", borderColor: "var(--t-bad-line)", background: "var(--t-bad)" } : p.emailStatus === "ok" ? { color: "var(--good)", borderColor: "#bbf7d0", background: "var(--t-good)" } : {}}
              onClick={() => p.email && (window.location.href = "mailto:" + p.email)}>
              <Icon name="mail" />
              {p.emailStatus === "bad" ? (lang === "es" ? "No funciona" : "Not working") : "Email"}
              {p.emailStatus === "ok" && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
            </button>
            <button onClick={cycleEmailStatus} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 10.5, padding: "0 2px", fontFamily: "inherit", textAlign: "left", color: p.emailStatus === "ok" ? "var(--good)" : p.emailStatus === "bad" ? "var(--bad)" : "var(--ink-4)" }}>
              {p.emailStatus === "ok" ? "✓ Verificado" : p.emailStatus === "bad" ? "⚠ Marcar OK" : "· Marcar como verificado"}
            </button>
          </div>
          {/* Phone + call options */}
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ display: "flex", gap: 4 }}>
              <div style={{ position: "relative" }} ref={callMenuRef}>
                <button className="btn"
                  style={p.phoneStatus === "bad" ? { color: "var(--bad)", borderColor: "var(--t-bad-line)", background: "var(--t-bad)" } : p.phoneStatus === "ok" ? { color: "var(--good)", borderColor: "#bbf7d0", background: "var(--t-good)" } : {}}
                  onClick={() => p.phone && setShowCallMenu(v => !v)}>
                  <Icon name="phone" />
                  {p.phoneStatus === "bad" ? (lang === "es" ? "No funciona" : "Not working") : (lang === "es" ? "Llamar" : "Call")}
                  {p.phoneStatus === "ok" && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
                  {p.phone && <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" style={{ marginLeft: 2, opacity: .6 }}><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                </button>
                {showCallMenu && p.phone && (
                  <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, boxShadow: "var(--shadow-lg)", zIndex: 200, minWidth: 180, overflow: "hidden" }}>
                    <div style={{ padding: "6px 4px", borderBottom: "1px solid var(--line)", fontSize: 10.5, color: "var(--ink-3)", fontWeight: 600, textAlign: "center", letterSpacing: ".05em", textTransform: "uppercase" }}>
                      Llamar a {p.first}
                    </div>
                    <div style={{ padding: 4, display: "flex", flexDirection: "column", gap: 2 }}>
                      {[...new Set([...(p.phones || []).map(ph => ph && ph.value).filter(Boolean), p.phone].filter(Boolean))].map((num, i) => {
                        const lbl = (p.phones || []).find(ph => ph && ph.value === num);
                        return (
                          <div key={i} style={{ display: "flex", gap: 4 }}>
                            <button className="btn" style={{ flex: 1, justifyContent: "flex-start", gap: 8, padding: "9px 12px" }}
                              onClick={() => { window.location.href = "tel:" + num; setShowCallMenu(false); }}>
                              <Icon name="phone" size={14} />
                              <div style={{ textAlign: "left" }}>
                                <div style={{ fontWeight: 600, fontSize: 12.5 }}>{lbl && lbl.label ? lbl.label : (lang === "es" ? "Teléfono" : "Phone")}</div>
                                <div style={{ fontSize: 11, color: "var(--ink-3)", fontFamily: "var(--font-mono)" }}>{num}</div>
                              </div>
                            </button>
                            <a className="btn" title="WhatsApp" href={"https://wa.me/" + waNum(num)} target="_blank" rel="noopener noreferrer" style={{ padding: "0 10px", color: "#25D366", borderColor: "#25D36640", background: "var(--t-good)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                              onClick={() => setShowCallMenu(false)}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/></svg>
                            </a>
                          </div>
                        );
                      })}
                      <button className="btn" style={{ justifyContent: "flex-start", gap: 8, padding: "9px 12px", color: "#2D8CFF", borderColor: "#2D8CFF30", background: "var(--t-info)" }}
                        onClick={() => { window.open(p.zoom || "https://zoom.us/", "_blank"); setShowCallMenu(false); }}>
                        <svg width="16" height="16" viewBox="0 0 40 40" fill="none">
                          <rect width="40" height="40" rx="9" fill="#2D8CFF"/>
                          <path d="M7 14a3 3 0 013-3h14a3 3 0 013 3v12a3 3 0 01-3 3H10a3 3 0 01-3-3V14z" fill="white"/>
                          <path d="M27 17l6-4v14l-6-4V17z" fill="white"/>
                        </svg>
                        <div style={{ textAlign: "left" }}>
                          <div style={{ fontWeight: 600, fontSize: 12.5 }}>Zoom</div>
                          <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{p.zoom ? "Abrir enlace guardado" : "Abrir Zoom"}</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {p.phone && (
                <a className="btn" title="WhatsApp" href={"https://wa.me/" + waNum(p.phone)} target="_blank" rel="noopener noreferrer"
                  style={{ padding: "0 10px", color: "#25D366", borderColor: "#25D36640", background: "var(--t-good)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                </a>
              )}
            </div>
            <button onClick={cyclePhoneStatus} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 10.5, padding: "0 2px", fontFamily: "inherit", textAlign: "left", color: p.phoneStatus === "ok" ? "var(--good)" : p.phoneStatus === "bad" ? "var(--bad)" : "var(--ink-4)" }}>
              {p.phoneStatus === "ok" ? "✓ Verificado" : p.phoneStatus === "bad" ? "⚠ Marcar OK" : "· Marcar como verificado"}
            </button>
          </div>
          <button className="btn" style={{ color: "var(--good)", borderColor: "var(--good)" }}
            onClick={() => onUpdatePerson && onUpdatePerson(p.id, { lastContact: new Date().toISOString().slice(0, 10) })}>
            <Icon name="check" /> {lang === "es" ? "Contactado hoy" : "Contacted today"}
          </button>
          <button className="btn" onClick={() => onEditPerson && onEditPerson(p.id)}>
            <Icon name="edit" /> {t.common.edit}
          </button>
          <button className="btn"
            style={p.status !== "inactivo" ? { color: "var(--bad)", borderColor: "var(--bad)" } : { color: "var(--good)", borderColor: "var(--good)" }}
            onClick={() => {
              const goInactive = p.status !== "inactivo";
              onUpdatePerson && onUpdatePerson(p.id, {
                status: goInactive ? "inactivo" : "activo",
                stage: goInactive ? "inhabilitado" : "activo",
              });
            }}>
            <Icon name={p.status === "inactivo" ? "check" : "x"} />
            {p.status === "inactivo" ? (lang === "es" ? "Reactivar" : "Reactivate") : (lang === "es" ? "Inactivar" : "Deactivate")}
          </button>
          <button className="btn" style={{ color: "var(--bad)", borderColor: "var(--bad)" }}
            onClick={() => onDeletePerson && onDeletePerson(p.id)}>
            <Icon name="trash" /> {lang === "es" ? "Eliminar" : "Delete"}
          </button>
        </div>
      </div>

      {/* Tags — full width band so many list-tags flow left-to-right instead of
          stacking in the narrow name column (and no wasted white space). */}
      {p.tags && p.tags.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", margin: "10px 2px 14px" }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--ink-4)", marginRight: 2 }}>
            {lang === "es" ? "Etiquetas" : "Tags"}
          </span>
          {(showAllTags ? p.tags : p.tags.slice(0, 12)).map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
          {p.tags.length > 12 && (
            <button onClick={() => setShowAllTags(v => !v)}
              style={{ border: "none", background: "var(--accent-50)", color: "var(--accent)", fontFamily: "inherit", fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 4, cursor: "pointer" }}>
              {showAllTags ? (lang === "es" ? "− menos" : "− less") : "+" + (p.tags.length - 12) + (lang === "es" ? " más" : " more")}
            </button>
          )}
        </div>
      )}

      {/* Smart alerts strip */}
      {personAlerts.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {personAlerts.map(al => {
            const c = alertColors[al.level];
            return (
              <div key={al.key} style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 8, fontSize: 12, fontWeight: 600, background: c.bg, border: "1px solid " + c.border, color: c.text }}>
                <Icon name={al.icon} size={12} />
                {al.msg}
              </div>
            );
          })}
        </div>
      )}

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "details" && (
        <div className="profile-grid">
          <div>
            <div className="section">
              <h3>{t.common.contact}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>Email</dt><dd>{(() => {
                    const list = [...new Set([...(p.emails || []).map(e => e && e.value).filter(Boolean), p.email].filter(Boolean))];
                    return list.length ? list.map((v, i) => {
                      const lbl = (p.emails || []).find(e => e && e.value === v);
                      return <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}><a href={"mailto:" + v}>{v}</a>{lbl && lbl.label ? <span style={{ fontSize: 11, color: "var(--ink-4)" }}>· {lbl.label}</span> : null}</div>;
                    }) : <span className="muted">—</span>;
                  })()}</dd>
                  <dt>{lang === "es" ? "Teléfono" : "Phone"}</dt><dd>{(() => {
                    const list = [...new Set([...(p.phones || []).map(ph => ph && ph.value).filter(Boolean), p.phone].filter(Boolean))];
                    return list.length ? list.map((v, i) => {
                      const lbl = (p.phones || []).find(ph => ph && ph.value === v);
                      return <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}><a href={"tel:" + v} className="mono">{v}</a>{lbl && lbl.label ? <span style={{ fontSize: 11, color: "var(--ink-4)" }}>· {lbl.label}</span> : null}</div>;
                    }) : <span className="muted">—</span>;
                  })()}</dd>
                  <dt>{t.common.web}</dt><dd>{p.website ? <a href={"https://" + p.website} target="_blank" rel="noopener">{p.website}</a> : <span className="muted">—</span>}</dd>
                  <dt>{t.common.social}</dt><dd><SocialRow social={p.social || {}} /></dd>
                </dl>
              </div>
            </div>

            <div className="section">
              <h3>{(() => {
                const labels = { domicilio: lang === "es" ? "Domicilio / Casa" : "Home / House", iglesia: lang === "es" ? "Dirección Iglesia" : "Church Address", trabajo: lang === "es" ? "Trabajo / Oficina" : "Work / Office", ministerio: lang === "es" ? "Dirección Ministerio" : "Ministry Address", otro: lang === "es" ? "Otra dirección" : "Other address" };
                return labels[p.addressLabel] || t.common.address;
              })()}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>{lang === "es" ? "Calle" : "Street"}</dt><dd>{p.address || <span className="muted">—</span>}</dd>
                  <dt>ZIP</dt><dd className="mono">{p.zip || <span className="muted">—</span>}</dd>
                  <dt>{lang === "es" ? "Ciudad" : "City"}</dt><dd>{p.city}</dd>
                  <dt>{lang === "es" ? "Estado" : "State"}</dt><dd>{p.state}</dd>
                  {p.county && <><dt>{lang === "es" ? "Condado" : "County"}</dt><dd style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ background: "#ede9fe", color: "#7c3aed", borderRadius: 6, padding: "1px 8px", fontSize: 12, fontWeight: 600 }}>{p.county}</span></dd></>}
                  <dt>{lang === "es" ? "País" : "Country"}</dt><dd>{p.country}</dd>
                </dl>
              </div>
            </div>

            {(p.extraAddresses || []).length > 0 && (
              <div className="section">
                <h3>{lang === "es" ? "Direcciones adicionales" : "Additional addresses"} <span className="muted mono" style={{ fontSize: 11 }}>{p.extraAddresses.length}</span></h3>
                <div className="section-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {p.extraAddresses.map((addr, i) => (
                    <div key={addr.id || i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <div style={{ paddingTop: 2, color: "var(--accent)" }}><Icon name="pin" size={14} /></div>
                      <div>
                        {addr.label && <div style={{ fontWeight: 600, fontSize: 12.5, marginBottom: 2, color: "var(--ink-2)" }}>{addr.label}</div>}
                        <div style={{ fontSize: 13, color: "var(--ink)" }}>{addr.address}</div>
                        <div style={{ fontSize: 12, color: "var(--ink-3)" }}>
                          {[addr.city, addr.state, addr.zip, addr.country].filter(Boolean).join(", ")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="section">
              <h3>{lang === "es" ? "Datos adicionales" : "Additional data"}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>{t.common.birthday}</dt><dd>{fmtDate(p.birthday, lang)}</dd>
                  <dt>{t.common.lastContact}</dt><dd>{fmtDate(p.lastContact, lang)}</dd>
                  <dt>{lang === "es" ? "Próxima acción" : "Next action"}</dt>
                  <dd>{p.nextAction ? (
                    <span style={{ fontWeight: 600, color: p.nextAction < new Date().toISOString().slice(0,10) ? "var(--bad)" : "var(--accent)" }}>
                      {fmtDate(p.nextAction, lang)}
                    </span>
                  ) : <span className="muted">—</span>}</dd>
                  <dt>{lang === "es" ? "Fuente" : "Source"}</dt>
                  <dd>{p.source ? ((window.CONTACT_SOURCES || []).find(s => s.id === p.source)?.label || p.source) : <span className="muted">—</span>}</dd>
                  <dt>{t.common.language}</dt><dd>{p.language === "en" ? "English" : "Español"}</dd>
                  <dt>{lang === "es" ? "Sexo" : "Gender"}</dt><dd>{p.gender === "F" ? (lang === "es" ? "Mujer" : "Female") : p.gender === "M" ? (lang === "es" ? "Hombre" : "Male") : <span className="muted">—</span>}</dd>
                  <dt>{t.common.tags}</dt><dd>{p.tags && p.tags.length > 0 ? (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {p.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                    </div>
                  ) : <span className="muted">—</span>}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div>
            <div className="section">
              <h3>{t.common.relatedEntities} <span className="muted mono" style={{ fontSize: 11 }}>{linkedEntities.length}</span></h3>
              <div className="section-body">
                {linkedEntities.length === 0 && <div className="muted" style={{ fontSize: 13 }}>{lang === "es" ? "Sin entidad vinculada" : "No linked entity"}</div>}
                {linkedEntities.map(({ link, entity }) => (
                  <GoLink key={link.id} route={{ name: "entity", id: entity.id }} className="link-row" style={{ cursor: "pointer" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                    <div className="ent-icon"><Icon name="building" /></div>
                    <div className="grow">
                      <div className="title">{entity.name}</div>
                      <div className="row-sub">{t.types[entity.type]} · {entity.city}</div>
                    </div>
                    <span className="role-pill">{link.role === "otro" ? (link.roleOther || t.roles.otro) : t.roles[link.role]}</span>
                  </GoLink>
                ))}
              </div>
            </div>
            <div className="section">
              <h3>{lang === "es" ? "Parentesco" : "Family"} <span className="muted mono" style={{ fontSize: 11 }}>{relatives.length}</span></h3>
              <div className="section-body">
                {relatives.length === 0 && <div className="muted" style={{ fontSize: 13 }}>{lang === "es" ? "Sin familiares registrados" : "No family recorded"}</div>}
                {relatives.map(({ rel, person }) => (
                  <GoLink key={rel.id} route={{ name: "person", id: person.id }} className="link-row" style={{ cursor: "pointer" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                    <div className="ent-icon"><Icon name="users" /></div>
                    <div className="grow">
                      <div className="title">{window.fullName(person)}</div>
                      <div className="row-sub">{[person.city, person.phone || person.email].filter(Boolean).join(" · ")}</div>
                    </div>
                    <span className="role-pill">{relationLabel(rel.type, person, lang, rel.typeOther)}</span>
                  </GoLink>
                ))}
              </div>
            </div>
            <div className="section">
              <h3>{t.common.map}</h3>
              <div className="mini-map" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderBottom: 0, height: 220 }}>
                <MiniMap personas={[p]} entities={linkedEntities.map(x => x.entity)} focus={p.lat ? { lat: p.lat, lng: p.lng } : null} />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "links" && (
        <div className="section">
          <h3>{t.common.relatedEntities}
            {!linking && availableEntities.length > 0 && (
              <button className="btn btn-sm" onClick={() => { setLinking(true); setLinkEntityId(availableEntities[0]?.id || ""); }}>
                <Icon name="plus" /> {lang === "es" ? "Vincular entidad" : "Link entity"}
              </button>
            )}
          </h3>
          {linking && (
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "12px 16px", background: "var(--bg-soft)", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
              <div className="field" style={{ margin: 0, flex: "1 1 240px", position: "relative" }}>
                <label style={{ fontSize: 11 }}>{lang === "es" ? "Buscar entidad" : "Search entity"}</label>
                <input
                  value={entitySearch}
                  onChange={e => { setEntitySearch(e.target.value); setShowEntityDrop(true); setLinkEntityId(""); }}
                  onFocus={() => setShowEntityDrop(true)}
                  placeholder={lang === "es" ? "Nombre de la entidad…" : "Entity name…"}
                  style={{ width: "100%" }}
                />
                {showEntityDrop && (
                  <div style={{ position: "absolute", top: "calc(100% + 2px)", left: 0, right: 0, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 8, boxShadow: "0 6px 20px rgba(0,0,0,.12)", zIndex: 200, maxHeight: 260, overflowY: "auto" }}>
                    {availableEntities
                      .filter(e => !entitySearch.trim() || e.name.toLowerCase().includes(entitySearch.toLowerCase()) || (e.city || "").toLowerCase().includes(entitySearch.toLowerCase()))
                      .slice(0, 10)
                      .map(e => (
                        <div key={e.id}
                          onClick={() => { setLinkEntityId(e.id); setEntitySearch(e.name); setShowEntityDrop(false); }}
                          style={{ padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--line)", transition: "background .1s" }}
                          onMouseEnter={ev => ev.currentTarget.style.background = "var(--bg-soft)"}
                          onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{e.name}</div>
                          <div style={{ fontSize: 11.5, color: "var(--ink-3)", display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
                            {e.city && <span><Icon name="pin" size={10} /> {e.city}{e.state ? ", " + e.state : ""}</span>}
                            {e.phone && <span><Icon name="phone" size={10} /> {e.phone}</span>}
                            {e.type && <span style={{ color: "var(--accent)", fontWeight: 600 }}>{t.types[e.type] || e.type}</span>}
                          </div>
                        </div>
                      ))
                    }
                    {availableEntities.filter(e => !entitySearch.trim() || e.name.toLowerCase().includes(entitySearch.toLowerCase())).length === 0 && (
                      <div style={{ padding: "12px 14px", color: "var(--ink-4)", fontSize: 13 }}>
                        {lang === "es" ? "Sin resultados" : "No results"}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="field" style={{ margin: 0, flex: "1 1 140px" }}>
                <label style={{ fontSize: 11 }}>{lang === "es" ? "Cargo" : "Role"}</label>
                <select value={linkRole} onChange={e => setLinkRole(e.target.value)}>
                  {Object.keys(t.roles).map(k => <option key={k} value={k}>{t.roles[k]}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 6, paddingBottom: 1 }}>
                <button className="btn btn-sm btn-primary" disabled={!linkEntityId} onClick={doLinkEntity}><Icon name="check" /> {lang === "es" ? "Vincular" : "Link"}</button>
                <button className="btn btn-sm" onClick={() => { setLinking(false); setEntitySearch(""); setLinkEntityId(""); }}>{lang === "es" ? "Cancelar" : "Cancel"}</button>
              </div>
            </div>
          )}
          <div className="section-body">
            {linkedEntities.length === 0 && !linking && <div className="empty">{t.common.none}</div>}
            {linkedEntities.map(({ link, entity }) => (
              <div key={link.id} className="link-row">
                <GoLink route={{ name: "entity", id: entity.id }} className="ent-icon" title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}><Icon name="building" /></GoLink>
                <GoLink route={{ name: "entity", id: entity.id }} className="grow" title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                  <div className="title">{entity.name}</div>
                  <div className="row-sub">{t.types[entity.type]} · {entity.city}, {entity.country}</div>
                </GoLink>
                <span className="role-pill">{link.role === "otro" ? (link.roleOther || t.roles.otro) : t.roles[link.role]}</span>
                <button className="btn btn-sm btn-ghost" style={{ color: "var(--bad)" }} onClick={() => doUnlinkEntity(entity.id)}>
                  <Icon name="x" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "family" && (
        <div className="section">
          <h3>{lang === "es" ? "Parentesco" : "Family"}
            {!addingRel && (
              <button className="btn btn-sm" onClick={() => setAddingRel(true)}>
                <Icon name="plus" /> {lang === "es" ? "Añadir familiar" : "Add relative"}
              </button>
            )}
          </h3>
          {addingRel && (
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "12px 16px", background: "var(--bg-soft)", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
              <div className="field" style={{ margin: 0, flex: "1 1 240px", position: "relative" }}>
                <label style={{ fontSize: 11 }}>{lang === "es" ? "Buscar contacto" : "Search contact"}</label>
                <input
                  value={relSearch}
                  onChange={e => { setRelSearch(e.target.value); setShowRelDrop(true); setRelPersonId(""); setRelPersonName(""); }}
                  onFocus={() => setShowRelDrop(true)}
                  placeholder={lang === "es" ? "Nombre del familiar…" : "Relative's name…"}
                  style={{ width: "100%" }}
                />
                {showRelDrop && relSearch.trim().length >= 2 && (
                  <div style={{ position: "absolute", top: "calc(100% + 2px)", left: 0, right: 0, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 8, boxShadow: "0 6px 20px rgba(0,0,0,.12)", zIndex: 200, maxHeight: 260, overflowY: "auto" }}>
                    {relCandidates.map(o => (
                      <div key={o.id}
                        onClick={() => { setRelPersonId(o.id); setRelPersonName(window.fullName(o)); setRelSearch(window.fullName(o)); setShowRelDrop(false); }}
                        style={{ padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--line)", transition: "background .1s" }}
                        onMouseEnter={ev => ev.currentTarget.style.background = "var(--bg-soft)"}
                        onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{window.fullName(o)}</div>
                        <div style={{ fontSize: 11.5, color: "var(--ink-3)", display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
                          {o.city && <span><Icon name="pin" size={10} /> {o.city}{o.state ? ", " + o.state : ""}</span>}
                          {o.phone && <span><Icon name="phone" size={10} /> {o.phone}</span>}
                          {o.email && <span><Icon name="mail" size={10} /> {o.email}</span>}
                        </div>
                      </div>
                    ))}
                    {relCandidates.length === 0 && (
                      <div style={{ padding: "12px 14px", color: "var(--ink-4)", fontSize: 13 }}>
                        {lang === "es" ? "Sin resultados" : "No results"}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="field" style={{ margin: 0, flex: "1 1 160px" }}>
                <label style={{ fontSize: 11 }}>
                  {lang === "es"
                    ? "Es " + (relPersonName ? "" : "…") + " de " + (window.fullName(p) || "este contacto")
                    : "Is the … of " + (window.fullName(p) || "this contact")}
                </label>
                <select value={relType} onChange={e => setRelType(e.target.value)}>
                  {RELATION_TYPES.map(rt => (
                    <option key={rt.key} value={rt.key}>
                      {relationLabel(rt.key, data.personas.find(x => x.id === relPersonId), lang, "")}
                    </option>
                  ))}
                </select>
              </div>
              {relType === "otro" && (
                <div className="field" style={{ margin: 0, flex: "1 1 140px" }}>
                  <label style={{ fontSize: 11 }}>{lang === "es" ? "Especificar" : "Specify"}</label>
                  <input value={relTypeOther} onChange={e => setRelTypeOther(e.target.value)} placeholder={lang === "es" ? "Ej: padrino" : "e.g. godparent"} style={{ width: "100%" }} />
                </div>
              )}
              <div style={{ display: "flex", gap: 6, paddingBottom: 1 }}>
                <button className="btn btn-sm btn-primary" disabled={!relPersonId} onClick={doAddRelation}><Icon name="check" /> {lang === "es" ? "Guardar" : "Save"}</button>
                <button className="btn btn-sm" onClick={resetRelForm}>{lang === "es" ? "Cancelar" : "Cancel"}</button>
              </div>
              {relPersonId && (
                <div style={{ flexBasis: "100%", fontSize: 12, color: "var(--ink-3)" }}>
                  {lang === "es"
                    ? relPersonName + " es " + relationLabel(relType, data.personas.find(x => x.id === relPersonId), lang, relTypeOther).toLowerCase() + " de " + (window.fullName(p) || "este contacto") + ". Se guarda en las dos fichas."
                    : relPersonName + " is the " + relationLabel(relType, data.personas.find(x => x.id === relPersonId), lang, relTypeOther).toLowerCase() + " of " + (window.fullName(p) || "this contact") + ". Saved on both profiles."}
                </div>
              )}
            </div>
          )}
          <div className="section-body">
            {relatives.length === 0 && !addingRel && <div className="empty">{t.common.none}</div>}
            {relatives.map(({ rel, person }) => (
              <div key={rel.id} className="link-row">
                <GoLink route={{ name: "person", id: person.id }} className="ent-icon" title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}><Icon name="users" /></GoLink>
                <GoLink route={{ name: "person", id: person.id }} className="grow" title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                  <div className="title">{window.fullName(person)}</div>
                  <div className="row-sub">{[person.city, person.phone || person.email].filter(Boolean).join(" · ")}</div>
                </GoLink>
                <span className="role-pill">{relationLabel(rel.type, person, lang, rel.typeOther)}</span>
                <button className="btn btn-sm btn-ghost" style={{ color: "var(--bad)" }} onClick={() => doRemoveRelation(person.id)}>
                  <Icon name="x" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "projects" && (
        <div className="section">
          <h3 style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {lang === "es" ? "Proyectos" : "Projects"}
            <GoLink route={{ name: "projects" }} className="btn btn-sm">{lang === "es" ? "Ver todos →" : "View all →"}</GoLink>
          </h3>
          <PersonProjectsTab personId={p.id} lang={lang} data={data} go={go} />
        </div>
      )}

      {tab === "interactions" && (
        <InteractionsTab
          personId={p.id}
          interactions={interactions}
          onAdd={onAddInteraction}
          onDelete={onDeleteInteraction}
          lang={lang}
        />
      )}

      {tab === "tasks" && (
        <TasksTab
          personId={p.id}
          tasks={tasks}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          lang={lang}
          users={users}
          currentUser={currentUser}
          hasDuplicate={hasDup}
          go={go}
          onResolveDuplicate={onResolveDuplicate}
          dupTab="personas"
        />
      )}

      {tab === "comments" && (
        <div className="section">
          <h3>{t.common.comments}</h3>
          <div className="section-body">
            <Comments items={data.comments[p.id] || []} t={t} lang={lang} onAdd={(text) => addComment(p.id, text)} onEdit={(i, text) => onEditComment && onEditComment(p.id, i, text)} onDelete={(i) => onDeleteComment && onDeleteComment(p.id, i)} />
          </div>
        </div>
      )}

      {tab === "files" && (
        <AttachmentsTab
          targetId={p.id}
          attachments={attachments || []}
          onAdd={onAddAttachment}
          onDelete={onDeleteAttachment}
          lang={lang}
          currentUser={currentUser}
        />
      )}

      {tab === "history" && <ChangelogTab changelog={changelog} lang={lang} />}

      {tab === "map" && (
        <div className="section">
          <h3>{t.common.map}</h3>
          <div style={{ height: 480 }}>
            <MiniMap personas={[p]} entities={linkedEntities.map(x => x.entity)} focus={p.lat ? { lat: p.lat, lng: p.lng } : null} go={go} />
          </div>
        </div>
      )}
    </div>
  );
};

// ─── ENTITY PROFILE ───

const EntityProfile = ({ id, t, lang, data, go, goBack, addComment, onEditComment, onDeleteComment, onUpdateEntity, onUpdatePerson, onEditEntity, onDeleteEntity, changelog, attachments, onAddAttachment, onDeleteAttachment, tasks, onAddTask, onToggleTask, onDeleteTask, onResolveDuplicate, inDupPair, users, currentUser }) => {
  const e = data.entities.find(x => x.id === id);
  const [tab, setTab] = React.useState("details");
  const [linking, setLinking] = React.useState(false);
  const [linkPersonId, setLinkPersonId] = React.useState("");
  const [linkRole, setLinkRole] = React.useState("miembro");
  const [copiedId, setCopiedId] = React.useState(false);
  const [showAllTags, setShowAllTags] = React.useState(false);
  if (!e) return <div className="empty">Not found</div>;

  const linkedPeople = data.personas
    .map(p => ({ p, link: (p.entities || []).find(le => le.id === e.id) }))
    .filter(x => x.link);

  const children = data.entities.filter(c => c.parent === e.id);
  const parent = e.parent ? data.entities.find(x => x.id === e.parent) : null;

  const linkedPersonIds = new Set(linkedPeople.map(x => x.p.id));
  const availablePersons = data.personas.filter(p => !linkedPersonIds.has(p.id)).sort((a, b) => window.nameCmp(fullName(a), fullName(b)));

  const doLinkPerson = () => {
    if (!linkPersonId) return;
    const target = data.personas.find(p => p.id === linkPersonId);
    if (!target) return;
    onUpdatePerson && onUpdatePerson(linkPersonId, {
      entities: [...(target.entities || []), { id: e.id, role: linkRole, roleOther: "" }],
    });
    setLinking(false);
    setLinkPersonId("");
    setLinkRole("miembro");
  };
  const doUnlinkPerson = (personId) => {
    const target = data.personas.find(p => p.id === personId);
    if (!target) return;
    onUpdatePerson && onUpdatePerson(personId, {
      entities: (target.entities || []).filter(le => le.id !== e.id),
    });
  };

  // Does this entity have a duplicate? (another entity with same name, email or phone)
  const hasDupRaw = React.useMemo(() => {
    const nm = (e.name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
    const em = (e.email || "").toLowerCase().trim();
    const ph = (e.phone || "").replace(/\D/g, "");
    if (!nm && !em && ph.length < 7) return false;
    return (data.entities || []).some(o => o.id !== e.id && (
      (nm && (o.name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim() === nm) ||
      (em && (o.email || "").toLowerCase().trim() === em) ||
      (ph.length >= 7 && (o.phone || "").replace(/\D/g, "") === ph)
    ));
  }, [e.id, e.name, e.email, e.phone, data.entities]);
  const hasDup = (hasDupRaw || inDupPair) && !e.dupResolved;
  const pendingTasks = (tasks || []).filter(tk => !tk.done).length + (hasDup ? 1 : 0);
  const tabs = [
    { id: "details", label: t.common.details },
    { id: "people", label: t.common.relatedPersonas + " (" + linkedPeople.length + ")" },
    { id: "tasks", label: (lang === "es" ? "Tareas" : "Tasks") + (pendingTasks > 0 ? " (" + pendingTasks + ")" : "") },
    { id: "comments", label: t.common.comments + " (" + (data.comments[e.id] || []).length + ")" },
    { id: "files", label: (lang === "es" ? "Archivos" : "Files") + ((attachments || []).length > 0 ? " (" + (attachments || []).length + ")" : "") },
    { id: "history", label: lang === "es" ? "Cambios" : "Changes" },
    { id: "map", label: t.common.map },
  ];

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => goBack ? goBack({ name: "entities" }) : go({ name: "entities" })}>
          ← {t.common.back}
        </button>
      </div>

      <div className="profile-head">
        <div className="ent-icon xl"><Icon name="building" className="i-lg" /></div>
        <div className="meta">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="name" style={{ margin: 0 }} title={e.name}>{e.name}</h1>
            <button
              title={e.favorite ? (lang === "es" ? "Quitar de favoritos" : "Remove from favorites") : (lang === "es" ? "Agregar a favoritos" : "Add to favorites")}
              onClick={() => onUpdateEntity && onUpdateEntity(e.id, { favorite: !e.favorite })}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 2, fontSize: 22, lineHeight: 1, color: e.favorite ? "#f59e0b" : "var(--ink-4)", flexShrink: 0 }}>
              {e.favorite ? "★" : "☆"}
            </button>
            <span
              title={lang === "es" ? "Clic para copiar el código" : "Click to copy code"}
              onClick={() => { try { navigator.clipboard.writeText(e.id); setCopiedId(true); setTimeout(() => setCopiedId(false), 1200); } catch (err) {} }}
              style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--accent)", background: "var(--accent-50)", padding: "3px 10px", borderRadius: 6, letterSpacing: ".04em", flexShrink: 0, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 5 }}>
              #{window.getUID ? window.getUID(e.id) : e.id}
              <Icon name="copy" size={11} />
              {copiedId && <span style={{ fontSize: 10, color: "var(--good)", fontWeight: 700 }}>{lang === "es" ? "¡copiado!" : "copied!"}</span>}
            </span>
          </div>
          <div className="sub">
            <span className="role-pill">{t.types[e.type]}</span>
            <span><span className={"status-dot " + ((e.status || "activo") === "inactivo" ? "off" : "")} />{t.common[(e.status || "activo") === "inactivo" ? "inactivos" : "activos"]}</span>
            <span><Icon name="pin" /> {e.city}, {e.country}</span>
            <span><Icon name="users" /> {linkedPeople.length} {t.common.relatedPersonas.toLowerCase()}</span>
            {e.size && <span>{e.size.toLocaleString()} {t.common.members}</span>}
          </div>
          <div className="vid" style={{ marginTop: 6 }}>EID {e.id.toUpperCase()}-{Math.abs(e.id.charCodeAt(1) * 8819) % 999999}</div>
        </div>
        <div className="actions">
          {e.email && <button className="btn" onClick={() => window.location.href = "mailto:" + e.email}><Icon name="mail" /> Email</button>}
          {e.website && <button className="btn" onClick={() => window.open("https://" + e.website, "_blank")}><Icon name="globe" /> Web</button>}
          <button className="btn btn-primary" onClick={() => go({ name: "new-person", prefill: { entityId: e.id } })}>
            <Icon name="plus" /> {lang === "es" ? "Agregar persona" : "Add person"}
          </button>
          <button className="btn" onClick={() => onEditEntity && onEditEntity(e.id)}>
            <Icon name="edit" /> {t.common.edit}
          </button>
          <button className="btn"
            style={(e.status || "activo") !== "inactivo" ? { color: "var(--bad)", borderColor: "var(--bad)" } : { color: "var(--good)", borderColor: "var(--good)" }}
            onClick={() => onUpdateEntity && onUpdateEntity(e.id, { status: (e.status || "activo") === "inactivo" ? "activo" : "inactivo" })}>
            <Icon name={(e.status || "activo") === "inactivo" ? "check" : "x"} />
            {(e.status || "activo") === "inactivo" ? (lang === "es" ? "Reactivar" : "Reactivate") : (lang === "es" ? "Inactivar" : "Deactivate")}
          </button>
          <button className="btn" style={{ color: "var(--bad)", borderColor: "var(--bad)" }}
            onClick={() => onDeleteEntity && onDeleteEntity(e.id)}>
            <Icon name="trash" /> {lang === "es" ? "Eliminar" : "Delete"}
          </button>
        </div>
      </div>

      {/* Tags — full-width band (flow left-to-right, use the space). */}
      {e.tags && e.tags.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", margin: "10px 2px 14px" }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--ink-4)", marginRight: 2 }}>
            {lang === "es" ? "Etiquetas" : "Tags"}
          </span>
          {(showAllTags ? e.tags : e.tags.slice(0, 12)).map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
          {e.tags.length > 12 && (
            <button onClick={() => setShowAllTags(v => !v)}
              style={{ border: "none", background: "var(--accent-50)", color: "var(--accent)", fontFamily: "inherit", fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 4, cursor: "pointer" }}>
              {showAllTags ? (lang === "es" ? "− menos" : "− less") : "+" + (e.tags.length - 12) + (lang === "es" ? " más" : " more")}
            </button>
          )}
        </div>
      )}

      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "details" && (
        <div className="profile-grid">
          <div>
            <div className="section">
              <h3>{t.common.contact}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>Email</dt><dd>{(() => {
                    const list = [...new Set([...(e.emails || []).map(x => x && x.value).filter(Boolean), e.email].filter(Boolean))];
                    return list.length ? list.map((v, i) => {
                      const lbl = (e.emails || []).find(x => x && x.value === v);
                      return <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}><a href={"mailto:" + v}>{v}</a>{lbl && lbl.label ? <span style={{ fontSize: 11, color: "var(--ink-4)" }}>· {lbl.label}</span> : null}</div>;
                    }) : <span className="muted">—</span>;
                  })()}</dd>
                  <dt>{lang === "es" ? "Teléfono" : "Phone"}</dt><dd>{(() => {
                    const list = [...new Set([...(e.phones || []).map(x => x && x.value).filter(Boolean), e.phone].filter(Boolean))];
                    return list.length ? list.map((v, i) => {
                      const lbl = (e.phones || []).find(x => x && x.value === v);
                      return <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}><a href={"tel:" + v} className="mono">{v}</a>{lbl && lbl.label ? <span style={{ fontSize: 11, color: "var(--ink-4)" }}>· {lbl.label}</span> : null}</div>;
                    }) : <span className="muted">—</span>;
                  })()}</dd>
                  <dt>{t.common.web}</dt><dd>{e.website ? <a href={"https://" + e.website} target="_blank" rel="noopener">{e.website}</a> : <span className="muted">—</span>}</dd>
                  <dt>{t.common.social}</dt><dd><SocialRow social={e.social || {}} /></dd>
                </dl>
              </div>
            </div>
            <div className="section">
              <h3>{t.common.address}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>{lang === "es" ? "Calle" : "Street"}</dt><dd>{e.address}</dd>
                  <dt>ZIP</dt><dd className="mono">{e.zip}</dd>
                  <dt>{lang === "es" ? "Ciudad" : "City"}</dt><dd>{e.city}</dd>
                  <dt>{lang === "es" ? "Estado" : "State"}</dt><dd>{e.state}</dd>
                  <dt>{lang === "es" ? "País" : "Country"}</dt><dd>{e.country}</dd>
                </dl>
              </div>
            </div>
            <div className="section">
              <h3>{lang === "es" ? "Información general" : "General info"}</h3>
              <div className="section-body">
                <dl className="kv">
                  <dt>{t.common.type}</dt><dd>{t.types[e.type]}</dd>
                  {e.idioma && <><dt>{lang === "es" ? "Idioma" : "Language"}</dt><dd>{{ hispana: "Hispana / Español", ingles: "Inglés", bilingue: "Bilingüe", otro: "Otro" }[e.idioma] || e.idioma}</dd></>}
                  <dt>{t.common.size}</dt><dd>{e.size ? e.size.toLocaleString() + " " + t.common.members : <span className="muted">—</span>}</dd>
                  <dt>{t.common.founded}</dt><dd>{e.founded || <span className="muted">—</span>}</dd>
                  <dt>{t.common.parent}</dt><dd>{parent ? <GoLink route={{ name: "entity", id: parent.id }} style={{ color: "var(--accent)" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>{parent.name}</GoLink> : <span className="muted">—</span>}</dd>
                  <dt>{t.common.tags}</dt><dd>{e.tags && e.tags.length > 0 ? (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {e.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                    </div>
                  ) : <span className="muted">—</span>}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div>
            <div className="section" style={{ marginBottom: 16 }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Icon name="calendar" size={14} /> {lang === "es" ? "Horario de servicios" : "Service schedule"}
              </h3>
              <div className="section-body" style={{ paddingTop: 8 }}>
                {(!e.schedule || e.schedule.length === 0) ? (
                  <div style={{ color: "var(--ink-4)", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{lang === "es" ? "Sin horario configurado" : "No schedule set"}</span>
                    <button className="btn btn-sm" style={{ fontSize: 11, padding: "2px 8px" }} onClick={() => onEditEntity && onEditEntity(e.id)}>
                      + {lang === "es" ? "Agregar" : "Add"}
                    </button>
                  </div>
                ) : (() => {
                  const DAY_LABELS = { domingo: "Domingo", lunes: "Lunes", martes: "Martes", miercoles: "Miércoles", jueves: "Jueves", viernes: "Viernes", sabado: "Sábado" };
                  const DAY_ORDER_P = ["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];
                  const fmt = (t) => { if (!t) return ""; const [h, m] = t.split(":"); const hr = parseInt(h); return (hr > 12 ? hr - 12 : hr || 12) + ":" + m + " " + (hr >= 12 ? "PM" : "AM"); };
                  const days = [...new Set((e.schedule || []).map(s => s.day))].sort((a, b) => DAY_ORDER_P.indexOf(a) - DAY_ORDER_P.indexOf(b));
                  return days.map(day => {
                    const slots = (e.schedule || []).filter(s => s.day === day);
                    return (
                      <div key={day} style={{ marginBottom: 8, padding: "10px 14px", borderRadius: 10, background: "var(--bg-soft, #f8f9fc)", border: "1px solid var(--line)" }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "var(--accent)", marginBottom: slots.length ? 6 : 0 }}>{DAY_LABELS[day] || day}</div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {slots.map((s, i) => (
                            <span key={i} style={{ display: "inline-block", padding: "3px 10px", borderRadius: 20, background: "var(--accent)", color: "#fff", fontSize: 12, fontWeight: 700, fontFamily: "var(--font-mono, monospace)" }}>
                              {fmt(s.time) || "—"}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
            <div className="section">
              <h3>{t.common.relatedPersonas} <span className="muted mono" style={{ fontSize: 11 }}>{linkedPeople.length}</span></h3>
              <div className="section-body" style={{ paddingTop: 4 }}>
                {linkedPeople.length === 0 && <div className="muted" style={{ fontSize: 13 }}>{t.common.none}</div>}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {linkedPeople.slice(0, 8).map(({ p, link }) => (
                    <GoLink key={p.id} route={{ name: "person", id: p.id }} className="link-row" style={{ cursor: "pointer" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                      <div className="av-circle" style={{ background: p.color }}>{initials(fullName(p))}</div>
                      <div className="grow">
                        <div className="title">{fullName(p)}</div>
                        <div className="row-sub">{p.email}</div>
                      </div>
                      <span className="role-pill">{link.role === "otro" ? (link.roleOther || t.roles.otro) : t.roles[link.role]}</span>
                    </GoLink>
                  ))}
                  {linkedPeople.length > 8 && (
                    <button className="btn btn-sm btn-ghost" onClick={() => setTab("people")}>
                      {lang === "es" ? "Ver todas" : "See all"} ({linkedPeople.length})
                    </button>
                  )}
                </div>
              </div>
            </div>

            {(parent || children.length > 0) && (
              <div className="section">
                <h3>{lang === "es" ? "Jerarquía" : "Hierarchy"}</h3>
                <div className="section-body">
                  <div className="tree">
                    {parent && (
                      <GoLink route={{ name: "entity", id: parent.id }} className="tree-node" style={{ cursor: "pointer" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                        <Icon name="building" /> {parent.name}
                      </GoLink>
                    )}
                    <div className={parent ? "tree-children" : ""}>
                      <div className="tree-node cur"><Icon name="building" /> {e.name}</div>
                      {children.length > 0 && (
                        <div className="tree-children">
                          {children.map(c => (
                            <GoLink key={c.id} route={{ name: "entity", id: c.id }} className="tree-node" style={{ cursor: "pointer" }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                              <Icon name="building" /> {c.name}
                            </GoLink>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="section">
              <h3>{t.common.map}</h3>
              <div className="mini-map" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderBottom: 0, height: 220 }}>
                <MiniMap entities={[e]} personas={linkedPeople.map(x => x.p)} focus={e.lat ? { lat: e.lat, lng: e.lng } : null} />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "people" && (
        <div className="section">
          <h3>
            <span>{t.common.relatedPersonas} <span className="muted mono" style={{ fontSize: 11, marginLeft: 6 }}>{linkedPeople.length}</span></span>
            <div style={{ display: "flex", gap: 6 }}>
              {availablePersons.length > 0 && !linking && (
                <button className="btn btn-sm" onClick={() => { setLinking(true); setLinkPersonId(""); }}>
                  <Icon name="plus" /> {lang === "es" ? "Vincular existente" : "Link existing"}
                </button>
              )}
              <button className="btn btn-sm btn-primary" onClick={() => go({ name: "new-person", prefill: { entityId: e.id } })}>
                <Icon name="plus" /> {lang === "es" ? "Nueva persona aquí" : "New person here"}
              </button>
            </div>
          </h3>
          {linking && (
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "12px 16px", background: "var(--bg-soft)", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
              <div className="field" style={{ margin: 0, flex: "1 1 240px" }}>
                <label style={{ fontSize: 11 }}>{lang === "es" ? "Persona" : "Person"}</label>
                <SearchPicker
                  items={availablePersons}
                  value={linkPersonId}
                  onChange={setLinkPersonId}
                  getLabel={p => fullName(p) || ""}
                  getSub={p => [p.email, p.city && (p.city + (p.state ? ", " + p.state : "")), (p.phone || (p.phones && p.phones[0] && p.phones[0].value))].filter(Boolean).join(" · ")}
                  getPhone={p => p.phone || (p.phones && p.phones[0] && p.phones[0].value) || ""}
                  lang={lang}
                  placeholder={lang === "es" ? "Escribe el nombre de la persona…" : "Type person name…"} />
              </div>
              <div className="field" style={{ margin: 0, flex: "1 1 140px" }}>
                <label style={{ fontSize: 11 }}>{lang === "es" ? "Cargo" : "Role"}</label>
                <select value={linkRole} onChange={e2 => setLinkRole(e2.target.value)}>
                  {Object.keys(t.roles).map(k => <option key={k} value={k}>{t.roles[k]}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 6, paddingBottom: 1 }}>
                <button className="btn btn-sm btn-primary" disabled={!linkPersonId} onClick={doLinkPerson}><Icon name="check" /> {lang === "es" ? "Vincular" : "Link"}</button>
                <button className="btn btn-sm" onClick={() => setLinking(false)}>{lang === "es" ? "Cancelar" : "Cancel"}</button>
              </div>
            </div>
          )}
          <div className="section-body">
            {linkedPeople.length === 0 && !linking && <div className="empty">{t.common.none}</div>}
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {linkedPeople.map(({ p, link }) => (
                <div key={p.id} className="link-row">
                  <GoLink route={{ name: "person", id: p.id }} className="av-circle" style={{ background: p.color }} title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>{initials(fullName(p))}</GoLink>
                  <GoLink route={{ name: "person", id: p.id }} className="grow" title={lang === "es" ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
                    <div className="title">{fullName(p)}</div>
                    <div className="row-sub">{p.email} · {p.city}</div>
                  </GoLink>
                  <span className="role-pill">{link.role === "otro" ? (link.roleOther || t.roles.otro) : t.roles[link.role]}</span>
                  <button className="btn btn-sm btn-ghost" style={{ color: "var(--bad)" }} onClick={() => doUnlinkPerson(p.id)}>
                    <Icon name="x" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "tasks" && (
        <TasksTab
          personId={e.id}
          tasks={tasks}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          lang={lang}
          users={users}
          currentUser={currentUser}
          hasDuplicate={hasDup}
          go={go}
          onResolveDuplicate={onResolveDuplicate}
          dupTab="entidades"
        />
      )}

      {tab === "comments" && (
        <div className="section">
          <h3>{t.common.comments}</h3>
          <div className="section-body">
            <Comments items={data.comments[e.id] || []} t={t} lang={lang} onAdd={(text) => addComment(e.id, text)} onEdit={(i, text) => onEditComment && onEditComment(e.id, i, text)} onDelete={(i) => onDeleteComment && onDeleteComment(e.id, i)} />
          </div>
        </div>
      )}

      {tab === "files" && (
        <AttachmentsTab
          targetId={e.id}
          attachments={attachments || []}
          onAdd={onAddAttachment}
          onDelete={onDeleteAttachment}
          lang={lang}
          currentUser={undefined}
        />
      )}

      {tab === "history" && <ChangelogTab changelog={changelog} lang={lang} />}

      {tab === "map" && (
        <div className="section">
          <h3>{t.common.map}</h3>
          <div style={{ height: 480 }}>
            <MiniMap entities={[e]} personas={linkedPeople.map(x => x.p)} focus={e.lat ? { lat: e.lat, lng: e.lng } : null} go={go} />
          </div>
        </div>
      )}
    </div>
  );
};

window.PersonProfile = PersonProfile;
window.EntityProfile = EntityProfile;
