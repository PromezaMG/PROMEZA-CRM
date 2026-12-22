// PROMEZA CRM — Projects

window.PROJECT_TYPES = [
  { id: "prensa",      label: "Rueda de prensa",   color: "#3b82f6", emoji: "🎙" },
  { id: "pelicula",    label: "Película / Serie",  color: "#8b5cf6", emoji: "🎬" },
  { id: "documental",  label: "Documental",        color: "#6366f1", emoji: "🎥" },
  { id: "concierto",   label: "Concierto / Show",  color: "#f59e0b", emoji: "🎵" },
  { id: "conferencia", label: "Conferencia",       color: "#0ea5e9", emoji: "🎤" },
  { id: "virtual",     label: "Evento virtual",    color: "#14b8a6", emoji: "💻" },
  { id: "lanzamiento", label: "Lanzamiento",       color: "#ef4444", emoji: "🚀" },
  { id: "tour",        label: "Tour / Gira",       color: "#f97316", emoji: "✈" },
  { id: "taller",      label: "Taller / Workshop", color: "#84cc16", emoji: "📚" },
  { id: "otro",        label: "Otro",              color: "#94a3b8", emoji: "📋" },
];

window.PROJECT_STATUSES = [
  { id: "planificado", label: "Planificado",  color: "#6366f1", bg: "#eef2ff" },
  { id: "activo",      label: "En curso",     color: "#059669", bg: "#f0fdf4" },
  { id: "completado",  label: "Completado",   color: "#0369a1", bg: "#f0f9ff" },
  { id: "cancelado",   label: "Cancelado",    color: "#94a3b8", bg: "#f8fafc" },
];

const PROJECT_ROLES = [
  "Artista principal", "Vocero", "Productor", "Director", "Actor / Actriz",
  "Presentador", "Invitado especial", "Colaborador", "Organizador", "Miembro del equipo", "Otro",
];

const getProjType = (id) => {
  const types = window.PROJECT_TYPES || [];
  return types.find(t => t.id === id) || types[types.length - 1] || { id: "otro", label: "Otro", color: "#94a3b8", emoji: "📋" };
};
const getProjStatus = (id) => {
  const statuses = window.PROJECT_STATUSES || [];
  return statuses.find(s => s.id === id) || statuses[0] || { id: "planificado", label: "Planificado", color: "#6366f1", bg: "#eef2ff" };
};

// ─── New / Edit Project Form ───
const NewProjectForm = ({ lang, data, onClose, onSave, initialData }) => {
  const isEdit = !!initialData;
  const [form, setForm] = React.useState({
    name: initialData?.name || "",
    type: initialData?.type || "prensa",
    dateStart: initialData?.dateStart || "",
    dateEnd: initialData?.dateEnd || "",
    status: initialData?.status || "planificado",
    location: initialData?.location || "",
    attendanceCount: initialData?.attendanceCount || "",
    description: initialData?.description || "",
    driveUrl: initialData?.driveUrl || "",
    tags: (initialData?.tags || []).join(", "),
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const es = lang === "es";

  return (
    <div className="modal-veil" onClick={onClose}>
      <div className="modal" style={{ width: "min(580px,100%)" }} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ fontWeight: 700, fontSize: 15 }}>{isEdit ? "Editar proyecto" : "Nuevo proyecto"}</div>
          <button className="icon-btn" onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="field" style={{ margin: 0 }}>
            <label>Nombre del proyecto *</label>
            <input value={form.name} onChange={e => set("name", e.target.value)} placeholder="ej. Rueda de prensa enero 2026" autoFocus />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div className="field" style={{ margin: 0 }}>
              <label>Tipo</label>
              <select value={form.type} onChange={e => set("type", e.target.value)}>
                {(window.PROJECT_TYPES || []).map(pt => <option key={pt.id} value={pt.id}>{pt.emoji} {pt.label}</option>)}
              </select>
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label>Estado</label>
              <select value={form.status} onChange={e => set("status", e.target.value)}>
                {(window.PROJECT_STATUSES || []).map(ps => <option key={ps.id} value={ps.id}>{ps.label}</option>)}
              </select>
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label>Fecha inicio</label>
              <input type="date" value={form.dateStart} onChange={e => set("dateStart", e.target.value)} />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label>Fecha fin</label>
              <input type="date" value={form.dateEnd} onChange={e => set("dateEnd", e.target.value)} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
            <div className="field" style={{ margin: 0 }}>
              <label>Lugar / Plataforma</label>
              <input value={form.location} onChange={e => set("location", e.target.value)} placeholder="Teatro Nacional, Zoom, YouTube Live…" />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label>Asistentes totales</label>
              <input type="number" min="0" value={form.attendanceCount} onChange={e => set("attendanceCount", e.target.value)} placeholder="0" />
            </div>
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Descripción / Notas</label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)} rows={3} placeholder="Detalles, objetivos, contexto…" style={{ fontFamily: "inherit", fontSize: 13, resize: "vertical" }} />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Enlace / Drive <span style={{ fontSize: 10.5, color: "var(--ink-4)", fontWeight: 400 }}>(carpeta, documento…)</span></label>
            <input value={form.driveUrl} onChange={e => set("driveUrl", e.target.value)} placeholder="https://drive.google.com/…" />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label>Etiquetas <span style={{ fontSize: 10.5, color: "var(--ink-4)", fontWeight: 400 }}>(separadas por coma)</span></label>
            <input value={form.tags} onChange={e => set("tags", e.target.value)} placeholder="ministerio, internacional…" />
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!form.name.trim()} onClick={() => {
            onSave({ ...form, attendanceCount: form.attendanceCount ? parseInt(form.attendanceCount) : null, tags: form.tags.split(",").map(s => s.trim()).filter(Boolean) });
          }}>
            <Icon name="check" /> {isEdit ? "Guardar cambios" : "Crear proyecto"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Projects List ───
const ProjectsListView = ({ lang, data, go, onAddProject }) => {
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [showForm, setShowForm] = React.useState(false);

  const projects = data.projects || [];
  const filtered = projects.filter(pr => {
    if (typeFilter !== "all" && pr.type !== typeFilter) return false;
    if (statusFilter !== "all" && pr.status !== statusFilter) return false;
    if (search.trim() && !pr.name.toLowerCase().includes(search.toLowerCase()) && !(pr.description || "").toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const countByType = {};
  (window.PROJECT_TYPES || []).forEach(pt => { countByType[pt.id] = projects.filter(pr => pr.type === pt.id).length; });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Proyectos</h1>
          <div className="page-sub">{projects.length} proyecto{projects.length !== 1 ? "s" : ""}</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--ink-4)", pointerEvents: "none" }}><Icon name="search" size={14} /></span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar proyecto…"
              style={{ paddingLeft: 32, width: 200, height: 36, fontSize: 13, borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", fontFamily: "inherit", color: "var(--ink)" }} />
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon name="plus" /> Nuevo proyecto</button>
        </div>
      </div>

      {/* Status pills */}
      <div style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap" }}>
        {[{ id: "all", label: "Todos", count: projects.length }].concat(
          (window.PROJECT_STATUSES || []).map(ps => ({ ...ps, count: projects.filter(pr => pr.status === ps.id).length }))
        ).map(ps => (
          <button key={ps.id} onClick={() => setStatusFilter(ps.id)} style={{ padding: "5px 13px", borderRadius: 999, border: "1.5px solid", fontFamily: "inherit", fontSize: 12.5, fontWeight: 600, cursor: "pointer", borderColor: statusFilter === ps.id ? (ps.color || "var(--accent)") : (ps.color ? ps.color + "40" : "var(--line)"), background: statusFilter === ps.id ? (ps.bg || "var(--accent-50)") : "var(--bg)", color: statusFilter === ps.id ? (ps.color || "var(--accent-700)") : "var(--ink-2)" }}>
            <span style={{ fontWeight: 800 }}>{ps.count}</span> {ps.label}
          </button>
        ))}
      </div>

      {/* Type filter */}
      {(window.PROJECT_TYPES || []).some(pt => countByType[pt.id] > 0) && (
        <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
          <button onClick={() => setTypeFilter("all")} style={{ padding: "4px 11px", borderRadius: 6, border: "1px solid", borderColor: typeFilter === "all" ? "var(--accent)" : "var(--line)", background: typeFilter === "all" ? "var(--accent-50)" : "var(--bg)", color: typeFilter === "all" ? "var(--accent)" : "var(--ink-3)", fontFamily: "inherit", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>
            Todos los tipos
          </button>
          {(window.PROJECT_TYPES || []).filter(pt => countByType[pt.id] > 0).map(pt => (
            <button key={pt.id} onClick={() => setTypeFilter(typeFilter === pt.id ? "all" : pt.id)} style={{ padding: "4px 11px", borderRadius: 6, border: "1px solid", borderColor: typeFilter === pt.id ? pt.color : "var(--line)", background: typeFilter === pt.id ? pt.color + "18" : "var(--bg)", color: typeFilter === pt.id ? pt.color : "var(--ink-2)", fontFamily: "inherit", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>
              {pt.emoji} {pt.label} · {countByType[pt.id]}
            </button>
          ))}
        </div>
      )}

      {/* Empty or cards */}
      {filtered.length === 0 ? (
        <div className="empty" style={{ padding: "60px 0" }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>📂</div>
          <div>{projects.length === 0 ? "Aún no hay proyectos. ¡Crea el primero!" : "Sin resultados para esta búsqueda."}</div>
          {projects.length === 0 && <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => setShowForm(true)}><Icon name="plus" /> Nuevo proyecto</button>}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 }}>
          {filtered.map(pr => {
            const pt = getProjType(pr.type);
            const ps = getProjStatus(pr.status);
            const memberCount = (pr.members || []).length;
            return (
              <a key={pr.id}
                href={window.PROMEZA_HASH ? window.PROMEZA_HASH({ name: "project", id: pr.id }) : "#"}
                onClick={e => { if (e.ctrlKey || e.metaKey || e.button === 1) return; e.preventDefault(); go({ name: "project", id: pr.id }); }}
                style={{ display: "block", textDecoration: "none", color: "inherit", background: "var(--bg)", borderRadius: 12, border: "1px solid var(--line)", borderLeft: "4px solid " + pt.color, padding: "16px", cursor: "pointer", boxShadow: "var(--shadow-sm)", transition: "box-shadow .15s, transform .15s" }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = "var(--shadow-md)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = "var(--shadow-sm)"; e.currentTarget.style.transform = ""; }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: pt.color }}>{pt.emoji} {pt.label}</span>
                  <span style={{ padding: "2px 9px", borderRadius: 8, fontSize: 11.5, fontWeight: 700, background: ps.bg, color: ps.color }}>{ps.label}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6, lineHeight: 1.3 }}>{pr.name}</div>
                <div style={{ fontSize: 12, color: "var(--ink-3)", display: "flex", flexDirection: "column", gap: 3 }}>
                  {(pr.dateStart || pr.dateEnd) && (
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <Icon name="calendar" size={11} />
                      {pr.dateStart ? fmtDate(pr.dateStart, lang) : ""}
                      {pr.dateStart && pr.dateEnd && pr.dateStart !== pr.dateEnd ? " — " + fmtDate(pr.dateEnd, lang) : ""}
                    </span>
                  )}
                  {pr.location && <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Icon name="pin" size={11} /> {pr.location}</span>}
                </div>
                {(pr.tags || []).length > 0 && (
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                    {pr.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                  </div>
                )}
                {/* Enlaces importantes del proyecto, a la mano desde la lista.
                    Son botones, no <a>, porque la tarjeta entera ya es un enlace. */}
                {(pr.links || []).some(l => l.imp) && (
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 10 }}>
                    {(pr.links || []).filter(l => l.imp).slice(0, 4).map(l => (
                      <button key={l.id} className="btn btn-sm" title={l.label + " — " + l.url}
                        onClick={ev => { ev.preventDefault(); ev.stopPropagation(); window.open(l.url, "_blank", "noopener"); }}
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, maxWidth: "100%", fontSize: 11.5, height: 28 }}>
                        <span style={{ fontSize: 12, lineHeight: 1 }}>{linkKind(l.url).emoji}</span>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.label}</span>
                      </button>
                    ))}
                    {(pr.links || []).filter(l => l.imp).length > 4 && (
                      <span style={{ fontSize: 11, color: "var(--ink-3)", alignSelf: "center" }}>+{(pr.links || []).filter(l => l.imp).length - 4}</span>
                    )}
                  </div>
                )}
                {/* Footer */}
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    {(pr.members || []).slice(0, 5).map((m, i) => {
                      const person = data.personas.find(p => p.id === m.personaId);
                      return person ? (
                        <div key={m.personaId} style={{ width: 24, height: 24, borderRadius: "50%", background: person.color, display: "grid", placeItems: "center", fontSize: 9, fontWeight: 700, color: "#fff", marginLeft: i > 0 ? -6 : 0, border: "2px solid var(--bg)", position: "relative", zIndex: 5 - i }}>
                          {initials(fullName(person))}
                        </div>
                      ) : null;
                    })}
                    {memberCount > 5 && <span style={{ fontSize: 10.5, color: "var(--ink-3)", marginLeft: 4 }}>+{memberCount - 5}</span>}
                  </div>
                  <div style={{ display: "flex", gap: 10, fontSize: 11.5, color: "var(--ink-3)", fontWeight: 600 }}>
                    {pr.attendanceCount != null && <span><Icon name="users" size={11} /> {pr.attendanceCount}</span>}
                    <span><Icon name="users" size={11} /> {memberCount} registrados</span>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}

      {showForm && <NewProjectForm lang={lang} data={data} onClose={() => setShowForm(false)} onSave={form => { onAddProject(form); setShowForm(false); }} />}
    </div>
  );
};

// ─── Por contactar: funciones de un proyecto + lista de llamadas ───
window.CALL_STATES = [
  { id: "llamado",    label: "Llamado",     color: "#6366f1", bg: "#eef2ff" },
  { id: "si",         label: "Sí va",       color: "#059669", bg: "#f0fdf4" },
  { id: "nocontesto", label: "No contestó", color: "#d97706", bg: "#fffbeb" },
  { id: "nova",       label: "No va",       color: "#64748b", bg: "#f1f5f9" },
];
const getCallState = (id) => (window.CALL_STATES || []).find(s => s.id === id) || null;

const digits10 = (s) => {
  let d = String(s || "").replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  return d.length === 10 ? d : "";
};
const phonesOf = (p) => {
  const out = [];
  const push = (v) => { const d = digits10(v); if (d && out.indexOf(d) < 0) out.push(d); };
  push(p.phone); push(p.phone2);
  (p.phones || []).forEach(x => push(typeof x === "string" ? x : (x && x.value)));
  return out;
};
const mailsOf = (p) => {
  const out = [];
  const push = (v) => { const s = String(v || "").trim(); if (s && s.indexOf("@") > 0 && out.indexOf(s) < 0) out.push(s); };
  push(p.email); push(p.email2);
  (p.emails || []).forEach(x => push(typeof x === "string" ? x : (x && x.value)));
  return out;
};
const fmtTel = (d) => d ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6) : "";

// A quién le toca esta función: por etiqueta del CRM, por ciudad o por ZIP.
const peopleForScreening = (personas, sc) => {
  if (!sc) return [];
  const tags = String(sc.tag || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const cities = String(sc.cities || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const zips = String(sc.zips || "").split(",").map(s => s.trim()).filter(Boolean);
  const ladas = String(sc.ladas || "").split(",").map(s => s.trim().replace(/\D/g, "")).filter(Boolean);
  if (!tags.length && !cities.length && !zips.length && !ladas.length) return [];
  // Codigos de area de todos los telefonos de la ficha (Puerto Rico = 787/939).
  const areaCodes = (p) => {
    const raw = [p.phone, p.phone2].concat((p.phones || []).map(x => (x && x.value) || x));
    const out = [];
    raw.forEach(v => {
      let d = String(v || "").replace(/\D/g, "");
      if (d.length === 11 && d[0] === "1") d = d.slice(1);
      if (d.length >= 10) out.push(d.slice(0, 3));
    });
    return out;
  };
  return personas.filter(p => {
    if (tags.length && (p.tags || []).some(t => tags.indexOf(String(t).trim().toLowerCase()) >= 0)) return true;
    if (cities.length && cities.indexOf(String(p.city || "").trim().toLowerCase()) >= 0) return true;
    if (zips.length) { const z = String(p.zip || "").trim().slice(0, 5); if (z && zips.some(q => z.indexOf(q) === 0)) return true; }
    if (ladas.length && areaCodes(p).some(a => ladas.indexOf(a) >= 0)) return true;
    return false;
  });
};

// ─── Editor de una función ───
const ScreeningEditor = ({ initial, onSave, onCancel }) => {
  const [f, setF] = React.useState({
    city: initial?.city || "", date: initial?.date || "", time: initial?.time || "",
    venue: initial?.venue || "", address: initial?.address || "", rsvpUrl: initial?.rsvpUrl || "",
    sheetUrl: initial?.sheetUrl || "",
    tag: initial?.tag || "", cities: initial?.cities || "", zips: initial?.zips || "",
    ladas: initial?.ladas || "",
  });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  return (
    <div style={{ padding: "14px 16px", background: "var(--bg-soft)", border: "1px solid var(--line)", borderRadius: 12, marginBottom: 14 }}>
      <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>{initial ? "Editar función" : "Nueva función"}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
        <div className="field" style={{ margin: 0 }}><label>Ciudad *</label>
          <input value={f.city} onChange={e => set("city", e.target.value)} placeholder="Miami, FL" autoFocus /></div>
        <div className="field" style={{ margin: 0 }}><label>Fecha</label>
          <input type="date" value={f.date} onChange={e => set("date", e.target.value)} /></div>
        <div className="field" style={{ margin: 0 }}><label>Hora</label>
          <input value={f.time} onChange={e => set("time", e.target.value)} placeholder="7:00 PM" /></div>
        <div className="field" style={{ margin: 0 }}><label>Cine / Lugar</label>
          <input value={f.venue} onChange={e => set("venue", e.target.value)} placeholder="Regal Kendall Village" /></div>
      </div>
      <div className="field" style={{ marginTop: 10, marginBottom: 0 }}><label>Dirección</label>
        <input value={f.address} onChange={e => set("address", e.target.value)} placeholder="8595 SW 124th Ave, Miami, FL 33183" /></div>
      <div className="field" style={{ marginTop: 10, marginBottom: 0 }}><label>Enlace del formulario / RSVP</label>
        <input value={f.rsvpUrl} onChange={e => set("rsvpUrl", e.target.value)} placeholder="https://…" /></div>
      <div className="field" style={{ marginTop: 10, marginBottom: 0 }}><label>Sheet de registro <span style={{ fontSize: 10.5, color: "var(--ink-4)", fontWeight: 400 }}>(la pestaña de esta sede)</span></label>
        <input value={f.sheetUrl} onChange={e => set("sheetUrl", e.target.value)} placeholder="https://docs.google.com/spreadsheets/…" /></div>
      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
        <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 2 }}>¿A quién hay que llamar?</div>
        <div style={{ fontSize: 11.5, color: "var(--ink-3)", marginBottom: 10 }}>
          Se toma del propio CRM. Llena lo que tengas: con cualquiera de los cuatro se arma la lista.
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
          <div className="field" style={{ margin: 0 }}><label>Etiqueta del CRM</label>
            <input value={f.tag} onChange={e => set("tag", e.target.value)} placeholder="LLT Miami 2027" /></div>
          <div className="field" style={{ margin: 0 }}><label>Ciudades</label>
            <input value={f.cities} onChange={e => set("cities", e.target.value)} placeholder="Miami, Hialeah, Doral" /></div>
          <div className="field" style={{ margin: 0 }}><label>ZIP (o inicio del ZIP)</label>
            <input value={f.zips} onChange={e => set("zips", e.target.value)} placeholder="331, 332, 333" /></div>
          <div className="field" style={{ margin: 0 }}><label>Lada / codigo de area</label>
            <input value={f.ladas} onChange={e => set("ladas", e.target.value)} placeholder="787, 939" /></div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 14 }}>
        <button className="btn btn-sm" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-sm btn-primary" disabled={!f.city.trim()} onClick={() => onSave(f)}>
          <Icon name="check" size={13} /> {initial ? "Guardar función" : "Agregar función"}
        </button>
      </div>
    </div>
  );
};

// Nombre del estado a partir de "Miami, FL".
const CALL_STATE_NAMES = { AL:"Alabama", AZ:"Arizona", AR:"Arkansas", CA:"California", CO:"Colorado", CT:"Connecticut",
  DE:"Delaware", FL:"Florida", GA:"Georgia", ID:"Idaho", IL:"Illinois", IN:"Indiana", IA:"Iowa", KS:"Kansas",
  KY:"Kentucky", LA:"Luisiana", ME:"Maine", MD:"Maryland", MA:"Massachusetts", MI:"Michigan", MN:"Minnesota",
  MS:"Misisipi", MO:"Misuri", MT:"Montana", NE:"Nebraska", NV:"Nevada", NH:"Nuevo Hampshire", NJ:"Nueva Jersey",
  NM:"Nuevo México", NY:"Nueva York", NC:"Carolina del Norte", ND:"Dakota del Norte", OH:"Ohio", OK:"Oklahoma",
  OR:"Oregón", PA:"Pensilvania", PR:"Puerto Rico", RI:"Rhode Island", SC:"Carolina del Sur", SD:"Dakota del Sur",
  TN:"Tennessee", TX:"Texas", UT:"Utah", VT:"Vermont", VA:"Virginia", WA:"Washington", WV:"Virginia Occidental",
  WI:"Wisconsin", WY:"Wyoming", DC:"Washington D. C." };
const stateOfCity = (city) => {
  const m = String(city || "").match(/,\s*([A-Za-z]{2})\s*$/);
  const c = m ? m[1].toUpperCase() : "";
  return CALL_STATE_NAMES[c] || "Sin estado";
};

// Arma una página suelta (un solo archivo) con TODAS las funciones del proyecto,
// agrupadas por estado. Se abre con doble clic, sirve en el teléfono y se puede
// subir a Netlify. Los datos van dentro; no necesita internet.
const buildStandalonePage = (pr, groups) => {
  const payload = {
    n: pr.name || "Proyecto",
    g: groups.map(g => ({
      st: stateOfCity(g.sc.city),
      ci: g.sc.city || "", d: g.sc.date ? fmtDate(g.sc.date, "es") : "", t: g.sc.time || "",
      v: g.sc.venue || "", a: g.sc.address || "", r: g.sc.rsvpUrl || "", sh: g.sc.sheetUrl || "",
      rows: g.rows,
    })),
  };
  const json = JSON.stringify(payload).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

  const css = ':root{--bg:#FBF9EF;--ink:#3F3F3F;--mar:#662B32;--card:#FFFDF6;--line:#E6DFCD}' +
    '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 Jost,Futura,"Century Gothic",system-ui,sans-serif}' +
    'header{background:var(--mar);color:#fff;padding:16px 18px}header h1{margin:0;font-size:22px;text-transform:uppercase;letter-spacing:.01em}' +
    'header p{margin:5px 0 0;font-size:13px;opacity:.9}' +
    '.w{max-width:960px;margin:0 auto;padding:14px}' +
    '.bar{position:sticky;top:0;z-index:5;background:var(--bg);padding:12px 0 10px;border-bottom:1px solid var(--line);margin-bottom:14px}' +
    '#q{width:100%;padding:12px 13px;border:1px solid var(--line);border-radius:10px;font:inherit;background:#fff;min-height:44px}' +
    '.chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}' +
    '.chips button{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:9px 14px;font:inherit;font-size:13px;cursor:pointer;min-height:40px}' +
    '.chips button[aria-pressed=true]{background:var(--mar);color:#fff;border-color:var(--mar)}' +
    '.sec>h2{margin:22px 0 4px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:var(--mar);border-bottom:2px solid var(--mar);padding-bottom:5px}' +
    '.fn{background:var(--mar);color:#fff;border-radius:11px;padding:12px 15px;margin:14px 0 10px}' +
    '.fn h3{margin:0;font-size:16px;text-transform:uppercase}' +
    '.fn p{margin:4px 0 0;font-size:12.5px;opacity:.9}' +
    '.fn a{display:inline-block;margin:9px 7px 0 0;background:#fff;color:var(--mar);text-decoration:none;font-weight:700;font-size:12px;padding:9px 13px;border-radius:9px;min-height:38px}' +
    '.c{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--mar);border-radius:11px;padding:12px 14px;margin-bottom:9px}' +
    '.c[data-s=si]{border-left-color:#047857}.c[data-s=nova]{opacity:.62}.c[data-s=nocontesto]{border-left-color:#b45309}' +
    '.c h4{margin:0;font-size:16px;color:var(--mar);display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.b{font-size:11px;font-weight:700;border:1px solid;border-radius:6px;padding:1px 8px;background:#fff}' +
    '.m{margin:3px 0 0;font-size:13px}.d{margin:2px 0 0;font-size:12.5px;opacity:.72;word-break:break-word}' +
    '.nt{margin:7px 0 0;font-size:12.5px;background:#fff;border-left:3px solid var(--line);padding:5px 9px;border-radius:0 6px 6px 0}' +
    '.a{margin:10px 0 0;display:flex;flex-wrap:wrap;gap:6px}' +
    '.a a{text-decoration:none;border:1px solid var(--mar);color:var(--mar);background:#fff;border-radius:8px;padding:9px 13px;font-size:13px;font-weight:600;min-height:42px;display:flex;align-items:center;justify-content:center}' +
    '.a a.k{background:var(--mar);color:#fff}' +
    '.cnt{font-size:12.5px;opacity:.75;margin:0 0 10px}' +
    '.none{padding:26px 4px;opacity:.7;font-size:14px}' +
    'a:focus-visible,input:focus-visible,button:focus-visible{outline:3px solid var(--mar);outline-offset:2px}' +
    '@media(max-width:600px){.a a{flex:1 1 calc(50% - 3px)}header h1{font-size:19px}}' +
    '@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}';

  const js = 'var D=' + json + ';\n' +
    'var EST={llamado:["Llamado","#4338ca"],si:["Si va","#047857"],nocontesto:["No contesto","#b45309"],nova:["No va","#64748b"]};\n' +
    'var fEst="",fLlam="",q="";\n' +
    'function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(m){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[m]})}\n' +
    'function tel(d){return "("+d.slice(0,3)+") "+d.slice(3,6)+"-"+d.slice(6)}\n' +
    'function ok(r){if(fLlam==="pend"){if(r.s)return false}else if(fLlam&&r.s!==fLlam)return false;\n' +
    ' if(!q)return true;var h=((r.n||"")+" "+(r.c||"")+" "+(r.g||"")+" "+(r.ci||"")+" "+(r.p||[]).join(" ")+" "+(r.e||[]).join(" ")+" "+(r.t||"")).toLowerCase();return h.indexOf(q)>=0}\n' +
    'function card(r,f){var t0=(r.p||[])[0]||"",m0=(r.e||[])[0]||"",E=EST[r.s];\n' +
    ' return "<article class=\\"c\\""+(r.s?" data-s=\\""+esc(r.s)+"\\"":"")+">"+\n' +
    '  "<h4>"+esc(r.n)+(E?"<span class=\\"b\\" style=\\"color:"+E[1]+";border-color:"+E[1]+"55\\">"+E[0]+"</span>":"")+"</h4>"+\n' +
    '  "<p class=\\"m\\">"+esc([r.c,r.g,r.ci].filter(Boolean).join(" \\u00b7 "))+"</p>"+\n' +
    '  "<p class=\\"d\\">"+esc([(r.p||[]).map(tel).join("  |  "),(r.e||[]).join("  |  ")].filter(Boolean).join("  |  ")||"sin telefono ni correo")+"</p>"+\n' +
    '  (r.t?"<p class=\\"nt\\">"+esc(r.t)+"</p>":"")+\n' +
    '  "<p class=\\"a\\">"+(t0?"<a class=\\"k\\" href=\\"tel:+1"+t0+"\\">Llamar</a>":"")+\n' +
    '   (t0?"<a href=\\"zoomphonecall://+1"+t0+"\\">Zoom</a>":"")+\n' +
    '   (t0?"<a href=\\"https://wa.me/1"+t0+"\\" target=\\"_blank\\" rel=\\"noopener\\">WhatsApp</a>":"")+\n' +
    '   (t0?"<a href=\\"sms:+1"+t0+"\\">SMS</a>":"")+\n' +
    '   (m0?"<a href=\\"mailto:"+esc(m0)+"\\">Correo</a>":"")+\n' +
    '   (f.r?"<a href=\\""+esc(f.r)+"\\" target=\\"_blank\\" rel=\\"noopener\\">RSVP</a>":"")+"</p></article>"}\n' +
    'function render(){var out="",tot=0,vis=0;\n' +
    ' var sts=[];D.g.forEach(function(f){if(sts.indexOf(f.st)<0)sts.push(f.st)});sts.sort();\n' +
    ' sts.forEach(function(st){ if(fEst&&fEst!==st)return;\n' +
    '  var fns=D.g.filter(function(f){return f.st===st});\n' +
    '  var body="",n=0;\n' +
    '  fns.forEach(function(f){var rs=(f.rows||[]).filter(ok);n+=rs.length;\n' +
    '   body+="<div class=\\"fn\\"><h3>"+esc(f.ci)+"</h3><p>"+esc([f.d,f.t,f.v,f.a].filter(Boolean).join(" \\u00b7 "))+"</p>"+\n' +
    '    (f.r?"<a href=\\""+esc(f.r)+"\\" target=\\"_blank\\" rel=\\"noopener\\">Formulario RSVP</a>":"")+\n' +
    '    (f.sh?"<a href=\\""+esc(f.sh)+"\\" target=\\"_blank\\" rel=\\"noopener\\">Sheet de registro</a>":"")+"</div>"+\n' +
    '    "<p class=\\"cnt\\">"+rs.length+" de "+(f.rows||[]).length+" contactos</p>"+\n' +
    '    (rs.length?rs.map(function(r){return card(r,f)}).join(""):"<p class=\\"none\\">Nadie con ese filtro en esta funcion.</p>")});\n' +
    '  fns.forEach(function(f){tot+=(f.rows||[]).length});vis+=n;\n' +
    '  out+="<section class=\\"sec\\"><h2>"+esc(st)+" \\u00b7 "+fns.length+" funcion"+(fns.length>1?"es":"")+" \\u00b7 "+n+" contactos</h2>"+body+"</section>"});\n' +
    ' document.getElementById("list").innerHTML=out||"<p class=\\"none\\">Nada que mostrar.</p>";\n' +
    ' document.getElementById("tot").textContent=vis}\n' +
    'document.getElementById("q").addEventListener("input",function(e){q=e.target.value.trim().toLowerCase();render()});\n' +
    'document.querySelectorAll("[data-est]").forEach(function(b){b.addEventListener("click",function(){\n' +
    ' fEst=b.dataset.est;document.querySelectorAll("[data-est]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});render()})});\n' +
    'document.querySelectorAll("[data-llam]").forEach(function(b){b.addEventListener("click",function(){\n' +
    ' fLlam=b.dataset.llam;document.querySelectorAll("[data-llam]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false")});render()})});\n' +
    'render();';

  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
  const estados = [];
  groups.forEach(g => { const st = stateOfCity(g.sc.city); if (estados.indexOf(st) < 0) estados.push(st); });
  estados.sort();
  const total = groups.reduce((a, g) => a + (g.rows || []).length, 0);
  const chipsEstado = '<button data-est="" aria-pressed="true">Todos los estados</button>' +
    estados.map(st => '<button data-est="' + esc(st) + '" aria-pressed="false">' + esc(st) + '</button>').join("");
  const chipsLlam = '<button data-llam="" aria-pressed="true">Todos</button>' +
    '<button data-llam="pend" aria-pressed="false">Faltan por llamar</button>' +
    '<button data-llam="si" aria-pressed="false">Si va</button>' +
    '<button data-llam="llamado" aria-pressed="false">Llamado</button>' +
    '<button data-llam="nocontesto" aria-pressed="false">No contesto</button>' +
    '<button data-llam="nova" aria-pressed="false">No va</button>';

  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex,nofollow">' +
    '<title>' + esc(pr.name) + '</title><style>' + css + '</style></head><body>' +
    '<header><h1>' + esc(pr.name) + '</h1><p>' + groups.length + ' funciones \u00b7 ' + estados.length +
    ' estado' + (estados.length > 1 ? "s" : "") + ' \u00b7 ' + total + ' contactos \u00b7 generado el ' +
    esc(new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })) + '</p></header>' +
    '<div class="w"><div class="bar">' +
    '<input id="q" type="search" placeholder="Buscar nombre, iglesia, telefono, correo..." aria-label="Buscar en toda la lista">' +
    '<div class="chips" role="group" aria-label="Filtrar por estado">' + chipsEstado + '</div>' +
    '<div class="chips" role="group" aria-label="Filtrar por como quedo la llamada">' + chipsLlam + '</div>' +
    '<p class="cnt" role="status" aria-live="polite"><b id="tot">' + total + '</b> contactos a la vista</p>' +
    '</div><div id="list"></div></div><script>' + js + "<" + "/script></body></html>";
};

// ─── Vista POR CONTACTAR ───
const CallListView = ({ pr, data, lang, onUpdateProject }) => {
  const screenings = pr.screenings || [];
  const [selId, setSelId] = React.useState(screenings[0]?.id || "");
  const [editing, setEditing] = React.useState(null);   // id de la función que se edita
  const [adding, setAdding] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [stFilter, setStFilter] = React.useState("all");
  const [shown, setShown] = React.useState(100);
  const [calls, setCalls] = React.useState(null);        // null = cargando
  const [notes, setNotes] = React.useState({});          // notas en edición
  const timer = React.useRef(null);
  const stateKey = "calls_" + pr.id;

  const sel = screenings.find(s => s.id === selId) || screenings[0] || null;

  React.useEffect(() => {
    if (!screenings.length) { setCalls({}); return; }
    let alive = true;
    const AT = window.AIRTABLE;
    if (!AT || !AT.loadAppState) { setCalls({}); return; }
    AT.loadAppState(stateKey)
      .then(d => { if (alive) setCalls(d && typeof d === "object" ? d : {}); })
      .catch(() => { if (alive) setCalls({}); });
    return () => { alive = false; };
  }, [pr.id]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => { setShown(100); }, [selId, search, stFilter]);

  // Guarda fusionando con lo que haya en la nube, para no pisar lo que marcó otra persona.
  const persist = (next) => {
    setCalls(next);
    const AT = window.AIRTABLE;
    if (!AT || !AT.saveAppState) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const remote = (await AT.loadAppState(stateKey)) || {};
        const merged = Object.assign({}, remote);
        Object.keys(next).forEach(k => {
          const mine = next[k], theirs = merged[k];
          if (!theirs || !theirs.t || String(mine.t || "") >= String(theirs.t)) merged[k] = mine;
        });
        Object.keys(merged).forEach(k => { if (!merged[k] || (!merged[k].s && !merged[k].n)) delete merged[k]; });
        await AT.saveAppState(stateKey, merged);
        setCalls(merged);
      } catch (e) { /* queda guardado en pantalla; se reintenta al próximo cambio */ }
    }, 1400);
  };

  const ck = (pid) => (sel ? sel.id : "") + "|" + pid;
  const mark = (pid, st) => {
    const k = ck(pid), cur = (calls || {})[k] || {};
    const next = Object.assign({}, calls);
    next[k] = Object.assign({}, cur, { s: cur.s === st ? "" : st, t: new Date().toISOString() });
    persist(next);
  };
  const setNote = (pid, txt) => {
    const k = ck(pid), cur = (calls || {})[k] || {};
    const next = Object.assign({}, calls);
    next[k] = Object.assign({}, cur, { n: String(txt || "").slice(0, 200), t: new Date().toISOString() });
    persist(next);
  };

  const saveScreening = (f, id) => {
    const list = (pr.screenings || []).slice();
    if (id) {
      const i = list.findIndex(s => s.id === id);
      if (i >= 0) list[i] = Object.assign({}, list[i], f);
    } else {
      const nid = "sc" + Date.now();
      list.push(Object.assign({ id: nid }, f));
      setSelId(nid);
    }
    onUpdateProject(pr.id, { screenings: list });
    setAdding(false); setEditing(null);
  };
  const delScreening = (id) => {
    if (!confirm("¿Quitar esta función del proyecto? Las personas del CRM no se borran.")) return;
    const list = (pr.screenings || []).filter(s => s.id !== id);
    onUpdateProject(pr.id, { screenings: list });
    if (selId === id) setSelId(list[0]?.id || "");
  };

  // ── sin funciones todavía ──
  if (!screenings.length) {
    return (
      <div className="section" style={{ padding: 0 }}>
        {adding ? <div style={{ padding: 16 }}><ScreeningEditor onSave={f => saveScreening(f)} onCancel={() => setAdding(false)} /></div> : (
          <div className="empty" style={{ padding: "40px 20px" }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Todavía no hay funciones</div>
            <div style={{ fontSize: 13, color: "var(--ink-3)", maxWidth: 440, margin: "0 auto 16px" }}>
              Agrega una función (ciudad, fecha, cine) y di a quién hay que llamar: una etiqueta del CRM, unas ciudades o unos ZIP.
              La lista se arma sola con los contactos que ya tienes.
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Icon name="plus" size={13} /> Agregar función</button>
          </div>
        )}
      </div>
    );
  }

  const C = calls || {};
  const all = sel ? peopleForScreening(data.personas || [], sel) : [];
  const counts = { total: all.length, marcados: 0, si: 0, tel: 0 };
  all.forEach(p => {
    const e = C[(sel ? sel.id : "") + "|" + p.id];
    if (e && e.s) { counts.marcados++; if (e.s === "si") counts.si++; }
    if (phonesOf(p).length) counts.tel++;
  });

  const q = search.trim().toLowerCase();
  const list = all.filter(p => {
    if (q) {
      const hay = (fullName(p) + " " + (p.church || "") + " " + (p.role || "") + " " + (p.city || "") + " " +
        phonesOf(p).join(" ") + " " + mailsOf(p).join(" ")).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    const e = C[(sel ? sel.id : "") + "|" + p.id] || {};
    if (stFilter === "pend") return !e.s;
    if (stFilter !== "all") return e.s === stFilter;
    return true;
  }).sort((a, b) => nameCmp(fullName(a), fullName(b)));

  return (
    <div className="section calls-section" style={{ padding: 16 }}>
      {/* Funciones */}
      <div className="sede-row" role="tablist" aria-label="Funciones del proyecto" style={{ alignItems: "center", marginBottom: 14 }}>
        {screenings.map(s => {
          const n = peopleForScreening(data.personas || [], s).length;
          const on = sel && s.id === sel.id;
          return (
            <button key={s.id} onClick={() => setSelId(s.id)} className="btn btn-sm"
              role="tab" aria-selected={on ? "true" : "false"}
              aria-label={(s.city || "Función") + (s.date ? ", " + fmtDate(s.date, lang) : "") + ", " + n + " contactos"}
              style={{ borderColor: "var(--accent)", background: on ? "var(--accent)" : "var(--bg)", color: on ? "#fff" : "var(--accent)", fontWeight: 600, height: "auto", padding: "7px 13px", textAlign: "left", lineHeight: 1.3 }}>
              <span style={{ display: "block" }}>{s.city || "Función"}</span>
              <span style={{ display: "block", fontSize: 10.5, fontWeight: 400, opacity: .85 }}>
                {s.date ? fmtDate(s.date, lang) : "sin fecha"} · {n}
              </span>
            </button>
          );
        })}
        {!adding && !editing && (
          <button className="btn btn-sm" onClick={() => setAdding(true)}><Icon name="plus" size={13} /> Función</button>
        )}
      </div>

      {adding && <ScreeningEditor onSave={f => saveScreening(f)} onCancel={() => setAdding(false)} />}
      {editing && sel && <ScreeningEditor initial={sel} onSave={f => saveScreening(f, sel.id)} onCancel={() => setEditing(null)} />}

      {/* Datos de la función elegida */}
      {sel && !editing && (
        <div style={{ background: "var(--accent)", color: "#fff", borderRadius: 12, padding: "13px 16px", marginBottom: 14, display: "flex", flexWrap: "wrap", gap: "6px 20px", alignItems: "center" }}>
          <div style={{ fontWeight: 800, fontSize: 15, textTransform: "uppercase", letterSpacing: ".02em" }}>{sel.city}</div>
          {(sel.date || sel.time) && <div style={{ fontSize: 12.5, opacity: .92 }}>{sel.date ? fmtDate(sel.date, lang) : ""}{sel.time ? " · " + sel.time : ""}</div>}
          {(sel.venue || sel.address) && <div style={{ fontSize: 12.5, opacity: .92 }}>{[sel.venue, sel.address].filter(Boolean).join(" · ")}</div>}
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>
            {sel.rsvpUrl && (
              <a className="btn btn-sm" href={sel.rsvpUrl} target="_blank" rel="noopener noreferrer"
                style={{ background: "#fff", color: "var(--accent)", borderColor: "#fff", fontWeight: 700, textDecoration: "none" }}>
                <Icon name="link" size={13} /> Formulario
              </a>
            )}
            {sel.sheetUrl && (
              <a className="btn btn-sm" href={sel.sheetUrl} target="_blank" rel="noopener noreferrer"
                aria-label={"Abrir el sheet de registro de " + (sel.city || "")}
                style={{ background: "#fff", color: "#0f7b40", borderColor: "#fff", fontWeight: 700, textDecoration: "none" }}>
                <Icon name="chart" size={13} /> Sheet de registro
              </a>
            )}
            <button className="btn btn-sm" onClick={() => setEditing(sel.id)} style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.55)" }}><Icon name="edit" size={13} /> Editar</button>
            <button className="btn btn-sm" onClick={() => delScreening(sel.id)} aria-label={"Quitar la función de " + (sel.city || "")} title="Quitar esta función"
              style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.55)" }}><Icon name="trash" size={13} /></button>
          </div>
        </div>
      )}

      {/* Herramientas */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar nombre, iglesia, teléfono…"
          type="search" aria-label="Buscar dentro de esta función" style={{ flex: "1 1 200px", minWidth: 180 }} />
        <select value={stFilter} onChange={e => setStFilter(e.target.value)} aria-label="Filtrar por cómo quedó la llamada" style={{ minHeight: 34, padding: "0 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", fontFamily: "inherit", fontSize: 12.5 }}>
          <option value="all">Todos</option>
          <option value="pend">Faltan por llamar</option>
          {(window.CALL_STATES || []).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <button className="btn btn-sm" title="Exportar esta lista a CSV" onClick={() => {
          const rows = list.map(p => {
            const e = C[(sel ? sel.id : "") + "|" + p.id] || {};
            const st = getCallState(e.s);
            return { nombre: fullName(p), cargo: p.role || "", iglesia: p.church || "", tel: phonesOf(p).map(fmtTel).join(" / "),
                     correo: mailsOf(p).join(" / "), ciudad: p.city || "", estado: st ? st.label : "", nota: e.n || "" };
          });
          exportCSV((pr.name + "_" + (sel ? sel.city : "") + "_por_contactar.csv").replace(/[^a-z0-9._-]/gi, "_"), [
            { key: "nombre", label: "Nombre" }, { key: "cargo", label: "Cargo" }, { key: "iglesia", label: "Iglesia" },
            { key: "tel", label: "Teléfono" }, { key: "correo", label: "Correo" }, { key: "ciudad", label: "Ciudad" },
            { key: "estado", label: "Estado" }, { key: "nota", label: "Nota" },
          ], rows);
        }}><Icon name="download" size={13} /> CSV</button>
        <button className="btn btn-sm" title="Genera una página web con TODAS las funciones, agrupadas por estado: para abrirla en el teléfono o subirla a Netlify"
          onClick={() => {
            const groups = (pr.screenings || []).map(s2 => ({
              sc: s2,
              rows: peopleForScreening(data.personas || [], s2).map(p => {
                const e = C[s2.id + "|" + p.id] || {};
                return { n: fullName(p), c: p.titulo || p.role || "", g: p.church || "", ci: p.city || "",
                         p: phonesOf(p), e: mailsOf(p), s: e.s || "", t: e.n || "" };
              }),
            }));
            const html = buildStandalonePage(pr, groups);
            const nombre = (pr.name || "lista").replace(/[^a-z0-9]+/gi, "-").toLowerCase() + "-por-estado.html";
            try {
              const blob = new Blob([html], { type: "text/html;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url; a.download = nombre; a.rel = "noopener";
              document.body.appendChild(a); a.click();
              setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
            } catch (err) {
              // Si el navegador no deja descargar (algunos en el teléfono), se abre en una pestaña.
              const w = window.open("", "_blank");
              if (w) { w.document.write(html); w.document.close(); }
              else alert("El navegador bloqueó la descarga. Permite las ventanas emergentes e inténtalo otra vez.");
            }
          }}><Icon name="globe" size={13} /> Página web</button>
      </div>

      <div role="status" aria-live="polite" style={{ fontSize: 12.5, color: "var(--ink-3)", marginBottom: 12 }}>
        {list.length} de {counts.total} contactos · <b style={{ color: "var(--ink-2)" }}>{counts.marcados}</b> llamados ·{" "}
        <b style={{ color: "var(--good)" }}>{counts.si}</b> dijeron que sí · {counts.tel} con teléfono
        {calls === null && <span> · cargando lo marcado…</span>}
      </div>

      {counts.total === 0 && (
        <div className="empty" style={{ padding: "30px 20px" }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Esta función no tiene a nadie todavía</div>
          <div style={{ fontSize: 13, color: "var(--ink-3)" }}>
            Abre <b>Editar</b> y pon una etiqueta del CRM, unas ciudades o unos ZIP para que se arme la lista.
          </div>
        </div>
      )}

      {/* Lista */}
      {list.slice(0, shown).map(p => {
        const e = C[(sel ? sel.id : "") + "|" + p.id] || {};
        const st = getCallState(e.s);
        const tels = phonesOf(p), mails = mailsOf(p);
        const t0 = tels[0] || "", m0 = mails[0] || "";
        return (
          <div key={p.id} className="call-card" style={{ borderLeftColor: st ? st.color : "var(--accent)",
            background: st ? st.bg : "" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div className="av-circle" style={{ background: p.color, width: 32, height: 32, fontSize: 11.5, flexShrink: 0 }}>{initials(fullName(p))}</div>
              <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                <GoLink route={{ name: "person", id: p.id }} style={{ fontWeight: 700, fontSize: 14 }}>{fullName(p)}</GoLink>
                <div style={{ fontSize: 12, color: "var(--ink-3)" }}>
                  {[p.titulo || p.role, p.church, p.city].filter(Boolean).join(" · ") || "—"}
                </div>
                <div style={{ fontSize: 12, color: "var(--ink-3)", wordBreak: "break-word" }}>
                  {[tels.map(fmtTel).join("  |  "), mails.join("  |  ")].filter(Boolean).join("  |  ") || "sin teléfono ni correo"}
                </div>
              </div>
              {st && <span style={{ padding: "3px 10px", borderRadius: 8, fontSize: 11.5, fontWeight: 700, background: "#fff", color: st.color, border: "1px solid " + st.color + "55" }}>{st.label}</span>}
            </div>

            <div className="call-row" style={{ marginTop: 9 }}>
              {t0 ? <a className="btn btn-sm btn-primary" href={"tel:+1" + t0} aria-label={"Llamar a " + fullName(p)} style={{ textDecoration: "none" }}><Icon name="phone" size={13} /> Llamar</a>
                  : <button className="btn btn-sm" disabled aria-label={fullName(p) + " no tiene teléfono"} style={{ opacity: .4 }}><Icon name="phone" size={13} /> Llamar</button>}
              {t0 && <a className="btn btn-sm" href={"zoomphonecall://+1" + t0} title="Marcar este número desde Zoom (requiere Zoom Phone)"
                aria-label={"Llamar a " + fullName(p) + " desde Zoom"}
                style={{ textDecoration: "none", background: "#0B5CFF", color: "#fff", borderColor: "#0B5CFF" }}>Llamar por Zoom</a>}
              {t0 && <a className="btn btn-sm" href={"https://wa.me/1" + t0} target="_blank" rel="noopener noreferrer" aria-label={"WhatsApp a " + fullName(p)} style={{ textDecoration: "none" }}>WhatsApp</a>}
              {t0 && <a className="btn btn-sm" href={"sms:+1" + t0} aria-label={"Mensaje de texto a " + fullName(p)} style={{ textDecoration: "none" }}>SMS</a>}
              {m0 && <a className="btn btn-sm" href={"mailto:" + m0} aria-label={"Correo a " + fullName(p)} style={{ textDecoration: "none" }}><Icon name="mail" size={13} /> Correo</a>}
              {sel && sel.rsvpUrl && <a className="btn btn-sm" href={sel.rsvpUrl} target="_blank" rel="noopener noreferrer" aria-label={"Registrar a " + fullName(p) + " en el RSVP"} style={{ textDecoration: "none" }}>Registrar RSVP</a>}
              <button className="btn btn-sm" aria-label={"Copiar los datos de " + fullName(p) + " para pegarlos en el formulario"}
                title="Copia nombre, iglesia, cargo, correo, teléfono y ZIP para pegarlos en el formulario"
                onClick={ev => {
                  const txt = [p.first || "", p.last || "", p.church || "", p.titulo || p.role || "", m0, t0 ? fmtTel(t0) : "", p.zip || ""].join("\n");
                  try { navigator.clipboard.writeText(txt); } catch (e) {}
                  const b = ev.currentTarget; const old = b.textContent;
                  b.textContent = "Copiado"; setTimeout(() => { b.textContent = old; }, 1400);
                }}><Icon name="copy" size={13} /> Copiar datos</button>
            </div>

            <div role="group" aria-label={"Cómo quedó la llamada con " + fullName(p)} style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, alignItems: "center" }}>
              {(window.CALL_STATES || []).map(s => {
                const on = e.s === s.id;
                return (
                  <button key={s.id} onClick={() => mark(p.id, s.id)} className="btn btn-sm"
                    aria-pressed={on ? "true" : "false"}
                    style={{ borderRadius: 999, fontSize: 11.5, padding: "4px 11px",
                      background: on ? s.color : "var(--bg)", color: on ? "#fff" : "var(--ink-2)", borderColor: on ? s.color : "var(--line)" }}>
                    {s.label}
                  </button>
                );
              })}
              <input
                value={notes[p.id] !== undefined ? notes[p.id] : (e.n || "")}
                onChange={ev => setNotes(n => Object.assign({}, n, { [p.id]: ev.target.value }))}
                onBlur={ev => { if (ev.target.value !== (e.n || "")) setNote(p.id, ev.target.value); }}
                placeholder="Nota de la llamada…"
                aria-label={"Nota de la llamada con " + fullName(p)}
                style={{ flex: "1 1 160px", minWidth: 140, fontSize: 12 }} />
            </div>
          </div>
        );
      })}

      {list.length > shown && (
        <button className="btn" style={{ width: "100%", marginTop: 6 }} onClick={() => setShown(s => s + 200)}>
          Mostrar más ({list.length - shown} restantes)
        </button>
      )}
    </div>
  );
};
window.CallListView = CallListView;

// ─── Project Detail ───
// ─── Enlaces del proyecto ───────────────────────────────────────────────
// Cada proyecto guarda `links: [{id, label, url, imp, note}]`. Los marcados
// como importantes (imp) se fijan arriba, en la cabecera del proyecto.
const LINK_KINDS = [
  { id: "sheet",  label: "Hoja de cálculo", emoji: "📊", match: /docs\.google\.com\/spreadsheets/i },
  { id: "doc",    label: "Documento",       emoji: "📄", match: /docs\.google\.com\/document/i },
  { id: "slides", label: "Presentación",    emoji: "🖼️", match: /docs\.google\.com\/presentation/i },
  { id: "form",   label: "Formulario",      emoji: "📝", match: /aidaform|forms\.gle|docs\.google\.com\/forms/i },
  { id: "drive",  label: "Drive",           emoji: "📁", match: /drive\.google\.com/i },
  { id: "rsvp",   label: "RSVP",            emoji: "🎟️", match: /themoviescreener|leapevents|toneden|fanlink/i },
  { id: "video",  label: "Video",           emoji: "▶️", match: /youtu\.be|youtube\.com|vimeo\.com/i },
  { id: "guide",  label: "Guía",            emoji: "📘", match: /notion\.(site|so)/i },
  { id: "mail",   label: "Correo",          emoji: "✉️", match: /outlook\.|mail\.google\.com|superhuman/i },
  { id: "slack",  label: "Slack",           emoji: "💬", match: /slack\.com/i },
  { id: "assets", label: "Materiales",      emoji: "🎨", match: /assetshare\.|netflixstudios\.com|media\.netflix\.com/i },
];
const linkKind = (url) => LINK_KINDS.find(k => k.match.test(url || "")) || { id: "web", label: "Enlace", emoji: "🔗" };
const linkHost = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url || ""; } };
const normalizeUrl = (u) => {
  const s = (u || "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : "https://" + s.replace(/^\/+/, "");
};

// Chip de enlace: toca y abre. Alto de 36px para que se pueda tocar en el teléfono.
const LinkChip = ({ lk, strong }) => {
  const k = linkKind(lk.url);
  return (
    <a href={lk.url} target="_blank" rel="noopener noreferrer"
      className={"btn btn-sm" + (strong ? " btn-primary" : "")}
      title={(lk.note ? lk.note + " · " : "") + lk.url}
      style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6, minHeight: 34, maxWidth: "100%" }}>
      <span style={{ fontSize: 13, lineHeight: 1 }}>{k.emoji}</span>
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lk.label || linkHost(lk.url)}</span>
    </a>
  );
};

const LinksTab = ({ pr, lang, onUpdateProject }) => {
  const links = pr.links || [];
  const [adding, setAdding] = React.useState(false);
  const [editId, setEditId] = React.useState(null);
  const [f, setF] = React.useState({ label: "", url: "", imp: false, note: "" });

  const reset = () => { setF({ label: "", url: "", imp: false, note: "" }); setAdding(false); setEditId(null); };
  const save = () => {
    const url = normalizeUrl(f.url);
    if (!url) return;
    const label = f.label.trim() || linkHost(url);
    let next;
    if (editId) next = links.map(l => l.id === editId ? { ...l, label, url, imp: !!f.imp, note: f.note.trim() } : l);
    else next = [...links, { id: "lk" + Date.now().toString(36), label, url, imp: !!f.imp, note: f.note.trim() }];
    onUpdateProject(pr.id, { links: next });
    reset();
  };
  const del = (id) => { if (confirm("¿Quitar este enlace?")) onUpdateProject(pr.id, { links: links.filter(l => l.id !== id) }); };
  const toggleImp = (id) => onUpdateProject(pr.id, { links: links.map(l => l.id === id ? { ...l, imp: !l.imp } : l) });
  const startEdit = (l) => { setF({ label: l.label || "", url: l.url || "", imp: !!l.imp, note: l.note || "" }); setEditId(l.id); setAdding(true); };

  // Enlaces que ya viven en las funciones del proyecto: se muestran solos, no hay que copiarlos.
  const fromScreenings = [];
  (pr.screenings || []).forEach(s => {
    const donde = s.city || s.venue || "";
    if (s.rsvpUrl) fromScreenings.push({ id: s.id + "-rsvp", label: "RSVP · " + donde, url: s.rsvpUrl, note: s.venue || "" });
    // El panel de asientos de AFFIRM sale del mismo id que el RSVP.
    const aff = (s.rsvpUrl || "").match(/themoviescreener\.com\/livelikethat\/rsvp\/(\d+)-/i);
    if (aff) fromScreenings.push({ id: s.id + "-panel", label: "Panel AFFIRM · " + donde, url: "https://themoviescreener.com/livelikethat/_admin/team-rsvps?id=" + aff[1], note: "Lista oficial de asientos" });
    if (s.sheetUrl) fromScreenings.push({ id: s.id + "-sheet", label: "Registros · " + donde, url: s.sheetUrl, note: "Pestaña del sheet unificado" });
  });

  const ordered = [...links].sort((a, b) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0));

  return (
    <div className="section">
      <h3 style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span>Enlaces</span>
        {!adding && <button className="btn btn-sm" onClick={() => setAdding(true)}><Icon name="plus" /> Agregar enlace</button>}
      </h3>

      {adding && (
        <div style={{ padding: "14px 16px", background: "var(--bg-soft)", borderBottom: "1px solid var(--line)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="field" style={{ margin: 0, flex: "1 1 180px" }}>
            <label style={{ fontSize: 11 }}>Nombre</label>
            <input value={f.label} onChange={e => setF({ ...f, label: e.target.value })} placeholder="Ej. Guía de campaña" style={{ width: "100%" }} />
          </div>
          <div className="field" style={{ margin: 0, flex: "2 1 260px" }}>
            <label style={{ fontSize: 11 }}>Enlace</label>
            <input value={f.url} onChange={e => setF({ ...f, url: e.target.value })} placeholder="https://…" style={{ width: "100%" }} />
          </div>
          <div className="field" style={{ margin: 0, flex: "1 1 180px" }}>
            <label style={{ fontSize: 11 }}>Nota (opcional)</label>
            <input value={f.note} onChange={e => setF({ ...f, note: e.target.value })} placeholder="Para qué sirve" style={{ width: "100%" }} />
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, paddingBottom: 8, cursor: "pointer", whiteSpace: "nowrap" }}>
            <input type="checkbox" checked={f.imp} onChange={e => setF({ ...f, imp: e.target.checked })} />
            ⭐ Importante (fijar arriba)
          </label>
          <div style={{ display: "flex", gap: 6, paddingBottom: 1 }}>
            <button className="btn btn-sm btn-primary" disabled={!f.url.trim()} onClick={save}><Icon name="check" /> {editId ? "Guardar" : "Agregar"}</button>
            <button className="btn btn-sm" onClick={reset}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="section-body">
        {ordered.length === 0 && !adding ? (
          <div className="empty" style={{ padding: "30px 0" }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>🔗</div>
            <div style={{ fontSize: 13, color: "var(--ink-3)" }}>Todavía no hay enlaces en este proyecto.</div>
          </div>
        ) : ordered.map(l => {
          const k = linkKind(l.url);
          return (
            <div key={l.id} className="link-row enlace-row" style={{ alignItems: "center" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--bg-soft)", display: "grid", placeItems: "center", fontSize: 17, flexShrink: 0 }}>{k.emoji}</div>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="grow" style={{ textDecoration: "none", color: "inherit", minWidth: 0 }} title={l.url}>
                <div className="title" style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                  {l.imp && <span title="Importante">⭐</span>}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.label}</span>
                </div>
                <div className="row-sub" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {k.label} · {linkHost(l.url)}{l.note ? " · " + l.note : ""}
                </div>
              </a>
              <div className="enlace-acts" style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                <button className="btn btn-sm btn-ghost" title={l.imp ? "Quitar de los fijados" : "Fijar arriba"} onClick={() => toggleImp(l.id)}>{l.imp ? "★" : "☆"}</button>
                <button className="btn btn-sm btn-ghost" title="Copiar enlace" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(l.url); }}><Icon name="copy" /></button>
                <button className="btn btn-sm btn-ghost" title="Editar" onClick={() => startEdit(l)}><Icon name="edit" /></button>
                <button className="btn btn-sm btn-ghost" style={{ color: "var(--bad)" }} title="Quitar" onClick={() => del(l.id)}><Icon name="trash" /></button>
              </div>
            </div>
          );
        })}
      </div>

      {fromScreenings.length > 0 && (
        <>
          <h3 style={{ borderTop: "1px solid var(--line)" }}>Enlaces de las funciones</h3>
          <div className="section-body">
            <div style={{ fontSize: 12, color: "var(--ink-3)", padding: "2px 0 10px" }}>
              Salen solos de las funciones del proyecto. Se cambian en «Por contactar», al editar cada función.
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              {fromScreenings.map(l => <LinkChip key={l.id} lk={l} />)}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const ProjectDetailView = ({ id, lang, data, go, onUpdateProject, onDeleteProject, onAddMember, onRemoveMember, comments, onAddComment, attachments, onAddAttachment, onDeleteAttachment }) => {
  const pr = (data.projects || []).find(p => p.id === id);
  const [tab, setTab] = React.useState("contactar");
  const [showEdit, setShowEdit] = React.useState(false);
  const [addingMember, setAddingMember] = React.useState(false);
  const [memberSearch, setMemberSearch] = React.useState("");
  const [memberPersonaId, setMemberPersonaId] = React.useState("");
  const [memberRole, setMemberRole] = React.useState(PROJECT_ROLES[0]);
  const [showMemberDrop, setShowMemberDrop] = React.useState(false);
  const [commentText, setCommentText] = React.useState("");
  const today = new Date().toISOString().slice(0, 10);

  if (!pr) return (
    <div className="empty">
      <div>Proyecto no encontrado</div>
      <GoLink route={{ name: "projects" }} className="btn btn-sm" style={{ marginTop: 10 }}>← Volver</GoLink>
    </div>
  );

  const pt = getProjType(pr.type);
  const ps = getProjStatus(pr.status);
  const members = (pr.members || []).map(m => ({ ...m, person: data.personas.find(p => p.id === m.personaId) })).filter(m => m.person);
  const availablePersonas = data.personas.filter(p => !(pr.members || []).some(m => m.personaId === p.id));
  const projectComments = comments || [];
  const projectAttachments = attachments || [];

  const filteredAvail = availablePersonas.filter(p =>
    !memberSearch.trim() ||
    (p.first + " " + p.last).toLowerCase().includes(memberSearch.toLowerCase()) ||
    (p.city || "").toLowerCase().includes(memberSearch.toLowerCase()) ||
    (p.role || "").toLowerCase().includes(memberSearch.toLowerCase())
  );

  const doAddMember = () => {
    if (!memberPersonaId) return;
    onAddMember(pr.id, { personaId: memberPersonaId, role: memberRole, addedAt: today });
    setAddingMember(false); setMemberSearch(""); setMemberPersonaId(""); setMemberRole(PROJECT_ROLES[0]);
  };

  const doPostComment = () => {
    if (!commentText.trim()) return;
    onAddComment && onAddComment(pr.id, commentText.trim());
    setCommentText("");
  };

  const tabs = [
    { id: "contactar", label: "Por contactar" + ((pr.screenings || []).length ? " (" + (pr.screenings || []).length + ")" : "") },
    { id: "enlaces", label: "Enlaces" + ((pr.links || []).length ? " (" + (pr.links || []).length + ")" : "") },
    { id: "archivos", label: "Archivos" + (projectAttachments.length > 0 ? " (" + projectAttachments.length + ")" : "") },
    { id: "comentarios", label: "Comentarios" + (projectComments.length > 0 ? " (" + projectComments.length + ")" : "") },
  ];

  return (
    <div style={{ animation: "fadeIn .2s ease-out" }}>
      <div style={{ marginBottom: 10 }}>
        <GoLink route={{ name: "projects" }} className="btn btn-ghost btn-sm">← Proyectos</GoLink>
      </div>

      {/* Project header */}
      <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 14, borderLeft: "5px solid " + pt.color, padding: "20px 22px", marginBottom: 18, boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: pt.color + "18", display: "grid", placeItems: "center", fontSize: 28, flexShrink: 0 }}>{pt.emoji}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: pt.color }}>{pt.label}</span>
              <span style={{ padding: "2px 10px", borderRadius: 8, fontSize: 12, fontWeight: 700, background: ps.bg, color: ps.color }}>{ps.label}</span>
            </div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-.02em", lineHeight: 1.2 }}>{pr.name}</h1>
            {/* KPIs */}
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap", marginTop: 10, fontSize: 12.5 }}>
              {(pr.dateStart || pr.dateEnd) && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--ink-3)" }}>
                  <Icon name="calendar" size={13} />
                  <span>{pr.dateStart ? fmtDate(pr.dateStart, lang) : ""}{pr.dateStart && pr.dateEnd && pr.dateStart !== pr.dateEnd ? " — " + fmtDate(pr.dateEnd, lang) : ""}</span>
                </div>
              )}
              {pr.location && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--ink-3)" }}>
                  <Icon name="pin" size={13} /> <span>{pr.location}</span>
                </div>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--accent)", fontWeight: 700 }}>
                <Icon name="users" size={13} /> <span>{members.length} registrados</span>
              </div>
              {pr.attendanceCount != null && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--good)", fontWeight: 700 }}>
                  <Icon name="users" size={13} /> <span>{pr.attendanceCount} asistentes totales</span>
                </div>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flexShrink: 0 }}>
            {pr.driveUrl && (
              <a className="btn btn-sm btn-primary" href={pr.driveUrl} target="_blank" rel="noopener noreferrer"
                title={lang === "es" ? "Abrir carpeta / Drive" : "Open folder / Drive"}
                style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Icon name="folder" size={13} /> {lang === "es" ? "Abrir Drive" : "Open Drive"}
              </a>
            )}
            <button className="btn btn-sm" title="Exportar participantes a CSV"
              onClick={() => {
                const rows = (pr.members || []).map(m => {
                  const p = data.personas.find(x => x.id === m.personaId);
                  if (!p) return null;
                  return { nombre: p.first, apellido: p.last, rol: m.role, email: p.email || "", telefono: p.phone || "", ciudad: p.city || "", pais: p.country || "", addedAt: m.addedAt || "" };
                }).filter(Boolean);
                exportCSV(pr.name.replace(/[^a-z0-9]/gi, "_") + "_participantes.csv", [
                  { key: "nombre", label: "Nombre" }, { key: "apellido", label: "Apellido" },
                  { key: "rol", label: "Rol" }, { key: "email", label: "Email" },
                  { key: "telefono", label: "Teléfono" }, { key: "ciudad", label: "Ciudad" },
                  { key: "pais", label: "País" }, { key: "addedAt", label: "Fecha agregado" },
                ], rows);
              }}>
              <Icon name="download" size={13} /> Exportar
            </button>
            <select value={pr.status} onChange={e => onUpdateProject(pr.id, { status: e.target.value })}
              style={{ height: 34, padding: "0 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", fontFamily: "inherit", fontSize: 12.5, color: ps.color, fontWeight: 600, cursor: "pointer" }}>
              {(window.PROJECT_STATUSES || []).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button className="btn btn-sm" onClick={() => setShowEdit(true)}><Icon name="edit" /> Editar</button>
            <button className="btn btn-sm" style={{ color: "var(--bad)", borderColor: "var(--bad)" }}
              onClick={() => { if (confirm("¿Eliminar este proyecto?")) { onDeleteProject(pr.id); go({ name: "projects" }); } }}>
              <Icon name="trash" />
            </button>
          </div>
        </div>
        {(pr.tags || []).length > 0 && (
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 12 }}>
            {pr.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
          </div>
        )}
        {pr.description && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)", fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
            {pr.description}
          </div>
        )}
        {/* Enlaces importantes, fijados arriba */}
        {(pr.links || []).some(l => l.imp) && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--ink-3)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="link" size={12} /> Enlaces importantes
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              {(pr.links || []).filter(l => l.imp).map(l => <LinkChip key={l.id} lk={l} strong />)}
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} active={tab} onChange={setTab} />

      {/* Participantes tab */}
      {tab === "participantes" && (
        <div className="section">
          <h3 style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            Participantes
            {!addingMember && availablePersonas.length > 0 && (
              <button className="btn btn-sm" onClick={() => setAddingMember(true)}><Icon name="plus" /> Agregar persona</button>
            )}
          </h3>
          {addingMember && (
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "14px 16px", background: "var(--bg-soft)", borderBottom: "1px solid var(--line)", flexWrap: "wrap" }}>
              <div className="field" style={{ margin: 0, flex: "2 1 220px", position: "relative" }}>
                <label style={{ fontSize: 11 }}>Buscar persona</label>
                <input value={memberSearch} onChange={e => { setMemberSearch(e.target.value); setShowMemberDrop(true); setMemberPersonaId(""); }} onFocus={() => setShowMemberDrop(true)} placeholder="Nombre, ciudad, cargo…" style={{ width: "100%" }} />
                {showMemberDrop && (
                  <div style={{ position: "absolute", top: "calc(100% + 2px)", left: 0, right: 0, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 8, boxShadow: "0 6px 20px rgba(0,0,0,.12)", zIndex: 200, maxHeight: 240, overflowY: "auto" }}>
                    {filteredAvail.slice(0, 10).map(p => (
                      <div key={p.id} onClick={() => { setMemberPersonaId(p.id); setMemberSearch(fullName(p)); setShowMemberDrop(false); }}
                        style={{ padding: "9px 13px", cursor: "pointer", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10 }}
                        onMouseEnter={ev => ev.currentTarget.style.background = "var(--bg-soft)"}
                        onMouseLeave={ev => ev.currentTarget.style.background = ""}>
                        <div className="av-circle" style={{ background: p.color, width: 30, height: 30, fontSize: 11, flexShrink: 0 }}>{initials(fullName(p))}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{fullName(p)}</div>
                          <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{p.role}{p.city ? " · " + p.city : ""}</div>
                        </div>
                      </div>
                    ))}
                    {filteredAvail.length === 0 && <div style={{ padding: "12px 14px", color: "var(--ink-4)", fontSize: 13 }}>Sin resultados</div>}
                  </div>
                )}
              </div>
              <div className="field" style={{ margin: 0, flex: "1 1 160px" }}>
                <label style={{ fontSize: 11 }}>Rol en el proyecto</label>
                <select value={memberRole} onChange={e => setMemberRole(e.target.value)}>
                  {PROJECT_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 6, paddingBottom: 1 }}>
                <button className="btn btn-sm btn-primary" disabled={!memberPersonaId} onClick={doAddMember}><Icon name="check" /> Agregar</button>
                <button className="btn btn-sm" onClick={() => { setAddingMember(false); setMemberSearch(""); setMemberPersonaId(""); }}>Cancelar</button>
              </div>
            </div>
          )}
          <div className="section-body">
            {members.length === 0 && !addingMember ? (
              <div className="empty" style={{ padding: "32px 0" }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>👥</div>
                <div style={{ fontSize: 13, color: "var(--ink-3)" }}>Aún no hay participantes. ¡Agrega el primero!</div>
              </div>
            ) : (
              members.map(({ person: p, role: mRole, addedAt }) => (
                <div key={p.id} className="link-row">
                  <GoLink route={{ name: "person", id: p.id }} className="av-circle" style={{ background: p.color, width: 38, height: 38, fontSize: 13, flexShrink: 0 }} title="Abrir · clic derecho para nueva pestaña">{initials(fullName(p))}</GoLink>
                  <GoLink route={{ name: "person", id: p.id }} className="grow" title="Abrir · clic derecho para nueva pestaña">
                    <div className="title" style={{ fontWeight: 700 }}>{fullName(p)}</div>
                    <div className="row-sub">{p.role !== "otro" ? p.role : (p.roleOther || "")}{p.city ? " · " + p.city : ""}</div>
                  </GoLink>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                    <span style={{ padding: "2px 9px", borderRadius: 6, background: pt.color + "14", color: pt.color, fontSize: 11.5, fontWeight: 600 }}>{mRole}</span>
                    {addedAt && <span style={{ fontSize: 10.5, color: "var(--ink-4)" }}>{fmtDate(addedAt, lang)}</span>}
                  </div>
                  <button className="btn btn-sm btn-ghost" style={{ color: "var(--bad)" }} onClick={() => onRemoveMember(pr.id, p.id)}><Icon name="x" /></button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Por contactar tab */}
      {tab === "contactar" && <CallListView pr={pr} data={data} lang={lang} onUpdateProject={onUpdateProject} />}

      {/* Enlaces tab */}
      {tab === "enlaces" && <LinksTab pr={pr} lang={lang} onUpdateProject={onUpdateProject} />}

      {/* Archivos tab */}
      {tab === "archivos" && (
        <div className="section">
          <h3>Archivos y fotos</h3>
          <div className="section-body">
            <AttachmentsTab
              attachments={projectAttachments}
              onAdd={onAddAttachment}
              onDelete={onDeleteAttachment}
              lang={lang}
            />
          </div>
        </div>
      )}

      {/* Comentarios tab */}
      {tab === "comentarios" && (
        <div className="section">
          <h3>Comentarios</h3>
          <div className="section-body">
            <div className="comment-form" style={{ marginBottom: 14 }}>
              <textarea
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) doPostComment(); }}
                placeholder="Escribe un comentario… (Ctrl+Enter para publicar)"
              />
              <div className="row">
                <button className="btn btn-sm btn-primary" disabled={!commentText.trim()} onClick={doPostComment}><Icon name="check" /> Publicar</button>
              </div>
            </div>
            {projectComments.length === 0 ? (
              <div className="empty" style={{ padding: "24px 0" }}>Sin comentarios aún.</div>
            ) : (
              projectComments.map((c, i) => (
                <div key={i} style={{ padding: "12px 0", borderBottom: "1px solid var(--line)", display: "flex", gap: 10 }}>
                  <div className="av-circle" style={{ background: "var(--accent)", width: 32, height: 32, fontSize: 11, flexShrink: 0 }}>
                    {(c.author || "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, color: "var(--ink-3)", marginBottom: 4 }}>
                      <strong style={{ color: "var(--ink-2)" }}>{c.author}</strong> · {fmtDate(c.date, lang)}
                    </div>
                    <div style={{ fontSize: 13.5, color: "var(--ink)", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{c.text}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showEdit && (
        <NewProjectForm lang={lang} data={data} initialData={pr} onClose={() => setShowEdit(false)} onSave={form => { onUpdateProject(pr.id, form); setShowEdit(false); }} />
      )}
    </div>
  );
};

// ─── Person projects tab (inside PersonProfile) ───
const PersonProjectsTab = ({ personId, lang, data, go }) => {
  const personProjects = (data.projects || []).filter(pr => (pr.members || []).some(m => m.personaId === personId));
  if (personProjects.length === 0) return (
    <div className="empty" style={{ padding: "40px 0" }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
      <div>Esta persona no ha participado en ningún proyecto aún.</div>
      <GoLink route={{ name: "projects" }} className="btn btn-sm" style={{ marginTop: 12 }}>Ver proyectos →</GoLink>
    </div>
  );
  return (
    <div className="section-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {personProjects.map(pr => {
        const pt = getProjType(pr.type);
        const ps = getProjStatus(pr.status);
        const member = (pr.members || []).find(m => m.personaId === personId);
        return (
          <a key={pr.id}
            href={window.PROMEZA_HASH ? window.PROMEZA_HASH({ name: "project", id: pr.id }) : "#"}
            onClick={e => { if (e.ctrlKey || e.metaKey || e.button === 1) return; e.preventDefault(); go({ name: "project", id: pr.id }); }}
            style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", cursor: "pointer", textDecoration: "none", color: "inherit", borderLeft: "3px solid " + pt.color, transition: "box-shadow .12s" }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = "var(--shadow-sm)"}
            onMouseLeave={e => e.currentTarget.style.boxShadow = ""}>
            <span style={{ fontSize: 24 }}>{pt.emoji}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{pr.name}</div>
              <div style={{ fontSize: 12, color: "var(--ink-3)", marginTop: 2, display: "flex", gap: 8 }}>
                <span style={{ color: pt.color, fontWeight: 600 }}>{pt.label}</span>
                {pr.dateStart && <span><Icon name="calendar" size={11} /> {fmtDate(pr.dateStart, lang)}</span>}
              </div>
            </div>
            {member && member.role && (
              <span style={{ padding: "2px 9px", borderRadius: 6, background: pt.color + "14", color: pt.color, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>{member.role}</span>
            )}
            <span style={{ padding: "2px 8px", borderRadius: 6, fontSize: 11.5, fontWeight: 600, background: ps.bg, color: ps.color }}>{ps.label}</span>
          </a>
        );
      })}
    </div>
  );
};

window.ProjectsListView = ProjectsListView;
window.ProjectDetailView = ProjectDetailView;
window.PersonProjectsTab = PersonProjectsTab;
window.NewProjectForm = NewProjectForm;
