// PROMEZA CRM — Authentication via Microsoft Entra ID (Azure AD)

// ─── Default MSAL config (pre-configured for promeza.com) ───

const DEFAULT_MSAL_CONFIG = {
  clientId: "20bf3e17-00ad-4316-ae9e-8a06ccb2d0bf",
  tenantId: "6477fab5-91da-4cc6-b4ea-ce35db0d6c51",
  authorizedEmails: "",
  extraKey: "",
};

// ─── Crypto utilities ───

const SESSION_CRYPTO_KEY = "promeza_sk";
const MSAL_CONFIG_KEY    = "promeza_msal_cfg";
const PASS_HASH_KEY      = "promeza_pass_hash";
const PASS_HASH_SALT     = "promeza-crm-v1";

const sha256 = async (str) => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
};

const deriveSharedKey = async (clientId, tenantId, extraKey = "") => {
  const material = [clientId, tenantId, extraKey.trim(), "promeza-v1"].filter(Boolean).join(":");
  const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(material), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new TextEncoder().encode("promeza-shared-2026"), iterations: 100000, hash: "SHA-256" },
    km, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]
  );
};

// SECURITY MODEL: the session key lives in sessionStorage (PER TAB). sessionStorage
// is wiped when the browser/window is closed, so a COLD START (fresh open, browser
// reopened) has no key → the app requires Microsoft sign-in again. This is what
// stops "anyone can open the app on this computer without logging in".
//
// To still support "open a profile in a NEW TAB without re-login", tabs share the
// key with each other over a BroadcastChannel: a new tab with no key asks its
// sibling tabs; a live tab answers with the key. If NO sibling is open (i.e. a real
// cold start), no answer comes → sign-in is required. The key is NEVER persisted to
// localStorage, so it cannot survive a browser restart.
const _KEY_CHAN = "promeza_key_share";
let _keyBC = null;
const _getKeyBC = () => {
  if (_keyBC) return _keyBC;
  try {
    _keyBC = new BroadcastChannel(_KEY_CHAN);
    // Answer sibling tabs' key requests with our own key (if we have one).
    _keyBC.onmessage = (e) => {
      if (e && e.data === "req") {
        try { const v = sessionStorage.getItem(SESSION_CRYPTO_KEY); if (v) _keyBC.postMessage({ type: "key", v }); } catch (_) {}
      }
    };
  } catch (_) { _keyBC = null; }
  return _keyBC;
};
// Ask any already-open tab for the session key (resolves to base64 or null after 600ms).
const _requestKeyFromSiblings = () => new Promise((resolve) => {
  const bc = _getKeyBC();
  if (!bc) { resolve(null); return; }
  let done = false;
  const onMsg = (e) => { if (!done && e && e.data && e.data.type === "key" && e.data.v) { done = true; try { bc.removeEventListener("message", onMsg); } catch (_) {} resolve(e.data.v); } };
  try { bc.addEventListener("message", onMsg); bc.postMessage("req"); } catch (_) { resolve(null); return; }
  setTimeout(() => { if (!done) { done = true; try { bc.removeEventListener("message", onMsg); } catch (_) {} resolve(null); } }, 600);
});

const storeSessionKey = async (key) => {
  const raw = await crypto.subtle.exportKey("raw", key);
  const b64 = btoa(String.fromCharCode(...new Uint8Array(raw)));
  sessionStorage.setItem(SESSION_CRYPTO_KEY, b64);
  _getKeyBC(); // make sure this tab can answer siblings from now on
  // Purge any key left in localStorage by the previous (less secure) scheme.
  try { localStorage.removeItem(SESSION_CRYPTO_KEY); } catch (e) {}
};

const loadSessionKey = async () => {
  let b64 = sessionStorage.getItem(SESSION_CRYPTO_KEY);
  if (!b64) {
    // No key in THIS tab — maybe we're a new tab opened from an already-signed-in
    // window. Ask siblings; if one answers we inherit the session (no re-login). If
    // none answer (cold start / browser reopened) we return null → sign-in required.
    b64 = await _requestKeyFromSiblings();
    if (b64) { try { sessionStorage.setItem(SESSION_CRYPTO_KEY, b64); } catch (e) {} }
  }
  _getKeyBC(); // register responder so THIS tab can later serve new tabs
  if (!b64) return null;
  try {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  } catch { return null; }
};

// Clear the session key from both stores (logout / inactivity timeout).
const clearSessionKey = () => {
  try { sessionStorage.removeItem(SESSION_CRYPTO_KEY); } catch (e) {}
  try { localStorage.removeItem(SESSION_CRYPTO_KEY); } catch (e) {}
};

const getMSALConfig = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(MSAL_CONFIG_KEY)) || {};
    return { ...DEFAULT_MSAL_CONFIG, ...stored };
  } catch { return { ...DEFAULT_MSAL_CONFIG }; }
};

// En el telefono (y en la app instalada en la pantalla de inicio) la ventana
// emergente de Microsoft no funciona: Safari la bloquea y MSAL responde
// "block_nested_popups". Ahi se entra por redireccion de toda la pagina.
const esTelefonoOApp = () => {
  try {
    const ua = navigator.userAgent || "";
    const instalada = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
    const movil = /iPhone|iPad|iPod|Android/i.test(ua) || (navigator.maxTouchPoints > 1 && /Mac/i.test(ua));
    return !!(instalada || movil || window.innerWidth < 820);
  } catch (e) { return false; }
};

const esSafari = () => {
  try {
    const ua = navigator.userAgent || "";
    return /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua) || /iPhone|iPad|iPod/i.test(ua);
  } catch (e) { return false; }
};

// Si esta pestana se uso alguna vez como ventana emergente de MSAL, le queda el
// nombre puesto y MSAL cree para siempre que sigue dentro de una emergente.
const limpiarNombreDeVentana = () => {
  try { if (/^msal/i.test(window.name || "")) window.name = ""; } catch (e) {}
};

const buildMSALInstance = (cfg) => {
  if (!cfg.clientId || !cfg.tenantId) return null;
  const msalLib = window.msal || window.msalBrowser;
  if (!msalLib) { console.error("MSAL library not loaded"); return null; }
  limpiarNombreDeVentana();
  try {
    return new msalLib.PublicClientApplication({
      auth: {
        clientId: cfg.clientId,
        authority: `https://login.microsoftonline.com/${cfg.tenantId}`,
        redirectUri: window.location.origin + window.location.pathname,
      },
      // En Safari el estado se pierde entre la ida y la vuelta si solo vive en
      // sessionStorage, asi que ahi tambien se guarda en una cookie.
      cache: { cacheLocation: "sessionStorage", storeAuthStateInCookie: esSafari() },
    });
  } catch (e) { console.error("MSAL init error:", e); return null; }
};

window.CryptoUtils = {
  sha256, deriveSharedKey, storeSessionKey, loadSessionKey, clearSessionKey,
  getMSALConfig, buildMSALInstance,
  SESSION_CRYPTO_KEY, MSAL_CONFIG_KEY, PASS_HASH_KEY, PASS_HASH_SALT,

  encrypt: async (str, key) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(str));
    const combined = new Uint8Array(12 + enc.byteLength);
    combined.set(iv, 0); combined.set(new Uint8Array(enc), 12);
    // Chunked btoa — spreading millions of args to String.fromCharCode causes stack overflow
    let bin = "";
    for (let i = 0; i < combined.length; i += 8192) {
      bin += String.fromCharCode(...combined.subarray(i, i + 8192));
    }
    return btoa(bin);
  },

  decrypt: async (b64, key) => {
    const str = atob(b64);
    const bytes = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
    const iv = bytes.slice(0, 12), data = bytes.slice(12);
    const dec = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    return new TextDecoder().decode(dec);
  },

  // Binary variants — store the raw encrypted bytes (Uint8Array) directly in
  // IndexedDB. This skips the base64 encode/decode that ran char-by-char over
  // megabytes and froze the UI ~1.8s per save (and would be ~5s at 12k contacts).
  // Only crypto.subtle (async, off the main thread) + TextEncoder/Decoder remain.
  encryptBytes: async (str, key) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(str));
    const combined = new Uint8Array(12 + enc.byteLength);
    combined.set(iv, 0); combined.set(new Uint8Array(enc), 12);
    return combined;
  },
  decryptBytes: async (bytes, key) => {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const iv = b.subarray(0, 12), data = b.subarray(12);
    const dec = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
    return new TextDecoder().decode(dec);
  },
};

// ─── Session management ───

const SESSION_KEY = "promeza_session";
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

const getSession = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (!s || s.expires < Date.now()) { localStorage.removeItem(SESSION_KEY); return null; }
    return s;
  } catch { return null; }
};
const saveSession = (user) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: user, expires: Date.now() + SESSION_DURATION }));
};
const clearSession = () => localStorage.removeItem(SESSION_KEY);

// ─── Brand logo ───

const AuthBrand = () => (
  <div className="auth-brand">
    <div style={{ width: 52, height: 52, borderRadius: 14, background: "linear-gradient(135deg, #0f172a 0%, #14532d 100%)", display: "grid", placeItems: "center", boxShadow: "0 0 18px rgba(132,204,22,.3)", flexShrink: 0 }}>
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        <path d="M14 3C9.58 3 6 6.58 6 11c0 2.83 1.4 5.33 3.55 6.88V20a1 1 0 001 1h6.9a1 1 0 001-1v-2.12C20.6 16.33 22 13.83 22 11c0-4.42-3.58-8-8-8z" fill="#a3e635" fillOpacity=".9"/>
        <path d="M10.5 22h7" stroke="#a3e635" strokeWidth="1.8" strokeLinecap="round"/>
        <path d="M11.5 25h5" stroke="#a3e635" strokeWidth="1.8" strokeLinecap="round"/>
        <path d="M14 3v-2M7 5l-1.5-1.5M21 5l1.5-1.5M5 11H3M23 11h2" stroke="#a3e635" strokeWidth="1.5" strokeLinecap="round" strokeOpacity=".55"/>
      </svg>
    </div>
    <div>
      <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: "-.02em" }}>PROME<span style={{ color: "#84cc16" }}>ZA</span></div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".18em", color: "var(--ink-3)", textTransform: "uppercase", marginTop: 1 }}>Base de Datos</div>
    </div>
  </div>
);

const MicrosoftLogo = () => (
  <svg width="18" height="18" viewBox="0 0 21 21" fill="none" style={{ flexShrink: 0 }}>
    <rect x="1" y="1" width="9" height="9" fill="#f25022"/>
    <rect x="11" y="1" width="9" height="9" fill="#7fba00"/>
    <rect x="1" y="11" width="9" height="9" fill="#00a4ef"/>
    <rect x="11" y="11" width="9" height="9" fill="#ffb900"/>
  </svg>
);

// ─── AuthScreen ───

const AuthScreen = ({ onLogin }) => {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  // Shared post-sign-in steps (used by both popup success and redirect return).
  const completeLogin = async (response, cfg) => {
    const email = (response.account?.username || "").toLowerCase();
    if (!email) { setError("No se pudo obtener el correo."); setLoading(false); return; }
    if (!email.endsWith("@promeza.com")) {
      setError("Solo se permiten cuentas @promeza.com.");
      setLoading(false);
      return;
    }
    const key = await deriveSharedKey(cfg.clientId, cfg.tenantId, cfg.extraKey || "");
    await storeSessionKey(key);
    saveSession(email);
    if (window.AIRTABLE) window.AIRTABLE.logAccess(email, "Inicio de sesión");
    onLogin(email);
  };

  // On every page load, finish a sign-in that came back via REDIRECT (the popup
  // fallback below navigates the whole page to Microsoft and returns here).
  // handleRedirectPromise MUST run on load before any other MSAL interaction.
  React.useEffect(() => {
    (async () => {
      try {
        if (window.msalListo) await window.msalListo;
        const cfg = getMSALConfig();
        const msalInstance = buildMSALInstance(cfg);
        if (!msalInstance) return;
        const resp = await msalInstance.handleRedirectPromise();
        if (resp && resp.account) { setLoading(true); await completeLogin(resp, cfg); }
      } catch (err) {
        console.error("MSAL redirect error:", err);
        const code = err.errorCode || err.name || "";
        setError(`Error: ${code ? "[" + code + "] " : ""}${err.message || ""}`);
      }
    })();
  }, []);

  const doMicrosoftLogin = async () => {
    setLoading(true);
    setError("");
    if (window.msalListo) await window.msalListo;
    const cfg = getMSALConfig();
    const msalLib = window.msal || window.msalBrowser;
    if (!msalLib) { setError("Error: librería MSAL no cargó. Recarga la página (Ctrl+Shift+R)."); setLoading(false); return; }
    const msalInstance = buildMSALInstance(cfg);
    if (!msalInstance) { setError("Error de configuración (clientId/tenantId inválido)."); setLoading(false); return; }
    const scopes = ["User.Read", "openid", "profile", "email"];
    try {
      // Clear any pending redirect state before starting a new interaction.
      try { await msalInstance.handleRedirectPromise(); } catch {}
      // En el telefono no se intenta la emergente: se va directo a Microsoft.
      if (esTelefonoOApp()) { await msalInstance.loginRedirect({ scopes, prompt: "select_account" }); return; }
      let response;
      try {
        response = await msalInstance.loginPopup({ scopes, prompt: "select_account" });
      } catch (popupErr) {
        const code = popupErr.errorCode || "";
        const cancelled = code.includes("cancelled") || code.includes("user_cancelled") || (popupErr.message || "").includes("cancelled");
        if (cancelled) { setLoading(false); return; }
        // Popups fail in installed PWAs / when blocked (window.open returns null).
        // Fall back to a full-page REDIRECT, which never uses window.open.
        // Cualquier fallo de la emergente (bloqueada, vacia, anidada) se resuelve
        // yendo a Microsoft con la pagina entera.
        limpiarNombreDeVentana();
        await msalInstance.loginRedirect({ scopes, prompt: "select_account" });
        return; // page navigates away; completed on return by the useEffect above
      }
      await completeLogin(response, cfg);
    } catch (err) {
      console.error("MSAL login error:", err);
      const cancelled = err.errorCode?.includes("cancelled") || err.message?.includes("cancelled") || err.errorCode?.includes("user_cancelled");
      if (!cancelled) {
        const code = err.errorCode || err.name || "";
        const msg = err.message || "Inténtalo de nuevo.";
        setError(`Error: ${code ? "[" + code + "] " : ""}${msg}`);
      }
      setLoading(false);
    }
  };

  return (
    <div className="auth-veil">
      <div className="auth-card">
        <AuthBrand />
        <div className="auth-title">Bienvenido</div>
        <div className="auth-sub" style={{ marginBottom: 24 }}>
          Inicia sesión con tu cuenta <strong>@promeza.com</strong>
        </div>

        {error && <div className="auth-error" style={{ marginBottom: 14 }}><Icon name="alert" size={14} /> {error}</div>}

        <button className="btn btn-primary btn-block auth-submit" onClick={doMicrosoftLogin} disabled={loading}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          {loading ? "Conectando…" : (<><MicrosoftLogo /> Iniciar sesión con Microsoft</>)}
        </button>

        <div style={{ textAlign: "center", marginTop: 16, fontSize: 12, color: "var(--ink-4)" }}>
          Si tienes Microsoft Authenticator activo,<br/>te pedirá el código automáticamente.
        </div>

        <div className="auth-footer">PROMEZA CRM v1.0 · {new Date().getFullYear()}</div>
      </div>
    </div>
  );
};

// ─── UnlockScreen ───

const UnlockScreen = ({ email, onUnlock, onLogout }) => {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const displayName = email || "usuario";
  const cfg = getMSALConfig();

  const completeReauth = async (r) => {
    const loggedEmail = (r?.account?.username || "").toLowerCase();
    if (!loggedEmail || !loggedEmail.endsWith("@promeza.com")) {
      setError("Solo se permiten cuentas @promeza.com.");
      setLoading(false);
      return;
    }
    const key = await deriveSharedKey(cfg.clientId, cfg.tenantId, cfg.extraKey || "");
    await storeSessionKey(key);
    // Update session to whoever just logged in (not necessarily same as stored email)
    saveSession(loggedEmail);
    onUnlock(loggedEmail);
  };

  // Finish a re-auth that returned via redirect (popup fallback).
  React.useEffect(() => {
    (async () => {
      try {
        if (window.msalListo) await window.msalListo;
        const msalInstance = buildMSALInstance(cfg);
        if (!msalInstance) return;
        const r = await msalInstance.handleRedirectPromise();
        if (r && r.account) { setLoading(true); await completeReauth(r); }
      } catch (err) {
        if (!err.errorCode?.includes("cancelled")) setError("Error al verificar: " + (err.message || err.errorCode || ""));
      }
    })();
  }, []);

  const doReauth = async () => {
    setLoading(true);
    setError("");
    if (window.msalListo) await window.msalListo;
    const msalInstance = buildMSALInstance(cfg);
    if (!msalInstance) { setError("Error de configuración (clientId/tenantId inválido)."); setLoading(false); return; }
    const scopes = ["User.Read", "openid"];
    try {
      try { await msalInstance.handleRedirectPromise(); } catch {}
      if (esTelefonoOApp()) { await msalInstance.loginRedirect({ scopes, prompt: "select_account" }); return; }
      let r;
      try {
        r = await msalInstance.loginPopup({ scopes, prompt: "select_account" });
      } catch (popupErr) {
        const code = popupErr.errorCode || "";
        const cancelled = code.includes("cancelled") || code.includes("user_cancelled") || (popupErr.message || "").includes("cancelled");
        if (cancelled) { setLoading(false); return; }
        limpiarNombreDeVentana();
        await msalInstance.loginRedirect({ scopes, prompt: "select_account" });
        return;
      }
      await completeReauth(r);
    } catch (err) {
      if (!err.errorCode?.includes("cancelled") && !err.message?.includes("cancelled")) {
        setError("Error al verificar: " + (err.message || err.errorCode));
      }
      setLoading(false);
    }
  };

  return (
    <div className="auth-veil">
      <div className="auth-card">
        <AuthBrand />
        <div className="auth-title">Iniciar sesión</div>
        <div className="auth-sub" style={{ marginBottom: 24 }}>
          Elige tu cuenta <strong>@promeza.com</strong> para continuar.
        </div>

        {error && <div className="auth-error" style={{ marginBottom: 14 }}><Icon name="alert" size={14} /> {error}</div>}

        <button className="btn btn-primary btn-block auth-submit" onClick={doReauth} disabled={loading}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          {loading ? "Verificando…" : (<><MicrosoftLogo /> Elegir cuenta Microsoft</>)}
        </button>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <button type="button" onClick={onLogout}
            style={{ border: "none", background: "none", cursor: "pointer", fontSize: 12, color: "var(--ink-4)", fontFamily: "inherit", textDecoration: "underline" }}>
            Cerrar sesión completamente
          </button>
        </div>

        <div className="auth-footer">PROMEZA CRM v1.0 · {new Date().getFullYear()}</div>
      </div>
    </div>
  );
};

window.AuthScreen = AuthScreen;
window.UnlockScreen = UnlockScreen;
window.getSession = getSession;
window.saveSession = saveSession;
window.clearSession = clearSession;
window.getPasswords = () => ({});
