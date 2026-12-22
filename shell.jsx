// PROMEZA CRM — Sidebar / Topbar shell

const Sidebar = ({ route, go, t, counts, mobileOpen, onClose }) => {
  const items = [
    { id: "home",      label: t.nav.home,                  icon: "home" },
    { id: "links",     label: "Enlaces",                   icon: "link" },
    { id: "personas",  label: t.nav.personas,              icon: "users",    count: counts.personas },
    { id: "pipeline",  label: "Directorio",                 icon: "chart" },
    { id: "entities",  label: t.nav.entities,              icon: "building", count: counts.entities },
    { id: "favorites", label: t.nav.favorites || "Favoritos", icon: "star", count: counts.favorites || null, countStyle: { background: "#f59e0b" } },
    { id: "projects",  label: t.nav.projects  || "Proyectos",  icon: "folder",   count: counts.projects  || null },
    { id: "tasks",     label: t.nav.tasks     || "Tareas",     icon: "check",    count: counts.pendingTasks || null, countStyle: counts.overdueCount > 0 ? { background: "#ef4444" } : null },
    { id: "my-tasks",  label: t.nav.myTasks   || "Mis tareas", icon: "clock" },
    { id: "campaigns", label: t.nav.campaigns || "Campañas",   icon: "megaphone" },
    { id: "calendar",  label: t.nav.calendar  || "Calendario", icon: "calendar" },
    { id: "duplicates", label: t.nav.duplicates || "Duplicados",  icon: "copy",     count: counts.dups || null, countStyle: { background: "#f59e0b" } },
    { id: "map",       label: t.nav.map,                   icon: "map" },
  ];

  const handleNav = (id) => { go({ name: id }); if (onClose) onClose(); };

  return (
    <aside className={"sidebar" + (mobileOpen ? " mobile-open" : "")}>
      <div className="brand">
        <div className={"brand-mark" + (esNavidad() ? " navidad" : "")}>
          P
          {esNavidad() && (
            <svg className="gorro" viewBox="0 0 30 24" fill="none" aria-hidden="true">
              <path d="M5 17C5 9 9 3 16 3c4 0 7 3 7 6 0 2-.6 4-1.4 5.6L21 17H5z" fill="#dc2626"/>
              <path d="M5 17C5 9 9 3 16 3c1.3 0 2.5.3 3.4.9C14 5 10 10 9.6 17H5z" fill="#ef4444"/>
              <rect x="2.5" y="15.5" width="21" height="6.2" rx="3.1" fill="#fff"/>
              <circle cx="23.5" cy="6.5" r="3.6" fill="#fff"/>
            </svg>
          )}
        </div>
        <div>
          <div className="brand-name">{t.appName}</div>
          <div className="brand-tag">{t.appTag}</div>
        </div>
        {esNavidad() && (
          <div className="luces" aria-hidden="true">
            {Array.from({ length: 11 }, (_, i) => <i key={i} />)}
          </div>
        )}
      </div>
      <div className="nav-group">
        <div className="nav-label">CRM</div>
        {items.map(it => (
          <GoLink
            key={it.id}
            route={{ name: it.id }}
            className={"nav-item " + (route.name === it.id ? "active" : "")}
            onClick={() => { if (onClose) onClose(); }}
            title={"Abrir · " + it.label + " (clic derecho: nueva pestaña)"}
          >
            <span className="dot"><Icon name={it.icon} /></span>
            <span>{it.label}</span>
            {it.count != null && it.count > 0 && <span className="badge" style={it.countStyle || {}}>{it.count}</span>}
          </GoLink>
        ))}
      </div>
      <div className="nav-group">
        <div className="nav-label">{t.common.add}</div>
        <div className="nav-item" onClick={() => { go({ name: "new-person" }); if (onClose) onClose(); }}>
          <span className="dot"><Icon name="plus" /></span>
          <span>{t.nav.newPerson}</span>
        </div>
        <div className="nav-item" onClick={() => { go({ name: "new-entity" }); if (onClose) onClose(); }}>
          <span className="dot"><Icon name="plus" /></span>
          <span>{t.nav.newEntity}</span>
        </div>
      </div>
      <div className="nav-group">
        <div className="nav-label">Calidad</div>
        <GoLink
          route={{ name: "duplicates" }}
          className={"nav-item " + (route.name === "duplicates" ? "active" : "")}
          onClick={() => { if (onClose) onClose(); }}
          title="Abrir · Duplicados (clic derecho: nueva pestaña)"
        >
          <span className="dot"><Icon name="copy" /></span>
          <span>Duplicados</span>
          {counts.dups > 0 && (
            <span className="badge" style={{ background: "#f59e0b", color: "#fff" }}>{counts.dups}</span>
          )}
        </GoLink>
      </div>
      <div className="side-cta">
        <div style={{ fontSize: 11, color: "var(--ink-3)", padding: "0 4px 4px" }}>
          v1.0 · {new Date().toLocaleDateString()}
        </div>
      </div>
    </aside>
  );
};

// ─── Notifications panel ───
const NotificationsPanel = ({ data, lang, go, onClose, dupCount = 0 }) => {
  const today = new Date().toISOString().slice(0, 10);
  const in7 = new Date(); in7.setDate(in7.getDate() + 7);
  const in7str = in7.toISOString().slice(0, 10);

  // Birthdays today / this week
  const todayDate = new Date();
  const dayOfYear = (d) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  const todayDOY = dayOfYear(todayDate);
  const birthdayAlerts = data.personas
    .filter(p => p.birthday)
    .map(p => {
      const [, m, d] = p.birthday.split("-").map(n => parseInt(n));
      const dt = new Date(todayDate.getFullYear(), m - 1, d);
      const diff = dayOfYear(dt) - todayDOY;
      return { p, diff };
    })
    .filter(({ diff }) => diff >= 0 && diff <= 7)
    .sort((a, b) => a.diff - b.diff);

  // Overdue tasks
  const overdueItems = [];
  Object.entries(data.tasks || {}).forEach(([pid, tasks]) => {
    tasks.filter(tk => !tk.done && tk.due && tk.due < today).forEach(tk => {
      const person = data.personas.find(p => p.id === pid);
      if (person) overdueItems.push({ task: tk, person });
    });
  });
  overdueItems.sort((a, b) => a.task.due.localeCompare(b.task.due));

  // Upcoming projects (next 7 days)
  const upcomingProjects = (data.projects || [])
    .filter(pr => pr.dateStart && pr.dateStart >= today && pr.dateStart <= in7str && pr.status !== "cancelado")
    .sort((a, b) => a.dateStart.localeCompare(b.dateStart));

  // Bad contact info
  const badInfoPersonas = window.hasContactIssue
    ? data.personas.filter(p => window.hasContactIssue(p)).slice(0, 6)
    : [];

  const total = birthdayAlerts.length + overdueItems.length + upcomingProjects.length + (badInfoPersonas.length > 0 ? 1 : 0) + (dupCount > 0 ? 1 : 0);

  return (
    <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 360, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 12, boxShadow: "var(--shadow-lg)", zIndex: 500, overflow: "hidden" }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Notificaciones {total > 0 && <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 400 }}>({total})</span>}</div>
        <button className="icon-btn" onClick={onClose}><Icon name="x" size={14} /></button>
      </div>
      <div style={{ maxHeight: 420, overflowY: "auto" }}>
        {total === 0 && (
          <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
            Todo al día — sin alertas
          </div>
        )}

        {dupCount > 0 && (
          <div>
            <div style={{ padding: "8px 16px 4px", fontSize: 10.5, fontWeight: 700, color: "#7c3aed", textTransform: "uppercase", letterSpacing: ".06em" }}>
              Posibles duplicados
            </div>
            <GoLink route={{ name: "duplicates" }} onClick={onClose} style={{ padding: "10px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", background: "#faf5ff" }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#ede9fe", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon name="users" size={15} style={{ color: "#7c3aed" }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: "#7c3aed" }}>
                  Se {dupCount === 1 ? "encontró" : "encontraron"} {dupCount} posible{dupCount !== 1 ? "s" : ""} duplicado{dupCount !== 1 ? "s" : ""}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
                  {lang === "es" ? "Revisar y fusionar →" : "Review and merge →"}
                </div>
              </div>
              <span style={{ fontSize: 18, fontWeight: 800, color: "#7c3aed" }}>{dupCount}</span>
            </GoLink>
          </div>
        )}

        {upcomingProjects.length > 0 && (
          <div>
            <div style={{ padding: "8px 16px 4px", fontSize: 10.5, fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: ".06em" }}>Proyectos esta semana</div>
            {upcomingProjects.map(pr => {
              const types = window.PROJECT_TYPES || [];
              const pt = types.find(t => t.id === pr.type) || { emoji: "📂", color: "#6366f1" };
              const daysUntil = Math.round((new Date(pr.dateStart + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000);
              return (
                <GoLink key={pr.id} route={{ name: "project", id: pr.id }} onClick={onClose} style={{ padding: "10px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: pt.color + "18", display: "grid", placeItems: "center", fontSize: 16, flexShrink: 0 }}>{pt.emoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pr.name}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{fmtDate(pr.dateStart, lang)}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: pt.color, flexShrink: 0 }}>{daysUntil === 0 ? "Hoy" : "+" + daysUntil + "d"}</span>
                </GoLink>
              );
            })}
          </div>
        )}

        {birthdayAlerts.length > 0 && (
          <div>
            <div style={{ padding: "8px 16px 4px", fontSize: 10.5, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Cumpleaños</div>
            {birthdayAlerts.map(({ p, diff }) => (
              <GoLink key={p.id} route={{ name: "person", id: p.id }} onClick={onClose} style={{ padding: "10px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <div className="av-circle" style={{ background: p.color, width: 32, height: 32, fontSize: 11, flexShrink: 0 }}>{initials(fullName(p))}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{fullName(p)}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{diff === 0 ? "Cumpleaños hoy" : "Cumpleaños en " + diff + " días"}</div>
                </div>
                <span style={{ fontSize: 18 }}>{diff === 0 ? "🎂" : "🎉"}</span>
              </GoLink>
            ))}
          </div>
        )}

        {badInfoPersonas.length > 0 && (
          <div>
            <div style={{ padding: "8px 16px 4px", fontSize: 10.5, fontWeight: 700, color: "#f59e0b", textTransform: "uppercase", letterSpacing: ".06em" }}>
              Información por corregir · {data.personas.filter(p => window.hasContactIssue && window.hasContactIssue(p)).length} contactos
            </div>
            {badInfoPersonas.map(p => {
              const email = (p.email || "").trim();
              const phone = (p.phone || "").replace(/\D/g, "");
              const issues = [];
              if (!email && phone.length < 7) issues.push("Sin email ni teléfono");
              else {
                if (email && !email.includes("@")) issues.push("Email con formato incorrecto");
                if (p.emailStatus === "bad") issues.push("Email no funciona");
                if (p.phoneStatus === "bad") issues.push("Teléfono no funciona");
              }
              return (
                <GoLink key={p.id} route={{ name: "person", id: p.id }} onClick={onClose} style={{ padding: "9px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <div className="av-circle" style={{ background: p.color, width: 30, height: 30, fontSize: 10, flexShrink: 0 }}>{initials(fullName(p))}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12.5 }}>{fullName(p)}</div>
                    <div style={{ fontSize: 11, color: "#f59e0b", fontWeight: 500 }}>{issues.join(" · ")}</div>
                  </div>
                  <Icon name="alert" size={13} style={{ color: "#f59e0b", flexShrink: 0 }} />
                </GoLink>
              );
            })}
            {data.personas.filter(p => window.hasContactIssue && window.hasContactIssue(p)).length > 6 && (
              <div style={{ padding: "7px 16px", fontSize: 11.5, color: "var(--ink-3)", textAlign: "center" }}>
                +{data.personas.filter(p => window.hasContactIssue && window.hasContactIssue(p)).length - 6} más
              </div>
            )}
          </div>
        )}

        {overdueItems.length > 0 && (
          <div>
            <div style={{ padding: "8px 16px 4px", fontSize: 10.5, fontWeight: 700, color: "#ef4444", textTransform: "uppercase", letterSpacing: ".06em" }}>Tareas vencidas</div>
            {overdueItems.slice(0, 5).map(({ task, person }) => {
              const daysOver = Math.round((new Date(today) - new Date(task.due)) / 86400000);
              return (
                <GoLink key={task.id} route={{ name: "person", id: person.id }} onClick={onClose} style={{ padding: "10px 16px", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: "#ef444414", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <Icon name="clock" size={14} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.text}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{fullName(person)}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--bad)", flexShrink: 0 }}>-{daysOver}d</span>
                </GoLink>
              );
            })}
            {overdueItems.length > 5 && (
              <GoLink route={{ name: "tasks" }} onClick={onClose} style={{ padding: "8px 16px", fontSize: 12, color: "var(--ink-3)", textAlign: "center", cursor: "pointer" }}>
                +{overdueItems.length - 5} más → Ver tareas
              </GoLink>
            )}
          </div>
        )}
      </div>
      <div style={{ padding: "10px 16px", borderTop: "1px solid var(--line)", display: "flex", gap: 8 }}>
        <GoLink route={{ name: "projects" }} onClick={onClose} className="btn btn-sm" style={{ flex: 1 }}>
          <Icon name="folder" size={13} /> Proyectos
        </GoLink>
        <GoLink route={{ name: "tasks" }} onClick={onClose} className="btn btn-sm" style={{ flex: 1 }}>
          <Icon name="check" size={13} /> Tareas
        </GoLink>
      </div>
    </div>
  );
};

const Topbar = ({ t, lang, setLang, query, setQuery, onSearchSubmit, onSettings, onLogout, userEmail, data, go, onMenuToggle, dupCount = 0, onGoBack, canGoBack, atSyncing = false, onSyncNow }) => {
  const [showNotif, setShowNotif] = React.useState(false);
  const [showSearch, setShowSearch] = React.useState(false);
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const notifRef = React.useRef(null);
  const searchRef = React.useRef(null);
  const inputRef = React.useRef(null);
  // Claro / oscuro / seguir al aparato. Se guarda y se aplica tambien al abrir
  // (en index.html, antes de dibujar, para que no pegue un fogonazo blanco).
  const [tema, setTema] = React.useState(() => {
    try { return localStorage.getItem("promeza_tema") || "claro"; } catch (e) { return "claro"; }
  });
  const aplicarTema = (val) => {
    setTema(val);
    try { localStorage.setItem("promeza_tema", val); } catch (e) {}
    if (window.ponerTema) window.ponerTema(val);
  };
  const userInitials = userEmail ? userEmail.slice(0, 2).toUpperCase() : "??";
  const displayName = userEmail ? userEmail.split("@")[0].replace(".", " ") : "";
  const firstName = displayName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  // Live search results
  const searchResults = React.useMemo(() => {
    const raw = (query || "").trim();
    if (!raw || raw.length < 2 || !data) return null;
    const q = raw.toLowerCase();
    const stripped = q.replace(/^#/, "");
    const norm = s => (s || "").toLowerCase();
    // VID / EID (the code shown on a profile, e.g. "EC552-873081", "P15-388031").
    // Checked BEFORE the phone check because its numeric suffix can look like a
    // phone number. Accepts any id prefix (ec###, pc###, e5, p15…), not just p/e.
    const vidP = (p) => (p.id.toUpperCase() + "-" + Math.abs(p.id.charCodeAt(1) * 7919) % 999999);
    const vidE = (e) => (e.id.toUpperCase() + "-" + Math.abs(e.id.charCodeAt(1) * 8819) % 999999);
    const looksVid = /^[a-z][a-z0-9-]*-\d+$/i.test(q);
    if (looksVid) {
      const personas = data.personas.filter(p => vidP(p).toLowerCase() === q).slice(0, 8);
      const entities = data.entities.filter(e => vidE(e).toLowerCase() === q).slice(0, 8);
      if (personas.length || entities.length)
        return { personas, entities, projects: [], personasTotal: personas.length, entitiesTotal: entities.length, total: personas.length + entities.length };
    }

    // Phone search by digits only — "(562) 209-9991", "562-209-9991" and "5622099991"
    // all match regardless of how the number is stored.
    const qDigits = q.replace(/\D/g, "");
    const phoneHit = (x) => qDigits.length >= 7 &&
      ((x.phones || []).map(ph => ph.value || "").concat([x.phone || ""]).join(" ").replace(/\D/g, "")).includes(qDigits);

    // A 7+ digit query is a phone number — search phones, not the UID. (Skip if it
    // looked like a VID above.)
    if (!looksVid && qDigits.length >= 7) {
      const personas = data.personas.filter(phoneHit).slice(0, 8);
      const entities = data.entities.filter(phoneHit).slice(0, 4);
      return { personas, entities, projects: [], personasTotal: personas.length, entitiesTotal: entities.length, total: personas.length + entities.length };
    }

    // UID search: short pure digits (with or without #)
    if (/^\d+$/.test(stripped)) {
      const personas = data.personas.filter(p => (p.uid || "").startsWith(stripped)).slice(0, 8);
      const entities = data.entities.filter(e => (e.uid || "").startsWith(stripped)).slice(0, 4);
      return { personas, entities, projects: [], personasTotal: personas.length, entitiesTotal: entities.length, total: personas.length + entities.length };
    }

    // Multi-word search: ALL words must appear somewhere in the contact's fields.
    // "fabian garza" finds "Fabian Jesus Garza" because both words are present.
    const words = q.split(/\s+/).filter(Boolean);
    const allWords = (haystack) => words.every(w => haystack.includes(w));

    const searchStrP = (p) => [
      p.first, p.last, p.id, vidP(p),
      (p.emails || []).map(e => e.value || "").concat([p.email || ""]).join(" "),
      (p.phones || []).map(ph => ph.value || "").concat([p.phone || ""]).join(" "),
      p.city, p.county, p.state, p.country,
      (p.roles || []).join(" "), p.role,
      (p.tags || []).join(" "),
    ].map(norm).join(" ");

    const matchP = (p) => {
      const s = searchStrP(p);
      // Exact phrase first, then all-words fallback
      return s.includes(q) || allWords(s);
    };

    const searchStrE = (e) => [
      e.name, e.id, vidE(e),
      (e.emails || []).map(em => em.value || "").concat([e.email || ""]).join(" "),
      e.city, e.county, e.state, e.country,
      (e.phones || []).map(ph => ph.value || "").concat([e.phone || ""]).join(" "),
      (e.tags || []).join(" "),
    ].map(norm).join(" ");

    const matchE = (e) => {
      const s = searchStrE(e);
      return s.includes(q) || allWords(s);
    };

    const matchPr = (pr) => {
      const s = [pr.name, pr.description, pr.location].map(norm).join(" ");
      return s.includes(q) || allWords(s);
    };

    // Sort: exact full-name match first, then names that START with the query,
    // then any other match. This keeps the one you typed at the top even when many
    // records share the name (e.g. 14 "Fuente de Vida" churches).
    const exactNameFirst = (arr, nameFn) => {
      const eq = [], starts = [], other = [];
      arr.forEach(item => { const n = norm(nameFn(item)); if (n === q) eq.push(item); else if (n.startsWith(q)) starts.push(item); else other.push(item); });
      return [...eq, ...starts, ...other];
    };

    const allMatchP = data.personas.filter(matchP);
    const allMatchE = data.entities.filter(matchE);
    const sorted = exactNameFirst(allMatchP, p => p.first + " " + p.last);
    const personas = sorted.slice(0, 8);
    const entities = exactNameFirst(allMatchE, e => e.name).slice(0, 6);
    const projects = (data.projects || []).filter(matchPr).slice(0, 3);
    return { personas, entities, projects, personasTotal: allMatchP.length, entitiesTotal: allMatchE.length, total: allMatchP.length + allMatchE.length + projects.length };
  }, [query, data]);

  const closeSearch = () => { setShowSearch(false); };
  const pick = (route) => { go(route); setQuery(""); closeSearch(); };
  // Navigate to a list but KEEP the query so the list stays filtered (globalQ).
  const viewAll = (route) => { go(route); closeSearch(); };

  // Close search on outside click
  React.useEffect(() => {
    if (!showSearch) return;
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) closeSearch();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showSearch]);

  // Close notifications on outside click
  React.useEffect(() => {
    if (!showNotif) return;
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showNotif]);

  // Count notifications
  const today = new Date().toISOString().slice(0, 10);
  const in7 = new Date(); in7.setDate(in7.getDate() + 7);
  const in7str = in7.toISOString().slice(0, 10);
  const todayDate = new Date();
  const dayOfYear = (d) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  const todayDOY = dayOfYear(todayDate);

  const notifCount = React.useMemo(() => {
    if (!data) return 0;
    let n = 0;
    n += (data.projects || []).filter(pr => pr.dateStart && pr.dateStart >= today && pr.dateStart <= in7str && pr.status !== "cancelado").length;
    n += data.personas.filter(p => {
      if (!p.birthday) return false;
      const [, m, d] = p.birthday.split("-").map(Number);
      const dt = new Date(todayDate.getFullYear(), m - 1, d);
      const diff = dayOfYear(dt) - todayDOY;
      return diff >= 0 && diff <= 7;
    }).length;
    n += Object.values(data.tasks || {}).flat().filter(tk => !tk.done && tk.due && tk.due < today).length;
    if (window.hasContactIssue && data.personas.some(p => window.hasContactIssue(p))) n += 1;
    if (dupCount > 0) n += 1;
    return Math.min(99, n);
  }, [data, today, dupCount]);

  const stages = window.PIPELINE_STAGES || [];
  const stageOf = (p) => p.stage || (p.status === "inactivo" ? "inactivo" : "conocido");

  return (
    <header className="topbar">
      {/* Hamburger — mobile only */}
      <button className="menu-toggle" onClick={onMenuToggle} aria-label="Menu">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <line x1="3" y1="5" x2="17" y2="5"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="15" x2="17" y2="15"/>
        </svg>
      </button>
      {/* Back button */}
      <button
        className="icon-btn"
        onClick={onGoBack}
        disabled={!canGoBack}
        title="Atrás"
        style={{
          opacity: canGoBack ? 1 : 0.25,
          cursor: canGoBack ? "pointer" : "default",
          flexShrink: 0,
          transition: "opacity .2s",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="11 4 6 9 11 14" />
        </svg>
      </button>
      {/* Search with live dropdown */}
      <div className="search" ref={searchRef} style={{ position: "relative", flex: 1, maxWidth: 520 }}>
        <span className="search-icon"><Icon name="search" /></span>
        <input
          ref={inputRef}
          placeholder={t.placeholders.search}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShowSearch(true); }}
          onFocus={() => { if (query.trim().length >= 2) setShowSearch(true); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Smart destination: if the query matches more entities than contacts
              // (e.g. searching a church name), open the Entidades list instead of
              // Contactos. Keeps the query so the list stays filtered.
              const r = searchResults;
              if (r && r.entitiesTotal > 0 && r.entitiesTotal >= r.personasTotal) { viewAll({ name: "entities" }); }
              else { onSearchSubmit(); closeSearch(); }
            }
            if (e.key === "Escape") { setQuery(""); closeSearch(); }
          }}
        />
        {query && (
          <button onClick={() => { setQuery(""); closeSearch(); }}
            style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--ink-4)", padding: 2, display: "grid", placeItems: "center" }}>
            <Icon name="x" size={13} />
          </button>
        )}

        {/* Live search dropdown */}
        {showSearch && searchResults && query.trim().length >= 2 && (
          <div style={{
            position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0,
            background: "var(--bg)", border: "1px solid var(--line)",
            borderRadius: 12, boxShadow: "var(--shadow-lg)", zIndex: 600,
            maxHeight: 480, overflowY: "auto", animation: "popIn .15s ease-out",
          }}>
            {searchResults.total === 0 ? (
              <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--ink-4)", fontSize: 13 }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>🔍</div>
                Sin resultados para "<strong>{query}</strong>"
              </div>
            ) : (
              <>
                {searchResults.personas.length > 0 && (
                  <div>
                    <div style={{ padding: "8px 16px 4px", fontSize: 10, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".08em" }}>
                      Contactos · {searchResults.personas.length}
                    </div>
                    {searchResults.personas.map(p => {
                      const stage = stages.find(s => s.id === stageOf(p));
                      return (
                        <div key={p.id}
                          style={{ padding: "9px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid var(--line)", transition: "background .1s" }}
                          onMouseEnter={e => e.currentTarget.style.background = "var(--bg-soft)"}
                          onMouseLeave={e => e.currentTarget.style.background = ""}
                          onClick={() => pick({ name: "person", id: p.id })}>
                          <div className="av-circle" style={{ background: p.color, width: 34, height: 34, fontSize: 12, flexShrink: 0 }}>{initials(fullName(p))}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{fullName(p)}</div>
                            <div style={{ fontSize: 11.5, color: "var(--ink-3)", display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {p.role && <span>{fmtRole(p.role, t)}</span>}
                              {p.city && <span>· {p.city}</span>}
                              {p.email && <span style={{ color: "var(--ink-4)" }}>· {p.email}</span>}
                              {p.phone && <span style={{ color: "var(--ink-4)" }}>· {p.phone}</span>}
                            </div>
                          </div>
                          {stage && <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: stage.color + "14", color: stage.color, whiteSpace: "nowrap", flexShrink: 0 }}>{stage.label}</span>}
                        </div>
                      );
                    })}
                    {searchResults.total > 8 && (
                      <div style={{ padding: "7px 16px", fontSize: 12, color: "var(--accent)", fontWeight: 600, cursor: "pointer", textAlign: "center" }}
                        onClick={() => { onSearchSubmit(); closeSearch(); }}>
                        Ver todos los resultados →
                      </div>
                    )}
                  </div>
                )}

                {searchResults.entities.length > 0 && (
                  <div>
                    <div style={{ padding: "8px 16px 4px", fontSize: 10, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".08em" }}>
                      Entidades · {searchResults.entitiesTotal}
                    </div>
                    {searchResults.entities.map(e => (
                      <div key={e.id}
                        style={{ padding: "9px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid var(--line)", transition: "background .1s" }}
                        onMouseEnter={ev => ev.currentTarget.style.background = "var(--bg-soft)"}
                        onMouseLeave={ev => ev.currentTarget.style.background = ""}
                        onClick={() => pick({ name: "entity", id: e.id })}>
                        <div style={{ width: 34, height: 34, borderRadius: 9, background: "var(--accent-50)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                          <Icon name="building" size={16} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{e.name}</div>
                          <div style={{ fontSize: 11.5, color: "var(--ink-3)", display: "flex", gap: 6 }}>
                            {e.city && <span>{e.city}</span>}
                            {e.phone && <span>· {e.phone}</span>}
                            {e.email && <span style={{ color: "var(--ink-4)" }}>· {e.email}</span>}
                          </div>
                        </div>
                        <span style={{ fontSize: 10.5, color: "var(--ink-4)", flexShrink: 0 }}>{(t.types || {})[e.type] || e.type}</span>
                      </div>
                    ))}
                    {searchResults.entitiesTotal > searchResults.entities.length && (
                      <div style={{ padding: "9px 16px", fontSize: 12, fontWeight: 600, color: "var(--accent)", cursor: "pointer", borderBottom: "1px solid var(--line)" }}
                        onClick={() => viewAll({ name: "entities" })}>
                        {lang === "es" ? `Ver las ${searchResults.entitiesTotal} entidades →` : `See all ${searchResults.entitiesTotal} entities →`}
                      </div>
                    )}
                  </div>
                )}

                {searchResults.projects.length > 0 && (
                  <div>
                    <div style={{ padding: "8px 16px 4px", fontSize: 10, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".08em" }}>
                      Proyectos · {searchResults.projects.length}
                    </div>
                    {searchResults.projects.map(pr => {
                      const types = window.PROJECT_TYPES || [];
                      const pt = types.find(t => t.id === pr.type) || { emoji: "📂", color: "#6366f1" };
                      return (
                        <div key={pr.id}
                          style={{ padding: "9px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid var(--line)", transition: "background .1s" }}
                          onMouseEnter={e => e.currentTarget.style.background = "var(--bg-soft)"}
                          onMouseLeave={e => e.currentTarget.style.background = ""}
                          onClick={() => pick({ name: "project", id: pr.id })}>
                          <div style={{ width: 34, height: 34, borderRadius: 9, background: pt.color + "18", display: "grid", placeItems: "center", fontSize: 17, flexShrink: 0 }}>{pt.emoji}</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{pr.name}</div>
                            <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>
                              {pr.dateStart ? fmtDate(pr.dateStart, lang) : ""}
                              {pr.location ? " · " + pr.location : ""}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="top-spacer" />

      {/* Airtable sync indicator */}
      {atSyncing ? (
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "var(--accent)", fontWeight: 500, padding: "4px 10px", background: "var(--accent-50)", borderRadius: 20 }}>
          <div style={{ width: 10, height: 10, border: "2px solid var(--accent)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite", flexShrink: 0 }} />
          {lang === "en" ? "Syncing…" : "Sincronizando…"}
        </div>
      ) : onSyncNow && window.AIRTABLE?.getConfig()?.pat ? (
        <button className="btn btn-sm btn-ghost" onClick={onSyncNow} title={lang === "en" ? "Sync with Airtable" : "Sincronizar con Airtable"} style={{ fontSize: 11, gap: 4 }}>
          <Icon name="sync" size={12} /> {lang === "en" ? "Sync" : "Sync"}
        </button>
      ) : null}

      <div className="lang-toggle topbar-lang">
        <button className={lang === "es" ? "on" : ""} onClick={() => setLang("es")}>ES</button>
        <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button>
      </div>

      {/* Notification bell */}
      <div style={{ position: "relative" }} ref={notifRef}>
        <button className="icon-btn" title="Notificaciones" onClick={() => setShowNotif(v => !v)} style={{ position: "relative" }}>
          <Icon name="bell" />
          {notifCount > 0 && (
            <span style={{
              position: "absolute", top: 4, right: 4, width: 16, height: 16,
              background: notifCount > 5 ? "var(--bad)" : "#f59e0b",
              borderRadius: "50%", fontSize: 9, fontWeight: 800, color: "#fff",
              display: "grid", placeItems: "center", lineHeight: 1,
            }}>
              {notifCount > 99 ? "99+" : notifCount}
            </span>
          )}
        </button>
        {showNotif && data && (
          <NotificationsPanel data={data} lang={lang} go={go} onClose={() => setShowNotif(false)} dupCount={dupCount} />
        )}
      </div>

      <button className="icon-btn" title={t.settings ? t.settings.title : "Settings"} onClick={onSettings}>
        <Icon name="settings" />
      </button>
      <div style={{ position: "relative" }}>
        <div className="user-pill" style={{ cursor: "pointer" }} onClick={() => setShowUserMenu(v => !v)} title={userEmail}>
          <div className="av" style={{ background: "var(--accent)" }}>{userInitials}</div>
          <span style={{ fontSize: 12, fontWeight: 500, maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {firstName || userEmail}
          </span>
        </div>
        {showUserMenu && (
          <>
            <div style={{ position: "fixed", inset: 0, zIndex: 1999 }} onClick={() => setShowUserMenu(false)} />
            <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", zIndex: 2000, background: "var(--bg-card, #fff)", border: "1px solid var(--line)", borderRadius: 10, padding: "6px 0", minWidth: 210, boxShadow: "0 8px 32px rgba(0,0,0,.18)" }}>
              <div style={{ padding: "8px 16px 10px", borderBottom: "1px solid var(--line)", marginBottom: 4 }}>
                <div style={{ fontSize: 11, color: "var(--ink-3)", marginBottom: 1 }}>Sesión activa</div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>{userEmail}</div>
              </div>
              <div style={{ padding: "4px 12px 8px", borderBottom: "1px solid var(--line)", marginBottom: 4 }}>
                <div style={{ fontSize: 11, color: "var(--ink-3)", margin: "2px 4px 6px" }}>Apariencia</div>
                <div style={{ display: "flex", gap: 4 }}>
                  {[["claro", "sun", "Claro"], ["oscuro", "moon", "Oscuro"], ["auto", "medio-sol", "Auto"]].map(([val, ic, lbl]) => (
                    <button key={val} onClick={() => aplicarTema(val)}
                      title={val === "auto" ? "Sigue el modo claro u oscuro del aparato" : lbl}
                      style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "7px 2px",
                        background: tema === val ? "var(--accent-50)" : "transparent",
                        border: "1px solid " + (tema === val ? "var(--accent)" : "var(--line)"),
                        color: tema === val ? "var(--accent-700)" : "var(--ink-3)",
                        borderRadius: 8, cursor: "pointer", fontSize: 10.5, fontWeight: 600, fontFamily: "inherit" }}>
                      <Icon name={ic} size={15} /> {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => { setShowUserMenu(false); onSettings(); }}
                style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--ink)", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8 }}>
                <Icon name="settings" size={14} /> Configuración
              </button>
              <button onClick={() => { setShowUserMenu(false); if (window.confirm("¿Cerrar sesión?")) onLogout && onLogout(); }}
                style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#ef4444", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8 }}>
                <Icon name="log-out" size={14} /> Cerrar sesión
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

window.Sidebar = Sidebar;
window.Topbar = Topbar;
