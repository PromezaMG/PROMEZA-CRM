// PROMEZA CRM — Personas list + Entities list (with CSV export + import)

// ─── CSV parser (handles quoted fields) ───
const parseCSV = (text) => {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const parse = (line) => {
    const cols = [];
    let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && !inQ) { inQ = true; }
      else if (c === '"' && inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"' && inQ) { inQ = false; }
      else if (c === ',' && !inQ) { cols.push(cur.trim()); cur = ""; }
      else cur += c;
    }
    cols.push(cur.trim());
    return cols;
  };
  const headers = parse(lines[0]).map(h => h.toLowerCase().trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const vals = parse(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] || ""; });
    rows.push(obj);
  }
  return { headers, rows };
};

// ─── Parse file to rows (CSV or XLSX) — reads ALL sheets ───
const parseFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "csv") {
    reader.onload = (e) => {
      try { resolve(parseCSV(e.target.result)); }
      catch (err) { reject(err); }
    };
    reader.readAsText(file, "UTF-8");
  } else if (ext === "xlsx" || ext === "xls") {
    reader.onload = async (e) => {
      try {
        // SheetJS no viene con la pagina: se baja la primera vez que se importa
        // un Excel, para que entrar al CRM sea mas rapido (sobre todo en el movil).
        if (!window.XLSX && window.cargarSheetJS) await window.cargarSheetJS();
        if (!window.XLSX) throw new Error("No se pudo cargar el lector de Excel. Revisa la conexion.");
        const wb = XLSX.read(e.target.result, { type: "array" });
        const allRows = [];
        for (const sheetName of wb.SheetNames) {
          const ws = wb.Sheets[sheetName];
          const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          if (raw.length < 2) continue;
          if (!raw[0].some(cell => String(cell).trim())) continue; // skip fully empty header row
          const rawHeaders = raw[0].map(h => String(h).toLowerCase().trim());
          // Detect "A-B type": has "name" col without "first name", unnamed col right after = last name
          const nameIdx = rawHeaders.indexOf("name");
          const useUnnamedAsLastName = nameIdx >= 0
            && !rawHeaders.includes("first name")
            && !rawHeaders.some(h => h === "last name")
            && nameIdx + 1 < rawHeaders.length
            && rawHeaders[nameIdx + 1] === "";
          for (const rawRow of raw.slice(1)) {
            const obj = {};
            // First occurrence wins — prevents empty/repeated header keys from overwriting real data
            rawHeaders.forEach((h, i) => {
              if (h && !Object.prototype.hasOwnProperty.call(obj, h)) {
                obj[h] = String(rawRow[i] || "").trim();
              }
            });
            // Inject last name from the unnamed column that follows "name" in A-B type sheets
            if (useUnnamedAsLastName && String(rawRow[nameIdx + 1] || "").trim()) {
              obj["last name"] = String(rawRow[nameIdx + 1] || "").trim();
            }
            if (Object.values(obj).some(v => v)) allRows.push(obj);
          }
        }
        resolve({ headers: [], rows: allRows });
      } catch (err) { reject(err); }
    };
    reader.readAsArrayBuffer(file);
  } else {
    reject(new Error("Formato no soportado. Usa .csv, .xlsx o .xls"));
  }
});

// ─── Column matcher ───
const findCol = (rowObj, aliases) => {
  const keys = Object.keys(rowObj);
  for (const alias of aliases) {
    const match = keys.find(k => k === alias || k.replace(/[^a-z0-9]/g, "") === alias.replace(/[^a-z0-9]/g, ""));
    if (match !== undefined) return rowObj[match] || "";
  }
  return "";
};

// ─── Import Modal ───
const ImportModal = ({ type, lang, onClose, onImport }) => {
  const [dragging, setDragging] = React.useState(false);
  const [preview, setPreview] = React.useState(null);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef();

  const isPersona = type === "personas";

  const mapPersonaRow = (row, idx, totalExisting) => {
    const first = findCol(row, ["nombre", "first name", "name", "first", "given name"]);
    const last = findCol(row, ["apellido", "last name", "last", "surname"]);
    if (!first && !last) return null;
    const palette = ["#2F6BFF", "#0E7C66", "#B45309", "#7C3AED", "#BE185D", "#0369A1", "#15803D"];
    const color = palette[((first.charCodeAt(0) || 0)) % palette.length];
    const ig = findCol(row, ["instagram"]);
    const fb = findCol(row, ["facebook"]);
    const tiktok = findCol(row, ["tiktok"]);
    const x = findCol(row, ["x", "twitter"]);
    const tagsRaw = findCol(row, ["etiquetas", "tags", "labels"]);
    const tagsList = tagsRaw ? tagsRaw.split(/[,;|]/).map(s => s.trim()).filter(Boolean) : [];
    // Personal phone first, then church/additional phone
    const phone1 = findCol(row, ["personal telephone", "teléfono", "telefono", "phone", "celular", "móvil", "movil", "telephone"]);
    const phone2 = findCol(row, ["church telephone", "church phone"]);
    const phones = [];
    if (phone1) phones.push({ value: phone1, label: "Personal" });
    if (phone2) phones.push({ value: phone2, label: "Iglesia" });
    // Primary email then secondary
    const email1 = findCol(row, ["email", "correo", "e-mail"]);
    const email2 = findCol(row, ["email 2", "email2", "correo 2", "correo2"]);
    const emails = [];
    if (email1) emails.push({ value: email1, label: "Personal" });
    if (email2) emails.push({ value: email2, label: "Alternativo" });
    return {
      id: "p" + (totalExisting + idx + 1),
      first,
      last,
      role: findCol(row, ["cargo", "role", "puesto", "title", "position"]) || "otro",
      roleOther: "",
      email: email1,
      phone: phone1,
      phones,
      emails,
      address: findCol(row, ["dirección", "direccion", "home address", "address"]),
      zip: findCol(row, ["zip code", "zip", "código postal", "codigo postal"]),
      city: findCol(row, ["ciudad", "city"]),
      state: findCol(row, ["estado/provincia", "state", "provincia"]),
      country: findCol(row, ["país", "pais", "country"]) || "USA",
      lat: 0, lng: 0,
      website: findCol(row, ["sitio web", "web", "website"]),
      social: { ig, fb, tiktok, x },
      entities: [],
      tags: tagsList,
      language: findCol(row, ["idioma", "language"]) || "es",
      status: "activo",
      stage: findCol(row, ["etapa pipeline", "etapa", "stage", "pipeline"]) || "activo",
      source: findCol(row, ["fuente", "source", "origen"]),
      nextAction: findCol(row, ["próxima acción", "proxima accion", "next action", "proximaaccion"]),
      birthday: findCol(row, ["cumpleaños", "cumpleanios", "birthday"]),
      lastContact: findCol(row, ["último contacto", "ultimo contacto", "last contact"]),
      color,
    };
  };

  const mapEntityRow = (row, idx, totalExisting) => {
    // "church name" takes priority over generic "name" so person rows don't become entities
    const name = findCol(row, ["church name", "nombre", "entidad", "name"]);
    if (!name) return null;
    const ig = findCol(row, ["instagram"]);
    const fb = findCol(row, ["facebook"]);
    const tiktok = findCol(row, ["tiktok"]);
    const x = findCol(row, ["x", "twitter"]);
    const tagsRaw = findCol(row, ["etiquetas", "tags"]);
    const sizeRaw = findCol(row, ["members", "tamaño", "tamano", "size", "miembros"]);
    return {
      id: "e" + (totalExisting + idx + 1),
      name,
      type: findCol(row, ["tipo", "type"]) || "iglesia",
      email: findCol(row, ["email", "correo"]),
      phone: findCol(row, ["church telephone", "teléfono", "telefono", "telephone", "phone"]),
      address: findCol(row, ["adress church", "address church", "dirección", "direccion", "address"]),
      zip: findCol(row, ["zip code", "zip", "código postal", "codigo postal"]),
      city: findCol(row, ["ciudad", "city"]),
      state: findCol(row, ["estado/provincia", "state", "provincia"]),
      country: findCol(row, ["país", "pais", "country"]) || "USA",
      lat: 0, lng: 0,
      website: findCol(row, ["sitio web", "web", "website"]),
      social: { ig, fb, tiktok, x },
      size: sizeRaw ? parseInt(sizeRaw) || null : null,
      founded: findCol(row, ["año fundación", "ano fundacion", "founded", "fundacion"]),
      parent: null,
      tags: tagsRaw ? tagsRaw.split(/[,;|]/).map(s => s.trim()).filter(Boolean) : [],
      phones: [],
      emails: [],
      schedule: [],
    };
  };

  const handleFile = async (file) => {
    setError("");
    setPreview(null);
    setLoading(true);
    try {
      const { rows } = await parseFile(file);
      const mapped = rows
        .map((r, i) => isPersona ? mapPersonaRow(r, i, 0) : mapEntityRow(r, i, 0))
        .filter(Boolean);
      if (!mapped.length) throw new Error("No se encontraron registros válidos. Revisa que el archivo tenga columnas Nombre/Apellido.");
      setPreview({ file, rows: mapped });
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const confirm = () => {
    if (preview) onImport(preview.rows);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const label = isPersona ? "Contactos" : "Entidades";

  return (
    <div className="modal-veil" onClick={onClose}>
      <div className="modal" style={{ width: "min(520px,100%)" }} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ fontWeight: 600, fontSize: 16 }}>
            <Icon name="upload" /> Importar {label}
          </div>
          <button className="icon-btn" onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="modal-body">
          <div style={{ background: "var(--accent-50)", border: "1px solid var(--accent-100)", borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.6 }}>
            <strong>Columnas reconocidas automáticamente:</strong><br />
            {isPersona
              ? "Nombre/First Name/Name, Apellido/Last Name, Title/Cargo, Email, Email 2, Personal Telephone/Teléfono, Church Telephone, Dirección, ZIP/Zip Code, Ciudad/City, State, Country, Church Name, Instagram, Facebook, TikTok, Etiquetas, Cumpleaños, Etapa Pipeline"
              : "Church Name/Nombre, Tipo, Email, Church Telephone/Teléfono, Dirección, ZIP/Zip Code, Ciudad, State, Country, Members/Tamaño, Website, Etiquetas"
            }
          </div>

          <div
            onClick={() => inputRef.current && inputRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            style={{
              border: "2px dashed " + (dragging ? "var(--accent)" : "var(--line)"),
              borderRadius: 10, padding: "32px 20px", textAlign: "center",
              cursor: "pointer", background: dragging ? "var(--accent-50)" : "var(--bg-soft)",
              transition: "all .15s",
            }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {loading ? "Procesando…" : "Arrastra tu archivo aquí"}
            </div>
            <div style={{ fontSize: 12, color: "var(--ink-3)" }}>o haz clic para seleccionar · CSV, XLSX o XLS</div>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              style={{ display: "none" }}
              onChange={e => e.target.files[0] && handleFile(e.target.files[0])}
            />
          </div>

          {error && (
            <div className="auth-error" style={{ marginTop: 12 }}>
              <Icon name="alert" size={14} /> {error}
            </div>
          )}

          {preview && (
            <div style={{ marginTop: 14, padding: "12px 14px", background: "var(--t-good)", border: "1px solid #bbf7d0", borderRadius: 8 }}>
              <div style={{ fontWeight: 600, color: "#166534", marginBottom: 6 }}>
                ✓ {preview.rows.length} {label.toLowerCase()} listas para importar
              </div>
              <div style={{ fontSize: 12, color: "#166534" }}>
                Archivo: <strong>{preview.file.name}</strong>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: "var(--ink-3)" }}>
                Primeros registros: {preview.rows.slice(0, 3).map(r => isPersona ? (r.first + " " + r.last) : r.name).join(" · ")}
                {preview.rows.length > 3 && " ···"}
              </div>
            </div>
          )}
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!preview} onClick={confirm}>
            <Icon name="check" /> Importar {preview ? preview.rows.length : ""} {label.toLowerCase()}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Shared filter field helpers ───
const FField = ({ label, children }) => (
  <div className="field" style={{ marginBottom: 0 }}>
    <label style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".05em", color: "var(--ink-3)", fontWeight: 600 }}>{label}</label>
    {children}
  </div>
);

// Row click: Ctrl/⌘+click or middle-click opens the profile in a NEW TAB (via the
// hash URL); a plain click navigates in place.
const openRoute = (e, go, r) => {
  if (e && (e.ctrlKey || e.metaKey || e.button === 1)) {
    if (e.preventDefault) e.preventDefault();
    const hash = window.PROMEZA_HASH ? window.PROMEZA_HASH(r) : "";
    try { window.open(location.pathname + location.search + hash, "_blank"); } catch (_) { go(r); }
  } else if (!e || e.button === 0 || e.button === undefined) {
    go(r);
  }
};

// Remember Contactos filters across navigation: entering a profile and pressing
// Back restores the same filter / search / page instead of resetting to the full list.
const _personasFilters = {};

const PersonasList = ({ t, lang, data, go, route, onImportPersonas, globalQ = "", onBulkDelete, onBulkUpdateStatus, onBulkAddTag, onBulkAddTask, segments, onAddSegment, onDeleteSegment, users, currentUser }) => {
  const F = _personasFilters;
  const [role, setRole] = React.useState(Array.isArray(F.role) ? F.role : []); // multi-select role keys; [] = all
  const [issue, setIssue] = React.useState(F.issue !== undefined ? F.issue : false);
  const [genderF, setGenderF] = React.useState(F.genderF !== undefined ? F.genderF : "all");
  const [country, setCountry] = React.useState(F.country !== undefined ? F.country : "all");
  const [stateFilter, setStateFilter] = React.useState(F.stateFilter !== undefined ? F.stateFilter : "");
  const [status, setStatus] = React.useState(F.status !== undefined ? F.status : "all");
  const [stageFilter, setStageFilter] = React.useState(F.stageFilter !== undefined ? F.stageFilter : "all");
  const [langFilter, setLangFilter] = React.useState(F.langFilter !== undefined ? F.langFilter : "all");
  const [city, setCity] = React.useState(F.city !== undefined ? F.city : "");
  const [countyFilter, setCountyFilter] = React.useState(F.countyFilter !== undefined ? F.countyFilter : "");
  const [zip, setZip] = React.useState(F.zip !== undefined ? F.zip : "");
  const [tagFilter, setTagFilter] = React.useState(F.tagFilter !== undefined ? F.tagFilter : "");
  const [emailFilter, setEmailFilter] = React.useState(F.emailFilter !== undefined ? F.emailFilter : "");
  const [phoneFilter, setPhoneFilter] = React.useState(F.phoneFilter !== undefined ? F.phoneFilter : "");
  const [q, setQ] = React.useState(F.q !== undefined ? F.q : "");
  const [showFilters, setShowFilters] = React.useState(F.showFilters !== undefined ? F.showFilters : false);
  const [showImport, setShowImport] = React.useState(false);
  const [selected, setSelected] = React.useState(new Set());
  const [bulkTag, setBulkTag] = React.useState("");
  const [showBulkTagInput, setShowBulkTagInput] = React.useState(false);
  const [showBulkTaskForm, setShowBulkTaskForm] = React.useState(false);
  const [bulkTaskText, setBulkTaskText] = React.useState("");
  const [bulkTaskDue, setBulkTaskDue] = React.useState("");
  const [bulkTaskAssignee, setBulkTaskAssignee] = React.useState("");
  const [savingSegment, setSavingSegment] = React.useState(false);
  const [segmentName, setSegmentName] = React.useState("");
  const [page, setPage] = React.useState(F.page !== undefined ? F.page : 0);
  const PAGE_SIZE = 100;

  // Persist filters so they survive entering a profile and pressing Back.
  React.useEffect(() => {
    Object.assign(_personasFilters, { issue, genderF, role, country, stateFilter, status, stageFilter, langFilter, city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q, page, showFilters });
  }, [issue, genderF, role, country, stateFilter, status, stageFilter, langFilter, city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q, page, showFilters]);

  const countries = React.useMemo(() => ["all", ...new Set(data.personas.map(p => p.country).filter(Boolean))], [data.personas]);

  const STATE_NORM = {"Giorgia":"Georgia","IDAHO":"Idaho","Idaho":"Idaho","Miami":"Florida","m":null,"USA":null,"FL":"Florida","CA":"California","TX":"Texas","NY":"New York","GA":"Georgia","PA":"Pennsylvania","OH":"Ohio","IL":"Illinois","MI":"Michigan","NJ":"New Jersey","NC":"North Carolina","VA":"Virginia","WA":"Washington","AZ":"Arizona","TN":"Tennessee","MO":"Missouri","MD":"Maryland","WI":"Wisconsin","MN":"Minnesota","CO":"Colorado","AL":"Alabama","SC":"South Carolina","LA":"Louisiana","KY":"Kentucky","OR":"Oregon","OK":"Oklahoma","CT":"Connecticut","UT":"Utah","NV":"Nevada","AR":"Arkansas","MS":"Mississippi","KS":"Kansas","NM":"New Mexico","NE":"Nebraska","WV":"West Virginia","ID":"Idaho","HI":"Hawaii","NH":"New Hampshire","ME":"Maine","RI":"Rhode Island","MT":"Montana","DE":"Delaware","SD":"South Dakota","ND":"North Dakota","AK":"Alaska","VT":"Vermont","WY":"Wyoming","DC":"District of Columbia"};
  const normState = (s) => { if (!s) return null; const n = STATE_NORM[s]; return n === undefined ? s : n; };
  const states = React.useMemo(() => [...new Set(data.personas.map(p => normState(p.state)).filter(Boolean))].sort(), [data.personas]);
  const roles = ["all", ...Object.keys(t.roles)];

  const stageOf = (p) => p.stage || (p.status === "inactivo" ? "inhabilitado" : "activo");

  const rows = React.useMemo(() => data.personas.filter(p => {
    if (issue && !(window.hasContactIssue && window.hasContactIssue(p))) return false;
    if (genderF !== "all" && (p.gender || "") !== genderF) return false;
    if (role.length) { const pr = (p.roles && p.roles.length) ? p.roles : (p.role ? [p.role] : []); if (!role.some(r => pr.includes(r))) return false; }
    if (country !== "all" && p.country !== country) return false;
    if (stateFilter && !(normState(p.state) || "").toLowerCase().includes(stateFilter.toLowerCase())) return false;
    if (status !== "all" && p.status !== status) return false;
    if (stageFilter !== "all" && stageOf(p) !== stageFilter) return false;
    if (langFilter !== "all" && p.language !== langFilter) return false;
    if (city && !(p.city || "").toLowerCase().includes(city.toLowerCase())) return false;
    if (countyFilter && !(p.county || "").toLowerCase().includes(countyFilter.toLowerCase())) return false;
    if (zip && !(p.zip || "").toLowerCase().includes(zip.toLowerCase())) return false;
    if (tagFilter && !(p.tags || []).some(tg => tg.toLowerCase().includes(tagFilter.toLowerCase()))) return false;
    const norm = s => (s || "").toLowerCase();
    const allEmails = [(p.email||""), ...(p.emails||[]).map(e => e.value||"")].join(" ").toLowerCase();
    const allPhones = [(p.phone||""), ...(p.phones||[]).map(ph => ph.value||"")].join(" ").toLowerCase();
    if (emailFilter && !allEmails.includes(emailFilter.toLowerCase())) return false;
    if (phoneFilter && !allPhones.includes(phoneFilter.toLowerCase())) return false;
    const checkQ = (query) => {
      if (!query) return true;
      const sq = query.trim().toLowerCase();
      // Phone search: compare digits only so "(562) 209-9991", "562-209-9991",
      // "5622099991" all match regardless of how the number is stored.
      const qDigits = sq.replace(/\D/g, "");
      if (qDigits.length >= 7 && allPhones.replace(/\D/g, "").includes(qDigits)) return true;
      const stripped = sq.replace(/^#/, "");
      if (/^\d+$/.test(stripped)) return (p.uid || "").startsWith(stripped);
      const searchStr = [
        norm(p.first), norm(p.last),
        allEmails, allPhones,
        norm(p.city), norm(p.county), norm(p.state), norm(p.country),
        norm(p.role), (p.roles||[]).map(norm).join(" "),
        (p.tags||[]).map(norm).join(" "),
      ].join(" ");
      const words = sq.split(/\s+/).filter(Boolean);
      return searchStr.includes(sq) || words.every(w => searchStr.includes(w));
    };
    if (!checkQ(q) || !checkQ(globalQ)) return false;
    return true;
  }).sort((a, b) => { const fa = fullName(a), fb = fullName(b); if (!fa && !fb) return 0; if (!fa) return 1; if (!fb) return -1; return window.nameCmp(fa, fb); }), [data.personas, issue, genderF, role, country, stateFilter, status, stageFilter, langFilter, city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q, globalQ]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeFilters = [issue, genderF !== "all", role.length > 0, country !== "all", stateFilter, status !== "all", stageFilter !== "all", langFilter !== "all", city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q].filter(Boolean).length;

  // Reset to page 0 whenever any filter or search changes
  React.useEffect(() => { setPage(0); }, [issue, genderF, role, country, stateFilter, status, stageFilter, langFilter, city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q, globalQ]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply a preset coming from the Home KPIs (e.g. "Por revisar"). Runs when the
  // route preset changes; resets filters then applies the requested one so the
  // list actually narrows instead of showing everyone.
  React.useEffect(() => {
    const preset = route && route.preset;
    if (!preset) return;
    setRole([]); setCountry("all"); setStateFilter(""); setStatus("all"); setStageFilter("all"); setLangFilter("all");
    setCity(""); setCountyFilter(""); setZip(""); setTagFilter(""); setEmailFilter(""); setPhoneFilter(""); setQ("");
    setIssue(false); setGenderF("all"); setPage(0);
    if (preset === "revisar") setIssue(true);
    else if (preset === "activos") setStageFilter("activo");
    else if (preset === "inhabilitados") setStageFilter("inhabilitado");
  }, [route && route.preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const totalPages = Math.ceil(rows.length / PAGE_SIZE);
  const pageRows = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const clearFilters = () => {
    setIssue(false); setGenderF("all");
    setRole([]); setCountry("all"); setStateFilter(""); setStatus("all"); setStageFilter("all"); setLangFilter("all");
    setCity(""); setCountyFilter(""); setZip(""); setTagFilter(""); setEmailFilter(""); setPhoneFilter(""); setQ("");
  };

  const currentFilters = { issue, genderF, role, country, stateFilter, status, stageFilter, langFilter, city, countyFilter, zip, tagFilter, emailFilter, phoneFilter, q };
  const loadSegment = (seg) => {
    const f = seg.filters;
    setIssue(f.issue || false); setGenderF(f.genderF || "all");
    setRole(Array.isArray(f.role) ? f.role : []); setCountry(f.country || "all"); setStateFilter(f.stateFilter || ""); setStatus(f.status || "all");
    setStageFilter(f.stageFilter || "all"); setLangFilter(f.langFilter || "all");
    setCity(f.city || ""); setCountyFilter(f.countyFilter || ""); setZip(f.zip || ""); setTagFilter(f.tagFilter || "");
    setEmailFilter(f.emailFilter || ""); setPhoneFilter(f.phoneFilter || ""); setQ(f.q || "");
    setShowFilters(true);
  };
  const doSaveSegment = () => {
    if (!segmentName.trim()) return;
    onAddSegment && onAddSegment({ name: segmentName.trim(), filters: currentFilters });
    setSegmentName(""); setSavingSegment(false);
  };

  const entityById = React.useMemo(() => Object.fromEntries(data.entities.map(e => [e.id, e])), [data.entities]);

  const toggleSelect = (e, id) => {
    e.stopPropagation();
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelected(selected.size === rows.length ? new Set() : new Set(rows.map(p => p.id)));
  };

  const doExportCSV = () => {
    const headers = [
      { key: "id", label: "ID" },
      { key: "nombre", label: "Nombre" },
      { key: "apellido", label: "Apellido" },
      { key: "cargo", label: "Cargo" },
      { key: "email", label: "Email" },
      { key: "telefono", label: "Teléfono" },
      { key: "direccion", label: "Dirección" },
      { key: "zip", label: "ZIP" },
      { key: "ciudad", label: "Ciudad" },
      { key: "condado", label: "Condado" },
      { key: "estado", label: "Estado/Provincia" },
      { key: "pais", label: "País" },
      { key: "web", label: "Sitio web" },
      { key: "instagram", label: "Instagram" },
      { key: "facebook", label: "Facebook" },
      { key: "tiktok", label: "TikTok" },
      { key: "x", label: "X (Twitter)" },
      { key: "entidades", label: "Entidades vinculadas" },
      { key: "etiquetas", label: "Etiquetas" },
      { key: "idioma", label: "Idioma" },
      { key: "statusReg", label: "Estado" },
      { key: "etapa", label: "Etapa Pipeline" },
      { key: "fuente", label: "Fuente" },
      { key: "proximaAccion", label: "Próxima acción" },
      { key: "cumpleanos", label: "Cumpleaños" },
      { key: "ultimoContacto", label: "Último contacto" },
    ];
    const stageLabel = (id) => window.stageLabel ? window.stageLabel(id, lang) : ((window.PIPELINE_STAGES || []).find(s => s.id === id)?.label || id || "");
    const sourceLabel = (id) => (window.CONTACT_SOURCES || []).find(s => s.id === id)?.label || id || "";
    // Export selected rows if any are checked; otherwise all filtered rows.
    const exportRows = selected.size > 0 ? rows.filter(p => selected.has(p.id)) : rows;
    const csvRows = exportRows.map(p => ({
      id: p.id,
      nombre: p.first,
      apellido: p.last,
      cargo: (p.roles && p.roles.length)
        ? p.roles.map(r => t.roles[r] || r).join(", ")
        : (p.role === "otro" ? (p.roleOther || "Otro") : (t.roles[p.role] || p.role)),
      email: p.email,
      telefono: p.phone,
      direccion: p.address,
      zip: p.zip,
      ciudad: p.city,
      condado: p.county,
      estado: p.state,
      pais: p.country,
      web: p.website,
      instagram: p.social && p.social.ig,
      facebook: p.social && p.social.fb,
      tiktok: p.social && p.social.tiktok,
      x: p.social && p.social.x,
      entidades: (p.entities || []).map(le => entityById[le.id] ? entityById[le.id].name : "").filter(Boolean).join(" | "),
      etiquetas: (p.tags || []).join(", "),
      idioma: p.language,
      statusReg: p.status,
      etapa: stageLabel(p.stage || (p.status === "inactivo" ? "inhabilitado" : "activo")),
      fuente: sourceLabel(p.source),
      proximaAccion: p.nextAction,
      cumpleanos: p.birthday,
      ultimoContacto: p.lastContact,
    }));
    exportCSV("promeza-personas-" + new Date().toISOString().slice(0, 10) + ".csv", headers, csvRows);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t.nav.personas}</h1>
          <div className="page-sub">
            {rows.length} {t.common.count.toLowerCase()}
            {activeFilters > 0 && <span style={{ color: "var(--accent)", fontWeight: 600 }}> · {activeFilters} {lang === "es" ? "filtros activos" : "active filters"}</span>}
          </div>
        </div>
        <div className="page-actions">
          <button className={"btn" + (showFilters || activeFilters > 0 ? " btn-primary" : "")} onClick={() => setShowFilters(v => !v)}>
            <Icon name="filter" /> {lang === "es" ? "Filtrar" : "Filter"}{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </button>
          <button className="btn" onClick={doExportCSV} title={selected.size > 0 ? (lang === "es" ? `Exportar ${selected.size} seleccionadas` : `Export ${selected.size} selected`) : (lang === "es" ? `Exportar ${rows.length} de ${data.personas.length} personas` : `Export ${rows.length} of ${data.personas.length} people`)}>
            <Icon name="download" /> {t.common.exportCSV}{selected.size > 0 ? ` (${selected.size})` : (rows.length < data.personas.length ? ` (${rows.length})` : "")}
          </button>
          <button className="btn" onClick={() => setShowImport(true)}>
            <Icon name="upload" /> Importar
          </button>
          <button className="btn btn-primary" onClick={() => go({ name: "new-person" })}>
            <Icon name="plus" /> {t.nav.newPerson}
          </button>
        </div>
      </div>

      {issue && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "9px 14px", background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 8, fontSize: 13 }}>
          <Icon name="alert" size={15} />
          <span style={{ flex: 1, fontWeight: 600, color: "var(--t-amb-ink)" }}>
            {lang === "es" ? "Mostrando solo contactos por revisar (sin teléfono/correo o con datos con problemas)" : "Showing only contacts to review (missing or problematic contact info)"}
          </span>
          <button className="btn btn-sm" onClick={() => setIssue(false)}>
            <Icon name="x" /> {lang === "es" ? "Ver todos" : "Show all"}
          </button>
        </div>
      )}

      {showFilters && (
        <div className="card" style={{ marginBottom: 12, padding: "16px 20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px 16px", marginBottom: 14 }}>
            <FField label={lang === "es" ? "Buscar (nombre, ciudad…)" : "Search (name, city…)"}>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder={t.placeholders.search} />
            </FField>
            <FField label="Email">
              <input value={emailFilter} onChange={e => setEmailFilter(e.target.value)} placeholder="@gmail.com, nombre…" />
            </FField>
            <FField label={lang === "es" ? "Teléfono" : "Phone"}>
              <input value={phoneFilter} onChange={e => setPhoneFilter(e.target.value)} placeholder="+1 305…" />
            </FField>
            <FField label={lang === "es" ? "Ciudad" : "City"}>
              <input value={city} onChange={e => setCity(e.target.value)} placeholder="Miami, Bogotá…" />
            </FField>
            <FField label={lang === "es" ? "Estado" : "State"}>
              <input value={stateFilter} onChange={e => setStateFilter(e.target.value)} placeholder="Florida, Texas…" />
            </FField>
            <FField label={lang === "es" ? "Condado" : "County"}>
              <input value={countyFilter} onChange={e => setCountyFilter(e.target.value)} placeholder={lang === "es" ? "Ventura, Los Ángeles…" : "Ventura, Los Angeles…"} />
            </FField>
            <FField label="ZIP">
              <input value={zip} onChange={e => setZip(e.target.value)} placeholder="33101…" />
            </FField>
            <FField label={lang === "es" ? "País" : "Country"}>
              <select value={country} onChange={e => setCountry(e.target.value)}>
                {countries.map(c => <option key={c} value={c}>{c === "all" ? (lang === "es" ? "Todos" : "All") : c}</option>)}
              </select>
            </FField>
            <FField label={t.common.language}>
              <select value={langFilter} onChange={e => setLangFilter(e.target.value)}>
                <option value="all">{lang === "es" ? "Todos" : "All"}</option>
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </FField>
            <FField label={lang === "es" ? "Sexo" : "Gender"}>
              <select value={genderF} onChange={e => setGenderF(e.target.value)}>
                <option value="all">{lang === "es" ? "Todos" : "All"}</option>
                <option value="F">{lang === "es" ? "Mujer" : "Female"}</option>
                <option value="M">{lang === "es" ? "Hombre" : "Male"}</option>
                <option value="">{lang === "es" ? "Sin especificar" : "Unspecified"}</option>
              </select>
            </FField>
            <FField label={t.common.tags}>
              <input value={tagFilter} onChange={e => setTagFilter(e.target.value)} placeholder={lang === "es" ? "vip, liderazgo…" : "vip, leadership…"} />
            </FField>
          </div>

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".05em", minWidth: 52 }}>{t.common.role}:</span>
              {roles.map(r => (
                <button key={r} className={"chip " + ((r === "all" ? role.length === 0 : role.includes(r)) ? "on" : "")}
                  onClick={() => { if (r === "all") setRole([]); else setRole(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r]); }}>
                  {r === "all" ? t.common.all : t.roles[r]}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".05em", minWidth: 52 }}>{lang === "en" ? "Stage:" : "Etapa:"}</span>
              <button className={"chip " + (stageFilter === "all" ? "on" : "")} onClick={() => setStageFilter("all")}>{t.common.all}</button>
              {(window.PIPELINE_STAGES || []).map(s => (
                <button key={s.id} onClick={() => setStageFilter(s.id)} style={{
                  padding: "3px 10px", borderRadius: 20, border: "1.5px solid",
                  borderColor: stageFilter === s.id ? s.color : "var(--line)",
                  background: stageFilter === s.id ? s.bg : "transparent",
                  color: stageFilter === s.id ? s.color : "var(--ink-3)",
                  fontFamily: "inherit", fontSize: 12, fontWeight: 500, cursor: "pointer",
                }}>{window.stageLabel ? window.stageLabel(s.id, lang) : s.label}</button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button className="btn btn-sm" onClick={clearFilters} disabled={activeFilters === 0} style={{ opacity: activeFilters === 0 ? 0.4 : 1 }}>
                <Icon name="x" /> {lang === "es" ? "Limpiar" : "Clear"}
              </button>
              {activeFilters > 0 && !savingSegment && (
                <button className="btn btn-sm" onClick={() => setSavingSegment(true)}>
                  <Icon name="plus" /> {lang === "es" ? "Guardar vista" : "Save view"}
                </button>
              )}
              {savingSegment && (
                <div style={{ display: "flex", gap: 6 }}>
                  <input value={segmentName} onChange={e => setSegmentName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && doSaveSegment()}
                    placeholder={lang === "es" ? "Nombre del segmento…" : "Segment name…"}
                    style={{ fontSize: 12, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--line)", fontFamily: "inherit" }} autoFocus />
                  <button className="btn btn-sm btn-primary" disabled={!segmentName.trim()} onClick={doSaveSegment}><Icon name="check" /></button>
                  <button className="btn btn-sm btn-ghost" onClick={() => setSavingSegment(false)}><Icon name="x" /></button>
                </div>
              )}
            </div>
            <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 500 }}>
              <strong style={{ color: "var(--ink-1)" }}>{rows.length}</strong> {lang === "es" ? "de" : "of"} {data.personas.length}
            </span>
          </div>
        </div>
      )}

      {/* Saved segments */}
      {(segments || []).length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 11, color: "var(--ink-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em" }}>
            {lang === "es" ? "Vistas:" : "Views:"}
          </span>
          {(segments || []).map(seg => (
            <div key={seg.id} style={{ display: "flex", alignItems: "center", background: "var(--accent-50)", borderRadius: 20, overflow: "hidden" }}>
              <button onClick={() => loadSegment(seg)} style={{ padding: "3px 10px", background: "none", border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "var(--accent)", fontFamily: "inherit" }}>{seg.name}</button>
              <button onClick={() => onDeleteSegment && onDeleteSegment(seg.id)} style={{ padding: "3px 7px 3px 2px", background: "none", border: "none", cursor: "pointer", color: "var(--ink-4)", fontFamily: "inherit" }}>×</button>
            </div>
          ))}
        </div>
      )}

      {showImport && (
        <ImportModal
          type="personas"
          lang={lang}
          onClose={() => setShowImport(false)}
          onImport={(rows) => {
            const withIds = rows.map((r, i) => ({ ...r, id: "p" + (Date.now() + i) }));
            onImportPersonas(withIds);
            setShowImport(false);
          }}
        />
      )}

      {selected.size === 0 && rows.length > 0 && activeFilters > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", marginBottom: 12, background: "var(--accent-50)", border: "1px solid var(--accent-100)", borderRadius: 10, fontSize: 13 }}>
          <span style={{ color: "var(--ink-2)" }}>
            <strong>{rows.length}</strong> {lang === "es" ? "personas coinciden con los filtros" : "people match the filters"}
          </span>
          <button className="btn btn-sm btn-primary" style={{ marginLeft: "auto" }}
            onClick={() => setSelected(new Set(rows.map(p => p.id)))}>
            <Icon name="check" /> {lang === "es" ? `Seleccionar los ${rows.length}` : `Select all ${rows.length}`}
          </button>
        </div>
      )}

      {selected.size > 0 && (
        <div style={{
          position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: "#0f1530", color: "#fff",
          borderRadius: 12, padding: "12px 20px",
          display: "flex", alignItems: "center", gap: 12,
          boxShadow: "0 8px 32px rgba(0,0,0,0.3)", zIndex: 900,
          flexWrap: "wrap",
        }}>
          <span style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap" }}>{selected.size} {lang === "es" ? "seleccionadas" : "selected"}</span>
          <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.2)" }} />
          <button className="btn btn-sm" style={{ color: "#86efac", borderColor: "rgba(134,239,172,0.4)", background: "transparent" }}
            onClick={() => { onBulkUpdateStatus && onBulkUpdateStatus(selected, { status: "activo" }); setSelected(new Set()); }}>
            <Icon name="check" /> {lang === "es" ? "Activar" : "Activate"}
          </button>
          <button className="btn btn-sm" style={{ color: "#fca5a5", borderColor: "rgba(252,165,165,0.4)", background: "transparent" }}
            onClick={() => { onBulkUpdateStatus && onBulkUpdateStatus(selected, { status: "inactivo" }); setSelected(new Set()); }}>
            <Icon name="x" /> {lang === "es" ? "Inactivar" : "Deactivate"}
          </button>
          {!showBulkTagInput ? (
            <button className="btn btn-sm" style={{ color: "var(--t-amb-line)", borderColor: "rgba(253,230,138,0.4)", background: "transparent" }}
              onClick={() => setShowBulkTagInput(true)}>
              <Icon name="tag" /> {lang === "es" ? "Etiquetar" : "Tag"}
            </button>
          ) : (
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <input
                autoFocus
                value={bulkTag}
                onChange={e => setBulkTag(e.target.value)}
                placeholder={lang === "es" ? "etiqueta…" : "tag…"}
                style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 13, width: 120, fontFamily: "inherit" }}
                onKeyDown={e => {
                  if (e.key === "Enter" && bulkTag.trim()) {
                    onBulkAddTag && onBulkAddTag(selected, bulkTag.trim());
                    setBulkTag(""); setShowBulkTagInput(false); setSelected(new Set());
                  }
                  if (e.key === "Escape") { setShowBulkTagInput(false); setBulkTag(""); }
                }}
              />
              <button className="btn btn-sm" style={{ color: "#fff", borderColor: "rgba(255,255,255,0.3)", background: "transparent" }}
                disabled={!bulkTag.trim()}
                onClick={() => {
                  onBulkAddTag && onBulkAddTag(selected, bulkTag.trim());
                  setBulkTag(""); setShowBulkTagInput(false); setSelected(new Set());
                }}>OK</button>
              <button className="btn btn-sm" style={{ color: "rgba(255,255,255,0.5)", borderColor: "transparent", background: "transparent" }}
                onClick={() => { setShowBulkTagInput(false); setBulkTag(""); }}>
                <Icon name="x" size={13} />
              </button>
            </div>
          )}
          {!showBulkTaskForm ? (
            <button className="btn btn-sm" style={{ color: "#a5b4fc", borderColor: "rgba(165,180,252,0.4)", background: "transparent" }}
              onClick={() => { setShowBulkTaskForm(true); setShowBulkTagInput(false); }}>
              <Icon name="check" /> {lang === "es" ? "Tarea" : "Task"}
            </button>
          ) : (
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <input
                autoFocus
                value={bulkTaskText}
                onChange={e => setBulkTaskText(e.target.value)}
                placeholder={lang === "es" ? "Descripción de la tarea…" : "Task description…"}
                style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 13, width: 200, fontFamily: "inherit" }}
              />
              <input
                type="date"
                value={bulkTaskDue}
                onChange={e => setBulkTaskDue(e.target.value)}
                style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 13, width: 130, fontFamily: "inherit" }}
              />
              {(users || []).length > 0 && (
                <select
                  value={bulkTaskAssignee}
                  onChange={e => setBulkTaskAssignee(e.target.value)}
                  style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 13, fontFamily: "inherit" }}>
                  <option value="" style={{ color: "#000" }}>{lang === "es" ? "Sin asignar" : "Unassigned"}</option>
                  {(users || []).map(u => <option key={u.email} value={u.email} style={{ color: "#000" }}>{u.name}</option>)}
                </select>
              )}
              <button className="btn btn-sm" style={{ color: "#fff", borderColor: "rgba(255,255,255,0.3)", background: "transparent" }}
                disabled={!bulkTaskText.trim()}
                onClick={() => {
                  if (!bulkTaskText.trim()) return;
                  const today = new Date().toISOString().slice(0, 10);
                  selected.forEach(pid => {
                    onBulkAddTask && onBulkAddTask(pid, {
                      id: "t" + Date.now() + Math.random().toString(36).slice(2, 6),
                      text: bulkTaskText.trim(), due: bulkTaskDue, done: false,
                      createdAt: today, assignedTo: bulkTaskAssignee || null,
                    });
                  });
                  setBulkTaskText(""); setBulkTaskDue(""); setBulkTaskAssignee("");
                  setShowBulkTaskForm(false); setSelected(new Set());
                }}>
                <Icon name="check" /> {lang === "es" ? `Asignar a ${selected.size}` : `Assign to ${selected.size}`}
              </button>
              <button className="btn btn-sm" style={{ color: "rgba(255,255,255,0.5)", borderColor: "transparent", background: "transparent" }}
                onClick={() => { setShowBulkTaskForm(false); setBulkTaskText(""); }}>
                <Icon name="x" size={13} />
              </button>
            </div>
          )}
          <button className="btn btn-sm" style={{ color: "#fca5a5", borderColor: "rgba(252,165,165,0.4)", background: "transparent" }}
            onClick={() => { onBulkDelete && onBulkDelete(selected); setSelected(new Set()); }}>
            <Icon name="trash" /> {lang === "es" ? "Eliminar" : "Delete"}
          </button>
          <button className="btn btn-sm" style={{ color: "rgba(255,255,255,0.45)", borderColor: "transparent", background: "transparent" }}
            onClick={() => { setSelected(new Set()); setShowBulkTaskForm(false); setShowBulkTagInput(false); }}>
            <Icon name="x" />
          </button>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 32, paddingRight: 0 }}>
                <input
                  type="checkbox"
                  checked={rows.length > 0 && selected.size === rows.length}
                  ref={el => { if (el) el.indeterminate = selected.size > 0 && selected.size < rows.length; }}
                  onChange={toggleSelectAll}
                  style={{ cursor: "pointer" }}
                />
              </th>
              <th style={{ width: 280 }}>{t.common.profile}</th>
              <th>{t.common.role}</th>
              <th>{t.common.relatedEntities}</th>
              <th>{t.common.contact}</th>
              <th>{t.common.address}</th>
              <th>{t.common.tags}</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map(p => (
              <tr key={p.id} onClick={(e) => openRoute(e, go, { name: "person", id: p.id })}
                onAuxClick={(e) => openRoute(e, go, { name: "person", id: p.id })}
                title={lang === "es" ? "Ctrl/⌘+clic para abrir en pestaña nueva" : "Ctrl/⌘+click to open in a new tab"}
                style={{ background: selected.has(p.id) ? "var(--accent-50)" : undefined }}>
                <td style={{ paddingRight: 0 }} onClick={e => toggleSelect(e, p.id)}>
                  <input
                    type="checkbox"
                    checked={selected.has(p.id)}
                    onChange={() => {}}
                    style={{ cursor: "pointer" }}
                  />
                </td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="av-circle" style={{ background: p.color }}>{initials(fullName(p))}</div>
                    <div style={{ minWidth: 0 }}>
                      <a href={window.PROMEZA_HASH ? window.PROMEZA_HASH({ name: "person", id: p.id }) : "#"}
                        onClick={(e) => { e.stopPropagation(); if (e.ctrlKey || e.metaKey) return; e.preventDefault(); go({ name: "person", id: p.id }); }}
                        onAuxClick={(e) => e.stopPropagation()}
                        style={{ fontWeight: 600, color: "inherit", textDecoration: "none" }}>
                        {fullName(p) || p.email || "(sin nombre)"}
                      </a>
                      <div className="num">#{window.getUID ? window.getUID(p.id) : p.id} · <span className={"status-dot " + (p.status === "inactivo" ? "off" : "")} />{t.common[p.status === "inactivo" ? "inactivos" : "activos"]}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="role-pill">
                    {(p.roles && p.roles.length)
                      ? p.roles.map(r => t.roles[r] || r).join(" · ")
                      : (p.role === "otro" ? (p.roleOther || t.roles.otro) : (t.roles[p.role] || p.role))}
                  </span>
                </td>
                <td>
                  {(!p.entities || p.entities.length === 0) ? <span className="muted">—</span> : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      {p.entities.slice(0, 2).map(le => {
                        const ent = entityById[le.id];
                        return ent ? <span key={le.id} style={{ fontSize: 12.5 }}>{ent.name}</span> : null;
                      })}
                      {p.entities.length > 2 && <span className="muted" style={{ fontSize: 11 }}>+{p.entities.length - 2}</span>}
                    </div>
                  )}
                </td>
                <td>
                  <div style={{ fontSize: 12.5 }}>{p.email}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{p.phone}</div>
                </td>
                <td><div style={{ fontSize: 12.5 }}>{p.city}{p.county ? <span style={{ color: "var(--accent)", marginLeft: 4, fontSize: 11, fontWeight: 600 }}>· {p.county}</span> : ""}</div><div className="muted" style={{ fontSize: 12 }}>{p.country}</div></td>
                <td>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: 240, alignItems: "center" }}>
                    {(p.tags || []).slice(0, 3).map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                    {(p.tags || []).length > 3 && <span className="tag-chip" style={{ opacity: .65 }} title={(p.tags || []).slice(3).join(", ")}>+{(p.tags || []).length - 3}</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty">{t.common.noResults}</div>}
        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
            <button className="btn btn-sm" onClick={() => setPage(0)} disabled={page === 0}>«</button>
            <button className="btn btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</button>
            <span style={{ fontSize: 13, color: "var(--ink-3)", minWidth: 120, textAlign: "center" }}>
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, rows.length)} de {rows.length}
            </span>
            <button className="btn btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>›</button>
            <button className="btn btn-sm" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1}>»</button>
          </div>
        )}
      </div>
    </div>
  );
};

const _entitiesFilters = {};

const EntitiesList = ({ t, lang, data, go, route, onImportEntities, globalQ = "" }) => {
  const EF = _entitiesFilters;
  const [type, setType] = React.useState(Array.isArray(EF.type) ? EF.type : []); // multi-select entity types; [] = all
  const [langFilter, setLangFilter] = React.useState(EF.langFilter !== undefined ? EF.langFilter : "all");
  const [country, setCountry] = React.useState(EF.country !== undefined ? EF.country : "all");
  const [status, setStatus] = React.useState(EF.status !== undefined ? EF.status : "all");
  const [city, setCity] = React.useState(EF.city !== undefined ? EF.city : "");
  const [stateFilter, setStateFilter] = React.useState(EF.stateFilter !== undefined ? EF.stateFilter : "");
  const [countyFilter, setCountyFilter] = React.useState(EF.countyFilter !== undefined ? EF.countyFilter : "");
  const [zip, setZip] = React.useState(EF.zip !== undefined ? EF.zip : "");
  const [tagFilter, setTagFilter] = React.useState(EF.tagFilter !== undefined ? EF.tagFilter : "");
  const [emailFilter, setEmailFilter] = React.useState(EF.emailFilter !== undefined ? EF.emailFilter : "");
  const [phoneFilter, setPhoneFilter] = React.useState(EF.phoneFilter !== undefined ? EF.phoneFilter : "");
  const [dayFilter, setDayFilter] = React.useState(EF.dayFilter !== undefined ? EF.dayFilter : "all");
  const [q, setQ] = React.useState(EF.q !== undefined ? EF.q : "");
  const [showFilters, setShowFilters] = React.useState(EF.showFilters !== undefined ? EF.showFilters : false);
  const [showImport, setShowImport] = React.useState(false);
  const [page, setPage] = React.useState(EF.page !== undefined ? EF.page : 0);
  const [selected, setSelected] = React.useState(new Set());
  const E_PAGE_SIZE = 100;
  const toggleSelect = (ev, id) => {
    ev.stopPropagation();
    setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
  React.useEffect(() => {
    Object.assign(_entitiesFilters, { type, langFilter, country, status, city, stateFilter, countyFilter, zip, tagFilter, emailFilter, phoneFilter, dayFilter, q, showFilters, page });
  }, [type, langFilter, country, status, city, stateFilter, countyFilter, zip, tagFilter, emailFilter, phoneFilter, dayFilter, q, showFilters, page]);
  React.useEffect(() => { setPage(0); }, [type, langFilter, country, status, city, stateFilter, countyFilter, zip, tagFilter, emailFilter, phoneFilter, dayFilter, q]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply a preset from the Home dashboard (e.g. "inactivas" → entities that no
  // longer broadcast). Resets filters then applies the requested status.
  React.useEffect(() => {
    const preset = route && route.preset;
    if (!preset) return;
    setType([]); setLangFilter("all"); setCountry("all"); setStatus("all"); setCity(""); setStateFilter(""); setCountyFilter("");
    setZip(""); setTagFilter(""); setEmailFilter(""); setPhoneFilter(""); setDayFilter("all"); setQ(""); setPage(0);
    if (preset === "inactivas") setStatus("inactivo");
    else if (preset === "activas") setStatus("activo");
  }, [route && route.preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const types = ["all", ...Object.keys(t.types)];
  const countries = ["all", ...new Set(data.entities.map(e => e.country).filter(Boolean))];

  const E_STATE_NORM = {"Giorgia":"Georgia","IDAHO":"Idaho","Idaho":"Idaho","Miami":"Florida","m":null,"USA":null,"FL":"Florida","CA":"California","TX":"Texas","NY":"New York","GA":"Georgia","PA":"Pennsylvania","OH":"Ohio","IL":"Illinois","MI":"Michigan","NJ":"New Jersey","NC":"North Carolina","VA":"Virginia","WA":"Washington","AZ":"Arizona","TN":"Tennessee","MO":"Missouri","MD":"Maryland","WI":"Wisconsin","MN":"Minnesota","CO":"Colorado","AL":"Alabama","SC":"South Carolina","LA":"Louisiana","KY":"Kentucky","OR":"Oregon","OK":"Oklahoma","CT":"Connecticut","UT":"Utah","NV":"Nevada","AR":"Arkansas","MS":"Mississippi","KS":"Kansas","NM":"New Mexico","NE":"Nebraska","WV":"West Virginia","ID":"Idaho","HI":"Hawaii","NH":"New Hampshire","ME":"Maine","RI":"Rhode Island","MT":"Montana","DE":"Delaware","SD":"South Dakota","ND":"North Dakota","AK":"Alaska","VT":"Vermont","WY":"Wyoming","DC":"District of Columbia"};
  const eNormState = (s) => { if (!s) return null; const n = E_STATE_NORM[s]; return n === undefined ? s : n; };

  const personasByEntity = {};
  data.personas.forEach(p => (p.entities || []).forEach(le => {
    personasByEntity[le.id] = (personasByEntity[le.id] || 0) + 1;
  }));

  const rows = data.entities.filter(e => {
    if (type.length && !type.includes(e.type)) return false;
    if (langFilter !== "all" && (e.language || "es") !== langFilter) return false;
    if (country !== "all" && e.country !== country) return false;
    if (status !== "all" && (e.status || "activo") !== status) return false;
    if (city && !(e.city || "").toLowerCase().includes(city.toLowerCase())) return false;
    if (stateFilter && !(eNormState(e.state) || "").toLowerCase().includes(stateFilter.toLowerCase())) return false;
    if (countyFilter && !(e.county || "").toLowerCase().includes(countyFilter.toLowerCase())) return false;
    if (zip && !(e.zip || "").toLowerCase().includes(zip.toLowerCase())) return false;
    if (tagFilter && !(e.tags || []).some(tg => tg.toLowerCase().includes(tagFilter.toLowerCase()))) return false;
    const enorm = s => (s || "").toLowerCase();
    const eAllEmails = [(e.email||""), ...(e.emails||[]).map(em => em.value||"")].join(" ").toLowerCase();
    const eAllPhones = [(e.phone||""), ...(e.phones||[]).map(ph => ph.value||"")].join(" ").toLowerCase();
    if (emailFilter && !eAllEmails.includes(emailFilter.toLowerCase())) return false;
    if (phoneFilter && !eAllPhones.includes(phoneFilter.toLowerCase())) return false;
    if (dayFilter !== "all" && !(e.schedule || []).some(s => s.day === dayFilter)) return false;
    const checkQ = (query) => {
      if (!query) return true;
      const sq = query.trim().toLowerCase();
      const qDigits = sq.replace(/\D/g, "");
      if (qDigits.length >= 7 && eAllPhones.replace(/\D/g, "").includes(qDigits)) return true;
      const stripped = sq.replace(/^#/, "");
      if (/^\d+$/.test(stripped)) return (e.uid || "").startsWith(stripped);
      const searchStr = [
        enorm(e.name), eAllEmails, eAllPhones,
        enorm(e.city), enorm(e.county), enorm(e.state), enorm(e.country),
        (e.tags||[]).map(enorm).join(" "),
      ].join(" ");
      const words = sq.split(/\s+/).filter(Boolean);
      return searchStr.includes(sq) || words.every(w => searchStr.includes(w));
    };
    if (!checkQ(q) || !checkQ(globalQ)) return false;
    return true;
  }).sort((a, b) => window.nameCmp(a.name, b.name));

  const activeFilters = [type.length > 0, langFilter !== "all", country !== "all", status !== "all", city, stateFilter, countyFilter, zip, tagFilter, emailFilter, phoneFilter, dayFilter !== "all", q].filter(Boolean).length;

  const toggleSelectAll = () => setSelected(selected.size === rows.length ? new Set() : new Set(rows.map(e => e.id)));

  const clearFilters = () => {
    setType([]); setLangFilter("all"); setCountry("all"); setStatus("all");
    setCity(""); setStateFilter(""); setCountyFilter(""); setZip(""); setTagFilter(""); setEmailFilter(""); setPhoneFilter(""); setDayFilter("all"); setQ("");
  };

  const doExportCSV = () => {
    const headers = [
      { key: "id", label: "ID" },
      { key: "nombre", label: "Nombre" },
      { key: "tipo", label: "Tipo" },
      { key: "email", label: "Email" },
      { key: "telefono", label: "Teléfono" },
      { key: "direccion", label: "Dirección" },
      { key: "zip", label: "ZIP" },
      { key: "ciudad", label: "Ciudad" },
      { key: "condado", label: "Condado" },
      { key: "estado", label: "Estado/Provincia" },
      { key: "pais", label: "País" },
      { key: "web", label: "Sitio web" },
      { key: "instagram", label: "Instagram" },
      { key: "facebook", label: "Facebook" },
      { key: "tiktok", label: "TikTok" },
      { key: "x", label: "X (Twitter)" },
      { key: "tamano", label: "Tamaño (miembros)" },
      { key: "fundacion", label: "Año fundación" },
      { key: "etiquetas", label: "Etiquetas" },
      { key: "personasVinculadas", label: "Contactos vinculados" },
    ];
    const exportRows = selected.size > 0 ? rows.filter(e => selected.has(e.id)) : rows;
    const csvRows = exportRows.map(e => ({
      id: e.id,
      nombre: e.name,
      tipo: t.types[e.type] || e.type,
      email: e.email,
      telefono: e.phone,
      direccion: e.address,
      zip: e.zip,
      ciudad: e.city,
      condado: e.county,
      estado: e.state,
      pais: e.country,
      web: e.website,
      instagram: e.social && e.social.ig,
      facebook: e.social && e.social.fb,
      tiktok: e.social && e.social.tiktok,
      x: e.social && e.social.x,
      tamano: e.size,
      fundacion: e.founded,
      etiquetas: (e.tags || []).join(", "),
      personasVinculadas: personasByEntity[e.id] || 0,
    }));
    exportCSV("promeza-entidades-" + new Date().toISOString().slice(0, 10) + ".csv", headers, csvRows);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">{t.nav.entities}</h1>
          <div className="page-sub">
            {rows.length} {t.common.count.toLowerCase()}
            {activeFilters > 0 && <span style={{ color: "var(--accent)", fontWeight: 600 }}> · {activeFilters} {lang === "es" ? "filtros activos" : "active filters"}</span>}
          </div>
        </div>
        <div className="page-actions">
          <button className={"btn" + (showFilters || activeFilters > 0 ? " btn-primary" : "")} onClick={() => setShowFilters(v => !v)}>
            <Icon name="filter" /> {lang === "es" ? "Filtrar" : "Filter"}{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </button>
          <button className="btn" onClick={doExportCSV} title={selected.size > 0 ? (lang === "es" ? `Exportar ${selected.size} seleccionadas` : `Export ${selected.size} selected`) : (lang === "es" ? `Exportar ${rows.length} de ${data.entities.length} entidades` : `Export ${rows.length} of ${data.entities.length} entities`)}>
            <Icon name="download" /> {t.common.exportCSV}{selected.size > 0 ? ` (${selected.size})` : (rows.length < data.entities.length ? ` (${rows.length})` : "")}
          </button>
          <button className="btn" onClick={() => setShowImport(true)}>
            <Icon name="upload" /> Importar
          </button>
          <button className="btn btn-primary" onClick={() => go({ name: "new-entity" })}>
            <Icon name="plus" /> {t.nav.newEntity}
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="card" style={{ marginBottom: 12, padding: "16px 20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px 16px", marginBottom: 14 }}>
            <FField label={lang === "es" ? "Buscar (nombre, ciudad…)" : "Search (name, city…)"}>
              <input value={q} onChange={e => setQ(e.target.value)} placeholder={t.placeholders.search} />
            </FField>
            <FField label="Email">
              <input value={emailFilter} onChange={e => setEmailFilter(e.target.value)} placeholder="@iglesia.com…" />
            </FField>
            <FField label={lang === "es" ? "Teléfono" : "Phone"}>
              <input value={phoneFilter} onChange={e => setPhoneFilter(e.target.value)} placeholder="+1 305…" />
            </FField>
            <FField label={lang === "es" ? "Día de servicio" : "Service day"}>
              <select value={dayFilter} onChange={e => setDayFilter(e.target.value)}>
                <option value="all">{lang === "es" ? "Todos los días" : "All days"}</option>
                <option value="domingo">{lang === "es" ? "Domingo" : "Sunday"}</option>
                <option value="lunes">{lang === "es" ? "Lunes" : "Monday"}</option>
                <option value="martes">{lang === "es" ? "Martes" : "Tuesday"}</option>
                <option value="miercoles">{lang === "es" ? "Miércoles" : "Wednesday"}</option>
                <option value="jueves">{lang === "es" ? "Jueves" : "Thursday"}</option>
                <option value="viernes">{lang === "es" ? "Viernes" : "Friday"}</option>
                <option value="sabado">{lang === "es" ? "Sábado" : "Saturday"}</option>
              </select>
            </FField>
            <FField label={lang === "es" ? "Ciudad" : "City"}>
              <input value={city} onChange={e => setCity(e.target.value)} placeholder="Miami, Bogotá…" />
            </FField>
            <FField label={lang === "es" ? "Estado" : "State"}>
              <input value={stateFilter} onChange={e => setStateFilter(e.target.value)} placeholder="Florida, Texas…" />
            </FField>
            <FField label={lang === "es" ? "Condado" : "County"}>
              <input value={countyFilter} onChange={e => setCountyFilter(e.target.value)} placeholder={lang === "es" ? "Ventura, Los Ángeles…" : "Ventura, Los Angeles…"} />
            </FField>
            <FField label="ZIP">
              <input value={zip} onChange={e => setZip(e.target.value)} placeholder="33101…" />
            </FField>
            <FField label={lang === "es" ? "País" : "Country"}>
              <select value={country} onChange={e => setCountry(e.target.value)}>
                {countries.map(c => <option key={c} value={c}>{c === "all" ? (lang === "es" ? "Todos" : "All") : c}</option>)}
              </select>
            </FField>
            <FField label={t.common.tags}>
              <input value={tagFilter} onChange={e => setTagFilter(e.target.value)} placeholder={lang === "es" ? "hispana, matriz…" : "hispanic, main…"} />
            </FField>
            <FField label={t.common.language}>
              <select value={langFilter} onChange={e => setLangFilter(e.target.value)}>
                <option value="all">{lang === "es" ? "Todos" : "All"}</option>
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </FField>
          </div>

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".05em", minWidth: 52 }}>{t.common.type}:</span>
              {types.map(tp => (
                <button key={tp} className={"chip " + ((tp === "all" ? type.length === 0 : type.includes(tp)) ? "on" : "")}
                  onClick={() => { if (tp === "all") setType([]); else setType(prev => prev.includes(tp) ? prev.filter(x => x !== tp) : [...prev, tp]); }}>
                  {tp === "all" ? t.common.all : t.types[tp]}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".05em", minWidth: 52 }}>{t.common.status}:</span>
              {["all", "activo", "inactivo"].map(s => (
                <button key={s} className={"chip " + (status === s ? "on" : "")} onClick={() => setStatus(s)}>
                  {s === "all" ? t.common.all : t.common[s === "activo" ? "activos" : "inactivos"]}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <button className="btn btn-sm" onClick={clearFilters} disabled={activeFilters === 0} style={{ opacity: activeFilters === 0 ? 0.4 : 1 }}>
              <Icon name="x" /> {lang === "es" ? "Limpiar filtros" : "Clear filters"}
            </button>
            <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 500 }}>
              <strong style={{ color: "var(--ink-1)" }}>{rows.length}</strong> {lang === "es" ? "de" : "of"} {data.entities.length} {t.nav.entities.toLowerCase()} {lang === "es" ? "se exportarán" : "will be exported"}
            </span>
          </div>
        </div>
      )}

      {showImport && (
        <ImportModal
          type="entidades"
          lang={lang}
          onClose={() => setShowImport(false)}
          onImport={(rows) => {
            const withIds = rows.map((r, i) => ({ ...r, id: "e" + (Date.now() + i) }));
            onImportEntities(withIds);
            setShowImport(false);
          }}
        />
      )}

      {selected.size > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, padding: "10px 16px", background: "var(--accent-50)", border: "1px solid var(--accent-100)", borderRadius: 10 }}>
          <span style={{ fontWeight: 600, fontSize: 13 }}>{selected.size} {lang === "es" ? "seleccionadas" : "selected"}</span>
          <button className="btn btn-sm btn-primary" onClick={doExportCSV}>
            <Icon name="download" /> {lang === "es" ? "Exportar seleccionadas" : "Export selected"}
          </button>
          <button className="btn btn-sm" style={{ marginLeft: "auto" }} onClick={() => setSelected(new Set())}>
            <Icon name="x" /> {lang === "es" ? "Limpiar selección" : "Clear selection"}
          </button>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 34 }}>
                <input type="checkbox"
                  checked={rows.length > 0 && selected.size === rows.length}
                  ref={el => { if (el) el.indeterminate = selected.size > 0 && selected.size < rows.length; }}
                  onChange={toggleSelectAll} />
              </th>
              <th style={{ width: 320 }}>{t.common.profile}</th>
              <th>{t.common.type}</th>
              <th>{t.common.address}</th>
              <th>{t.common.contact}</th>
              <th>{t.common.relatedPersonas}</th>
              <th>{t.common.size}</th>
              <th>Horario</th>
              <th>{t.common.tags}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * E_PAGE_SIZE, (page + 1) * E_PAGE_SIZE).map(e => (
              <tr key={e.id} onClick={(ev) => openRoute(ev, go, { name: "entity", id: e.id })}
                onAuxClick={(ev) => openRoute(ev, go, { name: "entity", id: e.id })}
                title={lang === "es" ? "Ctrl/⌘+clic para abrir en pestaña nueva" : "Ctrl/⌘+click to open in a new tab"}
                style={{ background: selected.has(e.id) ? "var(--accent-50)" : undefined }}>
                <td style={{ paddingRight: 0 }} onClick={ev => toggleSelect(ev, e.id)}>
                  <input type="checkbox" checked={selected.has(e.id)} onChange={ev => toggleSelect(ev, e.id)} onClick={ev => ev.stopPropagation()} />
                </td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="ent-icon"><Icon name="building" /></div>
                    <div>
                      <a href={window.PROMEZA_HASH ? window.PROMEZA_HASH({ name: "entity", id: e.id }) : "#"}
                        onClick={(ev) => { ev.stopPropagation(); if (ev.ctrlKey || ev.metaKey) return; ev.preventDefault(); go({ name: "entity", id: e.id }); }}
                        onAuxClick={(ev) => ev.stopPropagation()}
                        style={{ fontWeight: 600, color: "inherit", textDecoration: "none" }}>
                        {e.name}
                      </a>
                      <div className="num">#{window.getUID ? window.getUID(e.id) : e.id} · <span className={"status-dot " + ((e.status || "activo") === "inactivo" ? "off" : "")} />{t.common[(e.status || "activo") === "inactivo" ? "inactivos" : "activos"]}</div>
                    </div>
                  </div>
                </td>
                <td><span className="role-pill muted">{t.types[e.type]}</span></td>
                <td><div style={{ fontSize: 12.5 }}>{e.city}{e.county ? <span style={{ color: "var(--accent)", marginLeft: 4, fontSize: 11, fontWeight: 600 }}>· {e.county}</span> : ""}</div><div className="muted" style={{ fontSize: 12 }}>{e.state}, {e.country}</div></td>
                <td>
                  <div style={{ fontSize: 12.5 }}>{e.email}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{e.phone}</div>
                </td>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Icon name="users" />
                    <strong>{personasByEntity[e.id] || 0}</strong>
                  </span>
                </td>
                <td className="num">{e.size != null ? e.size.toLocaleString() : "—"}</td>
                <td style={{ minWidth: 120 }}>{(() => {
                  const sched = e.schedule || [];
                  if (!sched.length) return <span className="muted">—</span>;
                  const DAY_SHORT = { domingo:"Dom", lunes:"Lun", martes:"Mar", miercoles:"Mié", jueves:"Jue", viernes:"Vie", sabado:"Sáb" };
                  const DAY_ORDER = ["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];
                  const fmt = t => { if (!t) return ""; const [h,m] = t.split(":"); const hr=parseInt(h); return (hr>12?hr-12:hr||12)+":"+(m||"00")+(hr>=12?" PM":" AM"); };
                  const days = [...new Set(sched.map(s => s.day))].sort((a,b) => DAY_ORDER.indexOf(a)-DAY_ORDER.indexOf(b));
                  return <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
                    {days.map(day => {
                      const slots = sched.filter(s => s.day === day);
                      return <div key={day} style={{ fontSize:11.5, lineHeight:1.4 }}>
                        <span style={{ fontWeight:700, color:"var(--accent)", marginRight:4 }}>{DAY_SHORT[day]||day}</span>
                        <span className="muted">{slots.map(s => fmt(s.time)).filter(Boolean).join(" · ") || "—"}</span>
                      </div>;
                    })}
                  </div>;
                })()}</td>
                <td>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", maxWidth: 240, alignItems: "center" }}>
                    {(e.tags || []).slice(0, 3).map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                    {(e.tags || []).length > 3 && <span className="tag-chip" style={{ opacity: .65 }} title={(e.tags || []).slice(3).join(", ")}>+{(e.tags || []).length - 3}</span>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty">{t.common.noResults}</div>}
        {Math.ceil(rows.length / E_PAGE_SIZE) > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
            <button className="btn btn-sm" onClick={() => setPage(0)} disabled={page === 0}>«</button>
            <button className="btn btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>‹</button>
            <span style={{ fontSize: 13, color: "var(--ink-3)", minWidth: 140, textAlign: "center" }}>
              {page * E_PAGE_SIZE + 1}–{Math.min((page + 1) * E_PAGE_SIZE, rows.length)} de {rows.length.toLocaleString()}
            </span>
            <button className="btn btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(rows.length / E_PAGE_SIZE) - 1}>›</button>
            <button className="btn btn-sm" onClick={() => setPage(Math.ceil(rows.length / E_PAGE_SIZE) - 1)} disabled={page >= Math.ceil(rows.length / E_PAGE_SIZE) - 1}>»</button>
          </div>
        )}
      </div>
    </div>
  );
};

window.PersonasList = PersonasList;
window.EntitiesList = EntitiesList;

// ─── Favorites view — starred contacts & entities ───
const FavoritesView = ({ t, lang, data, go, onUpdatePerson, onUpdateEntity }) => {
  const es = lang === "es";
  const favP = (data.personas || []).filter(p => p.favorite);
  const favE = (data.entities || []).filter(e => e.favorite);
  const total = favP.length + favE.length;

  const Row = ({ id, route, avatar, title, sub, onUnfav }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderBottom: "1px solid var(--line)" }}>
      <GoLink route={route} className="grow" style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }} title={es ? "Abrir (clic derecho: nueva pestaña)" : "Open"}>
        {avatar}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
          <div style={{ fontSize: 11.5, color: "var(--ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>
        </div>
      </GoLink>
      <button title={es ? "Quitar de favoritos" : "Remove from favorites"} onClick={onUnfav}
        style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, lineHeight: 1, color: "#f59e0b", flexShrink: 0, padding: 2 }}>★</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="page-head" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: "#f59e0b" }}>★</span> {es ? "Favoritos" : "Favorites"}
          </h1>
          <div className="page-sub">{total} {es ? "guardado" + (total !== 1 ? "s" : "") : "saved"}</div>
        </div>
      </div>

      {total === 0 && (
        <div className="empty" style={{ padding: "60px 0" }}>
          <div style={{ fontSize: 40, marginBottom: 8, color: "#f59e0b" }}>☆</div>
          <div style={{ fontWeight: 600 }}>{es ? "Aún no tienes favoritos" : "No favorites yet"}</div>
          <div style={{ fontSize: 12, marginTop: 4 }}>{es ? "Abre un contacto o entidad y toca la estrella ☆ junto al nombre." : "Open a contact or entity and tap the star ☆ next to the name."}</div>
        </div>
      )}

      {favP.length > 0 && (
        <div className="section" style={{ marginBottom: 18 }}>
          <h3>{es ? "Contactos" : "Contacts"} <span className="muted mono" style={{ fontSize: 11 }}>{favP.length}</span></h3>
          <div className="section-body" style={{ padding: 0 }}>
            {favP.map(p => (
              <Row key={p.id} id={p.id} route={{ name: "person", id: p.id }}
                avatar={<div className="av-circle" style={{ background: p.color, width: 34, height: 34, fontSize: 12, flexShrink: 0 }}>{initials(fullName(p))}</div>}
                title={fullName(p) || p.email || "—"}
                sub={[p.email, p.city].filter(Boolean).join(" · ")}
                onUnfav={() => onUpdatePerson && onUpdatePerson(p.id, { favorite: false })} />
            ))}
          </div>
        </div>
      )}

      {favE.length > 0 && (
        <div className="section">
          <h3>{es ? "Entidades" : "Entities"} <span className="muted mono" style={{ fontSize: 11 }}>{favE.length}</span></h3>
          <div className="section-body" style={{ padding: 0 }}>
            {favE.map(e => (
              <Row key={e.id} id={e.id} route={{ name: "entity", id: e.id }}
                avatar={<div style={{ width: 34, height: 34, borderRadius: 8, background: "var(--accent-50)", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon name="building" size={16} /></div>}
                title={e.name}
                sub={[(t.types && t.types[e.type]) || e.type, e.city].filter(Boolean).join(" · ")}
                onUnfav={() => onUpdateEntity && onUpdateEntity(e.id, { favorite: false })} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
window.FavoritesView = FavoritesView;
