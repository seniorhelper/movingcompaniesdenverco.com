/* Mover Roster: specialty item quote sheet. Turns the facts a piano, pool table, safe or hot tub
   mover needs into one spec you can send to every company, so the quotes compare like for like.
   No prices are calculated or shown. No data leaves the page. */
(function () {
  "use strict";
  var root = document.getElementById("spec-sheet");
  if (!root) { return; }

  var ITEMS = {
    spinet: ["Spinet or console piano", "Ask whether the crew uses a piano board and straps, and how it protects the keys and case on the stairs."],
    studio: ["Studio or full-size upright piano", "Tall uprights are top-heavy. Ask how many people will carry it on the stairs and whether a stair-climbing dolly is used."],
    babygrand: ["Baby grand piano", "Ask the crew to walk you through it: a grand is usually taken off its legs and pedal lyre and carried on its side on a padded board. Confirm they reassemble it."],
    grand: ["Grand piano (parlor or larger)", "Same method as a baby grand with more weight and length. Measure every doorway and turn on the path; a long grand may need a door removed."],
    organ: ["Organ or other keyboard instrument", "Ask whether the company has moved your model before and what comes apart first."],
    pool: ["Slate pool table", "Slate tables are normally taken apart: rails, pockets and felt off, then the slate lifted in pieces. Ask who reassembles, levels and re-felts it, and whether the old felt can be reused."],
    safe: ["Gun safe or large safe", "Empty it if you can. Ask in writing whether the company will move a safe with firearms or ammunition inside; policies differ. Say whether it is bolted to the floor."],
    hottub: ["Hot tub or spa", "It must be drained and its power disconnected before moving day; have a qualified electrician handle the disconnect and the reconnect. Measure the path, gates included."],
    tank: ["Large aquarium", "Ask whether the company moves tanks empty only, and plan where the fish and water go while the tank travels."],
    fitness: ["Commercial-grade fitness machine", "Ask whether the machine must be partly taken apart, and who does it. Have the model number ready."],
    art: ["Antique, sculpture or framed art", "Ask whether the company builds crates, and list the piece separately on the valuation form at its real value."]
  };
  var DIST = { same: "same building or property", metro: "across the Denver metro", colorado: "elsewhere in Colorado", out: "to another state" };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }
  function num(id) { var v = parseInt(String($(id).value).replace(/[^\d]/g, ""), 10); return isNaN(v) ? 0 : Math.min(v, 200); }
  function checked(name) { return Array.prototype.map.call(root.querySelectorAll("input[name=" + name + "]:checked"), function (c) { return c.value; }); }

  var lastText = "";

  function build() {
    var msg = $("ss-msg"); msg.textContent = "";
    var item = $("ss-item").value;
    if (!item || !ITEMS[item]) { msg.textContent = "Pick the item you are moving."; $("ss-item").focus(); return; }
    var from = num("ss-from"), to = num("ss-to"), dist = $("ss-dist").value || "metro";
    var path = checked("ss-path"), extras = checked("ss-extra"), model = $("ss-model").value.trim().slice(0, 80);
    var lines = [], factors = [];
    lines.push("Item: " + ITEMS[item][0] + (model ? " (" + model + ")" : ""));
    lines.push("Steps at pickup: " + from + "; steps at delivery: " + to);
    if (path.length) { lines.push("Path: " + path.join(", ")); }
    lines.push("Distance: " + DIST[dist]);
    if (extras.length) { lines.push("Also needed: " + extras.join(", ")); }
    lines.push("Photos of the item, both entrances and the path: available on request");

    factors.push(ITEMS[item][1]);
    if (from + to > 0) { factors.push((from + to) + " steps in total. Every step adds labor and risk, so ask each company whether its price changes per step or per flight, and give all of them the same count."); }
    else { factors.push("No steps at either end. Say so up front; it is the easiest version of this job."); }
    if (path.indexOf("tight turn or landing") > -1 || path.indexOf("narrow doorway") > -1) { factors.push("A tight turn or narrow doorway can mean extra disassembly or a door off its hinges. Send measurements and photos before anyone quotes."); }
    if (path.indexOf("steep driveway or long carry") > -1) { factors.push("A steep driveway or long carry from the truck adds time. Ask whether a smaller truck or liftgate makes it easier."); }
    if (dist === "out") { factors.push("Crossing a state line makes this an interstate move: the carrier needs FMCSA registration and a USDOT number, and pricing usually follows the carrier's tariff."); }
    else { factors.push("A move inside Colorado needs a mover with a PUC household goods permit (number begins with HHG), even for a single item."); }
    if (dist === "colorado") { factors.push("Mountain deliveries can involve winter chain and traction rules and narrow roads. Ask how the company schedules around weather."); }
    if (extras.indexOf("storage between homes") > -1) { factors.push("Storage adds handling at both ends. Ask where the item would be stored and how it is protected."); }
    factors.push("Choose valuation on purpose: Colorado's released value option pays by weight, not by what the item is worth.");

    var out = $("ss-out"); while (out.firstChild) { out.removeChild(out.firstChild); }
    out.hidden = false;
    out.appendChild(el("h3", "", "Your quote sheet"));
    out.appendChild(el("p", "ss-small", "Send the same sheet to every company so the quotes compare like for like."));
    var ta = el("textarea"); ta.id = "ss-text"; ta.readOnly = true; ta.rows = Math.min(lines.length + 1, 9);
    ta.setAttribute("aria-label", "Quote sheet text"); lastText = lines.join("\n"); ta.value = lastText; out.appendChild(ta);
    out.appendChild(el("h4", "", "What will move the price on this job"));
    var ul = el("ul", "checklist"); factors.forEach(function (f) { ul.appendChild(el("li", "", f)); }); out.appendChild(ul);
    $("ss-actions").hidden = false; $("ss-sent").hidden = true;
    out.focus();
  }

  $("ss-run").addEventListener("click", build);
  root.addEventListener("submit", function (e) { e.preventDefault(); build(); });

  $("ss-copy").addEventListener("click", function () {
    var b = $("ss-copy"), t = $("ss-text"); if (!t) { return; }
    var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy the sheet"; }, 2000); };
    if (navigator.clipboard) { navigator.clipboard.writeText(t.value).then(done, function () { t.select(); document.execCommand("copy"); done(); }); }
    else { t.select(); document.execCommand("copy"); done(); }
  });

  $("ss-send").addEventListener("click", function () {
    if (!lastText) { return; }
    var note = ("Specialty quote sheet: " + lastText.replace(/\n/g, "; ")).slice(0, 500);
    var form = document.querySelector("form[data-lead]"); if (!form) { return; }
    var n = form.elements.notes; if (n) { n.value = n.value ? (n.value + " | " + note).slice(0, 600) : note; }
    var mt = form.elements.move_type; if (mt && !mt.value) { mt.value = "Piano or specialty item"; }
    var hs = form.elements.home_size; if (hs && !hs.value) { hs.value = "Just a few big items"; }
    var card = document.getElementById("quote"); if (card) { card.scrollIntoView({ behavior: "smooth", block: "start" }); }
    var nm = form.elements.name; if (nm) { setTimeout(function () { nm.focus({ preventScroll: true }); }, 400); }
    $("ss-sent").hidden = false;
  });
})();
