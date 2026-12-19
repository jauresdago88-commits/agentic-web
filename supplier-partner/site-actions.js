const ITEMS = [
  {
    "id": "attieke",
    "name": "Attiéké",
    "origin": "Dabou area",
    "status": "in_stock",
    "leadDays": 0,
    "summary": "From Dabou area; in stock; lead time 0 day(s)."
  },
  {
    "id": "plantain",
    "name": "Plantain",
    "origin": "Agboville area",
    "status": "in_stock",
    "leadDays": 0,
    "summary": "From Agboville area; in stock; lead time 0 day(s)."
  },
  {
    "id": "fish",
    "name": "Fresh and smoked fish",
    "origin": "Abidjan fishing port",
    "status": "in_stock",
    "leadDays": 0,
    "summary": "From Abidjan fishing port; in stock; lead time 0 day(s)."
  },
  {
    "id": "tuna",
    "name": "Tuna",
    "origin": "Abidjan port",
    "status": "in_stock",
    "leadDays": 0,
    "summary": "From Abidjan port; in stock; lead time 0 day(s)."
  },
  {
    "id": "chicken",
    "name": "Chicken",
    "origin": "farms around Abidjan",
    "status": "in_stock",
    "leadDays": 0,
    "summary": "From farms around Abidjan; in stock; lead time 0 day(s)."
  },
  {
    "id": "peanut-paste",
    "name": "Peanut paste",
    "origin": "Korhogo area",
    "status": "in_stock",
    "leadDays": 1,
    "summary": "From Korhogo area; in stock; lead time 1 day(s)."
  },
  {
    "id": "yam",
    "name": "Yam",
    "origin": "Bouaké area",
    "status": "low_stock",
    "leadDays": 2,
    "summary": "From Bouaké area; low stock; lead time 2 day(s)."
  },
  {
    "id": "hibiscus",
    "name": "Hibiscus flowers",
    "origin": "northern Côte d'Ivoire",
    "status": "in_stock",
    "leadDays": 1,
    "summary": "From northern Côte d'Ivoire; in stock; lead time 1 day(s)."
  },
  {
    "id": "ginger",
    "name": "Ginger",
    "origin": "Man area",
    "status": "out_of_stock",
    "leadDays": 5,
    "summary": "From Man area; out of stock; lead time 5 day(s)."
  }
];
const FACTS = {"country": "Côte d'Ivoire", "note": "Demo data invented for the Open Agentic Web Challenge."};

class Desk {
  catalogIds() { return ITEMS.map((i) => i.id); }
  getState() { return { items: ITEMS.map((i) => ({ id: i.id, name: i.name })), facts: FACTS }; }
  check(id) {
    const item = ITEMS.find((i) => i.id === id);
    return item ? { ok: true, item, facts: FACTS } : { ok: false, reason: "Unknown id.", field: "id" };
  }
}

const desk = new Desk();

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "list_ingredients",
      description: "Read the ingredients with their ids. Call it first, then call website_check_ingredient with the id of the ingredient asked.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => desk.getState(),
    });
    actions.register({
      name: "check_ingredient",
      description: "Return the origin, stock status and lead time in days for one ingredient id from website_list_ingredients.",
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: { id: { type: "string", enum: desk.catalogIds(), description: "Id from list_ingredients." } },
      },
      execute: (args) => desk.check(args.id),
    });
  }
}

export const registerActions = SiteActions.registerActions;
export const partner = desk;
export const App = { page: desk };
