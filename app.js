(function () {
  "use strict";

  const STORAGE_KEY = "btoe-lookup-data-v1";
  const TIMEFRAME_LABELS = { B: "Before an answer", D: "During an answer", A: "After an answer", VAR: "Variable" };
  const PROPENSITY_LABELS = { U: "Universal", M: "Mostly males", F: "Mostly females" };
  const CSV_LIST_FIELDS = ["confirming", "amplifying", "micro", "variable"];

  const qEl = document.getElementById("q");
  const regionEl = document.getElementById("f-region");
  const timeframeEl = document.getElementById("f-timeframe");
  const propensityEl = document.getElementById("f-propensity");
  const sortEl = document.getElementById("f-sort");
  const gridEl = document.getElementById("grid");
  const emptyEl = document.getElementById("empty");
  const countEl = document.getElementById("count");
  const statusEl = document.getElementById("status");
  const legendEl = document.getElementById("legend");
  const overlayEl = document.getElementById("overlay");
  const fileInput = document.getElementById("file-input");

  let elements = loadData();
  let currentList = [];
  let openIndex = -1;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function slug(s) {
    return String(s || "other").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }

  function stressDots(n) {
    const v = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
    let out = "";
    for (let i = 1; i <= 5; i++) out += i <= v ? "●" : "○";
    return out;
  }

  function timeframeLabel(t) {
    return TIMEFRAME_LABELS[String(t || "").toUpperCase()] || String(t || "—");
  }

  function propensityLabel(p) {
    return PROPENSITY_LABELS[String(p || "").toUpperCase()] || String(p || "—");
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) { /* fall through to built-in */ }
    return (typeof BTOE_DATA !== "undefined" ? BTOE_DATA : []).map(normalize);
  }

  function normalize(el) {
    return {
      symbol: String(el.symbol || "").trim(),
      name: String(el.name || "").trim(),
      region: String(el.region || "Other").trim(),
      stress: Math.max(1, Math.min(5, parseInt(el.stress, 10) || 3)),
      timeframe: String(el.timeframe || "Var").trim(),
      propensity: String(el.propensity || "U").trim().toUpperCase(),
      cultural: String(el.cultural || "").trim(),
      meaning: String(el.meaning || "").trim(),
      confirming: toList(el.confirming),
      amplifying: toList(el.amplifying),
      micro: toList(el.micro),
      variable: toList(el.variable)
    };
  }

  function toList(v) {
    if (Array.isArray(v)) return v.map(String).map(function (s) { return s.trim(); }).filter(Boolean);
    return String(v || "").split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function applyFilters() {
    const q = qEl.value.trim().toLowerCase();
    const region = regionEl.value;
    const tf = timeframeEl.value;
    const pr = propensityEl.value;
    let list = elements.filter(function (el) {
      if (region && el.region !== region) return false;
      if (tf && el.timeframe.toUpperCase() !== tf.toUpperCase()) return false;
      if (pr && el.propensity !== pr) return false;
      if (q) {
        const hay = (el.symbol + " " + el.name + " " + el.region + " " + el.meaning + " " +
          el.confirming.join(" ") + " " + el.amplifying.join(" ") + " " + el.micro.join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    const sort = sortEl.value;
    list.sort(function (a, b) {
      if (sort === "stress") return a.stress - b.stress || a.name.localeCompare(b.name);
      if (sort === "region") return a.region.localeCompare(b.region) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
    return list;
  }

  function cellEl(el) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cell r-" + slug(el.region);
    btn.setAttribute("role", "listitem");
    btn.dataset.symbol = el.symbol;
    btn.innerHTML =
      '<span class="sym">' + esc(el.symbol) + "</span>" +
      '<span class="nm">' + esc(el.name) + "</span>" +
      '<span class="meta"><span class="stress" title="Stress/deception gradient">' + stressDots(el.stress) + "</span>" +
      '<span class="tf" title="Deception timeframe">' + esc(el.timeframe) + "</span></span>";
    btn.addEventListener("click", function () { openDetail(el.symbol); });
    return btn;
  }

  function render() {
    currentList = applyFilters();
    countEl.textContent = currentList.length + " of " + elements.length + " behaviors";
    gridEl.innerHTML = "";
    const frag = document.createDocumentFragment();
    currentList.forEach(function (el) { frag.appendChild(cellEl(el)); });
    gridEl.appendChild(frag);
    emptyEl.hidden = currentList.length !== 0;
  }

  function renderLegend() {
    const regions = [];
    elements.forEach(function (el) { if (regions.indexOf(el.region) === -1) regions.push(el.region); });
    regions.sort();
    let html = '<div class="legend-group"><span class="legend-title">Body region:</span>';
    regions.forEach(function (r) {
      html += '<span class="chip r-' + slug(r) + '">' + esc(r) + "</span>";
    });
    html += '</div><div class="legend-group"><span class="legend-title">Stress/deception gradient:</span><span class="chip">' + stressDots(1) + " low → " + stressDots(5) + " high (left → right on the table)</span></div>";
    html += '<div class="legend-group"><span class="legend-title">Timeframe:</span><span class="chip">B = before an answer · D = during · A = after · Var = variable</span></div>';
    html += '<div class="legend-group"><span class="legend-title">Propensity:</span><span class="chip">U = universal · M = mostly males · F = mostly females</span></div>';
    legendEl.innerHTML = html;
  }

  function listHtml(title, items) {
    if (!items || !items.length) return "";
    return '<div class="field"><h3>' + esc(title) + "</h3><ul>" +
      items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul></div>";
  }

  function detailHTML(el) {
    return (
      '<div class="badges">' +
        '<span class="chip r-' + slug(el.region) + '">' + esc(el.region) + "</span>" +
        '<span class="chip">' + esc(timeframeLabel(el.timeframe)) + "</span>" +
        '<span class="chip">' + esc(propensityLabel(el.propensity)) + "</span>" +
        '<span class="chip" title="Stress/deception gradient">' + stressDots(el.stress) + "</span>" +
        (el.cultural ? '<span class="chip">Cultural prevalence: ' + esc(el.cultural) + "</span>" : "") +
      "</div>" +
      (el.meaning ? '<div class="field"><h3>Meaning</h3><p>' + esc(el.meaning) + "</p></div>" : "") +
      listHtml("Confirming gestures", el.confirming) +
      listHtml("Amplifying gestures", el.amplifying) +
      listHtml("Microphysiological indicators", el.micro) +
      listHtml("Variable factors", el.variable)
    );
  }

  function openDetail(symbol) {
    openIndex = currentList.findIndex(function (el) { return el.symbol === symbol; });
    if (openIndex === -1) {
      openIndex = elements.findIndex(function (el) { return el.symbol === symbol; });
      if (openIndex === -1) return;
      currentList = applyFilters();
      openIndex = currentList.findIndex(function (el) { return el.symbol === symbol; });
      if (openIndex === -1) return;
    }
    paintModal();
    overlayEl.hidden = false;
    document.body.classList.add("modal-open");
  }

  function paintModal() {
    const el = currentList[openIndex];
    if (!el) return;
    document.getElementById("m-symbol").textContent = el.symbol;
    document.getElementById("m-name").textContent = el.name;
    document.getElementById("m-pos").textContent = (openIndex + 1) + " / " + currentList.length;
    document.getElementById("m-body").innerHTML = detailHTML(el);
  }

  function closeDetail() {
    overlayEl.hidden = true;
    openIndex = -1;
    document.body.classList.remove("modal-open");
  }

  function nav(dir) {
    if (!currentList.length) return;
    openIndex = (openIndex + dir + currentList.length) % currentList.length;
    paintModal();
  }

  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0].trim() !== "") rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function importCSV(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error("CSV has no data rows");
    const header = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    const idx = {};
    header.forEach(function (h, i) { idx[h] = i; });
    if (idx.symbol === undefined || idx.name === undefined) throw new Error("CSV must have at least 'symbol' and 'name' columns");
    const out = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const get = function (k) { return idx[k] === undefined ? "" : (row[idx[k]] || "").trim(); };
      if (!get("symbol") && !get("name")) continue;
      const el = {
        symbol: get("symbol"),
        name: get("name"),
        region: get("region") || "Other",
        stress: parseInt(get("stress"), 10) || 3,
        timeframe: get("timeframe") || "Var",
        propensity: get("propensity") || "U",
        cultural: get("cultural"),
        meaning: get("meaning"),
        confirming: get("confirming"),
        amplifying: get("amplifying"),
        micro: get("micro"),
        variable: get("variable")
      };
      out.push(normalize(el));
    }
    if (!out.length) throw new Error("No valid rows found");
    elements = out;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(elements));
    return out.length;
  }

  function buildRegionOptions() {
    const regions = [];
    elements.forEach(function (el) { if (regions.indexOf(el.region) === -1) regions.push(el.region); });
    regions.sort();
    const current = regionEl.value;
    regionEl.innerHTML = '<option value="">All regions</option>' +
      regions.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + "</option>"; }).join("");
    if (regions.indexOf(current) !== -1) regionEl.value = current;
  }

  function setStatus(msg) {
    statusEl.textContent = msg || "";
  }

  qEl.addEventListener("input", render);
  regionEl.addEventListener("change", render);
  timeframeEl.addEventListener("change", render);
  propensityEl.addEventListener("change", render);
  sortEl.addEventListener("change", render);

  document.getElementById("btn-import").addEventListener("click", function () { fileInput.click(); });
  document.getElementById("btn-reset").addEventListener("click", function () {
    localStorage.removeItem(STORAGE_KEY);
    elements = (typeof BTOE_DATA !== "undefined" ? BTOE_DATA : []).map(normalize);
    buildRegionOptions();
    renderLegend();
    render();
    setStatus("Restored built-in sample data (" + elements.length + " behaviors).");
  });

  fileInput.addEventListener("change", function () {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const n = importCSV(String(reader.result));
        buildRegionOptions();
        renderLegend();
        render();
        setStatus("Imported " + n + " behaviors from " + file.name + ".");
      } catch (err) {
        setStatus("Import failed: " + err.message);
      }
      fileInput.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("m-close").addEventListener("click", closeDetail);
  document.getElementById("m-prev").addEventListener("click", function () { nav(-1); });
  document.getElementById("m-next").addEventListener("click", function () { nav(1); });
  overlayEl.addEventListener("click", function (e) { if (e.target === overlayEl) closeDetail(); });

  document.addEventListener("keydown", function (e) {
    const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName || "");
    if (e.key === "/" && !typing) {
      e.preventDefault();
      qEl.focus();
      qEl.select();
    } else if (!overlayEl.hidden) {
      if (e.key === "Escape") closeDetail();
      else if (e.key === "ArrowRight") nav(1);
      else if (e.key === "ArrowLeft") nav(-1);
    }
  });

  buildRegionOptions();
  renderLegend();
  render();
})();
