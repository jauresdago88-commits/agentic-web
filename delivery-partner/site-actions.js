const ITEMS = [
  {
    "id": "cocody",
    "name": "Cocody",
    "feeFcfa": 1000,
    "minutes": "30-45",
    "summary": "Fee 1000 FCFA, about 30-45 minutes."
  },
  {
    "id": "plateau",
    "name": "Plateau",
    "feeFcfa": 1500,
    "minutes": "35-50",
    "summary": "Fee 1500 FCFA, about 35-50 minutes."
  },
  {
    "id": "marcory",
    "name": "Marcory",
    "feeFcfa": 1500,
    "minutes": "40-55",
    "summary": "Fee 1500 FCFA, about 40-55 minutes."
  },
  {
    "id": "koumassi",
    "name": "Koumassi",
    "feeFcfa": 1500,
    "minutes": "45-60",
    "summary": "Fee 1500 FCFA, about 45-60 minutes."
  },
  {
    "id": "yopougon",
    "name": "Yopougon",
    "feeFcfa": 2000,
    "minutes": "50-70",
    "summary": "Fee 2000 FCFA, about 50-70 minutes."
  },
  {
    "id": "abobo",
    "name": "Abobo",
    "feeFcfa": 2000,
    "minutes": "55-75",
    "summary": "Fee 2000 FCFA, about 55-75 minutes."
  },
  {
    "id": "bingerville",
    "name": "Bingerville",
    "feeFcfa": 2500,
    "minutes": "60-80",
    "summary": "Fee 2500 FCFA, about 60-80 minutes."
  }
];
const FACTS = {"city": "Abidjan", "currency": "FCFA", "hours": "Monday-Saturday 11:30-21:30 (example)", "note": "Demo data invented for the Open Agentic Web Challenge."};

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
      name: "get_delivery_zones",
      description: "Read the delivery zones with their ids. Call it first, then call website_check_delivery with the id of the zone asked.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => desk.getState(),
    });
    actions.register({
      name: "check_delivery",
      description: "Return the delivery fee in FCFA and the estimated time in minutes for one zone id from website_get_delivery_zones.",
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: { id: { type: "string", enum: desk.catalogIds(), description: "Id from get_delivery_zones." } },
      },
      execute: (args) => desk.check(args.id),
    });
  }
}

export const registerActions = SiteActions.registerActions;
export const partner = desk;
export const App = { page: desk };
