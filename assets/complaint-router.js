/* Mover Roster: where to file a moving complaint. Two tables decide everything, and both are
   printed on the page (what each office does; which offices fit which problem).
   Phone numbers and links checked against the offices' own pages, December 2026.
   No network calls; nothing chosen here leaves the page. */
(function () {
  "use strict";
  var root = document.getElementById("complaint-router");
  if (!root) { return; }

  var OFFICES = {
    "police": {"name": "Local police", "url": "", "phone": "911 if anyone is in danger; otherwise your local department's non-emergency line", "can": "Take a report when you believe your property is being held illegally or stolen. The Attorney General's Office says to contact local law enforcement immediately if a mover holds your belongings hostage.", "cannot": "Officers decide whether something is a crime. They may treat a disagreement over price alone as a contract matter.", "gather": "Contract and estimate, truck plate, names, where the goods are, and every message about the price."},
    "mover": {"name": "The mover, in writing", "url": "/damage-claim-letter-builder/", "phone": "Use the address on your contract or bill of lading", "can": "Fix the bill, pay a claim, or start its arbitration process. A written request also proves the date you asked.", "cannot": "It is judging its own work, so a refusal here is not the final word.", "gather": "Contract or bill of lading number, item list, photos and a specific dollar amount."},
    "puc": {"name": "Colorado Public Utilities Commission (PUC)", "url": "https://puc.colorado.gov/household-goods-moving-resources", "phone": "303-894-2070", "can": "Contact the mover, ask it to refund you, and send the case to investigators who can seek penalties. For moves that stay inside Colorado.", "cannot": "It does not decide your damage claim. The PUC says refunds are pursued through arbitration under C.R.S. 40-10.1-507.", "gather": "HHG permit number if there is one, written estimate, contract, consumer advisement and proof of payment."},
    "fmcsa": {"name": "FMCSA, National Consumer Complaint Database", "url": "https://www.fmcsa.dot.gov/protect-your-move/file-a-complaint", "phone": "888-368-7238", "can": "Put the complaint in the company's record and use it when deciding which companies to investigate. For interstate movers and brokers.", "cannot": "It cannot enforce a court judgment or act as your advocate against the mover.", "gather": "Estimate, bill of lading and inventory to upload, pickup and delivery addresses, USDOT and MC numbers."},
    "arbin": {"name": "Colorado mover arbitration", "url": "/colorado-mover-arbitration/", "phone": "Ask the mover in writing", "can": "Decide a dispute over the amount charged or lost or damaged goods. If you accept the offer, the mover must take part and be bound.", "cannot": "The state law does not extend the offer to lateness or poor service on their own.", "gather": "The mover's written arbitration offer, contract, evidence and your dollar figure."},
    "arbus": {"name": "The interstate mover's arbitration program", "url": "https://www.fmcsa.dot.gov/protect-your-move/handling-disputes", "phone": "Ask the mover for its program details", "can": "Decide loss and damage claims and disputed extra charges. The mover must agree if you ask and the claim is $10,000 or less.", "cannot": "Above $10,000, the mover may refuse.", "gather": "Your written claim, the mover's answer, bill of lading, inventory and photos."},
    "court": {"name": "Small claims court, Colorado county courts", "url": "https://www.coloradojudicial.gov/self-help/opening-case", "phone": "The clerk of the county court where you will file", "can": "Enter a judgment for money or property worth up to $7,500, not counting interest and costs.", "cannot": "It does not collect the money for you. You usually file where the other side lives, works or has an office, so an out-of-state mover may not fit.", "gather": "Three paper copies of each exhibit, and the mover's correct legal name."},
    "ag": {"name": "Colorado Attorney General", "url": "https://coag.gov/file-complaint/", "phone": "(720) 508-6000", "can": "Use complaints to spot wider patterns of deception, which can support investigations and lawsuits. It offers informal mediation in some cases.", "cannot": "It cannot give you legal advice, represent you, or investigate or prosecute your individual case.", "gather": "The ad or web page, screenshots with dates, messages and payment records."},
    "bbb": {"name": "Better Business Bureau (BBB)", "url": "https://www.bbb.org/file-a-complaint", "phone": "File online", "can": "Send your complaint to the business and ask for a reply, usually within about two weeks.", "cannot": "It is a nonprofit, not a regulator, and cannot make a business pay.", "gather": "A short factual account, dates, and what would settle it."}
  };
  /* problem -> offices, for a move inside Colorado ("in") and one across a state line ("out") */
  var ROUTES = {
    "price": {"label": "Price above the estimate", "in": ["mover", "puc", "arbin", "court"], "out": ["mover", "fmcsa", "arbus", "court"]},
    "held": {"label": "Goods held for payment", "in": ["police", "puc", "ag", "arbin"], "out": ["police", "fmcsa", "ag", "arbus"]},
    "damage": {"label": "Loss or damage", "in": ["mover", "arbin", "court"], "out": ["mover", "arbus", "court", "fmcsa"]},
    "late": {"label": "No-show or late", "in": ["mover", "puc", "bbb", "court"], "out": ["mover", "fmcsa", "bbb", "court"]},
    "unlicensed": {"label": "No permit or registration", "in": ["puc", "ag"], "out": ["fmcsa", "ag"]},
    "ads": {"label": "Deceptive advertising", "in": ["puc", "ag", "bbb"], "out": ["fmcsa", "ag", "bbb"]}
  };
  /* order of the answer: lower goes first */
  var RANK = { police: 0, mover: 1, puc: 2, fmcsa: 2, arbin: 3, arbus: 3, court: 4, ag: 5, bbb: 6 };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }
  function clear(n) { while (n.firstChild) { n.removeChild(n.firstChild); } }
  function link(href, text) { var a = el("a", "", text); a.href = href; if (href.charAt(0) !== "/") { a.rel = "noopener"; } return a; }
  function pick(name) { var c = root.querySelector("input[name=" + name + "]:checked"); return c ? c.value : ""; }

  function route(where, problems, refused) {
    var list = [];
    problems.forEach(function (p) { ROUTES[p][where].forEach(function (o) { if (list.indexOf(o) < 0) { list.push(o); } }); });
    if (refused === "yes") { list = list.filter(function (o) { return o !== "mover"; }); }
    var regulatorFirst = problems.some(function (p) { return p === "held" || p === "unlicensed" || p === "ads"; });
    function rank(o) {
      if ((o === "puc" || o === "fmcsa") && regulatorFirst) { return 0.5; }
      if ((o === "arbin" || o === "arbus") && refused === "yes") { return 1; }
      return RANK[o];
    }
    return list.sort(function (a, b) { return rank(a) - rank(b); });
  }

  function part(li, label, text) { var p = el("p"); p.appendChild(el("strong", "", label + ": ")); p.appendChild(document.createTextNode(text)); li.appendChild(p); }

  function run() {
    var where = pick("cr-where"), refused = pick("cr-refused"), msg = $("cr-msg"), out = $("cr-out");
    var problems = Array.prototype.map.call(root.querySelectorAll("input[name=cr-problem]:checked"), function (c) { return c.value; });
    msg.textContent = ""; clear(out); out.hidden = true;
    var miss = !where ? "cr-where" : !problems.length ? "cr-problem" : !refused ? "cr-refused" : "";
    if (miss) {
      msg.textContent = miss === "cr-where" ? "Say where the move started and ended." : miss === "cr-problem" ? "Tick at least one thing that went wrong." : "Say whether the mover has refused in writing.";
      root.querySelector("input[name=" + miss + "]").focus(); return;
    }
    if (where === "unsure") {
      out.appendChild(el("h3", "", "Settle this first: which addresses?"));
      out.appendChild(el("p", "", "Compare the pickup address with the final delivery address. Both in Colorado: choose the first answer. Different states: choose the second, however short the trip was."));
      var p = el("p"); p.appendChild(document.createTextNode("Storage or a broker in the middle? See ")); p.appendChild(link("/local-or-interstate/", "local or interstate")); p.appendChild(document.createTextNode(".")); out.appendChild(p);
      if (problems.indexOf("held") > -1) { out.appendChild(el("p", "rt-note", "Goods being held now? Contact local police either way, and call 911 if anyone is in danger.")); }
      out.hidden = false; out.focus(); return;
    }
    var list = route(where, problems, refused);
    out.appendChild(el("p", "mq-kicker", where === "in" ? "Move inside Colorado" : "Move across a state line"));
    out.appendChild(el("h3", "", "Start with: " + OFFICES[list[0]].name));
    out.appendChild(el("p", "", list.length > 1 ? "Work down the list. You can use more than one, because they do different jobs." : "This is the one office that fits."));
    if (problems.indexOf("held") > -1) {
      var h = el("p", "rt-note"); h.appendChild(document.createTextNode("Goods being held now? Read ")); h.appendChild(link("/mover-holding-my-belongings/", "what to do in the first hour")); h.appendChild(document.createTextNode(" first.")); out.appendChild(h);
    }
    if (refused === "no" && list.indexOf("mover") > -1) { out.appendChild(el("p", "rt-note", "You have not asked in writing yet. Do that now, so every later step has a dated request behind it.")); }
    if (refused === "silent" && list.indexOf("mover") > -1) { out.appendChild(el("p", "rt-note", "No written answer yet. Write once more, name a date for a reply, and keep proof that it arrived. You do not need to wait for it to file a complaint.")); }
    var ol = el("ol", "rt-offices");
    list.forEach(function (id) {
      var o = OFFICES[id], li = el("li");
      li.appendChild(el("h4", "", o.name));
      part(li, "What it can do", o.can); part(li, "What it cannot do", o.cannot); part(li, "Contact", o.phone + "."); part(li, "Gather first", o.gather);
      if (o.url) { var g = el("p"); g.appendChild(link(o.url, o.url.charAt(0) === "/" ? "Open our guide" : "Open the official page")); li.appendChild(g); }
      ol.appendChild(li);
    });
    out.appendChild(ol);
    out.appendChild(el("p", "mq-small", "General information, not legal advice."));
    out.hidden = false; out.focus();
  }

  root.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  $("cr-reset").addEventListener("click", function () {
    root.reset(); $("cr-msg").textContent = ""; clear($("cr-out")); $("cr-out").hidden = true;
    root.querySelector("input").focus();
  });
})();
