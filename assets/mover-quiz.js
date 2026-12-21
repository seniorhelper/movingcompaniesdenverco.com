/* Mover Roster: which kind of mover do I need? Five questions sort a move into one of the
   six company types this site explains. No data leaves the page. */
(function () {
  "use strict";
  var root = document.getElementById("mover-quiz");
  if (!root) { return; }

  var TYPES = {
    local: { name: "Local moving company", url: "/types/local-moving-companies/", form: "Local move",
      why: "A local mover brings the crew and the truck for a move that stays inside Colorado and usually bills by the hour.",
      check: "Ask for its Colorado PUC household goods permit number (it begins with HHG) and check it before you book." },
    longdist: { name: "Long-distance moving company", url: "/types/long-distance-moving-companies/", form: "Long-distance move",
      why: "Your move crosses a state line, so you need an interstate carrier (or a broker that books one). Interstate moves are usually priced by weight and distance, not by the hour.",
      check: "Ask for the USDOT number and look it up on FMCSA. Find out whether you are talking to the carrier that will haul your goods or a broker." },
    labor: { name: "Labor-only crew", url: "/types/labor-only-crews/", form: "Labor only (I have a truck)",
      why: "You plan to supply the truck or container, so you are hiring muscle by the hour to load and unload it rather than a full mover.",
      check: "Crews that only load a truck you rent are a different business from a household goods mover, and the permit rules may not reach them the same way. Ask what happens if something breaks." },
    office: { name: "Office and commercial mover", url: "/types/office-and-commercial-movers/", form: "Office or business",
      why: "Business moves are planned as projects: building rules, IT and equipment, after-hours work and a schedule that keeps the business running.",
      check: "Ask which registrations it holds for this job, who handles IT disconnects and what the building needs from it (insurance certificate, elevator time)." },
    piano: { name: "Piano and specialty mover", url: "/types/piano-and-specialty-movers/", form: "Piano or specialty item",
      why: "A piano, safe, slate pool table or hot tub needs specific equipment and practice. Specialty jobs are usually priced per item, adjusted for steps, turns and distance.",
      check: "Ask the company to describe how it moves your exact item and whether the price changes per step. In Colorado it still needs a PUC household goods permit." },
    storage: { name: "Moving and storage company", url: "/types/moving-and-storage-companies/", form: "Storage",
      why: "Your goods need somewhere to wait between homes. A moving and storage company moves them into its own warehouse and back out again.",
      check: "Ask how storage is billed (by vault, by weight or by space), how goods are inventoried and what valuation covers while they are stored." }
  };
  var LABEL = {
    where: { metro: "within the Denver metro", colorado: "elsewhere in Colorado", out: "to another state" },
    truck: { company: "mover brings the truck", self: "I will rent a truck or container", unsure: "not sure who brings the truck" },
    what: { home: "household goods", office: "an office or business", item: "one heavy specialty item", homeplus: "a household plus a specialty item" },
    store: { no: "no storage", short: "a few days to a few weeks of storage", long: "longer or uncertain storage" },
    pack: { self: "I will pack", some: "some packing help", all: "full packing" }
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }
  function pick(name) { var c = root.querySelector("input[name=" + name + "]:checked"); return c ? c.value : ""; }
  function link(href, text, ext) { var a = el("a", "", text); a.href = href; if (ext) { a.rel = "noopener"; } return a; }

  var last = null;

  function decide(a) {
    var primary, also = [];
    if (a.what === "office") { primary = "office"; }
    else if (a.what === "item") { primary = "piano"; }
    else if (a.truck === "self") { primary = "labor"; }
    else if (a.where === "out") { primary = "longdist"; }
    else if (a.store !== "no") { primary = "storage"; }
    else { primary = "local"; }
    if (a.what === "homeplus" && primary !== "piano") { also.push("piano"); }
    if (a.store !== "no" && primary !== "storage") { also.push("storage"); }
    if (a.where === "out" && primary !== "longdist") { also.push("longdist"); }
    if (a.truck === "unsure" && primary !== "labor" && primary !== "office") { also.push("labor"); }
    return { primary: primary, also: also };
  }

  function run() {
    var a = { where: pick("mq-where"), truck: pick("mq-truck"), what: pick("mq-what"), store: pick("mq-store"), pack: pick("mq-pack") };
    var msg = $("mq-msg"); msg.textContent = "";
    var missing = ["where", "truck", "what", "store", "pack"].filter(function (k) { return !a[k]; });
    if (missing.length) {
      msg.textContent = "Answer all five questions to see your result (" + missing.length + " left).";
      var first = root.querySelector("input[name=mq-" + missing[0] + "]"); if (first) { first.focus(); }
      return;
    }
    var d = decide(a), t = TYPES[d.primary], out = $("mq-out");
    while (out.firstChild) { out.removeChild(out.firstChild); }
    out.hidden = false;
    out.appendChild(el("p", "mq-kicker", "Best fit"));
    out.appendChild(el("h3", "", t.name));
    out.appendChild(el("p", "", t.why));
    var chk = el("p", "mq-check"); chk.appendChild(el("strong", "", "Check before you hire: ")); chk.appendChild(document.createTextNode(t.check)); out.appendChild(chk);
    var go = el("p"); go.appendChild(link(t.url, "Read the " + t.name.toLowerCase() + " guide")); out.appendChild(go);

    if (d.also.length) {
      out.appendChild(el("h4", "", "Also worth a look"));
      var ul = el("ul", "mq-also");
      d.also.forEach(function (k) {
        var li = el("li"); li.appendChild(link(TYPES[k].url, TYPES[k].name)); li.appendChild(document.createTextNode(": " + TYPES[k].why)); ul.appendChild(li);
      });
      out.appendChild(ul);
    }

    var notes = el("ul", "checklist");
    if (a.where === "out") { notes.appendChild(el("li", "", "Crossing a state line puts the move under federal rules: the FMCSA booklet, a bill of lading and the 110 percent cap on non-binding estimates.")); }
    else {
      var li1 = el("li"); li1.appendChild(document.createTextNode("A move that stays in Colorado falls under the Public Utilities Commission. Run any company through our "));
      li1.appendChild(link("/verify-a-mover/", "permit checker")); li1.appendChild(document.createTextNode(" before you book.")); notes.appendChild(li1);
    }
    if (a.where === "colorado") {
      var li2 = el("li"); li2.appendChild(document.createTextNode("Heading to a mountain town? Coloroute's "));
      li2.appendChild(link("https://bestcoloradomovers.com/mountain-move-planner/", "mountain move planner", true));
      li2.appendChild(document.createTextNode(" checks pass elevations, chain-law season and shuttle-truck signs for your date.")); notes.appendChild(li2);
    }
    if (a.truck === "unsure") { notes.appendChild(el("li", "", "Not sure about the truck? Get one quote with the mover's truck and one for loading help only, then compare the total including your rental, fuel and time.")); }
    if (a.pack === "all" || a.pack === "some") { notes.appendChild(el("li", "", "Ask for packing to appear as its own line on the written estimate, with materials listed separately from labor.")); }
    if (a.what === "homeplus") { notes.appendChild(el("li", "", "Ask your household mover whether it moves the specialty item itself or brings in someone else, and get it listed on the estimate.")); }
    out.appendChild(el("h4", "", "For your move"));
    out.appendChild(notes);

    last = { a: a, d: d };
    $("mq-actions").hidden = false; $("mq-sent").hidden = true;
    out.focus();
  }

  $("mq-run").addEventListener("click", run);
  root.addEventListener("submit", function (e) { e.preventDefault(); run(); });

  $("mq-reset").addEventListener("click", function () {
    Array.prototype.forEach.call(root.querySelectorAll("input[type=radio]"), function (r) { r.checked = false; });
    $("mq-out").hidden = true; $("mq-actions").hidden = true; $("mq-msg").textContent = ""; last = null;
    var f = root.querySelector("input[type=radio]"); if (f) { f.focus(); }
  });

  $("mq-send").addEventListener("click", function () {
    if (!last) { return; }
    var a = last.a, d = last.d;
    var parts = ["Mover type quiz: best fit " + TYPES[d.primary].name.toLowerCase()];
    if (d.also.length) { parts.push("also " + d.also.map(function (k) { return TYPES[k].name.toLowerCase(); }).join(", ")); }
    parts.push(LABEL.where[a.where], LABEL.truck[a.truck], LABEL.what[a.what], LABEL.store[a.store], LABEL.pack[a.pack]);
    var note = parts.join("; ").slice(0, 500);
    var form = document.querySelector("form[data-lead]"); if (!form) { return; }
    var n = form.elements.notes; if (n) { n.value = n.value ? (n.value + " | " + note).slice(0, 600) : note; }
    var mt = form.elements.move_type; if (mt) { mt.value = TYPES[d.primary].form; }
    var card = document.getElementById("quote"); if (card) { card.scrollIntoView({ behavior: "smooth", block: "start" }); }
    var nm = form.elements.name; if (nm) { setTimeout(function () { nm.focus({ preventScroll: true }); }, 400); }
    $("mq-sent").hidden = false;
  });
})();
