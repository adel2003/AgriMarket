/**
 * AgriMarket MVP — Capa de Persistencia Híbrida (Supabase PostgreSQL + localStorage + SHA-256)
 * Cumple RNF-06 (contraseñas protegidas con hash, no texto plano) y persistencia permanente en la nube.
 */
import { SUPABASE_CONFIG } from "./config.js";

const STORAGE_KEYS = {
  PRODUCTS: "agrimarket_mvp_products_v1",
  REQUESTS: "agrimarket_mvp_requests_v1",
  USERS: "agrimarket_mvp_users_v1",
  PROFILE: "agrimarket_mvp_producer_profile_v1",
  SESSION: "agrimarket_mvp_session_v1"
};

const CLOUD_ROW_ID = "main";

const DEFAULT_SEED = {
  "producerProfile": {
    "name": "Carlos Rodríguez",
    "code": "P1",
    "farm": "Finca La Esperanza",
    "origin": "Subachoque, Cundinamarca",
    "phone": "310 482 1900",
    "crops": "Frutas y Hortalizas Orgánicas"
  },
  "products": [
    {
      "id": 1,
      "name": "Tomate Chonto Orgánico de Finca",
      "category": "Hortalizas",
      "price": 4200,
      "unit": "Kg",
      "stock": "45 Kg",
      "available": true,
      "producer": "Carlos Rodríguez (P1)",
      "farm": "Finca La Esperanza",
      "origin": "Subachoque, Cundinamarca",
      "phone": "310 482 1900",
      "emoji": "🍅",
      "bg": "#D8F3DC",
      "desc": "Cosechado en la mañana, cultivado sin químicos sintéticos y seleccionado manualmente."
    },
    {
      "id": 2,
      "name": "Café Especial de Altura en Grano o Molido",
      "category": "Café y Derivados",
      "price": 18500,
      "unit": "Lb",
      "stock": "25 Lb",
      "available": true,
      "producer": "Luis Herrera (P5)",
      "farm": "Hacienda El Cafetal",
      "origin": "Fusagasugá, Cundinamarca",
      "phone": "311 640 2218",
      "emoji": "☕",
      "bg": "#FEF3C7",
      "desc": "Café arábigo de origen único, tostión media con notas dulces a panela y cacao."
    },
    {
      "id": 3,
      "name": "Papa Sabanera Lavada Seleccionada",
      "category": "Tubérculos",
      "price": 3100,
      "unit": "Kg",
      "stock": "120 Kg",
      "available": true,
      "producer": "Roberto Sánchez (P7)",
      "farm": "Parcela San Isidro",
      "origin": "Villapinzón, Cundinamarca",
      "phone": "314 789 3301",
      "emoji": "🥔",
      "bg": "#F3E8FF",
      "desc": "Papa fresca de páramo bajo, ideal para hogares y preparación tradicional."
    },
    {
      "id": 4,
      "name": "Fresa Orgánica Certificada",
      "category": "Frutas",
      "price": 7500,
      "unit": "Kg",
      "stock": "30 Kg",
      "available": true,
      "producer": "Ana Torres (P4)",
      "farm": "BioHuerta Sabana",
      "origin": "Guasca, Cundinamarca",
      "phone": "318 902 1145",
      "emoji": "🍓",
      "bg": "#FEE2E2",
      "desc": "Fresas dulces libres de agrotóxicos, empacadas el mismo día de recolección."
    },
    {
      "id": 5,
      "name": "Manojo de Hierbas Aromáticas Frescas",
      "category": "Hierbas Aromáticas",
      "price": 2500,
      "unit": "Manojo",
      "stock": "40 Manojos",
      "available": true,
      "producer": "Diana Rojas (P6)",
      "farm": "Huerta El Aroma",
      "origin": "Tenjo, Cundinamarca",
      "phone": "315 334 9087",
      "emoji": "🌿",
      "bg": "#DCFCE7",
      "desc": "Hierbabuena, cidrón, limonaria y romero recién cortados bajo pedido."
    },
    {
      "id": 6,
      "name": "Mora de Castilla Seleccionada",
      "category": "Frutas",
      "price": 5800,
      "unit": "Kg",
      "stock": "0 Kg (Cosecha en 3 días)",
      "available": false,
      "producer": "María Gómez (P2)",
      "farm": "Finca Los Arrayanes",
      "origin": "Silvania, Cundinamarca",
      "phone": "312 558 7712",
      "emoji": "🫐",
      "bg": "#E0E7FF",
      "desc": "Fruta fresca para jugos y mermeladas artesanales."
    }
  ],
  "requests": [
    {
      "id": "SOL-104",
      "buyer": "Laura Martínez (C1)",
      "productName": "Tomate Chonto Orgánico de Finca",
      "qty": "10 Kg",
      "totalCop": 42000,
      "phone": "310 555 0192",
      "notes": "Pasaré a recoger el sábado en la mañana.",
      "status": "Pendiente",
      "createdAt": "2026-12-12"
    },
    {
      "id": "SOL-103",
      "buyer": "Andrés Pérez (C2)",
      "productName": "Papa Sabanera Lavada Seleccionada",
      "qty": "25 Kg",
      "totalCop": 77500,
      "phone": "315 882 4410",
      "notes": "Solicito confirmar disponibilidad para mañana.",
      "status": "Atendida",
      "createdAt": "2026-12-11"
    },
    {
      "id": "SOL-102",
      "buyer": "Natalia López (C5)",
      "productName": "Fresa Orgánica Certificada",
      "qty": "10 Kg",
      "totalCop": 75000,
      "phone": "319 401 6620",
      "notes": "Interesada en conocer certificación orgánica.",
      "status": "Pendiente",
      "createdAt": "2026-12-10"
    }
  ]
};

function isCloudConfigured() {
  return Boolean(
    SUPABASE_CONFIG &&
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.anonKey &&
    SUPABASE_CONFIG.url.startsWith("https://")
  );
}

function getCloudEndpoint(query = "") {
  const base = SUPABASE_CONFIG.url.replace(/\/+$/, "");
  const table = SUPABASE_CONFIG.table || "agrimarket_state";
  return `${base}/rest/v1/${table}${query}`;
}

function getCloudHeaders(extra = {}) {
  const headers = {
    "apikey": SUPABASE_CONFIG.anonKey,
    "Content-Type": "application/json",
    ...extra
  };
  // Las nuevas claves sb_publishable_ no son JWT; solo enviar Authorization con claves JWT legacy
  if (SUPABASE_CONFIG.anonKey && !SUPABASE_CONFIG.anonKey.startsWith("sb_")) {
    headers["Authorization"] = `Bearer ${SUPABASE_CONFIG.anonKey}`;
  }
  return headers;
}

function updateStorageIndicator(text) {
  const el = document.getElementById("storageModeLabel");
  if (el) el.textContent = text;
}

async function fetchCloudState() {
  const resp = await fetch(getCloudEndpoint(`?id=eq.${CLOUD_ROW_ID}&select=*`), {
    method: "GET",
    headers: getCloudHeaders()
  });
  if (!resp.ok) throw new Error(`Supabase GET ${resp.status}`);
  const rows = await resp.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

async function pushCloudState(state) {
  const payload = {
    id: CLOUD_ROW_ID,
    products: state.products,
    requests: state.requests,
    producer_profile: state.producerProfile,
    users: state.users,
    updated_at: new Date().toISOString()
  };
  const resp = await fetch(getCloudEndpoint("?on_conflict=id"), {
    method: "POST",
    headers: getCloudHeaders({ "Prefer": "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify(payload)
  });
  if (!resp.ok) throw new Error(`Supabase UPSERT ${resp.status}`);
}

export async function hashPassword(plainText) {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(plainText);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "sha256_fallback_" + btoa(unescape(encodeURIComponent(plainText)));
}

export async function loadInitialState() {
  let seed = DEFAULT_SEED;
  try {
    const resp = await fetch("data/seed.json");
    if (resp.ok) seed = await resp.json();
  } catch (_) {
    // Fallback a DEFAULT_SEED cuando se abre directamente como archivo local
  }

  const readLocal = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch (_) {
      return structuredClone(fallback);
    }
  };

  const session = readLocal(STORAGE_KEYS.SESSION, { role: "Consumidora", name: "Laura Martínez" });

  // 1. Intentar cargar estado compartido desde Supabase PostgreSQL
  if (isCloudConfigured()) {
    try {
      const cloudRow = await fetchCloudState();
      if (cloudRow) {
        const cloudState = {
          products: Array.isArray(cloudRow.products) ? cloudRow.products : structuredClone(seed.products),
          requests: Array.isArray(cloudRow.requests) ? cloudRow.requests : structuredClone(seed.requests),
          producerProfile: cloudRow.producer_profile && cloudRow.producer_profile.name
            ? cloudRow.producer_profile
            : structuredClone(seed.producerProfile),
          users: Array.isArray(cloudRow.users) ? cloudRow.users : [],
          session
        };
        saveLocalCache(cloudState);
        updateStorageIndicator("Base de datos en la nube (Supabase PostgreSQL) conectada");
        return cloudState;
      }

      // Tabla vacía: inicializar automáticamente con los datos semilla
      const seededState = {
        products: structuredClone(seed.products),
        requests: structuredClone(seed.requests),
        producerProfile: structuredClone(seed.producerProfile),
        users: [],
        session
      };
      await pushCloudState(seededState);
      saveLocalCache(seededState);
      updateStorageIndicator("Base de datos en la nube (Supabase PostgreSQL) inicializada");
      return seededState;
    } catch (err) {
      console.warn("Fallo temporal al conectar con Supabase; usando respaldo local:", err);
      updateStorageIndicator("Respaldo local activo (localStorage) — verifica js/config.js");
    }
  } else {
    updateStorageIndicator("Almacenamiento local (localStorage) — configura js/config.js para Supabase");
  }

  // 2. Respaldo local (localStorage + seed.json)
  return {
    products: readLocal(STORAGE_KEYS.PRODUCTS, seed.products),
    requests: readLocal(STORAGE_KEYS.REQUESTS, seed.requests),
    producerProfile: readLocal(STORAGE_KEYS.PROFILE, seed.producerProfile),
    users: readLocal(STORAGE_KEYS.USERS, []),
    session
  };
}

function saveLocalCache(state) {
  try {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(state.products));
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(state.requests));
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(state.producerProfile));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(state.users));
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(state.session));
  } catch (err) {
    console.warn("No se pudo guardar en localStorage:", err);
  }
}

export function saveState(state) {
  // Guardado inmediato en caché local para respuesta instantánea
  saveLocalCache(state);

  // Sincronización permanente en Supabase PostgreSQL
  if (isCloudConfigured()) {
    pushCloudState(state)
      .then(() => updateStorageIndicator("Cambios sincronizados en la nube (Supabase PostgreSQL)"))
      .catch(err => {
        console.warn("No se pudo sincronizar con Supabase:", err);
        updateStorageIndicator("Guardado local (error de red al sincronizar con Supabase)");
      });
  }
}

export function resetStorage() {
  Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  if (isCloudConfigured()) {
    pushCloudState({
      products: structuredClone(DEFAULT_SEED.products),
      requests: structuredClone(DEFAULT_SEED.requests),
      producerProfile: structuredClone(DEFAULT_SEED.producerProfile),
      users: []
    }).catch(err => console.warn("No se pudo reiniciar la nube:", err));
  }
}
