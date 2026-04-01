/* =========================================
   QuantaFlow — app.js
   All logic: auth, theme, converter,
   compare, arithmetic, history
========================================= */

"use strict";

// ── State ──
const state = {
  user: null,
  history: JSON.parse(localStorage.getItem("qf_history") || "[]"),
  stats: JSON.parse(localStorage.getItem("qf_stats") || '{"conversions":0,"comparisons":0,"arithmetic":0}'),
  currentConverter: "length",
  currentCompare: "length",
  currentArith: "length",
  selectedOp: "+",
  lastArithResult: null,
  lastConversion: null,
  lastComparison: null,
  historyFilter: "all"
};

// ── Unit Definitions ──
const UNITS = {
  length: {
    label: "Length",
    base: "m",
    units: {
      mm:  { label: "Millimeter (mm)", factor: 0.001 },
      cm:  { label: "Centimeter (cm)", factor: 0.01 },
      m:   { label: "Meter (m)", factor: 1 },
      km:  { label: "Kilometer (km)", factor: 1000 },
      in:  { label: "Inch (in)", factor: 0.0254 },
      ft:  { label: "Foot (ft)", factor: 0.3048 },
      yd:  { label: "Yard (yd)", factor: 0.9144 },
      mi:  { label: "Mile (mi)", factor: 1609.344 },
      nmi: { label: "Nautical Mile", factor: 1852 },
      ly:  { label: "Light Year", factor: 9.461e15 }
    }
  },
  weight: {
    label: "Weight",
    base: "kg",
    units: {
      mg:  { label: "Milligram (mg)", factor: 0.000001 },
      g:   { label: "Gram (g)", factor: 0.001 },
      kg:  { label: "Kilogram (kg)", factor: 1 },
      t:   { label: "Metric Ton (t)", factor: 1000 },
      oz:  { label: "Ounce (oz)", factor: 0.028349523 },
      lb:  { label: "Pound (lb)", factor: 0.453592 },
      st:  { label: "Stone (st)", factor: 6.35029 },
      ton: { label: "Short Ton (US)", factor: 907.185 }
    }
  },
  temperature: {
    label: "Temperature",
    base: "C",
    units: {
      C:  { label: "Celsius (°C)" },
      F:  { label: "Fahrenheit (°F)" },
      K:  { label: "Kelvin (K)" },
      R:  { label: "Rankine (°R)" }
    }
  },
  volume: {
    label: "Volume",
    base: "L",
    units: {
      ml:   { label: "Milliliter (ml)", factor: 0.001 },
      cl:   { label: "Centiliter (cl)", factor: 0.01 },
      dl:   { label: "Deciliter (dl)", factor: 0.1 },
      L:    { label: "Liter (L)", factor: 1 },
      m3:   { label: "Cubic Meter (m³)", factor: 1000 },
      gal:  { label: "US Gallon", factor: 3.78541 },
      qt:   { label: "US Quart", factor: 0.946353 },
      pt:   { label: "US Pint", factor: 0.473176 },
      cup:  { label: "US Cup", factor: 0.236588 },
      floz: { label: "Fluid Ounce (fl oz)", factor: 0.0295735 },
      tbsp: { label: "Tablespoon", factor: 0.0147868 },
      tsp:  { label: "Teaspoon", factor: 0.00492892 }
    }
  }
};

// ── Temperature Conversion ──
function convertTemp(value, from, to) {
  let celsius;
  switch (from) {
    case "C": celsius = value; break;
    case "F": celsius = (value - 32) * 5 / 9; break;
    case "K": celsius = value - 273.15; break;
    case "R": celsius = (value - 491.67) * 5 / 9; break;
    default: celsius = value;
  }
  switch (to) {
    case "C": return celsius;
    case "F": return celsius * 9 / 5 + 32;
    case "K": return celsius + 273.15;
    case "R": return (celsius + 273.15) * 9 / 5;
    default: return celsius;
  }
}

function getFormulaNote(from, to) {
  const f = `${from}→${to}`;
  const map = {
    "C→F": "°F = (°C × 9/5) + 32",
    "F→C": "°C = (°F − 32) × 5/9",
    "C→K": "K = °C + 273.15",
    "K→C": "°C = K − 273.15",
    "C→R": "°R = (°C + 273.15) × 9/5",
    "R→C": "°C = (°R − 491.67) × 5/9",
    "F→K": "K = (°F − 32) × 5/9 + 273.15",
    "K→F": "°F = (K − 273.15) × 9/5 + 32"
  };
  return map[f] || "";
}

// ── Generic Conversion ──
function convertValue(value, fromUnit, toUnit, category) {
  if (fromUnit === toUnit) return value;
  if (category === "temperature") return convertTemp(value, fromUnit, toUnit);
  const units = UNITS[category].units;
  const baseValue = value * units[fromUnit].factor;
  return baseValue / units[toUnit].factor;
}

// ── Format Number ──
function fmt(num) {
  if (num === null || num === undefined || isNaN(num)) return "—";
  if (Math.abs(num) >= 1e9) return num.toExponential(4);
  if (Math.abs(num) < 0.0001 && num !== 0) return num.toExponential(4);
  const s = parseFloat(num.toFixed(8)).toString();
  return s;
}

// ────────────────────────────────────────
//  THEME
// ────────────────────────────────────────
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  const newTheme = isDark ? "light" : "dark";
  html.setAttribute("data-theme", newTheme);
  localStorage.setItem("qf_theme", newTheme);
  updateThemeIcons(newTheme);
}

function updateThemeIcons(theme) {
  const isDark = theme === "dark";
  // In dark mode show sun (click → go light), in light mode show moon (click → go dark)
  const icon  = isDark ? "☀" : "☾";
  const label = isDark ? "Light Mode" : "Dark Mode";
  document.querySelectorAll(".theme-icon, .theme-icon-s, .theme-icon-m").forEach(el => el.textContent = icon);
  const lbl = document.querySelector(".theme-label-s");
  if (lbl) lbl.textContent = label;
}

// ────────────────────────────────────────
//  AUTH
// ────────────────────────────────────────
function switchTab(tab) {
  const slider = document.getElementById("tabSlider");
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const loginTab = document.getElementById("loginTab");
  const signupTab = document.getElementById("signupTab");

  if (tab === "login") {
    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    slider.classList.remove("right");
  } else {
    loginForm.classList.add("hidden");
    signupForm.classList.remove("hidden");
    loginTab.classList.remove("active");
    signupTab.classList.add("active");
    slider.classList.add("right");
  }
}

function togglePwd(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (inp.type === "password") {
    inp.type = "text";
    btn.textContent = "🙈";
  } else {
    inp.type = "password";
    btn.textContent = "👁";
  }
}

// Password strength
document.addEventListener("DOMContentLoaded", () => {
  const pwdInput = document.getElementById("signupPassword");
  if (pwdInput) {
    pwdInput.addEventListener("input", () => {
      const val = pwdInput.value;
      const bar = document.getElementById("strengthBar");
      let strength = 0;
      if (val.length >= 8) strength++;
      if (/[A-Z]/.test(val)) strength++;
      if (/[0-9]/.test(val)) strength++;
      if (/[^A-Za-z0-9]/.test(val)) strength++;
      const colors = ["#ff4040", "#ff8040", "#ffc040", "#40cc70"];
      const widths = ["25%", "50%", "75%", "100%"];
      bar.style.width = val.length ? widths[strength - 1] || "10%" : "0";
      bar.style.background = colors[strength - 1] || "#ff4040";
    });
  }
});

function handleLogin() {
  const email = document.getElementById("loginEmail").value.trim();
  const pwd = document.getElementById("loginPassword").value;
  if (!email || !pwd) { showToast("Please fill all fields", "error"); return; }
  if (!email.includes("@")) { showToast("Enter a valid email", "error"); return; }
  // Mock login
  state.user = { name: email.split("@")[0], email, avatar: email[0].toUpperCase(), source: "email" };
  loginSuccess();
}

function handleSignup() {
  const first = document.getElementById("firstName").value.trim();
  const last = document.getElementById("lastName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const pwd = document.getElementById("signupPassword").value;
  const terms = document.getElementById("termsCheck").checked;

  if (!first || !email || !pwd) { showToast("Please fill all required fields", "error"); return; }
  if (!email.includes("@")) { showToast("Enter a valid email", "error"); return; }
  if (pwd.length < 8) { showToast("Password must be at least 8 characters", "error"); return; }
  if (!terms) { showToast("Please accept the terms", "error"); return; }

  state.user = { name: `${first} ${last}`.trim(), email, avatar: first[0].toUpperCase(), source: "email" };
  loginSuccess();
}

function handleGoogleSignIn() {
  // Simulate Google OAuth response
  const mockGoogleUser = {
    name: "Google User",
    email: "user@gmail.com",
    avatar: "G",
    source: "google"
  };
  showToast("🔐 Google Sign-In (demo mode)", "success");
  setTimeout(() => {
    state.user = mockGoogleUser;
    loginSuccess();
  }, 800);
}

function loginSuccess() {
  document.getElementById("auth-section").classList.add("hidden");
  document.getElementById("dashboard-section").classList.remove("hidden");
  document.getElementById("userName").textContent = state.user.name.split(" ")[0];
  document.getElementById("userAvatar").textContent = state.user.avatar;
  showToast(`Welcome, ${state.user.name.split(" ")[0]}! 👋`, "success");
  updateStats();
  renderHistory();
  updateRecentActivity();
  // Initialize converters
  switchCategory("length", document.querySelector(".category-tabs .cat-tab"));
  switchCatCompare("length", document.querySelector("#panel-compare .category-tabs .cat-tab"));
  switchCatArith("length", document.querySelector("#panel-arithmetic .category-tabs .cat-tab"));
}

function handleLogout() {
  state.user = null;
  document.getElementById("dashboard-section").classList.add("hidden");
  document.getElementById("auth-section").classList.remove("hidden");
  showToast("Signed out successfully");
}

// ────────────────────────────────────────
//  DASHBOARD NAVIGATION
// ────────────────────────────────────────
const panelTitles = {
  overview:   ["Overview", "Your measurement dashboard"],
  converter:  ["Unit Converter", "Convert between units instantly"],
  compare:    ["Quantity Compare", "Compare two quantities side by side"],
  arithmetic: ["Arithmetic Operations", "Perform smart calculations on units"],
  history:    ["History", "Your recent calculations"]
};

function showPanel(name) {
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById(`panel-${name}`).classList.add("active");
  document.querySelector(`[data-panel="${name}"]`).classList.add("active");

  const [title, sub] = panelTitles[name];
  document.getElementById("pageTitle").textContent = title;
  document.getElementById("pageSub").textContent = sub;

  if (name === "overview") { updateStats(); updateRecentActivity(); }
  if (name === "history") renderHistory();

  // Close sidebar on mobile
  if (window.innerWidth <= 768) closeSidebar();
}

// ────────────────────────────────────────
//  SIDEBAR (MOBILE)
// ────────────────────────────────────────
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  sidebar.classList.toggle("open");
  overlay.classList.toggle("show");
}
function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("show");
}

// ────────────────────────────────────────
//  CONVERTER
// ────────────────────────────────────────
function populateSelect(selectId, category) {
  const sel = document.getElementById(selectId);
  const units = UNITS[category].units;
  sel.innerHTML = Object.entries(units)
    .map(([key, u]) => `<option value="${key}">${u.label}</option>`)
    .join("");
}

function switchCategory(cat, btn) {
  state.currentConverter = cat;
  if (btn) {
    document.querySelectorAll("#panel-converter .cat-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  populateSelect("convFromUnit", cat);
  populateSelect("convToUnit", cat);

  // Default to different units
  const keys = Object.keys(UNITS[cat].units);
  document.getElementById("convFromUnit").value = keys[0];
  document.getElementById("convToUnit").value = keys[2] || keys[1];

  document.getElementById("convFromVal").value = "";
  document.getElementById("convToVal").value = "";
  document.getElementById("convResultBanner").querySelector("span").textContent = "Enter a value to convert";
  document.getElementById("formulaNote").textContent = "";
  buildRefTable(cat);
}

function liveConvert() {
  const val = parseFloat(document.getElementById("convFromVal").value);
  const fromUnit = document.getElementById("convFromUnit").value;
  const toUnit = document.getElementById("convToUnit").value;
  const cat = state.currentConverter;

  if (isNaN(val)) {
    document.getElementById("convToVal").value = "";
    document.getElementById("convResultBanner").querySelector("span").textContent = "Enter a value to convert";
    document.getElementById("formulaNote").textContent = "";
    return;
  }

  const result = convertValue(val, fromUnit, toUnit, cat);
  document.getElementById("convToVal").value = fmt(result);

  const fromLabel = UNITS[cat].units[fromUnit].label;
  const toLabel = UNITS[cat].units[toUnit].label;
  document.getElementById("convResultBanner").querySelector("span").textContent =
    `${fmt(val)} ${fromLabel} = ${fmt(result)} ${toLabel}`;

  if (cat === "temperature") {
    document.getElementById("formulaNote").textContent = getFormulaNote(fromUnit, toUnit);
  } else {
    const ratio = convertValue(1, fromUnit, toUnit, cat);
    document.getElementById("formulaNote").textContent = `1 ${fromUnit} = ${fmt(ratio)} ${toUnit}`;
  }

  state.lastConversion = { val, fromUnit, toUnit, result, cat };
}

function swapConversion() {
  const fromSel = document.getElementById("convFromUnit");
  const toSel = document.getElementById("convToUnit");
  const fromVal = document.getElementById("convFromVal").value;
  const toVal = document.getElementById("convToVal").value;

  const tmp = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value = tmp;

  document.getElementById("convFromVal").value = toVal;
  liveConvert();
}

function saveConversion() {
  if (!state.lastConversion) { showToast("Nothing to save yet", "error"); return; }
  const { val, fromUnit, toUnit, result, cat } = state.lastConversion;
  addHistory("conversion", `${fmt(val)} ${fromUnit} → ${fmt(result)} ${toUnit} [${cat}]`);
  state.stats.conversions++;
  saveStats();
  updateStats();
  showToast("✓ Saved to history", "success");
}

function buildRefTable(cat) {
  const table = document.getElementById("refTable");
  const units = UNITS[cat].units;
  const baseKey = UNITS[cat].base;

  if (cat === "temperature") {
    const refs = [
      { label: "Freezing", C: 0 },
      { label: "Body Temp", C: 37 },
      { label: "Boiling", C: 100 },
      { label: "Room Temp", C: 22 }
    ];
    table.innerHTML = refs.map(r => {
      const F = convertTemp(r.C, "C", "F");
      const K = convertTemp(r.C, "C", "K");
      return `<div class="ref-item">${r.label}: <strong>${r.C}°C / ${fmt(F)}°F / ${fmt(K)}K</strong></div>`;
    }).join("");
    return;
  }

  const commonValues = [1, 10, 100, 1000];
  table.innerHTML = commonValues.map(v => {
    const converted = Object.entries(units).slice(0, 4).map(([key, u]) => {
      const res = convertValue(v, baseKey, key, cat);
      return `${fmt(res)} ${key}`;
    }).join(" = ");
    return `<div class="ref-item"><strong>${v} ${baseKey}</strong> = ${converted}</div>`;
  }).join("");
}

// ────────────────────────────────────────
//  COMPARE
// ────────────────────────────────────────
function switchCatCompare(cat, btn) {
  state.currentCompare = cat;
  if (btn) {
    document.querySelectorAll("#panel-compare .cat-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  populateSelect("cmpUnitA", cat);
  populateSelect("cmpUnitB", cat);
  const keys = Object.keys(UNITS[cat].units);
  document.getElementById("cmpUnitA").value = keys[0];
  document.getElementById("cmpUnitB").value = keys[2] || keys[1];
  document.getElementById("cmpA").value = "";
  document.getElementById("cmpB").value = "";
  document.getElementById("cmpVerdict").textContent = "Enter values to compare";
  document.getElementById("cmpDetail").textContent = "";
  document.getElementById("barA").style.width = "50%";
  document.getElementById("barB").style.width = "50%";
}

function liveCompare() {
  const a = parseFloat(document.getElementById("cmpA").value);
  const b = parseFloat(document.getElementById("cmpB").value);
  const unitA = document.getElementById("cmpUnitA").value;
  const unitB = document.getElementById("cmpUnitB").value;
  const cat = state.currentCompare;

  if (isNaN(a) || isNaN(b)) return;

  // Convert both to base for comparison
  const baseKey = UNITS[cat].base;
  let aBase, bBase;

  if (cat === "temperature") {
    aBase = convertTemp(a, unitA, "C");
    bBase = convertTemp(b, unitB, "C");
  } else {
    aBase = a * UNITS[cat].units[unitA].factor;
    bBase = b * UNITS[cat].units[unitB].factor;
  }

  const total = Math.abs(aBase) + Math.abs(bBase);
  const pctA = total === 0 ? 50 : (Math.abs(aBase) / total * 100);
  const pctB = 100 - pctA;

  document.getElementById("barA").style.width = `${Math.max(2, pctA)}%`;
  document.getElementById("barB").style.width = `${Math.max(2, pctB)}%`;

  if (aBase > bBase) {
    const ratio = aBase !== 0 ? (aBase / bBase).toFixed(2) : "∞";
    document.getElementById("cmpVerdict").textContent = `A is GREATER than B`;
    document.getElementById("cmpDetail").textContent = `A = ${fmt(aBase)} ${cat === "temperature" ? "°C" : baseKey} | B = ${fmt(bBase)} ${cat === "temperature" ? "°C" : baseKey} | Ratio: ${ratio}×`;
  } else if (bBase > aBase) {
    const ratio = bBase !== 0 ? (bBase / aBase).toFixed(2) : "∞";
    document.getElementById("cmpVerdict").textContent = `B is GREATER than A`;
    document.getElementById("cmpDetail").textContent = `B = ${fmt(bBase)} ${cat === "temperature" ? "°C" : baseKey} | A = ${fmt(aBase)} ${cat === "temperature" ? "°C" : baseKey} | Ratio: ${ratio}×`;
  } else {
    document.getElementById("cmpVerdict").textContent = `A and B are EQUAL`;
    document.getElementById("cmpDetail").textContent = `Both equal ${fmt(aBase)} ${cat === "temperature" ? "°C" : baseKey}`;
  }

  state.lastComparison = { a, b, unitA, unitB, aBase, bBase, cat };
}

function saveComparison() {
  if (!state.lastComparison) { showToast("Nothing to save yet", "error"); return; }
  const { a, b, unitA, unitB, cat } = state.lastComparison;
  addHistory("comparison", `${fmt(a)} ${unitA} vs ${fmt(b)} ${unitB} [${cat}]`);
  state.stats.comparisons++;
  saveStats();
  updateStats();
  showToast("✓ Saved to history", "success");
}

// ────────────────────────────────────────
//  ARITHMETIC
// ────────────────────────────────────────
function switchCatArith(cat, btn) {
  state.currentArith = cat;
  if (btn) {
    document.querySelectorAll("#panel-arithmetic .cat-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  }
  populateSelect("arithUnitA", cat);
  populateSelect("arithUnitB", cat);
  populateSelect("arithResultUnit", cat);
  const keys = Object.keys(UNITS[cat].units);
  document.getElementById("arithUnitA").value = keys[0];
  document.getElementById("arithUnitB").value = keys[0];
  document.getElementById("arithResultUnit").value = keys[0];
  document.getElementById("arithA").value = "";
  document.getElementById("arithB").value = "";
  document.getElementById("arithResult").innerHTML = '<div class="ar-placeholder">Result will appear here</div>';
  state.lastArithResult = null;
}

function selectOp(op, btn) {
  state.selectedOp = op;
  document.querySelectorAll(".op-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
}

function computeArith() {
  const a = parseFloat(document.getElementById("arithA").value);
  const b = parseFloat(document.getElementById("arithB").value);
  const unitA = document.getElementById("arithUnitA").value;
  const unitB = document.getElementById("arithUnitB").value;
  const resultUnit = document.getElementById("arithResultUnit").value;
  const cat = state.currentArith;
  const op = state.selectedOp;

  if (isNaN(a) || isNaN(b)) { showToast("Enter both values", "error"); return; }
  if (op === "/" && b === 0) { showToast("Cannot divide by zero", "error"); return; }

  // Note: temperature arithmetic is limited
  let aBase, bBase;
  if (cat === "temperature") {
    if (op !== "+" && op !== "-") {
      showToast("Only +/− for temperature", "error"); return;
    }
    // For temperature arithmetic, treat as offsets (deltas)
    aBase = a;
    bBase = convertValue(b, unitB, unitA, cat);
    let rawResult;
    switch (op) {
      case "+": rawResult = aBase + (bBase - convertTemp(0, unitA, unitB)); break;
      case "-": rawResult = aBase - (bBase - convertTemp(0, unitA, unitB)); break;
      default: rawResult = aBase;
    }
    const finalResult = convertValue(rawResult, unitA, resultUnit, cat);
    const opSymbols = { "+": "+", "-": "−" };
    document.getElementById("arithResult").innerHTML = `
      <div class="ar-value">${fmt(finalResult)} <span style="font-size:1rem;color:var(--text-muted)">${UNITS[cat].units[resultUnit].label}</span></div>
      <div class="ar-equation">${fmt(a)} ${unitA} ${opSymbols[op]} ${fmt(b)} ${unitB} = ${fmt(finalResult)} ${resultUnit}</div>
    `;
    state.lastArithResult = { a, b, unitA, unitB, resultUnit, op, result: finalResult, cat };
    return;
  }

  // Convert both to base unit
  aBase = a * UNITS[cat].units[unitA].factor;
  bBase = b * UNITS[cat].units[unitB].factor;

  let resultBase;
  const opSymbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };

  switch (op) {
    case "+": resultBase = aBase + bBase; break;
    case "-": resultBase = aBase - bBase; break;
    case "*":
      // Multiplication: result is in base² (e.g. m²) — we'll show in base unit numerically
      resultBase = aBase * bBase;
      break;
    case "/":
      // Division: dimensionless ratio
      resultBase = aBase / bBase;
      break;
  }

  let finalResult;
  let unitLabel;
  if (op === "/" || op === "*") {
    finalResult = resultBase;
    unitLabel = op === "/" ? "(dimensionless ratio)" : `${UNITS[cat].base}²`;
  } else {
    finalResult = resultBase / UNITS[cat].units[resultUnit].factor;
    unitLabel = UNITS[cat].units[resultUnit].label;
  }

  document.getElementById("arithResult").innerHTML = `
    <div class="ar-value">${fmt(finalResult)} <span style="font-size:1rem;color:var(--text-muted)">${unitLabel}</span></div>
    <div class="ar-equation">${fmt(a)} ${unitA} ${opSymbols[op]} ${fmt(b)} ${unitB} = ${fmt(finalResult)} ${op === "/" || op === "*" ? unitLabel : resultUnit}</div>
  `;
  state.lastArithResult = { a, b, unitA, unitB, resultUnit, op, result: finalResult, cat };
}

function saveArith() {
  if (!state.lastArithResult) { showToast("Calculate something first", "error"); return; }
  const { a, b, unitA, unitB, op, result, resultUnit, cat } = state.lastArithResult;
  const opLabels = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  addHistory("arithmetic", `${fmt(a)} ${unitA} ${opLabels[op]} ${fmt(b)} ${unitB} = ${fmt(result)} [${cat}]`);
  state.stats.arithmetic++;
  saveStats();
  updateStats();
  showToast("✓ Saved to history", "success");
}

// ────────────────────────────────────────
//  HISTORY
// ────────────────────────────────────────
function addHistory(type, text) {
  const item = {
    id: Date.now(),
    type,
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };
  state.history.unshift(item);
  if (state.history.length > 100) state.history.pop();
  localStorage.setItem("qf_history", JSON.stringify(state.history));
  updateRecentActivity();
}

function renderHistory() {
  const list = document.getElementById("historyList");
  const items = state.historyFilter === "all"
    ? state.history
    : state.history.filter(h => h.type === state.historyFilter);

  if (!items.length) {
    list.innerHTML = `<div class="empty-state"><span>↺</span><p>No ${state.historyFilter === "all" ? "" : state.historyFilter + " "}history yet.</p></div>`;
    return;
  }

  list.innerHTML = items.map(h => `
    <div class="history-item">
      <span class="hi-type-badge ${h.type}">${h.type}</span>
      <span class="hi-text">${h.text}</span>
      <span class="hi-time">${h.time}</span>
    </div>
  `).join("");
  document.getElementById("historyCount").textContent = state.history.length;
}

function filterHistory(type, btn) {
  state.historyFilter = type;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderHistory();
}

function clearHistory() {
  state.history = [];
  localStorage.removeItem("qf_history");
  renderHistory();
  updateRecentActivity();
  updateStats();
  showToast("History cleared");
}

function updateRecentActivity() {
  const el = document.getElementById("recentActivity");
  if (!el) return;
  const recent = state.history.slice(0, 5);
  if (!recent.length) {
    el.innerHTML = `<div class="empty-state"><span>∅</span><p>No recent activity yet. Start converting!</p></div>`;
    return;
  }
  const icons = { conversion: "⇄", comparison: "⚖", arithmetic: "∑" };
  el.innerHTML = recent.map(h => `
    <div class="recent-item">
      <div class="ri-icon">${icons[h.type] || "◦"}</div>
      <span class="ri-text">${h.text}</span>
      <span class="ri-time">${h.time}</span>
    </div>
  `).join("");
}

// ────────────────────────────────────────
//  STATS
// ────────────────────────────────────────
function saveStats() {
  localStorage.setItem("qf_stats", JSON.stringify(state.stats));
}

function updateStats() {
  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el("conversionCount", state.stats.conversions);
  el("compareCount", state.stats.comparisons);
  el("arithCount", state.stats.arithmetic);
  el("historyCount", state.history.length);
}

// ────────────────────────────────────────
//  TOAST
// ────────────────────────────────────────
let toastTimer;
function showToast(msg, type = "") {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.className = `toast show${type ? " " + type : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

// ────────────────────────────────────────
//  INIT
// ────────────────────────────────────────
(function init() {
  // Restore theme
  const saved = localStorage.getItem("qf_theme") || "dark";
  document.documentElement.setAttribute("data-theme", saved);
  updateThemeIcons(saved);

  // Load stats
  updateStats();
})();
