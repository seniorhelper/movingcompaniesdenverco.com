/* Mover Roster: Colorado mover permit checker. Guides a person through the official
   PUC permit search, scores what they found, and builds a printable record.
   No network calls; nothing typed here leaves the page unless the person sends the quote form. */
(function () {
  "use strict";
  var root = document.getElementById("permit-check");
  if (!root) { return; }
  var PUC_SEARCH = "https://www.dora.state.co.us/pls/real/PUC_Permit.Search_Form";
  var FMCSA_SEARCH = "https://ai.fmcsa.dot.gov/hhg/Search.asp";

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || "").trim() : ""; }
  function radio(name) { var r = root.querySelector("input[name=" + name + "]:checked"); return r ? r.value : ""; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text) { e.textContent = text; } return e; }
  function clear(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }
  function today() {
    return new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }
  function permitShape(p) {
    var t = p.replace(/\s+/g, "").toUpperCase();
    if (!t) { return "none"; }
    return t.indexOf("HHG") === 0 ? "hhg" : "other";
  }

  /* Step 1 -> show the right lookup for the kind of move */
  function syncScope() {
    var s = radio("pc-scope");
    $("pc-look-co").hidden = s === "out";
    $("pc-look-us").hidden = s !== "out";
    $("pc-labor-note").hidden = s !== "labor";
    var shape = permitShape(val("pc-permit"));
    var hint = $("pc-permit-hint");
    if (s === "out") { hint.textContent = "For a move that crosses a state line, ask for the USDOT number instead."; }
    else if (shape === "none") { hint.textContent = "Ask the company for it. A Colorado household goods permit number begins with HHG."; }
    else if (shape === "hhg") { hint.textContent = "Good: it starts with HHG, the prefix the PUC uses for household goods movers. Now confirm it in the state search."; }
    else { hint.textContent = "This does not start with HHG. Ask what kind of permit it is before you go further."; }
  }
  root.addEventListener("change", syncScope);
  $("pc-permit").addEventListener("input", syncScope);

  var copyBtn = $("pc-copy");
  copyBtn.addEventListener("click", function () {
    var p = val("pc-permit").replace(/\s+/g, "").toUpperCase();
    if (!p) { copyBtn.textContent = "Enter a number first"; setTimeout(function () { copyBtn.textContent = "Copy permit number"; }, 2000); return; }
    var done = function () { copyBtn.textContent = "Copied " + p; setTimeout(function () { copyBtn.textContent = "Copy permit number"; }, 2500); };
    if (navigator.clipboard) { navigator.clipboard.writeText(p).then(done, done); } else { done(); }
  });

  /* Step 4 -> verdict */
  var FLAG_TEXT = {
    noestimate: ["stop", "Will not give a written estimate. Colorado requires a written estimate and a signed contract from every permitted household goods mover."],
    nocontract: ["stop", "No contract for both of you to sign. The PUC lists a signed contract as a requirement, not an extra."],
    onepay: ["ask", "Takes only one form of payment. Colorado law requires movers to accept at least two of: cash, cashier's check, valid personal check or credit card."],
    noadvice: ["ask", "No written consumer advisement at or before the start of work. The PUC lists it among the contract protections you are owed."],
    noads: ["ask", "Its ads or website show no permit number. The PUC says the HHG number must appear on all advertisements and every contract."],
    othername: ["ask", "A different company name on the truck, estimate or record. A Colorado mover may operate only under the name on its permit."],
    noinspect: ["note", "Will not look at your belongings before quoting. The PUC suggests asking for an in-person inspection so the estimate is accurate."]
  };

  function evaluate() {
    var scope = radio("pc-scope") || "in";
    var shape = permitShape(val("pc-permit"));
    var found = val("pc-found"), type = val("pc-type"), name = val("pc-name");
    var stops = [], asks = [], notes = [];
    if (scope === "out") {
      notes.push("This move crosses a state line, so the federal record decides. Check the USDOT number on FMCSA's mover search; the Colorado permit search covers moves within Colorado only.");
    } else {
      if (shape === "none") { asks.push("No permit number yet. Every legal intrastate mover must hold a PUC permit, so ask for the HHG number."); }
      if (shape === "other") { asks.push("The number given does not start with HHG, the prefix on Colorado household goods mover permits."); }
      if (found === "no") { stops.push("No matching record in the PUC permit search. Treat it as a fail until the company or the PUC clears it up."); }
      if (found === "notyet") { asks.push("You have not run the state search yet. It takes a couple of minutes."); }
      if (type === "property") { stops.push("The record shows a Property Carrier permit. The PUC says not to confuse a property carrier with a household goods mover; moving household goods for pay within Colorado calls for a Household Goods permit."); }
      if (type === "other") { asks.push("The record shows a permit type other than Household Goods. Ask the company, or the PUC, whether it covers your move."); }
      if (name === "differs") { asks.push("The name on the record differs from the name the company uses. Ask for an explanation in writing."); }
    }
    Array.prototype.forEach.call(root.querySelectorAll("input[name=pc-flag]:checked"), function (c) {
      var f = FLAG_TEXT[c.value]; if (!f) { return; }
      (f[0] === "stop" ? stops : f[0] === "ask" ? asks : notes).push(f[1]);
    });
    var level = stops.length ? "stop" : asks.length ? "ask" : "clear";
    if (scope === "in" && found !== "yes" && level === "clear") { level = "ask"; }
    return { scope: scope, shape: shape, found: found, type: type, name: name, level: level, stops: stops, asks: asks, notes: notes };
  }

  var HEAD = {
    stop: ["Stop here", "Something on this list should be cleared up before you pay a deposit or sign anything."],
    ask: ["Ask before you go further", "Nothing here proves a problem, but each point is the company's to explain. Get the answers in writing."],
    clear: ["Clear to compare", "The record and the paperwork line up so far. Keep checking as the estimate and contract arrive."]
  };
  var LOOK = { yes: "Found a matching record", no: "No matching record", notyet: "Search not run yet", "": "Not answered" };
  var TYPE = { hhg: "Household Goods", property: "Property Carrier", other: "Another permit type", unknown: "Could not tell", "": "Not answered" };
  var NAME = { match: "Matches", differs: "Differs", unknown: "Could not tell", "": "Not answered" };
  var SCOPE = { "in": "Within Colorado", out: "Crosses a state line", labor: "Loading help only" };

  function render(r) {
    var out = $("pc-result");
    clear(out); out.hidden = false;
    out.className = "pc-result pc-" + r.level;
    out.appendChild(el("h3", "", HEAD[r.level][0]));
    out.appendChild(el("p", "", HEAD[r.level][1]));
    [["Stop points", r.stops], ["Questions to ask", r.asks], ["Notes", r.notes]].forEach(function (g) {
      if (!g[1].length) { return; }
      out.appendChild(el("h4", "", g[0]));
      var ul = el("ul"); g[1].forEach(function (t) { ul.appendChild(el("li", "", t)); }); out.appendChild(ul);
    });

    /* printable record */
    var rec = $("pc-record"); clear(rec); rec.hidden = false;
    rec.appendChild(el("h3", "", "Mover verification record"));
    var dl = el("dl");
    function row(k, v) { dl.appendChild(el("dt", "", k)); dl.appendChild(el("dd", "", v || "Not given")); }
    row("Company", val("pc-company"));
    row(r.scope === "out" ? "USDOT number" : "Permit number", val("pc-permit").toUpperCase());
    row("Kind of move", SCOPE[r.scope]);
    row("Checked on", today());
    row("Record searched", r.scope === "out" ? "FMCSA mover search, ai.fmcsa.dot.gov/hhg" : "Colorado PUC Permit Search, dora.state.co.us");
    if (r.scope !== "out") { row("Search result", LOOK[r.found]); row("Permit type shown", TYPE[r.type]); row("Name on record", NAME[r.name]); }
    row("Result", HEAD[r.level][0]);
    row("Who you spoke to", "");
    rec.appendChild(dl);
    var all = r.stops.concat(r.asks);
    if (all.length) { rec.appendChild(el("h4", "", "Open items")); var ul = el("ul"); all.forEach(function (t) { ul.appendChild(el("li", "", t)); }); rec.appendChild(ul); }
    rec.appendChild(el("p", "pc-small", "PUC permits and insurance: 303-894-2000, option 2. PUC consumer assistance: 303-894-2070. General information, not legal advice. Prepared with the checker at movingcompaniesdenverco.com."));
    $("pc-actions").hidden = false;
    out.focus();
  }

  $("pc-run").addEventListener("click", function () { render(evaluate()); });

  $("pc-print").addEventListener("click", function () {
    document.documentElement.classList.add("pc-printing");
    window.print();
  });
  window.addEventListener("afterprint", function () { document.documentElement.classList.remove("pc-printing"); });

  $("pc-send").addEventListener("click", function () {
    var r = evaluate();
    var d = new Date(), iso = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var parts = ["Permit check " + iso];
    if (val("pc-company")) { parts.push("company " + val("pc-company")); }
    if (val("pc-permit")) { parts.push((r.scope === "out" ? "USDOT " : "permit ") + val("pc-permit").toUpperCase()); }
    parts.push(SCOPE[r.scope].toLowerCase());
    parts.push("result: " + HEAD[r.level][0].toLowerCase());
    parts.push("Please match me with PUC-permitted movers.");
    var note = parts.join("; ").replace(/https?:\/\/\S+|www\.\S+/g, "").slice(0, 500);
    var form = document.querySelector("form[data-lead]");
    if (!form) { return; }
    var n = form.elements.notes; if (n) { n.value = n.value ? (n.value + " | " + note).slice(0, 600) : note; }
    var mt = form.elements.move_type;
    if (mt && !mt.value) { mt.value = r.scope === "out" ? "Long-distance move" : r.scope === "labor" ? "Labor only (I have a truck)" : "Local move"; }
    var card = document.getElementById("quote");
    if (card) { card.scrollIntoView({ behavior: "smooth", block: "start" }); }
    var nm = form.elements.name; if (nm) { setTimeout(function () { nm.focus({ preventScroll: true }); }, 400); }
    $("pc-sent").hidden = false;
  });

  /* keep links honest: set them from constants so one edit updates both */
  Array.prototype.forEach.call(root.querySelectorAll("a[data-puc]"), function (a) { a.href = PUC_SEARCH; });
  Array.prototype.forEach.call(root.querySelectorAll("a[data-fmcsa]"), function (a) { a.href = FMCSA_SEARCH; });
  syncScope();
})();
