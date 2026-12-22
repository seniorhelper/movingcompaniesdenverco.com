/* Mover Roster: damage and loss claim letter builder.
   The letter holds the three things the Surface Transportation Board says a claim needs: it identifies
   the shipment, says the mover is liable, and asks for a specific dollar amount.
   Everything typed stays in the page: no network, no storage. Typed text only ever goes into
   textContent or a textarea value. */
(function () {
  "use strict";
  var root = document.getElementById("letter-tool");
  if (!root) { return; }
  var MAX = 40, items = $("lb-items"), seq = 0;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }
  function one(id) { return String($(id).value || "").replace(/\s+/g, " ").trim(); }
  function lines(id) { return String($(id).value || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function nice(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); if (!m) { return ""; }
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
  }
  function p2(n) { return ("0" + n).slice(-2); }
  /* money is kept in whole cents */
  function cents(v) {
    var t = String(v || "").trim().replace(/^\$/, "").trim();
    if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(t)) { return null; }
    var c = Math.round(parseFloat(t.replace(/,/g, "")) * 100);
    return c > 0 && c <= 100000000 ? c : null;
  }
  function usd(c) { return "$" + (c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function field(box, id, label, type, hint, wide) {
    var d = el("div", wide ? "ss-wide" : ""), l = el("label", "", label), i = el("input");
    i.id = id; i.type = type; l.htmlFor = id;
    if (type === "text") { i.maxLength = 200; i.autocomplete = "off"; }
    if (hint) { i.placeholder = hint; }
    d.appendChild(l); d.appendChild(i); box.appendChild(d); return i;
  }
  function renumber() {
    Array.prototype.forEach.call(items.children, function (f, n) {
      f.querySelector("legend").textContent = "Item " + (n + 1);
      var r = f.querySelector(".lb-remove"); r.hidden = items.children.length < 2; r.textContent = "Remove item " + (n + 1);
    });
    $("lb-add").disabled = items.children.length >= MAX;
  }
  function addItem(focus) {
    if (items.children.length >= MAX) { return; }
    seq += 1;
    var f = el("fieldset", "lb-item"), g = el("div", "ss-grid lb-stack"); f.appendChild(el("legend", "", "Item"));
    var first = field(g, "lb-i" + seq + "-name", "Item", "text", "Oak dining table");
    field(g, "lb-i" + seq + "-amt", "Amount claimed ($)", "text", "0.00").inputMode = "decimal";
    field(g, "lb-i" + seq + "-what", "What happened", "text", "Leg snapped, or missing at delivery", true);
    field(g, "lb-i" + seq + "-when", "Date you noticed", "date");
    f.appendChild(g);
    var r = el("button", "lb-remove"); r.type = "button";
    r.addEventListener("click", function () { items.removeChild(f); renumber(); total(); $("lb-add").focus(); });
    f.appendChild(r); items.appendChild(f); renumber(); if (focus) { first.focus(); }
  }
  function read(f) {
    var i = f.querySelectorAll("input");
    return { name: i[0].value.replace(/\s+/g, " ").trim(), raw: i[1].value.trim(), amt: cents(i[1].value), what: i[2].value.replace(/\s+/g, " ").trim(), when: i[3].value, nodes: i };
  }
  function rows() { return Array.prototype.map.call(items.children, read); }
  function blank(r) { return !r.name && !r.raw && !r.what && !r.when; }
  function total() {
    var t = rows().reduce(function (s, r) { return s + (r.amt || 0); }, 0);
    $("lb-total").textContent = "Total claimed: " + usd(t); return t;
  }
  function fail(text, node) { $("lb-msg").textContent = text; if (node) { node.setAttribute("aria-invalid", "true"); node.focus(); } return null; }

  function build() {
    var i, r, list = [];
    $("lb-msg").textContent = "";
    Array.prototype.forEach.call(root.querySelectorAll("[aria-invalid]"), function (n) { n.removeAttribute("aria-invalid"); });
    if (!one("lb-name")) { return fail("Add your name.", $("lb-name")); }
    if (!one("lb-mover")) { return fail("Add the mover's name, as printed on your contract.", $("lb-mover")); }
    if (!$("lb-scope").value) { return fail("Say whether the move stayed inside Colorado or crossed a state line.", $("lb-scope")); }
    if (!one("lb-bol") && !one("lb-from") && !one("lb-to") && !$("lb-pick").value && !$("lb-deliv").value) {
      return fail("Identify the shipment: add the contract or bill of lading number, or the dates and addresses.", $("lb-bol"));
    }
    if ($("lb-pick").value && $("lb-deliv").value && $("lb-deliv").value < $("lb-pick").value) { return fail("The delivery date is before the pickup date. Check both.", $("lb-deliv")); }
    var all = rows();
    for (i = 0; i < all.length; i += 1) {
      r = all[i]; if (blank(r)) { continue; }
      if (!r.name) { return fail("Name item " + (i + 1) + ", or remove it.", r.nodes[0]); }
      if (r.amt === null) { return fail("Give item " + (i + 1) + " a dollar amount above zero, such as 450 or 1,250.00.", r.nodes[1]); }
      if (!r.what) { return fail("Say what happened to item " + (i + 1) + ".", r.nodes[2]); }
      if (r.when && $("lb-pick").value && r.when < $("lb-pick").value) { return fail("Item " + (i + 1) + " was noticed before the pickup date. Check the dates.", r.nodes[3]); }
      list.push(r);
    }
    if (!list.length) { return fail("List at least one item with a dollar amount.", all[0].nodes[0]); }

    var sum = list.reduce(function (s, x) { return s + x.amt; }, 0), out = [], bol = one("lb-bol"), scope = $("lb-scope").value;
    function add(t) { out.push(t === undefined ? "" : t); }
    add(one("lb-name")); lines("lb-contact").forEach(add); add();
    add(nice($("lb-date").value) || nice(today())); add();
    add(one("lb-mover")); lines("lb-moveraddr").forEach(add); add();
    add("Subject: Claim for loss or damage" + (bol ? ", contract or bill of lading " + bol : "")); add();
    add("To the claims department:"); add();
    add("I am filing a claim for household goods that were lost or damaged in my move. The shipment is identified below."); add();
    add("SHIPMENT"); add("Customer: " + one("lb-name"));
    if (bol) { add("Contract or bill of lading number: " + bol); }
    add("Type of move: " + (scope === "in" ? "within Colorado" : "between states"));
    if (one("lb-from")) { add("Moved from: " + one("lb-from")); }
    if (one("lb-to")) { add("Moved to: " + one("lb-to")); }
    if ($("lb-pick").value) { add("Pickup date: " + nice($("lb-pick").value)); }
    if ($("lb-deliv").value) { add("Delivery date (or date delivery was due): " + nice($("lb-deliv").value)); }
    add(); add("CLAIM");
    add(one("lb-mover") + " is liable for the loss or damage listed here. I am claiming a total of " + usd(sum) + "."); add();
    list.forEach(function (x, n) {
      add((n + 1) + ". " + x.name + ": " + usd(x.amt)); add("   What happened: " + x.what);
      if (x.when) { add("   Noticed: " + nice(x.when)); }
    });
    add(); add("Total claimed: " + usd(sum));
    var docs = Array.prototype.map.call(root.querySelectorAll("input[name=lb-doc]:checked"), function (c) { return c.value; });
    if (one("lb-other")) { docs.push(one("lb-other")); }
    if (docs.length) { add(); add("ATTACHED (COPIES)"); docs.forEach(function (d) { add("- " + d); }); }
    if ($("lb-kept").checked) { add(); add("I have kept the damaged items and their packing. Please contact me if you want to arrange an inspection."); }
    add(); add("Please confirm in writing the date you received this claim, and tell me if you need anything else to decide it. If we cannot agree on the amount, please send me the details of your arbitration process.");
    add(); add("Sincerely,"); add(); add(); add(one("lb-name"));
    return { text: out.join("\n"), scope: scope, gaps: gaps(bol, docs) };
  }
  function gaps(bol, docs) {
    var g = [];
    if (!bol) { g.push("No contract or bill of lading number. It is the quickest way for the mover to find your file."); }
    if (!$("lb-deliv").value) { g.push("No delivery date. Claim periods are counted from it."); }
    if (!lines("lb-contact").length) { g.push("No address, phone or email for you, so the mover cannot reply."); }
    if (!lines("lb-moveraddr").length) { g.push("No mover address. Copy it from your contract."); }
    if (!docs.length) { g.push("Nothing attached. Photos and the inventory page do most of the persuading."); }
    return g;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }

  function show() {
    var b = build(); $("lb-out").hidden = true; if (!b) { return; }
    $("lb-letter").value = b.text;
    var ul = $("lb-gaps"); while (ul.firstChild) { ul.removeChild(ul.firstChild); }
    b.gaps.forEach(function (t) { ul.appendChild(el("li", "", t)); });
    $("lb-gapbox").hidden = !b.gaps.length;
    $("lb-next-in").hidden = b.scope !== "in"; $("lb-next-out").hidden = b.scope === "in";
    $("lb-done").textContent = ""; $("lb-out").hidden = false; $("lb-out").focus();
  }

  root.addEventListener("submit", function (e) { e.preventDefault(); show(); });
  items.addEventListener("input", total);
  $("lb-add").addEventListener("click", function () { addItem(true); });
  $("lb-reset").addEventListener("click", function () {
    root.reset(); while (items.firstChild) { items.removeChild(items.firstChild); }
    addItem(false); total(); $("lb-date").value = today(); $("lb-letter").value = ""; $("lb-print").textContent = "";
    $("lb-out").hidden = true; $("lb-msg").textContent = ""; $("lb-name").focus();
  });
  $("lb-copy").addEventListener("click", function () {
    var t = $("lb-letter"), said = function (ok) { $("lb-done").textContent = ok ? "Letter copied." : "Your browser blocked the copy. The letter is selected, so copy it from the keyboard or menu."; };
    var hand = function () { t.focus(); t.select(); said(false); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t.value).then(function () { said(true); }, hand); } else { hand(); }
  });
  $("lb-save").addEventListener("click", function () {
    var url = URL.createObjectURL(new Blob([$("lb-letter").value.replace(/\r?\n/g, "\r\n")], { type: "text/plain;charset=utf-8" })), a = el("a");
    a.href = url; a.download = "moving-damage-claim.txt"; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000); $("lb-done").textContent = "Text file saved to your device.";
  });
  $("lb-printbtn").addEventListener("click", function () {
    $("lb-print").textContent = $("lb-letter").value;
    document.documentElement.classList.add("lb-printing"); window.print();
  });
  window.addEventListener("afterprint", function () { document.documentElement.classList.remove("lb-printing"); });

  addItem(false); total(); $("lb-date").value = today();
})();
