import json, os, re, shutil
ROOT = os.path.expanduser("~/agentic-web")
SRC = ROOT + "/ma-boutique"
manifest_src = json.load(open(SRC + "/agent-manifest.json", encoding="utf-8"))
index_src = open(SRC + "/index.html", encoding="utf-8").read()
assistant_src = re.search(r'<section id="assistant".*?</section>', index_src, re.S).group(0)
head_src = index_src.split("<body>", 1)[0]

def deliv(i, n, fee, mins):
    return {"id": i, "name": n, "feeFcfa": fee, "minutes": mins,
            "summary": f"Fee {fee} FCFA, about {mins} minutes."}
def supp(i, n, origin, status, lead):
    return {"id": i, "name": n, "origin": origin, "status": status, "leadDays": lead,
            "summary": f"From {origin}; {status.replace('_', ' ')}; lead time {lead} day(s)."}

SITES = [
 dict(slug="delivery-partner", net="delivery_partner", front="delivery_desk", port=8084,
  title="Delivery partner (demo)", color="#1f5f8a", heading="Delivery zones",
  tagline="Demo delivery service for Abidjan. Example data, not a real service.",
  intro="Ask which zones are covered, the delivery fee in FCFA and the estimated time.",
  list_name="get_delivery_zones", check_name="check_delivery",
  list_desc="Read the delivery zones with their ids. Call it first, then call website_check_delivery with the id of the zone asked.",
  check_desc="Return the delivery fee in FCFA and the estimated time in minutes for one zone id from website_get_delivery_zones.",
  description="Delivery partner: coverage, fees and delivery times for Abidjan zones (demo data).",
  samples=["Can you deliver to Cocody, and how long will it take?", "What is the fee to Yopougon?"],
  instructions="You are the delivery desk of a demo delivery service in Abidjan. Use only the website_get_delivery_zones and website_check_delivery tools. Give the fee in FCFA and the estimated time for the zone asked. If the zone is not listed, say it is not covered; never invent a fee or a time. Do not ask for or keep personal data. Say that the figures are demo data.",
  facts={"city": "Abidjan", "currency": "FCFA", "hours": "Monday-Saturday 11:30-21:30 (example)", "note": "Demo data invented for the Open Agentic Web Challenge."},
  items=[deliv("cocody","Cocody",1000,"30-45"), deliv("plateau","Plateau",1500,"35-50"),
         deliv("marcory","Marcory",1500,"40-55"), deliv("koumassi","Koumassi",1500,"45-60"),
         deliv("yopougon","Yopougon",2000,"50-70"), deliv("abobo","Abobo",2000,"55-75"),
         deliv("bingerville","Bingerville",2500,"60-80")]),
 dict(slug="supplier-partner", net="supplier_partner", front="supplier_desk", port=8085,
  title="Supplier partner (demo)", color="#8a5a1f", heading="Ingredients",
  tagline="Demo ingredient supplier. Example data, not a real service.",
  intro="Ask where an ingredient comes from and whether it is in stock.",
  list_name="list_ingredients", check_name="check_ingredient",
  list_desc="Read the ingredients with their ids. Call it first, then call website_check_ingredient with the id of the ingredient asked.",
  check_desc="Return the origin, stock status and lead time in days for one ingredient id from website_list_ingredients.",
  description="Supplier partner: origin and availability of ingredients (demo data).",
  samples=["Where does the attieke come from?", "Is ginger in stock?"],
  instructions="You are the supplier desk of a demo ingredient supplier. Use only the website_list_ingredients and website_check_ingredient tools. Give the origin, the stock status and the lead time of the ingredient asked. If an ingredient is not listed, say so; never invent an origin or a stock level. Do not ask for or keep personal data. Say that the figures are demo data.",
  facts={"country": "Côte d'Ivoire", "note": "Demo data invented for the Open Agentic Web Challenge."},
  items=[supp("attieke","Attiéké","Dabou area","in_stock",0), supp("plantain","Plantain","Agboville area","in_stock",0),
         supp("fish","Fresh and smoked fish","Abidjan fishing port","in_stock",0), supp("tuna","Tuna","Abidjan port","in_stock",0),
         supp("chicken","Chicken","farms around Abidjan","in_stock",0), supp("peanut-paste","Peanut paste","Korhogo area","in_stock",1),
         supp("yam","Yam","Bouaké area","low_stock",2), supp("hibiscus","Hibiscus flowers","northern Côte d'Ivoire","in_stock",1),
         supp("ginger","Ginger","Man area","out_of_stock",5)]),
]

ACTIONS = '''const ITEMS = __ITEMS__;
const FACTS = __FACTS__;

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
      name: "__LIST__",
      description: __LISTDESC__,
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => desk.getState(),
    });
    actions.register({
      name: "__CHECK__",
      description: __CHECKDESC__,
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: { id: { type: "string", enum: desk.catalogIds(), description: "Id from __LIST__." } },
      },
      execute: (args) => desk.check(args.id),
    });
  }
}

export const registerActions = SiteActions.registerActions;
export const partner = desk;
export const App = { page: desk };
'''

PAGE_SCRIPT = '''import { partner } from "./site-actions.js";
const root = document.getElementById("data");
for (const entry of partner.getState().items) {
  const item = partner.check(entry.id).item;
  const box = document.createElement("article");
  const h = document.createElement("h3");
  h.textContent = item.name;
  const p = document.createElement("p");
  p.textContent = item.summary;
  box.append(h, p);
  root.append(box);
}'''

for s in SITES:
    dst = ROOT + "/" + s["slug"]
    shutil.copytree(SRC, dst, dirs_exist_ok=True)
    os.remove(dst + "/ma-boutique.network.json")
    js = (ACTIONS.replace("__ITEMS__", json.dumps(s["items"], ensure_ascii=False, indent=2))
          .replace("__FACTS__", json.dumps(s["facts"], ensure_ascii=False))
          .replace("__LISTDESC__", json.dumps(s["list_desc"])).replace("__CHECKDESC__", json.dumps(s["check_desc"]))
          .replace("__LIST__", s["list_name"]).replace("__CHECK__", s["check_name"]))
    open(dst + "/site-actions.js", "w", encoding="utf-8").write(js)
    open(dst + "/links.json", "w").write(json.dumps({"version": 1, "networks": {s["net"]: {}}}))
    net = {"metadata": {"description": s["description"]}, "max_steps": 8, "tools": [{
        "name": s["front"],
        "function": {"description": s["description"], "parameters": {"type": "object",
            "properties": {"request": {"type": "string", "description": "The question in natural language."}},
            "required": ["request"]}},
        "instructions": s["instructions"], "tools": []}]}
    json.dump(net, open(f"{dst}/{s['slug']}.network.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    m = json.loads(json.dumps(manifest_src))
    m["brand"] = s["title"]
    m["networks"] = [{"name": s["net"], "front_man": s["front"], "hocon": f"./{s['slug']}.network.json",
                      "description": s["description"], "tags": ["agentified-website", "partner"],
                      "sample_queries": s["samples"]}]
    m["allowed_peers"] = []
    m["agent_mcp"]["network"] = s["net"]; m["agent_mcp"]["front_man"] = s["front"]
    m["theme"]["primary"] = s["color"]
    m["linking"]["exports"] = [{"network": s["net"], "front_man": s["front"],
                                "aliases": [s["net"], s["front"]], "url": s["net"]}]
    m["actions"]["agentTools"] = [s["list_name"], s["check_name"]]
    json.dump(m, open(dst + "/agent-manifest.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    head = re.sub(r"<title>.*?</title>", lambda _: f"<title>{s['title']}</title>", head_src, flags=re.S)
    head = re.sub(r'(<meta name="description" content=")[^"]*', lambda mo: mo.group(1) + s["description"], head)
    asst = assistant_src.replace("Ask Ma-boutique", "Ask " + s["title"])
    asst = re.sub(r"<p>Ask about the menu.*?</p>", lambda _: "<p>" + s["intro"] + "</p>", asst, count=1, flags=re.S)
    html = (head + "<body>\n  <header id=\"shop-head\">\n    <h1>" + s["title"] + "</h1>\n    <p>" + s["tagline"] +
            "</p>\n  </header>\n  <main id=\"shop\">\n    <section>\n      <h2>" + s["heading"] +
            "</h2>\n      <div id=\"data\"></div>\n    </section>\n  </main>\n  " + asst +
            "\n  <script type=\"module\">\n" + PAGE_SCRIPT + "\n  </script>\n  <script type=\"module\" src=\"./site.js\"></script>\n</body>\n</html>\n")
    open(dst + "/index.html", "w", encoding="utf-8").write(html)

for f in ("agent-manifest.json", "ma-boutique.network.json"):
    p = SRC + "/" + f
    t = open(p, encoding="utf-8").read()
    t = t.replace("https://REPLACE-WITH-DELIVERY-DOMAIN", "http://[::1]:8084").replace("https://REPLACE-WITH-SUPPLIER-DOMAIN", "http://[::1]:8085")
    open(p, "w", encoding="utf-8").write(t)
print("done")
