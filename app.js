// ----- Data: every product shown on the page comes from this array -----
const products = [
  { id: 1, name: "Notebook", price: 120, category: "Stationery", tag: "NB" },
  { id: 2, name: "Pen pack", price: 80, category: "Stationery", tag: "PN" },
  { id: 3, name: "Sticky notes", price: 60, category: "Stationery", tag: "SN" },
  { id: 4, name: "Backpack", price: 1299, category: "Accessories", tag: "BP" },
  { id: 5, name: "Water bottle", price: 349, category: "Accessories", tag: "WB" },
  { id: 6, name: "Mouse pad", price: 199, category: "Accessories", tag: "MP" },
  { id: 7, name: "Phone stand", price: 249, category: "Accessories", tag: "PS" },
  { id: 8, name: "Desk lamp", price: 650, category: "Home", tag: "DL" },
  { id: 9, name: "Wall clock", price: 520, category: "Home", tag: "WC" }
];

const STORAGE_KEY = "cart";
const DELIVERY_FEE = 40;
const FREE_DELIVERY_FROM = 500;
const MAX_QTY = 99;

// ----- State: the cart is an object { productId: quantity } -----
let cart = loadCart();
let category = "all";

const el = {
  products: document.getElementById("products"),
  filters: document.querySelectorAll("[data-category]"),
  cartCount: document.getElementById("cart-count"),
  empty: document.getElementById("empty"),
  cartBody: document.getElementById("cart-body"),
  rows: document.getElementById("cart-rows"),
  items: document.getElementById("items"),
  subtotal: document.getElementById("subtotal"),
  delivery: document.getElementById("delivery"),
  total: document.getElementById("total"),
  hint: document.getElementById("delivery-hint"),
  status: document.getElementById("status"),
  checkout: document.getElementById("checkout"),
  dialog: document.getElementById("dialog"),
  dialogItems: document.getElementById("dialog-items"),
  dSubtotal: document.getElementById("d-subtotal"),
  dDelivery: document.getElementById("d-delivery"),
  dTotal: document.getElementById("d-total")
};

// ----- Helpers -----
function money(value) {
  return value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
}

function findProduct(id) {
  return products.find(function (p) { return p.id === Number(id); });
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ----- Storage: bad or old data never breaks the page -----
function loadCart() {
  const clean = {};
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && typeof data === "object" && !Array.isArray(data)) {
      Object.keys(data).forEach(function (id) {
        const qty = Number(data[id]);
        if (findProduct(id) && Number.isInteger(qty) && qty > 0) {
          clean[id] = Math.min(qty, MAX_QTY);
        }
      });
    }
  } catch (e) { /* ignore and start with an empty cart */ }
  return clean;
}

function saveCart() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) { /* storage blocked */ }
}

// ----- Cart logic -----
function addToCart(id) {
  cart[id] = Math.min((cart[id] || 0) + 1, MAX_QTY);
  announce(findProduct(id).name + " added to cart.");
  update();
}

function changeQuantity(id, delta) {
  const next = (cart[id] || 0) + delta;
  if (next <= 0) { removeItem(id); return; }
  cart[id] = Math.min(next, MAX_QTY);
  update();
}

function removeItem(id) {
  const product = findProduct(id);
  delete cart[id];
  announce(product.name + " removed from cart.");
  update();
}

function totals() {
  const ids = Object.keys(cart);
  const subtotal = ids.reduce(function (sum, id) {
    return sum + findProduct(id).price * cart[id];
  }, 0);
  const count = ids.reduce(function (sum, id) { return sum + cart[id]; }, 0);
  const delivery = subtotal > 0 && subtotal < FREE_DELIVERY_FROM ? DELIVERY_FEE : 0;
  return { subtotal: subtotal, count: count, delivery: delivery, total: subtotal + delivery };
}

function announce(message) {
  el.status.textContent = message;
}

// ----- Rendering -----
function renderProducts() {
  el.products.innerHTML = "";
  products
    .filter(function (p) { return category === "all" || p.category === category; })
    .forEach(function (p) {
      const li = make("li", "product");
      li.append(make("div", "thumb", p.tag));
      li.append(make("h3", "", p.name));
      li.append(make("p", "category", p.category));
      li.append(make("p", "price", money(p.price)));
      const btn = make("button", "primary", "Add to cart");
      btn.type = "button";
      btn.dataset.action = "add";
      btn.dataset.id = p.id;
      btn.setAttribute("aria-label", "Add " + p.name + " to cart");
      li.append(btn);
      el.products.append(li);
    });
  el.filters.forEach(function (b) {
    const on = b.dataset.category === category;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

function qtyButton(label, action, id, text) {
  const b = make("button", "qty-btn", text);
  b.type = "button";
  b.dataset.action = action;
  b.dataset.id = id;
  b.setAttribute("aria-label", label);
  return b;
}

function renderCart() {
  const t = totals();
  const hasItems = t.count > 0;
  el.cartCount.textContent = t.count;
  el.empty.hidden = hasItems;
  el.cartBody.hidden = !hasItems;
  el.checkout.disabled = !hasItems;
  el.rows.innerHTML = "";

  Object.keys(cart).forEach(function (id) {
    const p = findProduct(id);
    const tr = document.createElement("tr");

    const name = make("td", "", p.name);
    name.dataset.label = "Item";

    const qty = make("td", "qty");
    qty.dataset.label = "Quantity";
    qty.append(qtyButton("Decrease quantity of " + p.name, "minus", id, "\u2212"));
    qty.append(make("span", "qty-num", String(cart[id])));
    qty.append(qtyButton("Increase quantity of " + p.name, "plus", id, "+"));

    const line = make("td", "", money(p.price * cart[id]));
    line.dataset.label = "Total";

    const rm = make("td");
    const rmBtn = make("button", "remove", "Remove");
    rmBtn.type = "button";
    rmBtn.dataset.action = "remove";
    rmBtn.dataset.id = id;
    rmBtn.setAttribute("aria-label", "Remove " + p.name + " from cart");
    rm.append(rmBtn);

    tr.append(name, qty, line, rm);
    el.rows.append(tr);
  });

  el.items.textContent = t.count;
  el.subtotal.textContent = money(t.subtotal);
  el.delivery.textContent = t.delivery === 0 ? "Free" : money(t.delivery);
  el.total.textContent = money(t.total);
  if (t.delivery > 0) {
    el.hint.textContent = "Add " + money(FREE_DELIVERY_FROM - t.subtotal) + " more for free delivery.";
  } else {
    el.hint.textContent = hasItems ? "You get free delivery on this order." : "";
  }
}

function update() {
  saveCart();
  renderCart();
}

// ----- Checkout preview (dialog) -----
function openDialog() {
  const t = totals();
  if (t.count === 0) return;
  el.dialogItems.innerHTML = "";
  Object.keys(cart).forEach(function (id) {
    const p = findProduct(id);
    const li = make("li");
    li.append(make("span", "", p.name + " \u00d7 " + cart[id]));
    li.append(make("span", "", money(p.price * cart[id])));
    el.dialogItems.append(li);
  });
  el.dSubtotal.textContent = money(t.subtotal);
  el.dDelivery.textContent = t.delivery === 0 ? "Free" : money(t.delivery);
  el.dTotal.textContent = money(t.total);
  if (typeof el.dialog.showModal === "function") el.dialog.showModal();
  else el.dialog.setAttribute("open", "");
}

function closeDialog() {
  if (typeof el.dialog.close === "function") el.dialog.close();
  else el.dialog.removeAttribute("open");
}

// ----- Events (event delegation) -----
el.products.addEventListener("click", function (e) {
  const btn = e.target.closest("[data-action='add']");
  if (btn) addToCart(Number(btn.dataset.id));
});

el.rows.addEventListener("click", function (e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  if (btn.dataset.action === "plus") changeQuantity(id, 1);
  if (btn.dataset.action === "minus") changeQuantity(id, -1);
  if (btn.dataset.action === "remove") removeItem(id);
});

el.filters.forEach(function (b) {
  b.addEventListener("click", function () {
    category = b.dataset.category;
    renderProducts();
  });
});

el.checkout.addEventListener("click", openDialog);
document.getElementById("close").addEventListener("click", closeDialog);
document.getElementById("confirm").addEventListener("click", function () {
  cart = {};
  closeDialog();
  update();
  announce("Demo order finished. Nothing was bought and no payment was taken.");
});
// Clicking the dark area behind the dialog closes it
el.dialog.addEventListener("click", function (e) {
  if (e.target === el.dialog) closeDialog();
});

renderProducts();
renderCart();
