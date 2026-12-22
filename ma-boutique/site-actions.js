// Akwaba Market: actions exposed to the agentic runtime.
// Tools become website_<name> for the model (see actions.agentTools).
// Demo data: to be validated by the shop before any real use.

const MENU = [
  { id: "rice-5kg", name: "Fragrant rice 5 kg", category: "main", priceFcfa: 4500, available: true,
    ingredients: ["rice"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "oil-1l", name: "Vegetable oil 1 L", category: "main", priceFcfa: 1500, available: true,
    ingredients: ["vegetable oil"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "sugar-1kg", name: "Sugar 1 kg", category: "main", priceFcfa: 800, available: true,
    ingredients: ["sugar"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "milk-powder-400g", name: "Powdered milk 400 g", category: "main", priceFcfa: 2500, available: true,
    ingredients: ["milk powder"], diet: ["vegetarian", "gluten-free"], allergens: ["milk"] },
  { id: "spaghetti-500g", name: "Spaghetti pasta 500 g", category: "main", priceFcfa: 500, available: true,
    ingredients: ["durum wheat semolina"], diet: ["vegan"], allergens: ["gluten"] },
  { id: "attieke-1kg", name: "Attiéké (cassava semolina) 1 kg", category: "main", priceFcfa: 1000, available: true,
    ingredients: ["cassava"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "plantain-1kg", name: "Plantain bananas 1 kg", category: "side", priceFcfa: 800, available: true,
    ingredients: ["plantain"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "biscuits", name: "Butter biscuits 200 g", category: "dessert", priceFcfa: 500, available: true,
    ingredients: ["wheat flour", "egg", "milk", "sugar", "vegetable oil"],
    diet: ["vegetarian"], allergens: ["gluten", "eggs", "milk"] },
  { id: "bissap-1l", name: "Hibiscus (bissap) juice carton 1 L", category: "drink", priceFcfa: 800, available: true,
    ingredients: ["hibiscus flowers", "sugar", "mint"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "ginger-drink-33cl", name: "Ginger and pineapple drink 33 cl", category: "drink", priceFcfa: 400, available: false,
    ingredients: ["ginger", "pineapple", "sugar"], diet: ["vegan", "gluten-free"], allergens: [] },
  { id: "spice-sachets", name: "Assorted spice sachets (composition varies)", category: "main", priceFcfa: 300, available: true,
    ingredients: ["varies"], diet: [], allergens: null },
];

const ALLERGEN_KEYS = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "molluscs", "lupin"];

const FACTS = {
  currency: "FCFA",
  city: "Abidjan",
  fulfillment: ["pickup", "delivery"],
  openingHours: "Monday-Saturday 11:00-22:00 (example)",
  note: "Demo order: no payment is taken.",
  allergenNotice: "Cross-contact is not documented for any dish. Severe allergy: confirm with the boutique.",
};

class Boutique {
  constructor() {
    this.cart = new Map();
    this.version = 0;
    this.lastOrder = null;
    this.orderCount = 0;
  }

  catalogIds() { return MENU.map((m) => m.id); }
  find(id) { return MENU.find((m) => m.id === id); }

  cartView() {
    const lines = [...this.cart].map(([id, quantity]) => {
      const m = this.find(id);
      return { id, name: m.name, quantity, unitFcfa: m.priceFcfa, lineFcfa: m.priceFcfa * quantity };
    });
    return { version: this.version, lines, totalFcfa: lines.reduce((s, l) => s + l.lineFcfa, 0) };
  }

  getState() {
    return {
      menu: JSON.parse(JSON.stringify(MENU)),
      allergenKeys: ALLERGEN_KEYS,
      cart: this.cartView(),
      lastOrder: this.lastOrder,
      now: new Date().toISOString(),
      facts: FACTS,
    };
  }

  notify() {
    globalThis.dispatchEvent?.(new CustomEvent("boutique:change", { detail: this.getState() }));
  }

  addItem(id, quantity) {
    const m = this.find(id);
    if (!m) return { ok: false, reason: "Unknown menu id.", field: "id" };
    if (!m.available) return { ok: false, reason: `${m.name} is not available today.`, field: "id" };
    this.cart.set(id, Math.min(99, (this.cart.get(id) || 0) + quantity));
    this.version += 1;
    this.notify();
    return { ok: true, cart: this.cartView() };
  }

  setQuantities(items) {
    for (const it of items) {
      const m = this.find(it.id);
      if (!m) return { ok: false, reason: `Unknown menu id: ${it.id}.`, field: "items" };
      if (it.quantity > 0 && !m.available) return { ok: false, reason: `${m.name} is not available today.`, field: "items" };
    }
    for (const it of items) {
      if (it.quantity === 0) this.cart.delete(it.id);
      else this.cart.set(it.id, it.quantity);
    }
    this.version += 1;
    this.notify();
    return { ok: true, cart: this.cartView() };
  }

  checkAllergens(excluded, itemIds) {
    const bad = excluded.filter((a) => !ALLERGEN_KEYS.includes(a));
    if (bad.length) return { ok: false, reason: `Unknown allergen keys: ${bad.join(", ")}.`, field: "excludedAllergens" };
    const pool = itemIds?.length ? MENU.filter((m) => itemIds.includes(m.id)) : MENU;
    const results = pool.map((m) => {
      if (m.allergens === null) return { id: m.id, name: m.name, status: "UNKNOWN", reason: "Allergen data not documented." };
      const hits = m.allergens.filter((a) => excluded.includes(a));
      return hits.length
        ? { id: m.id, name: m.name, status: "CONTAINS", allergens: hits }
        : { id: m.id, name: m.name, status: "SAFE_ON_LISTED_ALLERGENS", declaredAllergens: m.allergens };
    });
    return { ok: true, excluded, results, notice: FACTS.allergenNotice };
  }

  validateOrder(args) {
    if (this.cart.size === 0) return { ok: false, reason: "The cart is empty.", field: "cart" };
    if (args.expectedVersion !== this.version) {
      return { ok: false, reason: "The cart changed. Read the state again and retry.", field: "expectedVersion", currentVersion: this.version };
    }
    if (!args.customerName?.trim()) return { ok: false, reason: "Customer name is required.", field: "customerName" };
    if (args.fulfillment === "delivery" && !args.address?.trim()) {
      return { ok: false, reason: "A delivery address is required.", field: "address" };
    }
    if (args.orderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(args.orderTime)) {
      return { ok: false, reason: "orderTime must be HH:MM (24h).", field: "orderTime" };
    }
    for (const id of this.cart.keys()) {
      if (!this.find(id).available) return { ok: false, reason: `${this.find(id).name} is no longer available.`, field: "cart" };
    }
    return null;
  }

  checkOrder(args) {
    const fail = this.validateOrder(args);
    if (fail) return fail;
    const cart = this.cartView();
    const money = (n) => `${n.toLocaleString("fr-FR")} FCFA`;
    return {
      ok: true,
      items: cart.lines.map((l) => ({ quantity: l.quantity, name: l.name, lineTotal: money(l.lineFcfa) })),
      total: money(cart.totalFcfa),
      name: args.customerName.trim(),
      destination: args.fulfillment === "delivery" ? `Delivery to ${args.address.trim()}` : "Pickup",
      when: args.orderTime || "as soon as possible",
    };
  }

  placeOrder(args) {
    const fail = this.validateOrder(args);
    if (fail) return fail;
    this.orderCount += 1;
    const cart = this.cartView();
    this.lastOrder = {
      number: `MB-${String(this.orderCount).padStart(4, "0")}`,
      status: "received (demo, no payment)",
      customerName: args.customerName.trim(),
      fulfillment: args.fulfillment,
      address: args.fulfillment === "delivery" ? args.address.trim() : null,
      orderTime: args.orderTime || "asap",
      lines: cart.lines,
      totalFcfa: cart.totalFcfa,
    };
    this.cart.clear();
    this.version += 1;
    this.notify();
    return { ok: true, order: this.lastOrder };
  }
}

// Single instance, shared with the interface: import { boutique } from this module.
export const boutique = new Boutique();
globalThis.MaBoutique = boutique;

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.menuStateAction());
    actions.register(SiteActions.allergensAction());
    actions.register(SiteActions.addToCartAction());
    actions.register(SiteActions.setCartQuantitiesAction());
    actions.register(SiteActions.placeDemoOrderAction());
  }

  static menuStateAction() {
    return {
      name: "get_menu_state",
      description: "Read the full menu (ids, prices in FCFA, ingredients, dietary labels, declared allergens, availability), the cart with its version, the latest demo order, the current time and the shop facts. Call it before answering about any of these, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => boutique.getState(),
    };
  }

  static allergensAction() {
    return {
      name: "get_allergens",
      description: "Check which products contain the given allergens. Returns CONTAINS, SAFE_ON_LISTED_ALLERGENS or UNKNOWN per product. UNKNOWN must never be presented as safe. Cross-contact is not documented.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["excludedAllergens"],
        properties: {
          excludedAllergens: {
            type: "array",
            minItems: 1,
            items: { type: "string", enum: ALLERGEN_KEYS },
            description: "Allergen keys to exclude.",
          },
          itemIds: {
            type: "array",
            items: { type: "string", enum: boutique.catalogIds() },
            description: "Optional dish ids to check; all dishes when omitted.",
          },
        },
      },
      execute: (args) => boutique.checkAllergens(args.excludedAllergens, args.itemIds),
    };
  }

  static addToCartAction() {
    return {
      name: "add_to_cart",
      description: "Call it only when the visitor asks, with an id from website_get_menu_state. Adds a quantity of one dish to the cart, keeping the rest. If the visitor declared an allergy, run website_get_allergens first. Returns the cart with its new version, or ok false with a reason. Does not place an order.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id", "quantity"],
        properties: {
          id: { type: "string", enum: boutique.catalogIds(), description: "Produits id." },
          quantity: { type: "integer", minimum: 1, maximum: 99, description: "How many to add." },
        },
      },
      execute: (args) => boutique.addItem(args.id, args.quantity),
    };
  }

  static setCartQuantitiesAction() {
    return {
      name: "set_cart_quantities",
      description: "Call it only when the visitor asks to change or remove dishes. Sets the exact quantity of each listed dish; 0 removes it, and unlisted dishes stay. Checks every line before changing any. Returns the cart with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: MENU.length,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "quantity"],
              properties: {
                id: { type: "string", enum: boutique.catalogIds(), description: "Produits id." },
                quantity: { type: "integer", minimum: 0, maximum: 99, description: "New quantity; 0 removes." },
              },
            },
          },
        },
      },
      execute: (args) => boutique.setQuantities(args.items),
    };
  }

  static placeDemoOrderAction() {
    return {
      name: "place_demo_order",
      description: "Place the demo order for the whole cart. First ask the visitor's name, pickup or delivery, and the address for delivery. In the same turn, call website_get_menu_state and use its cart version as expectedVersion. The browser asks the visitor to confirm. Returns the order with its number. No payment is taken.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["customerName", "fulfillment", "expectedVersion"],
        properties: {
          customerName: { type: "string", maxLength: 80 },
          fulfillment: { type: "string", enum: ["pickup", "delivery"] },
          address: { type: "string", maxLength: 300, description: "Only for delivery." },
          orderTime: { type: "string", maxLength: 5, description: "HH:MM 24h today; omit for as soon as possible." },
          expectedVersion: { type: "integer", minimum: 0, description: "Latest cart version." },
        },
      },
      execute: (args) => boutique.placeOrder(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;

export const App = { page: boutique };
