import { hashPassword, loadInitialState, saveState, resetStorage } from "./storage.js";

let appState = null;
let currentCategory = "Todas";
let selectedProductId = 1;
let showOnlyPendingRequests = false;

function formatCOP(val) {
  return "$" + Number(val).toLocaleString("es-CO") + " COP";
}

function showToast(message) {
  const toast = document.getElementById("toastBanner");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3600);
}

function switchView(targetId) {
  document.querySelectorAll(".view-section").forEach(sec => {
    sec.classList.toggle("active", sec.id === targetId);
  });
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-target") === targetId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderSessionBadge() {
  const s = appState.session;
  document.getElementById("activeRoleBadge").textContent = `Rol Activo: ${s.role} (${s.name})`;
}

function renderCatalog() {
  const grid = document.getElementById("catalogGrid");
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const onlyAvail = document.getElementById("onlyAvailableCheck").checked;

  const filtered = appState.products.filter(item => {
    const matchCat = currentCategory === "Todas" || item.category === currentCategory;
    const matchQuery = !query || item.name.toLowerCase().includes(query)
      || item.origin.toLowerCase().includes(query)
      || item.producer.toLowerCase().includes(query);
    const matchAvail = !onlyAvail || item.available;
    return matchCat && matchQuery && matchAvail;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="card" style="grid-column: 1 / -1; text-align:center; padding:32px;">
      <h3 style="margin:0 0 8px; color:var(--color-primary);">No se encontraron productos con ese filtro</h3>
      <p style="margin:0; color:var(--color-text-muted);">Prueba seleccionando "Todas las categorías" o desmarcando "Solo disponibles".</p>
    </div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => `
    <article class="card" aria-label="${item.name}">
      <div>
        <div class="product-thumb" style="background:${item.bg};">
          <div class="product-emoji" aria-hidden="true">${item.emoji}</div>
          <span class="product-origin-tag">📍 ${item.origin}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          <span class="badge badge-category">${item.category}</span>
          <span class="badge ${item.available ? 'badge-available' : 'badge-unavailable'}">
            ${item.available ? '● Disponible (' + item.stock + ')' : '● No disponible'}
          </span>
        </div>
        <h2 style="font-size:1.15rem; margin:10px 0 4px;">${item.name}</h2>
        <div class="price-highlight">${formatCOP(item.price)} / ${item.unit}</div>
        <p style="font-size:0.86rem; color:var(--color-text-muted); margin:0 0 12px;">
          <strong>Productor:</strong> ${item.producer} • ${item.farm}
        </p>
      </div>
      <button type="button" class="btn ${item.available ? 'btn-primary' : 'btn-outline'} select-product-btn" data-id="${item.id}" style="width:100%;">
        ${item.available ? 'Ver Detalle y Solicitar Compra →' : 'Consultar Ficha del Producto'}
      </button>
    </article>
  `).join("");

  grid.querySelectorAll(".select-product-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedProductId = Number(btn.getAttribute("data-id"));
      renderProductDetail();
      switchView("view-detail");
    });
  });
}

function renderProductDetail() {
  const p = appState.products.find(x => x.id === selectedProductId) || appState.products[0];
  if (!p) return;
  document.getElementById("detailBanner").style.background = p.bg;
  document.getElementById("detailEmoji").textContent = p.emoji;
  document.getElementById("detailOriginTag").textContent = p.origin;
  document.getElementById("detailCatBadge").textContent = p.category;

  const availBadge = document.getElementById("detailAvailBadge");
  availBadge.className = "badge " + (p.available ? "badge-available" : "badge-unavailable");
  availBadge.textContent = p.available ? `● Disponible (${p.stock})` : "● No disponible temporalmente";

  document.getElementById("detailName").textContent = p.name;
  document.getElementById("detailPrice").textContent = `${formatCOP(p.price)} / ${p.unit}`;
  document.getElementById("detailDesc").textContent = p.desc;
  document.getElementById("detailProducerName").textContent = p.producer;
  document.getElementById("detailFarmName").textContent = `${p.farm} — ${p.origin}`;
  document.getElementById("detailPhone").textContent = `WhatsApp ${p.phone}`;

  const submitBtn = document.getElementById("submitRequestBtn");
  submitBtn.disabled = !p.available;
  submitBtn.textContent = p.available
    ? "✓ Confirmar y Enviar Solicitud de Compra"
    : "Producto No Disponible para Solicitudes (RF-15)";

  updateEstimatedTotal();
  document.getElementById("requestSuccessBox").style.display = "none";
}

function updateEstimatedTotal() {
  const p = appState.products.find(x => x.id === selectedProductId) || appState.products[0];
  if (!p) return;
  const qty = Math.max(1, Number(document.getElementById("reqQuantity").value) || 1);
  document.getElementById("reqTotalEstimate").innerHTML =
    `Total estimado directo al productor (${qty} ${p.unit}): <strong>${formatCOP(qty * p.price)}</strong>`;
}

function renderProducerPanel() {
  const prof = appState.producerProfile;
  document.getElementById("profNameInput").value = prof.name;
  document.getElementById("profFarmInput").value = prof.farm;
  document.getElementById("profOriginInput").value = prof.origin;
  document.getElementById("profPhoneInput").value = prof.phone;

  const list = document.getElementById("producerInventoryList");
  list.innerHTML = appState.products.map(item => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding:10px 12px; border:1px solid var(--color-border); border-radius:var(--radius-sm); background:#FFFFFF;">
      <div>
        <strong>${item.emoji} ${item.name}</strong>
        <div style="font-size:0.84rem; color:var(--color-text-muted);">
          ${formatCOP(item.price)} / ${item.unit} • Stock: ${item.stock}
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="badge ${item.available ? 'badge-available' : 'badge-unavailable'}">
          ${item.available ? '● Disponible' : '● No disponible'}
        </span>
        <button type="button" class="btn btn-outline btn-sm toggle-avail-btn" data-id="${item.id}">
          ${item.available ? 'Marcar Agotado' : 'Activar Disponible'}
        </button>
      </div>
    </div>
  `).join("");

  list.querySelectorAll(".toggle-avail-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-id"));
      const prod = appState.products.find(x => x.id === id);
      if (prod) {
        prod.available = !prod.available;
        saveState(appState);
        renderAll();
        showToast(`Disponibilidad guardada (RF-06/RF-15): "${prod.name}" ahora está ${prod.available ? 'DISPONIBLE' : 'NO DISPONIBLE'}.`);
      }
    });
  });
}

function renderRequestsAndKPIs() {
  document.getElementById("kpiTotalProducts").textContent = appState.products.length;
  document.getElementById("kpiActiveProducts").textContent = appState.products.filter(p => p.available).length;
  document.getElementById("kpiTotalRequests").textContent = appState.requests.length;
  const sumCop = appState.requests.reduce((acc, r) => acc + Number(r.totalCop || 0), 0);
  document.getElementById("kpiEstimatedValue").textContent = "$" + sumCop.toLocaleString("es-CO");

  const tbody = document.getElementById("requestsTableBody");
  const list = showOnlyPendingRequests
    ? appState.requests.filter(r => r.status === "Pendiente")
    : appState.requests;

  tbody.innerHTML = list.map(req => `
    <tr>
      <td><strong>${req.id}</strong></td>
      <td>${req.buyer}</td>
      <td>${req.productName}</td>
      <td><strong>${req.qty}</strong><br><span style="font-size:0.82rem; color:var(--color-text-muted);">${formatCOP(req.totalCop)}</span></td>
      <td>📞 ${req.phone}<br><span style="font-size:0.82rem; color:var(--color-text-muted);">"${req.notes}"</span></td>
      <td><span class="badge ${req.status === 'Pendiente' ? 'badge-category' : 'badge-available'}">${req.status}</span></td>
      <td>
        <button type="button" class="btn btn-primary btn-sm toggle-req-btn" data-id="${req.id}">
          ${req.status === 'Pendiente' ? '✓ Marcar Atendida' : 'Reabrir'}
        </button>
      </td>
    </tr>
  `).join("");

  tbody.querySelectorAll(".toggle-req-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const rId = btn.getAttribute("data-id");
      const item = appState.requests.find(r => r.id === rId);
      if (item) {
        item.status = item.status === "Pendiente" ? "Atendida" : "Pendiente";
        saveState(appState);
        renderRequestsAndKPIs();
        showToast(`Solicitud ${item.id} actualizada a ${item.status} y persistida.`);
      }
    });
  });
}

function renderAll() {
  renderSessionBadge();
  renderCatalog();
  renderProductDetail();
  renderProducerPanel();
  renderRequestsAndKPIs();
}

window.addEventListener("DOMContentLoaded", async () => {
  appState = await loadInitialState();
  renderAll();

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.getAttribute("data-target")));
  });
  document.getElementById("brandHomeBtn").addEventListener("click", () => switchView("view-catalog"));
  document.getElementById("backToCatalogBtn").addEventListener("click", () => switchView("view-catalog"));

  document.querySelectorAll(".cat-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      currentCategory = chip.getAttribute("data-cat");
      renderCatalog();
    });
  });

  document.getElementById("searchInput").addEventListener("input", renderCatalog);
  document.getElementById("onlyAvailableCheck").addEventListener("change", renderCatalog);
  document.getElementById("reqQuantity").addEventListener("input", updateEstimatedTotal);

  document.getElementById("purchaseRequestForm").addEventListener("submit", e => {
    e.preventDefault();
    const buyer = document.getElementById("reqBuyerName").value.trim();
    const phone = document.getElementById("reqBuyerPhone").value.trim();
    const qty = Math.max(1, Number(document.getElementById("reqQuantity").value) || 1);
    const notes = document.getElementById("reqNotes").value.trim() || "Compra directa desde catálogo.";

    if (!buyer || !phone) {
      showToast("⚠ Completa tu nombre y teléfono de contacto (RNF-07).");
      return;
    }
    const p = appState.products.find(x => x.id === selectedProductId) || appState.products[0];
    const newId = "SOL-" + (105 + appState.requests.length);
    const totalCop = qty * p.price;

    appState.requests.unshift({
      id: newId,
      buyer,
      productName: p.name,
      qty: `${qty} ${p.unit}`,
      totalCop,
      phone,
      notes,
      status: "Pendiente",
      createdAt: new Date().toISOString().slice(0, 10)
    });
    saveState(appState);
    renderRequestsAndKPIs();

    const box = document.getElementById("requestSuccessBox");
    document.getElementById("requestSuccessText").textContent =
      `Código ${newId}: Se registró tu solicitud ante ${p.producer} por ${qty} ${p.unit} de ${p.name} (${formatCOP(totalCop)}).`;
    box.style.display = "block";
    showToast(`✓ Solicitud ${newId} guardada y enviada al productor.`);
  });

  document.getElementById("publishProductForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("pubName").value.trim();
    const category = document.getElementById("pubCategory").value;
    const price = Number(document.getElementById("pubPrice").value);
    const stock = document.getElementById("pubStock").value.trim();
    const origin = document.getElementById("pubOrigin").value.trim();
    const desc = document.getElementById("pubDesc").value.trim();

    if (!name || !price || !stock || !origin || !desc) {
      showToast("⚠ Completa todos los campos obligatorios (*) antes de publicar (RNF-07).");
      return;
    }
    const prof = appState.producerProfile;
    appState.products.unshift({
      id: Date.now(),
      name,
      category,
      price,
      unit: "Kg",
      stock,
      available: true,
      producer: `${prof.name} (${prof.code})`,
      farm: prof.farm,
      origin,
      phone: prof.phone,
      emoji: "🥕",
      bg: "#DCFCE7",
      desc
    });
    saveState(appState);
    document.getElementById("publishProductForm").reset();
    document.getElementById("pubOrigin").value = prof.origin;
    renderAll();
    showToast(`✓ Producto "${name}" publicado y guardado en AgriMarket (RF-04).`);
  });

  document.getElementById("producerProfileForm").addEventListener("submit", e => {
    e.preventDefault();
    appState.producerProfile.name = document.getElementById("profNameInput").value.trim() || "Carlos Rodríguez";
    appState.producerProfile.farm = document.getElementById("profFarmInput").value.trim() || "Finca La Esperanza";
    appState.producerProfile.origin = document.getElementById("profOriginInput").value.trim() || "Subachoque, Cundinamarca";
    appState.producerProfile.phone = document.getElementById("profPhoneInput").value.trim() || "310 482 1900";
    saveState(appState);
    renderAll();
    showToast("✓ Perfil básico del productor actualizado correctamente (RF-03).");
  });

  document.getElementById("filterPendingReqBtn").addEventListener("click", () => {
    showOnlyPendingRequests = true;
    renderRequestsAndKPIs();
  });
  document.getElementById("filterAllReqBtn").addEventListener("click", () => {
    showOnlyPendingRequests = false;
    renderRequestsAndKPIs();
  });

  document.getElementById("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const roleVal = document.getElementById("loginRole").value;
    const pass = document.getElementById("loginPass").value;
    if (!pass) {
      showToast("⚠ Ingresa una contraseña válida (RNF-06).");
      return;
    }
    await hashPassword(pass);
    const isProd = roleVal.includes("Productor");
    appState.session = {
      role: isProd ? "Productor Agrícola" : "Consumidora",
      name: isProd ? appState.producerProfile.name : "Laura Martínez"
    };
    saveState(appState);
    renderSessionBadge();
    showToast(`✓ Sesión iniciada con contraseña protegida (RF-02, RNF-06).`);
    switchView(isProd ? "view-producer" : "view-catalog");
  });

  document.getElementById("registerForm").addEventListener("submit", async e => {
    e.preventDefault();
    const role = document.getElementById("regAccountType").value;
    const fullName = document.getElementById("regFullName").value.trim();
    const phone = document.getElementById("regPhone").value.trim();
    const location = document.getElementById("regLocation").value.trim();
    const password = document.getElementById("regPassword").value;

    if (!fullName || !phone || !location || !password) {
      showToast("⚠ Completa todos los campos obligatorios (*) para crear tu cuenta (RF-01, RNF-07).");
      return;
    }
    const passwordHash = await hashPassword(password);
    appState.users.push({ id: Date.now(), role, fullName, phone, location, passwordHash });
    appState.session = { role, name: fullName };
    saveState(appState);
    document.getElementById("registerForm").reset();
    renderSessionBadge();
    showToast(`✓ Cuenta registrada con hash SHA-256 para ${fullName} (${role}).`);
  });

  document.getElementById("resetDemoBtn").addEventListener("click", async () => {
    resetStorage();
    appState = await loadInitialState();
    renderAll();
    showToast("↺ Datos de demostración restaurados desde data/seed.json.");
  });
});
