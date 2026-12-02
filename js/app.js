const MENU = [
  { id: "frutti-di-mare", name: "Frutti di Mare", desc: "Tagliatelle con mix de mariscos y vino blanco.", price: 14.50, category: "Platos", image: "images/frutti-di-mare.jpg" },
  { id: "especial-del-chef", name: "Especial del Chef", desc: "Mix de mariscos con salsa rosé de la casa.", price: 15.50, category: "Platos", image: "images/especial-del-chef.jpg" },
  { id: "pomodoro", name: "Salsa Pomodoro", desc: "--.", price: 0, category: "Salsas", image: "images/pomodoro.jpg" },
  { id: "mare-verde", name: "Maré Verde", desc: "Spaghetti con camaron, calamar y pesto de albahaca.", price: 13, category: "Platos", image: "images/mare-verde.jpg" },
  { id: "mare-clasica", name: "Maré Clasica", desc: "Camaron, calamar y mejillon, con salsa pomodoro y pasta.", price: 12.50, category: "Platos", image: "images/mare-clasica.webp" },
  { id: "alfredo", name: "Salsa Alfredo", desc: "--.", price: 0, category: "Salsas", image: "images/alfredo.jpg" },
  { id: "pesto-genovese", name: "Pesto Genovese", desc: "--.", price: 0, category: "Salsas", image: "images/pesto-genovese.jpg" },
  { id: "arrabbiata", name: "Salsa Picante Arrabbiata", desc: "--.", price: 0, category: "Salsas", image: "images/arrabbiata.jpg" },
  { id: "diavola-de-ajo", name: "Salsa Picante Diavola de Ajo", desc: "--.", price: 0, category: "Salsas", image: "images/diavola-de-ajo.jpg" },
  { id: "gamberi-cremosi", name: "Gamberi Cremosi", desc: "Fettuccine con camarones, ajo y parmesano.", price: 13.50, category: "Platos", image: "images/gamberi-cremosi.jpg" },
  { id: "berry-slice", name: "Porción Lumen de frutas rojas", desc: "Pastel de vainilla por capas, crema de frambuesa y frutas frescas.", price: 9, category: "Dulces", image: "images/berry-tart.jpg" },
  { id: "berry-pulse", name: "Pulso de frutos rojos", desc: "Un refresco espeso de frutos rojos coronado con fresa y arándano.", price: 8, category: "Bebidas", image: "images/citrus-pulse.jpg" },
  { id: "gold-cooler", name: "Refresco dorado de cítricos", desc: "Naranja recién prensada con una rodaja fresca y abundante hielo.", price: 7, category: "Bebidas", image: "images/mango-cooler.jpg" }
];

const RIDER_IDS = ["frutti-di-mare", "mare-clasica", "gamberi-cremosi", "berry-pulse", "alfredo", "gold-cooler"];
const FEATURE_IDS = ["mare-clasica", "frutti-di-mare", "gamberi-cremosi"];
const TABS = ["home", "menu", "orders", "contact"];

const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const narrowQuery = window.matchMedia("(max-width: 800px)");

let cart = load("lumen-cart", []);
let orders = load("lumen-orders", []);
let filter = "Todos";
let homeActive = true;
let toastTimer = 0;
let pointer = { x: 0.72, y: 0.35 };
let glowX = window.innerWidth * 0.7;
let glowY = window.innerHeight * 0.35;
let targetX = glowX;
let targetY = glowY;

const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
const wave = document.getElementById("wave");
const glow = document.getElementById("cursor-glow");

const blobs = [
  { hue: 330, x: 0.18, y: 0.28, r: 0.42, s: 0.8, p: 0.4 },
  { hue: 46, x: 0.72, y: 0.22, r: 0.36, s: 0.55, p: 1.7 },
  { hue: 168, x: 0.58, y: 0.72, r: 0.4, s: 0.62, p: 3.1 },
  { hue: 18, x: 0.88, y: 0.66, r: 0.28, s: 0.9, p: 2.2 },
  { hue: 92, x: 0.12, y: 0.78, r: 0.3, s: 0.5, p: 4.4 }
];

function load(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function money(amount) {
  return `$${amount.toFixed(2)}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function itemById(id) {
  return MENU.find((item) => item.id === id);
}

function qtyOf(id) {
  return cart.find((line) => line.id === id)?.qty || 0;
}

function cartCount() {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}

function cartTotal() {
  return cart.reduce((sum, line) => sum + line.qty * itemById(line.id).price, 0);
}

function persist() {
  localStorage.setItem("lumen-cart", JSON.stringify(cart));
  localStorage.setItem("lumen-orders", JSON.stringify(orders));
  renderBadge();
  paintBuy(document);
  if (!document.getElementById("orders").hidden) renderOrders();
}

function toast(message) {
  const node = document.getElementById("toast");
  node.textContent = message;
  node.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("is-on"), 1800);
}

function cardHTML(item) {
  return `<article class="dish" data-tilt>
    <div class="dish-photo"><img src="${item.image}" alt="${escapeHtml(item.name)}"></div>
    <div class="dish-body">
      <div class="dish-top"><h3>${escapeHtml(item.name)}</h3><span class="price">${money(item.price)}</span></div>
      <p>${escapeHtml(item.desc)}</p>
      <div class="dish-meta"><span class="tag">${escapeHtml(item.category)}</span><div class="buy" data-buy="${item.id}"></div></div>
    </div>
  </article>`;
}

function paintBuy(root) {
  root.querySelectorAll("[data-buy]").forEach((slot) => {
    const id = slot.dataset.buy;
    const qty = qtyOf(id);
    slot.innerHTML = qty
      ? `<button type="button" data-action="dec" data-id="${id}" aria-label="Reducir cantidad">−</button><span>${qty}</span><button type="button" data-action="inc" data-id="${id}" aria-label="Aumentar cantidad">+</button>`
      : `<button type="button" data-action="add" data-id="${id}">Añadir</button>`;
  });
}

function renderFeatures() {
  const root = document.getElementById("features");
  root.innerHTML = FEATURE_IDS.map((id) => cardHTML(itemById(id))).join("");
  paintBuy(root);
  bindTilt(root);
}

function renderMenu() {
  const list = MENU.filter((item) => filter === "Todos" || item.category === filter);
  const root = document.getElementById("menu-grid");
  root.innerHTML = list.map(cardHTML).join("");
  paintBuy(root);
  bindTilt(root);
}

function renderBadge() {
  const count = document.getElementById("count");
  const total = cartCount();
  count.textContent = String(total);
  count.hidden = total === 0;
}

function renderOrders() {
  const lines = document.getElementById("cart-lines");
  if (!cart.length) {
    lines.innerHTML = `<div class="empty"><p>Tu bandeja está vacía. Los platos de la portada y del menú se pueden añadir aquí.</p><button type="button" class="btn btn-lime" data-tab="menu">Buscar algo luminoso</button></div>`;
  } else {
    lines.innerHTML = cart.map((line) => {
      const item = itemById(line.id);
      return `<article class="line">
        <img src="${item.image}" alt="">
        <div class="line-main">
          <div>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${money(item.price)} cada uno</p>
          </div>
          <div class="buy" data-buy="${item.id}"></div>
        </div>
        <strong>${money(item.price * line.qty)}</strong>
      </article>`;
    }).join("");
    paintBuy(lines);
  }
  document.getElementById("cart-total").textContent = money(cartTotal());
  document.getElementById("place-order").disabled = cart.length === 0;

  const history = document.getElementById("history");
  history.innerHTML = orders.length
    ? orders.map((order) => `<article class="receipt${order.fresh ? " is-new" : ""}">
        <h4>${escapeHtml(order.id)} · ${escapeHtml(order.name)}</h4>
        <p>${escapeHtml(order.when)} · recogida en ${escapeHtml(order.pickup)}</p>
        <p>${order.items.map((line) => `${escapeHtml(line.name)} × ${line.qty}`).join(", ")}</p>
        <p><strong>${money(order.total)}</strong>${order.note ? ` · ${escapeHtml(order.note)}` : ""}</p>
      </article>`).join("")
    : `<div class="empty">Aún no hay recogidas. Cuando realices una, el vale aparecerá aquí.</div>`;
  orders.forEach((order) => { delete order.fresh; });
}

function show(tab) {
  if (!TABS.includes(tab)) tab = "home";
  homeActive = tab === "home";
  TABS.forEach((name) => {
    const view = document.getElementById(name);
    const on = name === tab;
    view.hidden = !on;
    document.querySelectorAll(`.tabs [data-tab="${name}"]`).forEach((button) => {
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-selected", on ? "true" : "false");
    });
  });
  if (location.hash !== `#${tab}`) history.replaceState(null, "", `#${tab}`);
  const titles = { home: "Inicio", menu: "Menú", orders: "Pedidos", contact: "Contacto" };
  document.title = tab === "home" ? "Lumen Kitchen" : `${titles[tab]} · Lumen Kitchen`;
  if (tab === "menu") renderMenu();
  if (tab === "orders") renderOrders();
  if (tab === "home") fitCanvas();
  window.scrollTo(0, 0);
}

function add(id, source) {
  const found = cart.find((line) => line.id === id);
  if (found) found.qty = Math.min(12, found.qty + 1);
  else cart.push({ id, qty: 1 });
  persist();
  toast(`Añadido: ${itemById(id).name}`);
  const scope = source?.closest("article, .rider") || document;
  scope.querySelector(`[data-action="inc"][data-id="${id}"], [data-action="add"][data-id="${id}"]`)?.focus();
}

function change(id, delta) {
  const found = cart.find((line) => line.id === id);
  if (!found) return;
  found.qty += delta;
  if (found.qty <= 0) cart = cart.filter((line) => line.id !== id);
  persist();
}

function buildRiders() {
  wave.innerHTML = RIDER_IDS.map((id) => {
    const item = itemById(id);
    return `<button type="button" class="rider" data-action="add" data-id="${item.id}" aria-label="Añadir ${escapeHtml(item.name)}">
      <img src="${item.image}" alt="">
      <span>${escapeHtml(item.name)}</span>
    </button>`;
  }).join("");
}

function placeRiders(now) {
  const riders = [...wave.children];
  if (!motionOK || narrowQuery.matches) {
    riders.forEach((rider) => { rider.style.transform = ""; });
    return;
  }
  const width = wave.clientWidth;
  const height = wave.clientHeight;
  riders.forEach((rider, index) => {
    const progress = (index / riders.length + now * 0.000045) % 1;
    const x = progress * (width + 80) - 40;
    const y = height * 0.48
      + Math.sin(progress * Math.PI * 2 + now * 0.001) * Math.min(42, height * 0.16)
      + (pointer.y - 0.5) * 12;
    const scale = 0.84 + (1 - Math.abs(progress - 0.5) * 2) * 0.22;
    rider.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    rider.style.zIndex = String(Math.round(scale * 100));
  });
}

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawField(now) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height || !homeActive) return;
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";
  blobs.forEach((blob) => {
    const drift = motionOK ? now : 0;
    const x = (blob.x + Math.sin(drift * 0.00028 * blob.s + blob.p) * 0.08 + (pointer.x - 0.5) * 0.08) * width;
    const y = (blob.y + Math.cos(drift * 0.00022 * blob.s + blob.p) * 0.07 + (pointer.y - 0.5) * 0.06) * height;
    const radius = blob.r * Math.min(width, height);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `hsla(${blob.hue}, 100%, 64%, 0.9)`);
    gradient.addColorStop(0.42, `hsla(${blob.hue}, 95%, 52%, 0.28)`);
    gradient.addColorStop(1, `hsla(${blob.hue}, 95%, 50%, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalCompositeOperation = "source-over";
}

function followGlow() {
  if (!finePointer || !motionOK) return;
  glowX += (targetX - glowX) * 0.12;
  glowY += (targetY - glowY) * 0.12;
  glow.hidden = false;
  glow.style.transform = `translate(${glowX}px, ${glowY}px)`;
}

function frame(now) {
  if (homeActive && motionOK) {
    drawField(now);
    placeRiders(now);
    followGlow();
  }
  requestAnimationFrame(frame);
}

function bindTilt(root) {
  if (!finePointer || !motionOK) return;
  root.querySelectorAll("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab], [data-tab-link]");
  if (tab) {
    event.preventDefault();
    show(tab.dataset.tab || tab.dataset.tabLink);
  }
  const action = event.target.closest("[data-action]");
  if (!action) return;
  const id = action.dataset.id;
  if (action.dataset.action === "add") add(id, action);
  if (action.dataset.action === "inc") change(id, 1);
  if (action.dataset.action === "dec") change(id, -1);
});

document.getElementById("menu").addEventListener("click", (event) => {
  const chip = event.target.closest("[data-filter]");
  if (!chip) return;
  filter = chip.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.classList.toggle("is-on", button === chip);
  });
  renderMenu();
});

document.getElementById("checkout").addEventListener("submit", (event) => {
  event.preventDefault();
  const error = document.getElementById("checkout-error");
  if (!cart.length) {
    error.textContent = "Añade un plato antes de realizar la recogida.";
    return;
  }
  const data = new FormData(event.target);
  const name = String(data.get("name") || "").trim();
  if (!name) {
    error.textContent = "Añade un nombre para el panel de recogida.";
    return;
  }
  const order = {
    id: `LK-${Math.floor(1000 + Math.random() * 9000)}`,
    name,
    pickup: String(data.get("pickup")),
    note: String(data.get("note") || "").trim(),
    when: new Date().toLocaleString("es-ES", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
    items: cart.map((line) => ({ name: itemById(line.id).name, qty: line.qty })),
    total: cartTotal(),
    fresh: true
  };
  orders = [order, ...orders].slice(0, 8);
  cart = [];
  event.target.reset();
  error.textContent = "";
  persist();
  toast(`La recogida ${order.id} está en el panel`);
});

document.getElementById("contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  const name = String(data.get("name") || "").trim();
  document.getElementById("contact-status").textContent = `Gracias, ${name}. La sala nocturna te escribirá pronto.`;
  event.target.reset();
});

document.getElementById("stage").addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = (event.clientX - rect.left) / rect.width;
  pointer.y = (event.clientY - rect.top) / rect.height;
  targetX = event.clientX;
  targetY = event.clientY;
});

window.addEventListener("resize", () => {
  fitCanvas();
  if (!motionOK || narrowQuery.matches) placeRiders(0);
});

window.addEventListener("hashchange", () => {
  show((location.hash || "#home").slice(1));
});

buildRiders();
renderFeatures();
renderBadge();
show((location.hash || "#home").slice(1));
fitCanvas();
if (!motionOK) {
  drawField(0);
  placeRiders(0);
}
requestAnimationFrame(frame);
