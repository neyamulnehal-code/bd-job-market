(function () {
  "use strict";
  var S = window.SITE || {};
  var missing = [];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var NS = "http://www.w3.org/2000/svg";
  var TECH = ["SQL", "Excel", "Power BI", "Tableau", "Python", "R", "Machine learning", "Data analysis", "Statistics", "Java", "JavaScript", "PHP / Laravel", ".NET / C#", "AWS / Cloud", "Docker / DevOps"];
  var NICE = { "English communication": "Communication or English", "Bangla typing / office": "MS Office skills" };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function $(id) { return document.getElementById(id); }
  function num(n, d) { return Number(n).toLocaleString("en-US", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function nice(s) { return NICE[s] || s; }
  function fail(file, e) {
    missing.push(file + " (" + (e && e.message ? e.message : e) + ")");
    var box = $("err"); box.hidden = false;
    box.textContent = "Could not load: " + missing.join("; ") + ". Copy the notebook output files into docs/data and open the page through a web server.";
  }
  function text(file) {
    return fetch("data/" + file).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .catch(function (e) { fail(file, e); return null; });
  }
  function csv(file) {
    return text(file).then(function (t) { return t == null ? null : Papa.parse(t, { header: true, dynamicTyping: true, skipEmptyLines: true }).data; });
  }
  function seg(box, items, get, set) {
    box.replaceChildren();
    items.forEach(function (it) {
      var b = el("button", "", it.label); b.type = "button"; b.dataset.v = it.v;
      b.addEventListener("click", function () { set(it.v); });
      box.append(b);
    });
    return function () { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", b.dataset.v === String(get()) ? "true" : "false"); }); };
  }

  (function () {
    var links = $("links");
    if (S.name) $("brand").textContent = S.name + ", data analysis project";
    [["Notebook", S.notebook], ["GitHub", S.github]].forEach(function (p) {
      if (!p[1]) return; var a = el("a", "", p[0]); a.href = p[1]; links.append(a);
    });
  })();

  Promise.all([text("findings_4.txt"), csv("site_skill_demand.csv"), csv("site_data_role_skills.csv"), csv("site_experience_bands.csv"), csv("site_top_location.csv"), csv("site_ads_per_month.csv")]).then(function (r) {
    var findings = r[0], skills = r[1] || [], role = r[2] || [], exps = r[3] || [], locs = r[4] || [], months = r[5] || [];
    var lines = findings ? findings.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean) : [];
    function tagged(p) { var l = lines.filter(function (x) { return x.indexOf(p) === 0; })[0]; return l ? l.slice(p.length).trim() : ""; }

    var N = 0;
    var m0 = (lines[0] || "").match(/Across ([\d,]+) ads/);
    if (m0) N = parseInt(m0[1].replace(/,/g, ""), 10);
    else if (skills.length && skills[0].pct_of_ads) N = Math.round(skills[0].ads / skills[0].pct_of_ads * 100);

    var allMap = {}; skills.forEach(function (s) { allMap[s.skill] = s; });
    var roleMap = {}; role.forEach(function (s) { roleMap[s.skill] = s; });
    // number of data / analyst ads, recovered from the percentages
    var NR = null;
    for (var n = 10; n <= 400 && NR === null; n++) {
      var good = role.length > 0;
      role.forEach(function (s) { var x = s.pct_in_data_ads * n / 100; if (Math.abs(x - Math.round(x)) > 0.06 * n / 40 + 0.03) good = false; });
      if (good) NR = n;
    }

    // ---------- hero ----------
    var top = skills[0], da = allMap["Data analysis"];
    $("mast-line").textContent = "Bangladesh job ads · " + (N ? num(N) : "") + " BDJobs listings · one-day snapshot, October 2025";
    $("hero-title").textContent = top ? (top.pct_of_ads >= 45 && top.pct_of_ads <= 55 ? "About half" : Math.round(top.pct_of_ads) + "%") + " of Bangladeshi job ads ask for communication or English." + (da ? " Only " + da.pct_of_ads + "% mention data analysis." : "") : "What Bangladeshi employers ask for";
    var fresh = exps.filter(function (e) { return e.experience_band === "1 year" || e.experience_band === "0 years"; }).reduce(function (s, e) { return s + e.pct_of_ads; }, 0);
    $("hero-text").textContent = (lines[2] || "").replace(/^\d+\.\s*/, "") ? "Dhaka is the most common single location with " + num(locs[0] ? locs[0].ads : 0) + " ads. " : "";
    $("hero-text").textContent += fresh ? "About " + Math.round(fresh) + "% of the ads that state a number accept one year of experience or less." : "";
    var facts = $("facts");
    [[N ? num(N) : "", "job ads in the data"],
     [top ? top.pct_of_ads + "%" : "", "mention communication or English"],
     [NR ? NR : "", "data and analyst ads, " + (NR && N ? (NR / N * 100).toFixed(1) + "% of all" : "")],
     [fresh ? Math.round(fresh) + "%" : "", "ask for 1 year or less (where a number is given)"]].forEach(function (f) {
      if (!f[0]) return; var d = el("div", "fact"); d.append(el("b", "", String(f[0])), el("span", "", f[1])); facts.append(d);
    });

    // ---------- skills ----------
    var st = { mode: "all", q: "", mine: {}, loc: "listed", exp: 0 };
    var setMode = seg($("seg-mode"), [{ v: "all", label: "All ads" }, { v: "data", label: "Data and analyst ads" }], function () { return st.mode; }, function (v) { st.mode = v; renderSkills(); renderMine(); });
    $("q").addEventListener("input", function () { st.q = this.value.trim().toLowerCase(); renderSkills(); });

    function renderSkills() {
      setMode();
      var box = $("skills"); box.replaceChildren();
      var data = st.mode === "data" && role.length;
      $("mode-note").textContent = data
        ? "The " + (NR ? NR : "") + " ads whose title looks like a data, analyst or research role. The red tick marks the share across all ads. With so few ads, treat the figures as a guide."
        : "Share of all " + (N ? num(N) : "") + " ads that mention each skill.";
      var rows = skills.map(function (s) {
        var v = data ? (roleMap[s.skill] ? roleMap[s.skill].pct_in_data_ads : 0) : s.pct_of_ads;
        return { name: s.skill, v: v, all: s.pct_of_ads, lift: data && roleMap[s.skill] ? roleMap[s.skill].lift : null, ads: s.ads };
      }).filter(function (x) { return !st.q || nice(x.name).toLowerCase().indexOf(st.q) >= 0 || x.name.toLowerCase().indexOf(st.q) >= 0; })
        .sort(function (a, b) { return b.v - a.v; });
      if (!rows.length) { box.append(el("div", "none", "No skill matches that search.")); return; }
      var mx = Math.max.apply(null, rows.map(function (x) { return Math.max(x.v, data ? x.all : 0); }).concat([5]));
      rows.forEach(function (x) {
        var row = el("div", "row");
        var lab = el("label", "have"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!st.mine[x.name]; cb.setAttribute("aria-label", "I have " + nice(x.name));
        cb.addEventListener("change", function () { st.mine[x.name] = cb.checked; renderMine(); });
        lab.append(cb, el("span", "", "I have it"));
        var trk = el("div", "trk"), f = el("i"); f.style.width = (x.v / mx * 100).toFixed(1) + "%"; trk.append(f);
        if (data) { var rf = el("div", "ref"); rf.style.left = (x.all / mx * 100).toFixed(1) + "%"; trk.append(rf); }
        row.append(lab, el("div", "nm", nice(x.name)), trk, el("div", "val", x.v + "%"),
          el("div", "sub", data ? (x.lift ? x.lift + "x all ads" : "") : num(x.ads) + " ads"));
        box.append(row);
      });
    }

    function renderMine() {
      var box = $("mine"); box.replaceChildren();
      var have = Object.keys(st.mine).filter(function (k) { return st.mine[k]; });
      if (!have.length) { box.append(el("p", "small", "Nothing ticked yet. Your list builds a learning order from the data and analyst ads.")); return; }
      var rankTop = role.filter(function (s) { return TECH.indexOf(s.skill) >= 0; }).sort(function (a, b) { return b.pct_in_data_ads - a.pct_in_data_ads; });
      var top5 = rankTop.slice(0, 5), hit = top5.filter(function (s) { return st.mine[s.skill]; });
      box.append(el("div", "big", hit.length + " of " + top5.length));
      box.append(el("p", "small", "of the five technical skills most often named in data and analyst ads: " + top5.map(function (s) { return s.skill; }).join(", ") + "."));
      var next = rankTop.filter(function (s) { return !st.mine[s.skill]; }).slice(0, 3);
      if (next.length) {
        box.append(el("p", "small", "Learn next, in order:"));
        next.forEach(function (s) { var d = el("div", "mrow"); d.append(el("b", "", s.pct_in_data_ads + "%"), el("span", "", s.skill + (s.lift ? " (" + s.lift + "x more common than in all ads)" : ""))); box.append(d); });
      } else box.append(el("p", "small", "You already hold every technical skill in the list."));
      var general = have.filter(function (k) { return TECH.indexOf(k) < 0; });
      if (general.length) box.append(el("p", "small", "Also ticked: " + general.map(nice).join(", ") + "."));
      if (NR) box.append(el("p", "small", "Based on " + NR + " data and analyst ads, so a small sample."));
    }

    // ---------- locations ----------
    var setLoc = seg($("seg-loc"), [{ v: "listed", label: "As listed" }, { v: "city", label: "Group by city" }], function () { return st.loc; }, function (v) { st.loc = v; renderLocs(); });
    function renderLocs() {
      setLoc();
      var box = $("locs"); box.replaceChildren();
      var rows = locs.map(function (l) { return { name: String(l.location), ads: l.ads }; });
      if (st.loc === "city") {
        var by = {};
        rows.forEach(function (x) { var c = x.name.replace(/\s*\(.*\)\s*$/, ""); by[c] = (by[c] || 0) + x.ads; });
        rows = Object.keys(by).map(function (k) { return { name: k, ads: by[k] }; });
      }
      rows.sort(function (a, b) { return b.ads - a.ads; });
      var mx = rows.length ? rows[0].ads : 1;
      rows.forEach(function (x) {
        var row = el("div", "lrow"), trk = el("div", "trk"), f = el("i"); f.style.width = (x.ads / mx * 100).toFixed(1) + "%"; trk.append(f);
        row.append(el("div", "nm", x.name), trk, el("div", "val", num(x.ads)));
        box.append(row);
      });
      var tot = rows.reduce(function (s, x) { return s + x.ads; }, 0);
      $("loc-note").textContent = "These are the " + locs.length + " most common location labels (" + num(tot) + " of " + (N ? num(N) : "all") + " ads)." +
        (st.loc === "city" ? " Grouping adds up the Dhaka areas that appear in that list, so Dhaka is a lower bound." : " Areas inside Dhaka, such as Banani and Uttara, are listed separately.");
    }

    // ---------- experience ----------
    var steps = [{ v: 0, label: "Up to 1 year", upto: 2 }, { v: 1, label: "Up to 3 years", upto: 3 }, { v: 2, label: "Up to 5 years", upto: 4 }, { v: 3, label: "6 or more years", upto: 5 }];
    var setExp = seg($("seg-exp"), steps.map(function (s) { return { v: s.v, label: s.label }; }), function () { return st.exp; }, function (v) { st.exp = v; renderExp(); });
    function renderExp() {
      setExp();
      var counted = exps.reduce(function (s, e) { return s + e.ads; }, 0), have = steps[st.exp].upto, sum = 0;
      exps.forEach(function (e, i) { if (i < have) sum += e.ads; });
      $("exp-res").textContent = counted ? Math.round(sum / counted * 100) + "% of ads you meet the minimum for" : "";
      var bar = $("exp-bar"); bar.replaceChildren();
      var b = el("div", "ebar"), lab = el("div", "elab");
      exps.forEach(function (e, i) {
        if (!e.ads) return;
        var seg1 = el("i", i < have ? "on" : "off"); seg1.style.width = (e.ads / counted * 100) + "%"; seg1.title = e.experience_band + ": " + num(e.ads) + " ads"; b.append(seg1);
        var l = el("span", "", e.experience_band.replace(" years", "y").replace(" year", "y") + " " + Math.round(e.pct_of_ads) + "%"); l.style.width = (e.ads / counted * 100) + "%"; lab.append(l);
      });
      bar.append(b, lab);
      $("exp-note").textContent = counted ? num(counted) + " of " + (N ? num(N) : "all") + " ads state a readable minimum. " + (N ? num(N - counted) : "The rest") + " give none, so fresher-friendly ads may be undercounted. The first number in the ad text is used as the minimum." : "";
    }

    // ---------- months ----------
    (function () {
      var tot = months.reduce(function (s, m) { return s + m.ads; }, 0), mx = 0, last = months[months.length - 1];
      months.forEach(function (m) { if (m.ads > mx) mx = m.ads; });
      var big = months.slice().sort(function (a, b) { return b.ads - a.ads; })[0];
      if (!big) return;
      $("month-text").textContent = Math.round(big.ads / tot * 100) + "% of these ads were posted in " + mlabel(big.month) + ". This is one day's snapshot of ads still open, not a history, so it says nothing about how hiring changed over the year.";
      var W = 640, H = 220, pl = 8, pr = 8, pt = 12, pb = 28, bw = (W - pl - pr) / months.length;
      var svg = sv("svg", { viewBox: "0 0 " + W + " " + H, "class": "chart", role: "img", tabindex: "0", "aria-label": "Ads by month posted. Use left and right arrow keys to read each month." });
      var idx = months.indexOf(big), bars = [];
      function show(i) {
        i = Math.max(0, Math.min(months.length - 1, i)); idx = i;
        bars.forEach(function (b, j) { b.setAttribute("fill", j === i ? "#B81D32" : "#0B6B4B"); });
        $("m-read").textContent = mlabel(months[i].month) + ": " + num(months[i].ads) + " ads (" + (months[i].ads / tot * 100).toFixed(1) + "% of the total)";
      }
      months.forEach(function (m, i) {
        var h = m.ads / mx * (H - pt - pb);
        var rc = sv("rect", { x: pl + i * bw + 4, y: H - pb - h, width: bw - 8, height: Math.max(1, h), fill: "#0B6B4B" });
        rc.addEventListener("pointerenter", function () { show(i); });
        bars.push(rc); svg.append(rc);
        var t = sv("text", { x: pl + i * bw + bw / 2, y: H - 10, "text-anchor": "middle" }); t.textContent = mlabel(m.month, true); svg.append(t);
      });
      svg.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { show(idx - 1); e.preventDefault(); }
        if (e.key === "ArrowRight") { show(idx + 1); e.preventDefault(); }
      });
      $("months").append(svg); show(months.indexOf(big));
    })();
    function mlabel(m, short) { var p = String(m).split("-"); return MON[Number(p[1]) - 1] + (short ? " " + p[0].slice(2) : " " + p[0]); }

    // ---------- recommendation ----------
    var techTop = role.filter(function (s) { return TECH.indexOf(s.skill) >= 0; }).sort(function (a, b) { return b.pct_in_data_ads - a.pct_in_data_ads; }).slice(0, 4);
    if (techTop.length) {
      $("rec-text").textContent = "If you want a data or analyst job, build and show these skills first: " +
        techTop.map(function (s) { return s.skill + " (" + s.pct_in_data_ads + "% of those ads)"; }).join(", ") +
        ". Put them in projects an employer can open, because most ads never name them: only " + (da ? da.pct_of_ads : "a few") + "% of all ads mention data analysis.";
    }
    var lim = tagged("Limit:");
    $("limit-text").textContent = (lim ? "Limit: " + lim + " " : "") + (NR ? "The data and analyst group is only " + NR + " ads." : "");

    renderSkills(); renderMine(); renderLocs(); renderExp();
  });
})();
