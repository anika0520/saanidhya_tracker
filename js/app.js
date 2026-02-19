/* ============================================================
   app.js — Main Application Controller
   Oikawa's Overdraft: AI Edition
   ============================================================ */

document.addEventListener("DOMContentLoaded", async () => {
  // ─── State ───────────────────────────────────────────────
  let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
  let categories = JSON.parse(localStorage.getItem("categories")) || [
    "Food", "Transport", "Housing", "Fun", "Shopping",
    "Groceries", "Health", "Utilities", "Education", "Other"
  ];
  let budgets = JSON.parse(localStorage.getItem("budgets")) || { monthly: 0, categoryBudgets: {} };
  let currency = localStorage.getItem("currency") || "AUD";
  let inputCurrency = localStorage.getItem("inputCurrency") || "AUD";
  let theme = localStorage.getItem("theme") || "dark";
  let autoCategorize = localStorage.getItem("autoCategorize") === "true";

  const haikyuuQuotes = [
    "Don't you ever forget that I'll be here to beat you!! – Hinata",
    "The view from the summit is breathtaking. – Kageyama",
    "We're like the blood in our veins. We must flow without stopping. – Coach Ukai",
    "If you're gonna hit it, hit it till it breaks. – Oikawa",
    "Talent is something you make bloom, instinct is something you polish. – Oikawa",
    "You don't win alone. That's just how it is. – Sawamura",
    "Nothing beats the feeling of a synchronized attack. – Tsukishima (reluctantly)",
  ];
  const funnyQuotes = [
    "Australia: Where your wallet goes to die, but at least the views are free... kinda.",
    "Budgeting tip: Pretend every dollar is a volleyball – don't let it spike away!",
    "Expense alert: That flat white just cost you a kidney. Good job!",
    "Saanidhya, remember: Money can't buy happiness, but it can buy Tim Tams.",
    "The only thing rising faster than your expenses is Hinata's jump height.",
  ];

  document.getElementById("haikyuu-quote").textContent =
    haikyuuQuotes[Math.floor(Math.random() * haikyuuQuotes.length)];

  // ─── Fetch live rates on load ─────────────────────────────
  Currency.fetchLiveRates().then(() => updateLiveRateBadge());

  function updateLiveRateBadge() {
    const badge = document.getElementById("live-rate-badge");
    if (badge) badge.textContent = Currency.getRateDisplay("AUD", "INR");
  }

  // ─── Theme ───────────────────────────────────────────────
  document.body.setAttribute("data-bs-theme", theme);
  const themeToggle = document.getElementById("theme-toggle");
  themeToggle.innerHTML = theme === "dark" ? '<i class="fas fa-sun"></i> Light' : '<i class="fas fa-moon"></i> Dark';
  themeToggle.onclick = () => {
    theme = theme === "dark" ? "light" : "dark";
    document.body.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
    themeToggle.innerHTML = theme === "dark" ? '<i class="fas fa-sun"></i> Light' : '<i class="fas fa-moon"></i> Dark';
  };

  // ─── Currency Selects ────────────────────────────────────
  const currSel = document.getElementById("currency-select");
  const inputCurrSel = document.getElementById("input-currency-select");
  currSel.value = currency;
  inputCurrSel.value = inputCurrency;

  currSel.onchange = e => {
    currency = e.target.value;
    localStorage.setItem("currency", currency);
    document.querySelectorAll(".currency-label").forEach(el => el.textContent = currency);
    displayAll();
  };
  inputCurrSel.onchange = e => {
    inputCurrency = e.target.value;
    localStorage.setItem("inputCurrency", inputCurrency);
    const expInputCurr = document.getElementById("expense-input-currency");
    if (expInputCurr) expInputCurr.value = inputCurrency;
  };

  // Set today's date in modal
  document.getElementById("date").value = moment().format("YYYY-MM-DD");
  document.getElementById("expense-input-currency").value = inputCurrency;

  // ─── Tabs ─────────────────────────────────────────────────
  document.querySelectorAll("[data-tab]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const tab = link.dataset.tab;
      document.querySelectorAll(".tab-content-panel").forEach(p => p.classList.add("d-none"));
      document.querySelectorAll("[data-tab]").forEach(l => l.classList.remove("active"));
      document.getElementById(`tab-${tab}`)?.classList.remove("d-none");
      link.classList.add("active");
      // Lazy render tab content
      if (tab === "analytics") Analytics.renderAnalyticsTab(expenses, currency, budgets);
      if (tab === "health") renderHealthUI();
      if (tab === "split") Split.render(currency);
      if (tab === "abroad") Abroad.render();
    });
  });

  // ─── Categories ──────────────────────────────────────────
  function populateCategories() {
    const sel = document.getElementById("category");
    const filter = document.getElementById("category-filter");
    sel.innerHTML = "";
    filter.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(cat => {
      sel.innerHTML += `<option>${cat}</option>`;
      filter.innerHTML += `<option>${cat}</option>`;
    });
  }
  populateCategories();

  document.getElementById("add-category-btn").onclick = () => {
    const val = document.getElementById("new-category").value.trim();
    if (val && !categories.includes(val)) {
      categories.push(val);
      localStorage.setItem("categories", JSON.stringify(categories));
      populateCategories();
      document.getElementById("new-category").value = "";
    }
  };

  // ─── Budget ──────────────────────────────────────────────
  if (budgets.monthly) document.getElementById("monthly-budget").value = budgets.monthly;

  document.getElementById("set-budget").onclick = () => {
    budgets.monthly = parseFloat(document.getElementById("monthly-budget").value) || 0;
    localStorage.setItem("budgets", JSON.stringify(budgets));
    displayAll();
  };

  // ─── Display All (Dashboard) ─────────────────────────────
  function displayAll() {
    const filtered = filterExpenses();
    renderList(filtered);
    renderStats(filtered);
    Analytics.renderPieChart(filtered, currency);
    Analytics.renderTrendChart(filtered, currency);
    document.getElementById("insights").innerHTML = Analytics.getInsights(expenses, currency, budgets);
    updateLiveRateBadge();
    document.querySelectorAll(".currency-label").forEach(el => el.textContent = currency);
  }

  function filterExpenses() {
    let filtered = [...expenses];
    const view = document.getElementById("time-view").value;
    const now = moment();
    if (view === "day") filtered = filtered.filter(e => moment(e.date).isSame(now, "day"));
    if (view === "week") filtered = filtered.filter(e => moment(e.date).isSame(now, "week"));
    if (view === "month") filtered = filtered.filter(e => moment(e.date).isSame(now, "month"));

    const catFilter = document.getElementById("category-filter").value;
    if (catFilter) filtered = filtered.filter(e => e.category === catFilter);

    const pmFilter = document.getElementById("payment-filter").value;
    if (pmFilter) filtered = filtered.filter(e => e.paymentMethod === pmFilter);

    const kw = document.getElementById("search-input").value.toLowerCase();
    if (kw) filtered = filtered.filter(e => e.description.toLowerCase().includes(kw) || (e.notes || "").toLowerCase().includes(kw));

    return filtered;
  }

  function renderStats(filtered) {
    const sym = Currency.getSymbol(currency);
    let total = 0;
    filtered.forEach(e => {
      total += Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });
    document.getElementById("total-expense").textContent = sym + total.toFixed(2);
    document.getElementById("curr-symbol").textContent = currency;

    // Monthly stats
    const thisMonth = moment().format("YYYY-MM");
    const lastMonth = moment().subtract(1, "month").format("YYYY-MM");
    const thisTotal = expenses.filter(e => moment(e.date).format("YYYY-MM") === thisMonth)
                              .reduce((s, e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency), 0);
    const lastTotal = expenses.filter(e => moment(e.date).format("YYYY-MM") === lastMonth)
                              .reduce((s, e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency), 0);
    document.getElementById("monthly-total").textContent = sym + thisTotal.toFixed(2);

    const changeEl = document.getElementById("monthly-change");
    if (lastTotal > 0) {
      const change = ((thisTotal - lastTotal) / lastTotal * 100).toFixed(0);
      changeEl.textContent = (change > 0 ? "▲" : "▼") + Math.abs(change) + "% vs last month";
      changeEl.style.color = change > 0 ? "#e74c3c" : "#2ecc71";
    } else {
      changeEl.textContent = "First month!";
      changeEl.style.color = "#888";
    }

    // Burn rate
    const uniqueDays = [...new Set(expenses.map(e => e.date))].length || 1;
    const burnRate = total / Math.max(uniqueDays, 1);
    document.getElementById("burn-rate").textContent = sym + burnRate.toFixed(2);

    // Prediction badge
    const pred = Analytics.predictNextMonth(expenses, currency);
    document.getElementById("prediction-badge").textContent = pred !== null ? sym + pred.toFixed(2) : "—";

    // Budget bar
    if (budgets.monthly > 0) {
      const budgetConv = Currency.convert(budgets.monthly, "AUD", currency);
      const pct = Math.min((thisTotal / budgetConv) * 100, 100);
      const bar = document.getElementById("budget-progress");
      const color = pct < 70 ? "#2ecc71" : pct < 90 ? "#f39c12" : "#e74c3c";
      if (bar) { bar.style.width = pct + "%"; bar.style.background = color; }
      const msg = `Spent ${sym}${thisTotal.toFixed(2)} / ${sym}${budgetConv.toFixed(2)} (${pct.toFixed(0)}%)`;
      document.getElementById("budget-status").innerHTML = `<span style="color:${color}">${msg}${pct >= 100 ? " — Budget exceeded! 😱" : ""}</span>`;
    }
  }

  function renderList(filtered) {
    const tbody = document.getElementById("expense-list");
    if (!tbody) return;
    tbody.innerHTML = "";
    const sym = Currency.getSymbol(currency);

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No expenses found. Start tracking! 🏐</td></tr>`;
      return;
    }

    [...filtered].reverse().forEach(exp => {
      const amt = Currency.convert(parseFloat(exp.amount), exp.inputCurrency || "AUD", currency);
      const tags = (exp.tags || []).map(t => `<span class="tag-badge me-1">${t}</span>`).join("");
      const row = document.createElement("tr");
      row.innerHTML = `
        <td class="text-muted small">${exp.date}</td>
        <td>
          <strong>${exp.description}</strong>
          ${exp.notes && exp.notes !== exp.description ? `<br><small class="text-muted">${exp.notes}</small>` : ""}
          ${exp.recurring ? '<span class="badge-recurring ms-2">🔄 Recurring</span>' : ""}
        </td>
        <td><span class="tag-badge">${exp.category}</span></td>
        <td>${tags}</td>
        <td class="fw-bold text-orange">${sym}${amt.toFixed(2)}</td>
        <td class="text-muted small">${exp.inputCurrency || "AUD"} ${parseFloat(exp.amount).toFixed(2)}</td>
        <td class="text-muted small">${exp.paymentMethod || "N/A"}</td>
        <td>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteExpenseById('${exp.id}')"><i class="fas fa-trash"></i></button>
        </td>`;
      tbody.appendChild(row);
    });
  }

  // ─── Add Expense ─────────────────────────────────────────
  document.getElementById("expense-form").addEventListener("submit", async e => {
    e.preventDefault();
    const descEl = document.getElementById("description");
    const descVal = descEl.value.trim();
    const expInputCurrency = document.getElementById("expense-input-currency").value;
    const tagsRaw = document.getElementById("expense-tags").value;
    const tags = tagsRaw ? tagsRaw.split(",").map(t => t.trim()).filter(Boolean) : [];

    let category = document.getElementById("category").value;

    // AI auto-categorize
    if (autoCategorize && Gemini.getApiKey()) {
      const hint = document.getElementById("ai-category-suggestion");
      if (hint) hint.textContent = "🤖 AI is categorizing...";
      try {
        const aiCat = await Gemini.categorize(descVal, categories);
        if (aiCat && categories.includes(aiCat)) {
          category = aiCat;
          if (hint) hint.innerHTML = `<span class="text-orange">✓ AI suggested: <strong>${aiCat}</strong></span>`;
        } else if (hint) {
          hint.textContent = "";
        }
      } catch { /* ignore */ }
    }

    const newExpense = {
      id: Date.now() + Math.random().toString(36).slice(2),
      description: descVal,
      amount: document.getElementById("amount").value,
      inputCurrency: expInputCurrency,
      date: document.getElementById("date").value || moment().format("YYYY-MM-DD"),
      category,
      paymentMethod: document.getElementById("payment-method").value,
      recurring: document.getElementById("recurring").checked,
      notes: document.getElementById("expense-notes").value,
      tags
    };
    expenses.push(newExpense);
    localStorage.setItem("expenses", JSON.stringify(expenses));
    displayAll();
    bootstrap.Modal.getInstance(document.getElementById("addExpenseModal")).hide();
    document.getElementById("expense-form").reset();
    document.getElementById("date").value = moment().format("YYYY-MM-DD");
    document.getElementById("expense-input-currency").value = inputCurrency;
    document.getElementById("ai-category-suggestion").textContent = "";

    // Funny toast
    showToast(funnyQuotes[Math.floor(Math.random() * funnyQuotes.length)]);
  });

  window.deleteExpenseById = id => {
    expenses = expenses.filter(e => e.id !== id);
    localStorage.setItem("expenses", JSON.stringify(expenses));
    displayAll();
  };

  // ─── AI Chat ─────────────────────────────────────────────
  document.getElementById("save-api-key").onclick = () => {
    const key = document.getElementById("gemini-api-key").value.trim();
    if (key) {
      localStorage.setItem("geminiApiKey", key);
      showToast("✅ Gemini API key saved!");
    }
  };
  // Prefill key if exists
  const savedKey = localStorage.getItem("geminiApiKey");
  if (savedKey) document.getElementById("gemini-api-key").value = savedKey;

  document.getElementById("auto-categorize-toggle").checked = autoCategorize;
  document.getElementById("auto-categorize-toggle").onchange = e => {
    autoCategorize = e.target.checked;
    localStorage.setItem("autoCategorize", autoCategorize);
  };

  const chatInput = document.getElementById("chat-input");
  const chatSend = document.getElementById("chat-send");
  const chatMessages = document.getElementById("chat-messages");
  const income = () => parseFloat(document.getElementById("monthly-income")?.value) || 0;

  // Initial greeting
  appendChat("ai", "Yo! I'm Mochi-Sensei 🏐 Your AI financial coach powered by Gemini. Ask me anything about your expenses, budgets, or how to save more! (Don't forget to set your API key first ↗️)");

  chatSend.onclick = sendChat;
  chatInput.addEventListener("keypress", e => { if (e.key === "Enter") sendChat(); });

  document.querySelectorAll(".quick-q").forEach(btn => {
    btn.onclick = () => {
      chatInput.value = btn.dataset.q;
      sendChat();
    };
  });

  async function sendChat() {
    const msg = chatInput.value.trim();
    if (!msg) return;
    appendChat("user", msg);
    chatInput.value = "";
    const typing = appendChat("typing", "Mochi-Sensei is thinking...");
    const reply = await Gemini.chat(msg, expenses, currency, Currency.getRates(), budgets, income());
    typing.remove();
    appendChat("ai", reply);
  }

  function appendChat(type, text) {
    const div = document.createElement("div");
    div.className = `d-flex ${type === "user" ? "justify-content-end" : "justify-content-start"} mb-2`;
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${type}`;
    bubble.innerHTML = type === "ai" ? marked(text) : escapeHtml(text);
    div.appendChild(bubble);
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return div;
  }

  function escapeHtml(text) {
    return text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  // Simple markdown-like renderer for AI responses
  function marked(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>")
      .replace(/^- (.*?)(<br>|$)/gm, "• $1$2");
  }

  // ─── Health Score ─────────────────────────────────────────
  document.getElementById("calc-health").onclick = renderHealthUI;

  function renderHealthUI() {
    const inc = parseFloat(document.getElementById("monthly-income").value) || 0;
    const sav = parseFloat(document.getElementById("current-savings").value) || 0;
    const dbt = parseFloat(document.getElementById("debt-amount").value) || 0;
    const result = Health.calculate(expenses, currency, budgets, inc, sav, dbt);
    Health.render(result);
  }

  // ─── Split Tab ────────────────────────────────────────────
  document.getElementById("add-split-btn").onclick = () => {
    const desc = document.getElementById("split-description").value.trim();
    const amt = parseFloat(document.getElementById("split-amount").value);
    const paidBy = document.getElementById("split-paidby").value.trim();
    const membersRaw = document.getElementById("split-members").value;
    const members = membersRaw.split(",").map(m => m.trim()).filter(Boolean);
    if (!desc || isNaN(amt) || !paidBy || members.length === 0) {
      showToast("⚠️ Please fill in all split fields!", "danger");
      return;
    }
    Split.addSplit(desc, amt, paidBy, members, currency);
    document.getElementById("split-description").value = "";
    document.getElementById("split-amount").value = "";
    document.getElementById("split-paidby").value = "";
    document.getElementById("split-members").value = "";
  };

  // ─── Abroad Tab ───────────────────────────────────────────
  document.getElementById("add-col-btn").onclick = () => {
    const cat = document.getElementById("col-category").value;
    const amt = document.getElementById("col-amount").value;
    const freq = document.getElementById("col-freq").value;
    if (!amt || isNaN(parseFloat(amt))) { showToast("Enter a valid amount!", "danger"); return; }
    Abroad.addCOL(cat, amt, freq);
    document.getElementById("col-amount").value = "";
  };

  document.getElementById("conv-btn").onclick = () => Abroad.convertCurrency();

  // ─── Export CSV ───────────────────────────────────────────
  document.getElementById("export-csv").onclick = () => {
    const sym = Currency.getSymbol(currency);
    const header = "Date,Description,Category,Tags,Amount (" + currency + "),Input Amount,Input Currency,Payment Method,Recurring,Notes\n";
    const rows = expenses.map(e => {
      const amt = Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency).toFixed(2);
      return [
        e.date, `"${e.description}"`, e.category,
        `"${(e.tags || []).join(";")}"`,
        amt, e.amount, e.inputCurrency || "AUD",
        e.paymentMethod, e.recurring ? "Yes" : "No",
        `"${e.notes || ""}"`
      ].join(",");
    });
    const csv = header + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `oikawa-expenses-${moment().format("YYYY-MM-DD")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ─── Filters ─────────────────────────────────────────────
  ["search-input", "category-filter", "time-view", "payment-filter"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", displayAll);
    document.getElementById(id)?.addEventListener("change", displayAll);
  });

  // ─── Recurring ───────────────────────────────────────────
  function handleRecurring() {
    const now = moment();
    const lastCheck = localStorage.getItem("lastRecurCheck") || now.format("YYYY-MM");
    if (now.format("YYYY-MM") !== lastCheck) {
      let added = 0;
      expenses.forEach(exp => {
        if (exp.recurring) {
          const copy = { ...exp, id: Date.now() + Math.random().toString(36).slice(2), date: now.format("YYYY-MM-DD") };
          expenses.push(copy);
          added++;
        }
      });
      localStorage.setItem("expenses", JSON.stringify(expenses));
      localStorage.setItem("lastRecurCheck", now.format("YYYY-MM"));
      if (added > 0) showToast(`🔄 ${added} recurring expense(s) auto-added for this month!`);
    }
  }
  handleRecurring();

  // ─── Intro Video ─────────────────────────────────────────
  const introOverlay = document.getElementById("intro-overlay");
  const introVideo = document.getElementById("intro-video");
  const skipBtn = document.getElementById("skip-intro");
  if (introOverlay && introVideo) {
    if (localStorage.getItem("introSeen")) {
      introOverlay.remove();
    } else {
      localStorage.setItem("introSeen", "true");
      introVideo.onended = () => { introOverlay.style.opacity = "0"; setTimeout(() => introOverlay.remove(), 1500); };
      if (skipBtn) skipBtn.onclick = () => { introVideo.pause(); introOverlay.style.opacity = "0"; setTimeout(() => introOverlay.remove(), 1500); };
      introVideo.play().catch(() => introOverlay.remove());
    }
  }

  // ─── Toast Notification ───────────────────────────────────
  function showToast(msg, type = "info") {
    const existing = document.querySelector(".mochi-toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    const colors = { info: "#ff7518", danger: "#e74c3c", success: "#2ecc71" };
    toast.className = "mochi-toast position-fixed bottom-0 end-0 m-4 p-3 rounded shadow-lg";
    toast.style.cssText = `background:rgba(20,20,20,0.95);border:1px solid ${colors[type] || colors.info};color:white;max-width:350px;z-index:9998;font-size:0.9rem;backdrop-filter:blur(10px);`;
    toast.innerHTML = msg;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = "0"; toast.style.transition = "opacity 0.5s"; setTimeout(() => toast.remove(), 500); }, 4000);
  }

  // ─── Initial Render ───────────────────────────────────────
  displayAll();
  Abroad.render();
  Split.render(currency);
});
