/* ============================================================
   abroad.js — Cost of Living + Currency Converter
   ============================================================ */

const Abroad = (() => {
  let colItems = JSON.parse(localStorage.getItem("colItems")) || [];

  function save() {
    localStorage.setItem("colItems", JSON.stringify(colItems));
  }

  function addCOL(category, amount, frequency) {
    colItems.push({
      id: Date.now().toString(),
      category,
      amount: parseFloat(amount),
      frequency,
      date: moment().format("YYYY-MM-DD")
    });
    save();
    render();
  }

  function deleteCOL(id) {
    colItems = colItems.filter(i => i.id !== id);
    save();
    render();
  }

  // Convert any item to monthly AUD equivalent
  function toMonthlyAUD(item) {
    const freqMap = { monthly: 1, weekly: 4.33, yearly: 1/12, once: 0 };
    return item.amount * (freqMap[item.frequency] || 1);
  }

  function render() {
    const container = document.getElementById("col-list");
    const totalEl = document.getElementById("col-total");
    const visaEl = document.getElementById("visa-summary");
    if (!container) return;

    const totalMonthly = colItems.reduce((s, i) => s + toMonthlyAUD(i), 0);
    if (totalEl) totalEl.textContent = `AUD $${totalMonthly.toFixed(2)} / month`;

    // Visa items
    const visaItems = colItems.filter(i => i.category === "Visa Fees");
    if (visaEl) {
      if (visaItems.length === 0) {
        visaEl.innerHTML = "<p class='text-muted small'>No visa expenses tracked yet. Add from the form with 'Visa Fees' category.</p>";
      } else {
        const total = visaItems.reduce((s, i) => s + i.amount, 0);
        visaEl.innerHTML = visaItems.map(i => `
          <div class="d-flex justify-content-between mb-2 small">
            <span>${i.date}</span>
            <span class="text-orange fw-bold">A$${i.amount.toFixed(2)}</span>
          </div>`).join("") +
          `<hr style="border-color:rgba(255,117,24,0.2)"><div class="fw-bold text-orange">Total visa costs: A$${total.toFixed(2)}</div>`;
      }
    }

    if (colItems.length === 0) {
      container.innerHTML = "<p class='text-muted small'>Track your Australian living costs above!</p>";
      return;
    }

    // Category color map
    const catColors = {
      "Rent": "#e74c3c", "Groceries": "#2ecc71", "Transport": "#3498db",
      "Utilities": "#f39c12", "Internet": "#9b59b6", "Phone": "#1abc9c",
      "Health Insurance": "#e67e22", "Visa Fees": "#ff7518",
      "University Fees": "#2980b9", "Entertainment": "#8e44ad"
    };

    container.innerHTML = colItems.map(item => {
      const monthly = toMonthlyAUD(item);
      const color = catColors[item.category] || "#ff7518";
      return `
        <div class="col-md-4 col-sm-6">
          <div class="col-item-card position-relative">
            <button onclick="Abroad.deleteCOL('${item.id}')" class="btn btn-sm position-absolute top-0 end-0 m-2" style="color:#e74c3c;background:none;border:none;font-size:0.8rem;">✕</button>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="tag-badge" style="background:${color}22;border-color:${color};color:${color};">${item.category}</span>
            </div>
            <div class="fw-bold fs-5 text-orange">A$${item.amount.toFixed(2)}</div>
            <div class="text-muted small">${item.frequency} · ≈ A$${monthly.toFixed(2)}/mo</div>
          </div>
        </div>`;
    }).join("");
  }

  async function convertCurrency() {
    const amount = parseFloat(document.getElementById("conv-amount").value);
    const from = document.getElementById("conv-from").value;
    const to = document.getElementById("conv-to").value;
    const resultEl = document.getElementById("conv-result");
    const rateEl = document.getElementById("conv-rate-info");

    if (isNaN(amount) || amount <= 0) {
      resultEl.textContent = "Enter a valid amount";
      return;
    }

    // Fetch latest rates first
    await Currency.fetchLiveRates();

    const converted = Currency.convert(amount, from, to);
    const sym = Currency.getSymbol(to);
    resultEl.innerHTML = `${Currency.getSymbol(from)}${amount.toFixed(2)} = <span style="color:var(--orange)">${sym}${converted.toFixed(2)} ${to}</span>`;
    rateEl.textContent = Currency.getRateDisplay(from, to);
  }

  return { addCOL, deleteCOL, render, convertCurrency };
})();
