// PROMEZA CRM — Dashboard / Home

// ─── Accesos: directorio de sistemas y carpetas ───
const ACCESOS = [
  {
    grupo: "Sistemas y herramientas",
    color: "#4f46e5",
    items: [
      { ic: "📝", tt: "AidaForm", ds: "Formularios de eventos y solicitudes", u: "https://my.aidaform.com/" },
      { ic: "📧", tt: "GoDaddy Email Marketing", ds: "Correos masivos y campañas", u: "https://email.marketing.godaddy.com/" },
      { ic: "📨", tt: "Outlook — Correo", ds: "Bandeja de entrada de Microsoft", u: "https://outlook.cloud.microsoft/mail/inbox" },
    ],
  },
  {
    grupo: "Flywheel",
    color: "#2b7a9e",
    items: [
      { ic: "🎬", tt: "Flywheel — Panel de equipo", ds: "Administración del equipo (themoviescreener)", u: "https://themoviescreener.com/flywheel/_admin/team" },
      { ic: "📊", tt: "Flywheel — Registros Unificados", ds: "Hoja de cálculo con los registros", u: "https://docs.google.com/spreadsheets/d/1DKgBrv-eZb8SN4a6RCsiSE8OQ2KHoViqv8yqM4MHKRo/edit" },
    ],
  },
  {
    grupo: "AMEA — Encuentro Especial",
    color: "#b91c1c",
    items: [
      { ic: "📊", tt: "Encuentro Especial — AMEA", ds: "Registros (español)", u: "https://docs.google.com/spreadsheets/d/10sgVI67RCcstRsKsJDhQpGMSSMZH4upZQjepIPci-rQ/edit" },
      { ic: "📊", tt: "Encuentro Especial — AMEA (Inglés)", ds: "Registros en inglés", u: "https://docs.google.com/spreadsheets/d/1ChlXUm9zGwcNKeqaBZ5bq1ATCcCjHAktRNr_LHztHns/edit" },
      { ic: "📊", tt: "Encuentro Especial — AMEA / Virtual", ds: "Registros del evento virtual", u: "https://docs.google.com/spreadsheets/d/1K67hs08cbhH4Fy5-JgLxlsM30WklsJaBfBrye8ERd40/edit" },
    ],
  },
  {
    grupo: "Listas y eventos",
    color: "#7c3aed",
    items: [
      { ic: "📋", tt: "Pastores Invitados — Mottesi", ds: "Lista de pastores del evento (Google Sheet)", u: "https://docs.google.com/spreadsheets/d/1K2LOBGQMx5Jn2ih1QItDXT7K6HVtStVtaCQmS3f-wlA/edit" },
    ],
  },
  {
    grupo: "Carpetas en Google Drive",
    color: "#22a06b",
    items: [
      { ic: "📁", tt: "PROMEZA", ds: "Carpeta principal en Drive", u: "https://drive.google.com/drive/folders/1CSoDyHpgK2cOqwI08qJyHPV8XrxFs3Ut?usp=drive_link" },
      { ic: "🎵", tt: "“Fui Hallado” — Daniel Olalla", ds: "Materiales del proyecto", u: "https://drive.google.com/drive/folders/13QALFFtiNypRftfIbyjP27F-4xWM_Bih?usp=drive_link" },
      { ic: "📁", tt: "Carpeta de Drive (3)", ds: "Enlace compartido", u: "https://drive.google.com/drive/folders/1i3A8bWsdNPDx9F9fJcJwQGmrLNeoZ1vE?usp=drive_link" },
    ],
  },
];

// ─── Enlaces ───────────────────────────────────────────────────────────────
// Dos pantallas: primero las carpetas, y al tocar una se entra a ella y se ven
// todos sus enlaces. Nada de esto habla de proyectos: aquí solo hay enlaces.
const ORDEN_ARRIBA = ["narnia", "live like that", "flywheel"];

const AccesosView = ({ lang, data, go, onUpdateProject }) => {
  const es = lang !== "en";
  const [dentro, setDentro] = React.useState(null);   // key de la carpeta abierta
  const [q, setQ] = React.useState("");
  const [editando, setEditando] = React.useState(null); // id del enlace en edición, o "nuevo"
  const [bor, setBor] = React.useState({ label: "", url: "", note: "", imp: false });
  const [copiado, setCopiado] = React.useState("");

  const needle = q.trim().toLowerCase();
  const hit = (...p) => !needle || p.filter(Boolean).join(" ").toLowerCase().includes(needle);
  const emojiDe = (url) => (typeof linkKind === "function" ? linkKind(url).emoji : "🔗");

  // Para comparar dos direcciones del mismo archivo de Google.
  const claveUrl = (u) => {
    const s = (u || "").split("#")[0].split("?")[0].replace(/\/$/, "");
    const m = s.match(/\/d\/([A-Za-z0-9_-]{15,})/);
    return m ? "gdoc:" + m[1] : s.replace(/\/edit$/, "");
  };

  // ─── Las carpetas ───
  const posicion = (nombre) => {
    const n = (nombre || "").toLowerCase();
    const i = ORDEN_ARRIBA.findIndex(x => n.indexOf(x) > -1);
    return i < 0 ? 99 : i;
  };

  const base = ((data && data.projects) || [])
    .filter(p => (p.links || []).length > 0)
    .map(p => {
      const pt = (typeof getProjType === "function" ? getProjType(p.type) : { color: "#4f46e5", emoji: "📁" });
      return {
        key: p.id, prId: p.id, nombre: p.name, emoji: pt.emoji || "📁", color: pt.color,
        editable: true,
        links: [...(p.links || [])].sort((a, b) => (b.imp ? 1 : 0) - (a.imp ? 1 : 0)),
      };
    });

  const yaEstan = new Set();
  base.forEach(c => c.links.forEach(l => yaEstan.add(claveUrl(l.url))));

  ACCESOS.forEach(sec => {
    const items = sec.items.filter(it => !yaEstan.has(claveUrl(it.u)))
      .map(it => ({ id: it.tt, label: it.tt, note: it.ds, url: it.u }));
    if (!items.length) return;
    const mismo = base.find(c => c.nombre.trim().toLowerCase() === sec.grupo.trim().toLowerCase());
    if (mismo) { mismo.links = [...mismo.links, ...items]; return; }
    base.push({ key: "fijo-" + sec.grupo, nombre: sec.grupo, emoji: sec.items[0] && sec.items[0].ic || "🔗", color: sec.color, editable: false, links: items });
  });

  const carpetas = base.sort((a, b) => posicion(a.nombre) - posicion(b.nombre) || b.links.length - a.links.length);
  const total = carpetas.reduce((n, c) => n + c.links.length, 0);
  const actual = carpetas.find(c => c.key === dentro) || null;

  // ─── Guardar ───
  const guardar = (carpeta, links) => {
    if (!carpeta.editable || typeof onUpdateProject !== "function") return;
    onUpdateProject(carpeta.prId, { links });
  };
  const limpiar = () => { setEditando(null); setBor({ label: "", url: "", note: "", imp: false }); };
  const normal = (u) => { const s = (u || "").trim(); return !s ? "" : (/^https?:\/\//i.test(s) ? s : "https://" + s.replace(/^\/+/, "")); };

  const copiar = (l) => {
    try { navigator.clipboard.writeText(l.url); setCopiado(l.id); setTimeout(() => setCopiado(""), 1400); } catch (e) {}
  };

  // ─── Una tarjeta de enlace: todo el bloque se toca y abre ───
  const Enlace = ({ l, carpeta }) => (
    <div style={{ border: "1px solid var(--line)", borderRadius: 14, background: "var(--bg)", overflow: "hidden" }}>
      <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}
        style={{ display: "flex", gap: 13, alignItems: "center", padding: "15px 15px", textDecoration: "none", color: "var(--ink)" }}>
        <span style={{ width: 44, height: 44, borderRadius: 13, flex: "none", display: "grid", placeItems: "center", fontSize: 21, background: carpeta.color + "1a" }}>{emojiDe(l.url)}</span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span style={{ display: "block", fontWeight: 700, fontSize: 16, lineHeight: 1.3 }}>
            {l.imp && <span style={{ marginRight: 5 }}>⭐</span>}{l.label}
          </span>
          {l.note && <span className="muted" style={{ display: "block", fontSize: 12.5, marginTop: 3, lineHeight: 1.4 }}>{l.note}</span>}
          <span className="muted" style={{ display: "block", fontSize: 11.5, marginTop: 3, color: "var(--ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {(() => { try { return new URL(l.url).hostname.replace(/^www\./, ""); } catch (e) { return l.url; } })()}
          </span>
        </span>
        <span style={{ color: "var(--ink-3)", flex: "none", fontSize: 17 }}>↗</span>
      </a>
      <div style={{ display: "flex", gap: 6, padding: "0 12px 11px", flexWrap: "wrap" }}>
        <button className="btn btn-sm btn-ghost" style={{ fontSize: 11.5 }} onClick={() => copiar(l)}>
          {copiado === l.id ? (es ? "✓ copiado" : "✓ copied") : (es ? "Copiar" : "Copy")}
        </button>
        {carpeta.editable && (
          <React.Fragment>
            <button className="btn btn-sm btn-ghost" style={{ fontSize: 11.5 }}
              onClick={() => guardar(carpeta, carpeta.links.map(x => x.id === l.id ? { ...x, imp: !x.imp } : x))}>
              {l.imp ? (es ? "Quitar ⭐" : "Unstar") : (es ? "Marcar ⭐" : "Star")}
            </button>
            <button className="btn btn-sm btn-ghost" style={{ fontSize: 11.5 }}
              onClick={() => { setEditando(l.id); setBor({ label: l.label || "", url: l.url || "", note: l.note || "", imp: !!l.imp }); }}>
              {es ? "Editar" : "Edit"}
            </button>
            <button className="btn btn-sm btn-ghost" style={{ fontSize: 11.5, color: "var(--danger, #b91c1c)" }}
              onClick={() => { if (window.confirm(es ? "¿Quitar «" + l.label + "» de esta carpeta?" : "Remove this link?")) guardar(carpeta, carpeta.links.filter(x => x.id !== l.id)); }}>
              {es ? "Borrar" : "Remove"}
            </button>
          </React.Fragment>
        )}
      </div>
    </div>
  );

  const Formulario = ({ carpeta }) => (
    <div style={{ border: "1px solid var(--line)", borderRadius: 14, background: "var(--bg-soft)", padding: 14, marginBottom: 12 }}>
      <div className="field" style={{ margin: "0 0 9px" }}>
        <label style={{ fontSize: 11 }}>{es ? "Nombre del enlace" : "Label"}</label>
        <input value={bor.label} onChange={e => setBor({ ...bor, label: e.target.value })} placeholder={es ? "Ej.: Registros unificados" : "Label"} style={{ width: "100%" }} />
      </div>
      <div className="field" style={{ margin: "0 0 9px" }}>
        <label style={{ fontSize: 11 }}>{es ? "Dirección" : "URL"}</label>
        <input value={bor.url} onChange={e => setBor({ ...bor, url: e.target.value })} placeholder="https://…" style={{ width: "100%" }} />
      </div>
      <div className="field" style={{ margin: "0 0 9px" }}>
        <label style={{ fontSize: 11 }}>{es ? "Nota (opcional)" : "Note"}</label>
        <input value={bor.note} onChange={e => setBor({ ...bor, note: e.target.value })} placeholder={es ? "Para qué sirve" : "What it is for"} style={{ width: "100%" }} />
      </div>
      <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, marginBottom: 11, cursor: "pointer" }}>
        <input type="checkbox" checked={bor.imp} onChange={e => setBor({ ...bor, imp: e.target.checked })} />
        {es ? "Marcarlo con ⭐ (sale primero)" : "Star it"}
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn btn-primary btn-sm" disabled={!bor.label.trim() || !bor.url.trim()}
          onClick={() => {
            const u = normal(bor.url);
            const next = editando === "nuevo"
              ? [...carpeta.links, { id: "lk" + Date.now(), label: bor.label.trim(), url: u, note: bor.note.trim(), imp: bor.imp }]
              : carpeta.links.map(x => x.id === editando ? { ...x, label: bor.label.trim(), url: u, note: bor.note.trim(), imp: bor.imp } : x);
            guardar(carpeta, next); limpiar();
          }}>{es ? "Guardar" : "Save"}</button>
        <button className="btn btn-sm btn-ghost" onClick={limpiar}>{es ? "Cancelar" : "Cancel"}</button>
      </div>
    </div>
  );

  // ─── Pantalla 2: dentro de una carpeta ───
  if (actual) {
    const dentroFiltrados = actual.links.filter(l => hit(l.label, l.note, l.url));
    return (
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <button className="btn btn-sm btn-ghost" onClick={() => { setDentro(null); limpiar(); setQ(""); }} style={{ marginBottom: 12, fontSize: 13 }}>
          ← {es ? "Todas las carpetas" : "All folders"}
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 13, marginBottom: 16 }}>
          <span style={{ width: 52, height: 52, borderRadius: 15, flex: "none", display: "grid", placeItems: "center", fontSize: 26, background: actual.color + "1a" }}>📂</span>
          <div style={{ minWidth: 0 }}>
            <h1 className="page-title" style={{ margin: 0, fontSize: 22 }}>{actual.nombre}</h1>
            <p className="page-sub" style={{ margin: "2px 0 0" }}>
              {actual.links.length} {es ? (actual.links.length === 1 ? "enlace" : "enlaces") : "links"}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 240px", minWidth: 0 }}>
            <input value={q} onChange={e => setQ(e.target.value)}
              placeholder={es ? "Buscar en esta carpeta…" : "Search this folder…"}
              style={{ width: "100%", height: 44, fontSize: 14.5, padding: "0 14px 0 36px", borderRadius: 11, border: "1px solid var(--line)", background: "var(--bg)", fontFamily: "inherit" }} />
            <span style={{ position: "absolute", left: 12, top: 13, color: "var(--ink-3)" }}><Icon name="search" size={16} /></span>
            {q && <button className="btn btn-sm btn-ghost" onClick={() => setQ("")} style={{ position: "absolute", right: 5, top: 6 }}><Icon name="x" /></button>}
          </div>
          {actual.editable && !editando && (
            <button className="btn btn-sm" onClick={() => { setEditando("nuevo"); setBor({ label: "", url: "", note: "", imp: false }); }} style={{ flex: "none", height: 44 }}>
              <Icon name="plus" /> {es ? "Agregar un enlace" : "Add a link"}
            </button>
          )}
        </div>
        {editando && <Formulario carpeta={actual} />}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 12, alignItems: "start" }}>
          {dentroFiltrados.map(l => <Enlace key={l.id} l={l} carpeta={actual} />)}
        </div>
        {dentroFiltrados.length === 0 && actual.links.length > 0 && (
          <div className="empty" style={{ padding: "40px 0" }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>🔎</div>
            <div style={{ fontSize: 13.5, color: "var(--ink-3)" }}>{es ? "Nada en esta carpeta coincide con «" + q + "»." : "No match in this folder."}</div>
          </div>
        )}
        {actual.links.length === 0 && (
          <div className="empty" style={{ padding: "40px 0" }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>📭</div>
            <div style={{ fontSize: 13.5, color: "var(--ink-3)" }}>{es ? "Esta carpeta está vacía." : "This folder is empty."}</div>
          </div>
        )}
      </div>
    );
  }

  // ─── Pantalla 1: las carpetas ───
  const encontrados = [];
  if (needle) carpetas.forEach(c => c.links.forEach(l => { if (hit(l.label, l.note, l.url, c.nombre)) encontrados.push({ ...l, _c: c }); }));

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      <div className="page-head" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title">{es ? "Enlaces" : "Links"}</h1>
          <p className="page-sub">{es ? "Toca una carpeta y se abre con todos sus enlaces dentro." : "Tap a folder to open it."}</p>
        </div>
      </div>

      <div style={{ position: "relative", marginBottom: 18 }}>
        <input value={q} onChange={e => setQ(e.target.value)}
          placeholder={es ? "Buscar entre los " + total + " enlaces…" : "Search " + total + " links…"}
          style={{ width: "100%", height: 48, fontSize: 15, padding: "0 14px 0 38px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--bg)", fontFamily: "inherit" }} />
        <span style={{ position: "absolute", left: 13, top: 14, color: "var(--ink-3)" }}><Icon name="search" size={17} /></span>
        {q && <button className="btn btn-sm btn-ghost" onClick={() => setQ("")} style={{ position: "absolute", right: 6, top: 8 }}><Icon name="x" /></button>}
      </div>

      {needle ? (
        encontrados.length ? (
          <div>
            <div className="muted" style={{ fontSize: 12.5, margin: "0 0 10px" }}>{encontrados.length} {es ? "resultado" + (encontrados.length === 1 ? "" : "s") : "results"}</div>
            <div style={{ display: "grid", gap: 11 }}>
              {encontrados.map(l => <Enlace key={l._c.key + l.id} l={l} carpeta={l._c} />)}
            </div>
          </div>
        ) : (
          <div className="empty" style={{ padding: "48px 0" }}>
            <div style={{ fontSize: 30, marginBottom: 8 }}>🔎</div>
            <div style={{ fontSize: 13.5, color: "var(--ink-3)" }}>{es ? "Ningún enlace coincide con «" + q + "»." : "No match."}</div>
          </div>
        )
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 12 }}>
          {carpetas.map(c => (
            <button key={c.key} onClick={() => { setDentro(c.key); setQ(""); }}
              style={{ display: "flex", alignItems: "center", gap: 13, padding: "16px 15px", borderRadius: 16, border: "1px solid var(--line)",
                       background: "var(--bg)", cursor: "pointer", textAlign: "left", font: "inherit", color: "var(--ink)",
                       boxShadow: "0 1px 2px rgba(0,0,0,.04)", minHeight: 78 }}>
              <span style={{ width: 48, height: 48, borderRadius: 14, flex: "none", display: "grid", placeItems: "center", fontSize: 24, background: c.color + "1a" }}>{c.emoji}</span>
              <span style={{ minWidth: 0, flex: 1 }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: 15.5, lineHeight: 1.3 }}>{c.nombre}</span>
                <span className="muted" style={{ display: "block", fontSize: 12.5, marginTop: 3 }}>
                  {c.links.length} {es ? (c.links.length === 1 ? "enlace" : "enlaces") : "links"}
                  {c.links.filter(l => l.imp).length > 0 && " · " + c.links.filter(l => l.imp).length + " ⭐"}
                </span>
              </span>
              <span style={{ color: "var(--ink-3)", flex: "none", fontSize: 14 }}>›</span>
            </button>
          ))}
          {carpetas.length === 0 && (
            <div className="empty" style={{ padding: "48px 0", gridColumn: "1 / -1" }}>
              <div style={{ fontSize: 30, marginBottom: 8 }}>🔗</div>
              <div style={{ fontSize: 13.5, color: "var(--ink-3)" }}>{es ? "Todavía no hay enlaces." : "No links yet."}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const DonutChart = ({ segments, size = 110 }) => {
  const cx = size / 2, cy = size / 2;
  const th = size * 0.19;
  const r = (size - th) / 2;
  const C = 2 * Math.PI * r;
  const total = segments.reduce((s, d) => s + d.value, 0);
  let cum = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--line)" strokeWidth={th} />
      {total > 0 && segments.map((seg, i) => {
        if (!seg.value) return null;
        const dash = (seg.value / total) * C;
        const off = C / 4 - cum;
        cum += dash;
        return <circle key={i} cx={cx} cy={cy} r={r} fill="none"
          stroke={seg.color} strokeWidth={th - 2}
          strokeDasharray={`${dash} ${C - dash}`}
          strokeDashoffset={off} />;
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fontSize={size * 0.2} fontWeight="800" fill="var(--ink)">{total}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize={size * 0.09} fill="var(--ink-4)" fontWeight="600">TOTAL</text>
    </svg>
  );
};

const Home = ({ t, lang, data, go }) => {
  const { personas, entities } = data;
  const today = new Date().toISOString().slice(0, 10);
  const stageOf = (p) => p.stage || (p.status === "inactivo" ? "inhabilitado" : "activo");

  // Memoize all O(n) persona/entity computations — only rerun when contacts/entities actually change
  const personaStats = useMemo(() => {
    const entityTypeCounts = {};
    entities.forEach(e => { entityTypeCounts[e.type] = (entityTypeCounts[e.type] || 0) + 1; });
    const topEntityTypes = Object.entries(entityTypeCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxEntityType = topEntityTypes.length > 0 ? topEntityTypes[0][1] : 1;

    const entityContactCount = {};
    personas.forEach(p => (p.entities || []).forEach(e => { entityContactCount[e.id] = (entityContactCount[e.id] || 0) + 1; }));
    const topEntitiesByCount = entities
      .map(e => ({ ...e, count: entityContactCount[e.id] || 0 }))
      .filter(e => e.count > 0).sort((a, b) => b.count - a.count).slice(0, 5);
    const maxEntityCount = topEntitiesByCount.length > 0 ? topEntitiesByCount[0].count : 1;

    const cityCounts = {};
    personas.forEach(p => { if (p.city) cityCounts[p.city] = (cityCounts[p.city] || 0) + 1; });
    const topCities = Object.entries(cityCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxCity = topCities.length > 0 ? Math.max(...topCities.map(([, c]) => c)) : 1;

    const stageActivo = personas.filter(p => stageOf(p) === "activo").length;
    const stageRevisar = personas.filter(p => stageOf(p) === "revisar").length;
    const inhabilitados = personas.filter(p => stageOf(p) === "inhabilitado").length;
    const activePersonas = personas.length - inhabilitados;
    const porRevisar = personas.filter(p => window.hasContactIssue ? window.hasContactIssue(p) : false).length;

    const recentPersonas = [...personas]
      .sort((a, b) => (b.lastContact || "").localeCompare(a.lastContact || "")).slice(0, 6);

    const recentlyAdded = [
      ...personas.map(p => ({ type: "persona", item: p, date: p.lastContact || "" })),
      ...entities.map(e => ({ type: "entity", item: e, date: e.lastContact || e.founded || "" })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

    const todayDate = new Date();
    const dayOfYear = (d) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
    const todayDOY = dayOfYear(todayDate);
    const bdays = personas.filter(p => p.birthday).map(p => {
      const [, m, d] = p.birthday.split("-").map(n => parseInt(n));
      const dt = new Date(todayDate.getFullYear(), m - 1, d);
      let diff = dayOfYear(dt) - todayDOY;
      if (diff < 0) diff += 365;
      return { p, diff, dt };
    }).sort((a, b) => a.diff - b.diff).slice(0, 5);

    const entInactivas = entities.filter(e => (e.status || "activo") === "inactivo").length;
    const entActivas = entities.length - entInactivas;

    return { topEntityTypes, maxEntityType, topEntitiesByCount, maxEntityCount, topCities, maxCity, stageActivo, stageRevisar, inhabilitados: inhabilitados, activePersonas, porRevisar, entActivas, entInactivas, recentPersonas, recentlyAdded, bdays };
  }, [personas, entities]); // eslint-disable-line react-hooks/exhaustive-deps

  const { topEntityTypes, maxEntityType, topEntitiesByCount, maxEntityCount, topCities, maxCity, stageActivo, stageRevisar, inhabilitados, activePersonas, porRevisar, entActivas, entInactivas, recentPersonas, recentlyAdded, bdays } = personaStats;
  const stageInhabilitado = inhabilitados;

  const ENTITY_LABELS = { iglesia: "Iglesia", ong: "ONG", escuela: "Escuela", universidad: "Universidad", sinagoga: "Sinagoga", estudio: "Estudio", oficina: "Oficina", ministerio: "Ministerio" };

  // Tasks/projects/activity — depends on tasks/changelog/interactions, not personas
  const allTasks = useMemo(() => Object.values(data.tasks || {}).flat(), [data.tasks]);
  const pendingTasks = useMemo(() => allTasks.filter(tk => !tk.done).length, [allTasks]);
  const overdueTasks = useMemo(() => allTasks.filter(tk => !tk.done && tk.due && tk.due < today).length, [allTasks, today]);
  const projects = data.projects || [];
  const activeProjects = projects.filter(pr => pr.status === "activo").length;

  const overdueTasksList = useMemo(() => allTasks
    .filter(tk => !tk.done && tk.due && tk.due < today)
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5)
    .map(tk => {
      let personaName = "";
      for (const [pid, tasks] of Object.entries(data.tasks || {})) {
        if (tasks.some(t => t.id === tk.id)) {
          const p = personas.find(x => x.id === pid);
          if (p) personaName = fullName(p);
          break;
        }
      }
      return { ...tk, personaName };
    }), [allTasks, data.tasks, personas, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const { activityByDay, maxActivity, totalActivity, last14 } = useMemo(() => {
    const last14 = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - 13 + i);
      return d.toISOString().slice(0, 10);
    });
    const abd = {};
    last14.forEach(d => { abd[d] = 0; });
    Object.values(data.changelog || {}).flat().forEach(e => {
      const d = (e.date || "").slice(0, 10);
      if (abd[d] !== undefined) abd[d]++;
    });
    Object.values(data.interactions || {}).flat().forEach(e => {
      const d = (e.date || "").slice(0, 10);
      if (abd[d] !== undefined) abd[d]++;
    });
    return { activityByDay: abd, maxActivity: Math.max(1, ...Object.values(abd)), totalActivity: Object.values(abd).reduce((a, b) => a + b, 0), last14 };
  }, [data.changelog, data.interactions]); // eslint-disable-line react-hooks/exhaustive-deps

  const in30 = new Date(); in30.setDate(in30.getDate() + 30);
  const in30str = in30.toISOString().slice(0, 10);
  const upcomingProjects = projects
    .filter(pr => pr.dateStart && pr.dateStart >= today && pr.dateStart <= in30str && pr.status !== "cancelado")
    .sort((a, b) => a.dateStart.localeCompare(b.dateStart)).slice(0, 5);
  const upcomingTasks = allTasks
    .filter(tk => !tk.done && tk.due && tk.due >= today && tk.due <= in30str)
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);

  const goals = (data.goals || []).filter(g => !g.archived);
  const getProjType = (id) => {
    const types = window.PROJECT_TYPES || [];
    return types.find(t => t.id === id) || { emoji: "📂", color: "#6366f1", label: id };
  };
  const stages = window.PIPELINE_STAGES || [];

  const KpiCard = ({ label, value, sub, color, icon, route, delay = 0 }) => (
    <GoLink route={{ name: route }} className="kpi-card-new" style={{ animationDelay: delay + "ms", cursor: "pointer" }} title="Abrir · clic derecho para nueva pestaña">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: color + "18", display: "grid", placeItems: "center" }}>
          <Icon name={icon} size={18} style={{ color }} />
        </div>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, color, letterSpacing: "-.02em", lineHeight: 1 }}>{typeof value === "number" ? value.toLocaleString() : value}</div>
      <div style={{ fontSize: 12, color: "var(--ink-3)", marginTop: 5, fontWeight: 500 }}>{sub}</div>
    </GoLink>
  );

  return (
    <div style={{ animation: "fadeIn .3s ease-out" }}>
      {/* Banner */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, background: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #14532d 100%)", borderRadius: 16, padding: "20px 28px", marginBottom: 20, boxShadow: "0 4px 24px rgba(0,0,0,.18)" }}>
        <div style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 14, background: "rgba(163,230,53,.12)", border: "1.5px solid rgba(163,230,53,.3)", display: "grid", placeItems: "center", boxShadow: "0 0 24px rgba(132,204,22,.25)" }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 3C9.58 3 6 6.58 6 11c0 2.83 1.4 5.33 3.55 6.88V20a1 1 0 001 1h6.9a1 1 0 001-1v-2.12C20.6 16.33 22 13.83 22 11c0-4.42-3.58-8-8-8z" fill="#a3e635" fillOpacity=".85"/>
            <path d="M10.5 22h7" stroke="#a3e635" strokeWidth="1.8" strokeLinecap="round"/>
            <path d="M11.5 25h5" stroke="#a3e635" strokeWidth="1.8" strokeLinecap="round"/>
            <path d="M14 3v-2M7 5l-1.5-1.5M21 5l1.5-1.5M5 11H3M23 11h2" stroke="#a3e635" strokeWidth="1.6" strokeLinecap="round" strokeOpacity=".6"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-.01em", color: "#f8fafc", lineHeight: 1.1 }}>PROME<span style={{ color: "#a3e635" }}>ZA</span></div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".2em", color: "#a3e635", textTransform: "uppercase", marginTop: 2 }}>Marketing Group</div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: "#f8fafc" }}>{t.home.hello}</div>
          <div style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 2 }}>{new Date().toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          <button className="btn" style={{ background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.15)", color: "#f8fafc" }} onClick={() => go({ name: "new-entity" })}><Icon name="plus" /> {t.nav.newEntity}</button>
          <button className="btn" style={{ background: "#a3e635", color: "#0f172a", fontWeight: 700, border: "none" }} onClick={() => go({ name: "new-person" })}><Icon name="plus" /> {t.nav.newPerson}</button>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 20 }}>
        <KpiCard label={t.home.kpiPersonas} value={personas.length} sub={activePersonas + (lang === "en" ? " active" : " activas")} color="var(--accent)" icon="users" route="personas" delay={0} />
        <KpiCard label={t.home.kpiEntidades} value={entities.length} sub={lang === "en" ? "Organizations" : "Organizaciones"} color="#0ea5e9" icon="building" route="entities" delay={60} />
        <KpiCard label={lang === "en" ? "Projects" : "Proyectos"} value={projects.length} sub={activeProjects > 0 ? activeProjects + (lang === "en" ? " active" : " en curso") : (lang === "en" ? "No active projects" : "Sin proyectos activos")} color={activeProjects > 0 ? "#8b5cf6" : "var(--ink-4)"} icon="folder" route="projects" delay={120} />
        <KpiCard label={lang === "en" ? "Tasks" : "Tareas"} value={pendingTasks} sub={overdueTasks > 0 ? overdueTasks + (lang === "en" ? " overdue ⚠" : " vencidas ⚠") : (lang === "en" ? "Up to date" : "Al día")} color={overdueTasks > 0 ? "var(--bad)" : "var(--good)"} icon="check" route="tasks" delay={180} />
        <KpiCard label={lang === "en" ? "Active" : "Activos"} value={stageActivo} sub={(lang === "en" ? "of " : "de ") + personas.length + (lang === "en" ? " people" : " personas")} color="#10b981" icon="star" route="pipeline" delay={240} />
      </div>

      {/* Overdue tasks alert */}
      {overdueTasksList.length > 0 && (
        <div style={{ background: "#fff5f5", border: "1px solid #fecaca", borderRadius: 12, padding: "12px 16px", marginBottom: 16, animation: "slideUp .3s ease-out" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Icon name="alert" size={16} style={{ color: "#ef4444" }} />
            <span style={{ fontWeight: 700, fontSize: 13.5, color: "#991b1b" }}>{overdueTasksList.length} {lang === "en" ? "overdue task" + (overdueTasksList.length !== 1 ? "s" : "") : "tarea" + (overdueTasksList.length !== 1 ? "s" : "") + " vencida" + (overdueTasksList.length !== 1 ? "s" : "")}</span>
            <GoLink route={{ name: "tasks" }} className="btn btn-sm" style={{ marginLeft: "auto", fontSize: 11, background: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}>{lang === "en" ? "View all" : "Ver todas"}</GoLink>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {overdueTasksList.map(tk => (
              <div key={tk.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", background: "#fff", borderRadius: 7, border: "1px solid #fecaca", fontSize: 12 }}>
                <Icon name="check" size={11} style={{ color: "#ef4444", flexShrink: 0 }} />
                <span style={{ fontWeight: 500 }}>{tk.text}</span>
                {tk.personaName && <span style={{ color: "#b91c1c", fontWeight: 600 }}>· {tk.personaName}</span>}
                <span style={{ fontFamily: "var(--font-mono)", color: "#ef4444", fontWeight: 700 }}>{fmtDate(tk.due, lang)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Row: Donut + Entity types + Top entities */}
      <div className="dash-grid-3" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 16 }}>

        {/* Stage donut */}
        <div className="card" style={{ animation: "slideUp .35s ease-out" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Contact stages" : "Etapas de contacto"}</div>
            <GoLink route={{ name: "pipeline" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>Pipeline →</GoLink>
          </div>
          <div style={{ padding: "12px 16px 16px", display: "flex", alignItems: "center", gap: 16 }}>
            <DonutChart segments={[
              { value: stageActivo, color: "#10b981" },
              { value: stageRevisar, color: "#f59e0b" },
              { value: stageInhabilitado, color: "#94a3b8" },
            ]} size={110} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 11 }}>
              {[
                { label: lang === "en" ? "Active" : "Activo", value: stageActivo, color: "#10b981" },
                { label: lang === "en" ? "Review" : "Revisar", value: stageRevisar, color: "#f59e0b" },
                { label: lang === "en" ? "Disabled" : "Inhabilitado", value: stageInhabilitado, color: "#94a3b8" },
              ].map(s => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <div style={{ width: 9, height: 9, borderRadius: 3, background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12.5, color: "var(--ink-2)", flex: 1 }}>{s.label}</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: s.color }}>{s.value}</span>
                  <span style={{ fontSize: 10.5, color: "var(--ink-4)", minWidth: 30, textAlign: "right" }}>
                    {personas.length > 0 ? Math.round(s.value / personas.length * 100) + "%" : "0%"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Entity type distribution */}
        <div className="card" style={{ animation: "slideUp .35s ease-out .05s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Entity types" : "Tipos de entidad"}</div>
            <GoLink route={{ name: "entities" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>{lang === "en" ? "View →" : "Ver →"}</GoLink>
          </div>
          <div style={{ padding: "10px 16px 14px" }}>
            {topEntityTypes.map(([type, count]) => (
              <div key={type} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
                <span style={{ fontSize: 11.5, color: "var(--ink-3)", minWidth: 72, textAlign: "right", flexShrink: 0 }}>{ENTITY_LABELS[type] || type}</span>
                <div style={{ flex: 1, height: 8, background: "var(--line)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: (count / maxEntityType * 100) + "%", background: "linear-gradient(90deg, #0ea5e9, #6366f1)", borderRadius: 4, transition: "width .6s ease" }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink)", minWidth: 22, textAlign: "right" }}>{count}</span>
              </div>
            ))}
            {topEntityTypes.length === 0 && <div style={{ fontSize: 12, color: "var(--ink-4)", textAlign: "center", padding: "24px 0" }}>{lang === "en" ? "No entities" : "Sin entidades"}</div>}
            <GoLink route={{ name: "entities", preset: "inactivas" }}
              title={lang === "en" ? "Show inactive entities" : "Ver entidades inactivas"}
              style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, paddingTop: 10, borderTop: "1px solid var(--line)", cursor: "pointer", fontSize: 12 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: "#94a3b8", flexShrink: 0 }} />
              <span style={{ flex: 1, color: "var(--ink-3)", fontWeight: 600 }}>{lang === "en" ? "No longer broadcasting / inactive" : "Ya no transmiten / inactivas"}</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: entInactivas > 0 ? "#64748b" : "var(--good)" }}>{entInactivas}</span>
              <span style={{ color: "var(--ink-4)" }}>›</span>
            </GoLink>
          </div>
        </div>

        {/* Top entities by contacts */}
        <div className="card" style={{ animation: "slideUp .35s ease-out .1s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Top entities" : "Top entidades"}</div>
            <GoLink route={{ name: "entities" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>{lang === "en" ? "View all →" : "Ver todas →"}</GoLink>
          </div>
          <div>
            {topEntitiesByCount.length === 0
              ? <div className="empty" style={{ padding: "28px 0", fontSize: 12 }}>{lang === "en" ? "No data" : "Sin datos"}</div>
              : topEntitiesByCount.map((e, i) => (
                <GoLink key={e.id} route={{ name: "entity", id: e.id }} className="hover-row" style={{ animationDelay: (i * 40) + "ms" }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: "var(--accent-50)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    <Icon name="building" size={13} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.name}</div>
                    <div style={{ height: 4, background: "var(--line)", borderRadius: 2, marginTop: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: (e.count / maxEntityCount * 100) + "%", background: "var(--accent)", borderRadius: 2, transition: "width .6s ease" }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: "var(--accent)", minWidth: 24, textAlign: "right" }}>{e.count}</span>
                </GoLink>
              ))
            }
          </div>
        </div>
      </div>

      {/* Row: Contact status + Activity */}
      <div className="dash-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 16, marginBottom: 16 }}>
        <div className="card" style={{ animation: "slideUp .35s ease-out .15s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Contact status" : "Estado de contactos"}</div>
            <GoLink route={{ name: "personas" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>{lang === "en" ? "View list →" : "Ver lista →"}</GoLink>
          </div>
          <div style={{ padding: "8px 12px 12px" }}>
            {[
              { label: lang === "en" ? "Active" : "Activos", sub: lang === "en" ? "With active follow-up" : "Con seguimiento vigente", value: activePersonas, color: "var(--good)", icon: "users", preset: "activos" },
              { label: lang === "en" ? "Disabled" : "Inhabilitados", sub: lang === "en" ? "Archived or inactive" : "Archivados o inactivos", value: inhabilitados, color: "var(--ink-4)", icon: "shield", preset: "inhabilitados" },
              { label: lang === "en" ? "Under review" : "Por revisar", sub: lang === "en" ? "Information with issues" : "Información con problemas", value: porRevisar, color: porRevisar > 0 ? "#f59e0b" : "var(--good)", icon: "alert", preset: "revisar" },
            ].map((row, i) => (
              <GoLink key={row.label} route={{ name: "personas", preset: row.preset }} className="status-row-card" style={{ animationDelay: (i * 60) + "ms" }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: row.color + "15", display: "grid", placeItems: "center", flexShrink: 0 }}>
                  <Icon name={row.icon} size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5, color: "var(--ink-2)" }}>{row.label}</div>
                  <div style={{ fontSize: 11, color: "var(--ink-4)", marginTop: 1 }}>{row.sub}</div>
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: row.color, minWidth: 40, textAlign: "right", letterSpacing: "-.02em" }}>{row.value.toLocaleString()}</div>
              </GoLink>
            ))}
          </div>
        </div>

        <div className="card" style={{ animation: "slideUp .35s ease-out .2s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Activity — last 14 days" : "Actividad — últimos 14 días"}</div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--accent)", background: "var(--accent-50)", padding: "2px 8px", borderRadius: 6 }}>{totalActivity} {lang === "en" ? "records" : "registros"}</span>
          </div>
          <div style={{ padding: "12px 16px 4px" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 80 }}>
              {last14.map((d, i) => {
                const v = activityByDay[d] || 0;
                const h = Math.max(3, Math.round((v / maxActivity) * 72));
                const isToday = d === today;
                const dayLabel = new Date(d + "T12:00:00").getDate();
                return (
                  <div key={d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }} title={d + ": " + v + " eventos"}>
                    <div style={{ width: "100%", height: h, background: isToday ? "var(--accent)" : v > 0 ? "var(--accent-100)" : "var(--line)", borderRadius: "4px 4px 0 0", transition: "height .6s cubic-bezier(.34,1.56,.64,1)", transitionDelay: (i * 20) + "ms", boxShadow: isToday ? "0 0 8px rgba(79,70,229,.4)" : "none" }} />
                    {(i === 0 || i === 6 || i === 13) && <span style={{ fontSize: 9, color: "var(--ink-4)" }}>{dayLabel}</span>}
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ padding: "10px 16px 14px" }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 7 }}>{lang === "en" ? "Recently added" : "Recién registrados"}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 12 }}>
              {recentlyAdded.map(({ type, item }, i) => (
                <GoLink key={item.id} route={{ name: type === "persona" ? "person" : "entity", id: item.id }} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", cursor: "pointer", animation: "slideUp .3s ease-out both", animationDelay: (100 + i * 40) + "ms" }}>
                  {type === "persona"
                    ? <div className="av-circle" style={{ background: item.color, width: 26, height: 26, fontSize: 9, flexShrink: 0 }}>{initials(fullName(item))}</div>
                    : <div style={{ width: 26, height: 26, borderRadius: 7, background: "var(--accent-50)", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon name="building" size={12} /></div>
                  }
                  <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {type === "persona" ? fullName(item) : item.name}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--accent)", background: "var(--accent-50)", padding: "1px 6px", borderRadius: 5, flexShrink: 0, fontWeight: 700 }}>
                    #{window.getUID ? window.getUID(item.id) : item.id}
                  </span>
                </GoLink>
              ))}
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--ink-4)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 9 }}>{lang === "en" ? "Top cities" : "Top ciudades"}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5px 14px" }}>
              {topCities.map(([city, count], i) => (
                <div key={city} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ height: 5, borderRadius: 3, background: "linear-gradient(90deg, var(--accent), #818cf8)", width: Math.max(4, Math.round(count / maxCity * 50)), flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, color: "var(--ink-2)", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{city}</span>
                  <span style={{ fontSize: 11, color: "var(--ink-4)" }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row: Map + Upcoming + Birthdays */}
      <div className="dash-grid-map" style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 16, marginBottom: 16 }}>
        <div className="card" style={{ animation: "slideUp .35s ease-out .25s both" }}>
          <div className="card-head">
            <div className="card-title">{t.home.coverageMap}</div>
            <div className="card-meta">{personas.length + entities.length} {lang === "en" ? "records" : "registros"}</div>
          </div>
          <div style={{ height: 268 }}>
            <MiniMap personas={personas} entities={entities} go={go} />
          </div>
        </div>

        <div className="card" style={{ animation: "slideUp .35s ease-out .3s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Next 30 days" : "Próximos 30 días"}</div>
            <GoLink route={{ name: "calendar" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>{lang === "en" ? "Calendar →" : "Calendario →"}</GoLink>
          </div>
          {upcomingProjects.length === 0 && upcomingTasks.length === 0
            ? <div className="empty" style={{ padding: "32px 0", fontSize: 12 }}>{lang === "en" ? "No upcoming events" : "Sin eventos próximos"}</div>
            : <div>
              {upcomingProjects.map((pr, i) => {
                const pt = getProjType(pr.type);
                const daysUntil = Math.round((new Date(pr.dateStart + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000);
                return (
                  <GoLink key={pr.id} route={{ name: "project", id: pr.id }} className="hover-row" style={{ animationDelay: (i * 50) + "ms" }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: pt.color + "18", display: "grid", placeItems: "center", fontSize: 15, flexShrink: 0 }}>{pt.emoji}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pr.name}</div>
                      <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{fmtDate(pr.dateStart, lang)}</div>
                    </div>
                    <span className="day-badge" style={{ background: pt.color + "15", color: pt.color }}>{daysUntil === 0 ? (lang === "en" ? "Today" : "Hoy") : "+" + daysUntil + "d"}</span>
                  </GoLink>
                );
              })}
              {upcomingTasks.map((tk, i) => {
                let ownerName = "";
                for (const [pid, tasks] of Object.entries(data.tasks || {})) {
                  if (tasks.some(t => t.id === tk.id)) {
                    const p = personas.find(p => p.id === pid);
                    if (p) ownerName = p.first;
                    break;
                  }
                }
                const daysUntil = Math.round((new Date(tk.due + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000);
                return (
                  <div key={tk.id} className="hover-row" style={{ animationDelay: ((upcomingProjects.length + i) * 50) + "ms" }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: "#f59e0b18", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon name="check" size={13} /></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tk.text}</div>
                      {ownerName && <div style={{ fontSize: 11, color: "var(--ink-3)" }}>{ownerName}</div>}
                    </div>
                    <span className="day-badge" style={{ background: "#f59e0b15", color: "#f59e0b" }}>+{daysUntil}d</span>
                  </div>
                );
              })}
            </div>
          }
        </div>

        <div className="card" style={{ animation: "slideUp .35s ease-out .35s both" }}>
          <div className="card-head"><div className="card-title">{t.home.upcomingBdays}</div></div>
          {bdays.length === 0
            ? <div className="empty" style={{ padding: "32px 0", fontSize: 12 }}>{lang === "en" ? "No birthdays registered" : "Sin cumpleaños registrados"}</div>
            : bdays.map(({ p, dt, diff }, i) => (
              <GoLink key={p.id} route={{ name: "person", id: p.id }} className="hover-row" style={{ animationDelay: (i * 60) + "ms" }}>
                <div className="av-circle" style={{ background: p.color, flexShrink: 0 }}>{initials(fullName(p))}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fullName(p)}</div>
                  <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{dt.toLocaleDateString(lang === "en" ? "en-US" : "es-ES", { day: "numeric", month: "short" })}</div>
                </div>
                <span className="day-badge" style={{ background: diff === 0 ? "#ef444415" : diff <= 7 ? "#f59e0b15" : "var(--bg-soft)", color: diff === 0 ? "var(--bad)" : diff <= 7 ? "#f59e0b" : "var(--ink-3)" }}>
                  {diff === 0 ? (lang === "en" ? "Today" : "Hoy") : "+" + diff + "d"}
                </span>
              </GoLink>
            ))
          }
        </div>
      </div>

      {/* Row: Recent contacts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16 }}>
        <div className="card" style={{ animation: "slideUp .35s ease-out .4s both" }}>
          <div className="card-head">
            <div className="card-title">{lang === "en" ? "Recent contacts" : "Contactos recientes"}</div>
            <GoLink route={{ name: "personas" }} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }}>{lang === "en" ? "View all →" : "Ver todos →"}</GoLink>
          </div>
          <div>
            {recentPersonas.map((p, i) => {
              const stage = stages.find(s => s.id === stageOf(p));
              return (
                <GoLink key={p.id} route={{ name: "person", id: p.id }} className="hover-row" style={{ animationDelay: (i * 40) + "ms" }}>
                  <div className="av-circle" style={{ background: p.color, flexShrink: 0 }}>{initials(fullName(p))}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{fullName(p)}</div>
                    <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{fmtRole(p.role, t)}{p.city ? " · " + p.city : ""}</div>
                  </div>
                  {stage && <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: stage.color + "14", color: stage.color, whiteSpace: "nowrap", flexShrink: 0 }}>{window.stageLabel ? window.stageLabel(stage.id, lang) : stage.label}</span>}
                  <div className="mono" style={{ fontSize: 10.5, color: "var(--ink-4)", flexShrink: 0, minWidth: 60, textAlign: "right" }}>{fmtDate(p.lastContact, lang)}</div>
                </GoLink>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

window.Home = Home;
