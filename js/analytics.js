/* ============================================================
   analytics.js — Advanced Analytics, Charts, Forecasting
   ============================================================ */

const Analytics = (() => {
  let pieChart, trendChart, heatmapChart, paymentChart, forecastChart;

  // Orange-themed palette
  const PALETTE = [
    "#ff7518","#e66a15","#ffa054","#cc5e12","#ff9a55",
    "#d4580f","#ffb87e","#9b59b6","#3498db","#2ecc71"
  ];

  // Render all charts for the analytics tab
  function renderAnalyticsTab(expenses, currency, budgets) {
    renderHeatmap(expenses, currency);
    renderPaymentChart(expenses, currency);
    renderCatBudgets(expenses, currency, budgets);
    renderForecast(expenses, currency);
    renderRecurringList(expenses, currency);
  }

  // Pie chart — spending breakdown
  function renderPieChart(expenses, currency) {
    const ctx = document.getElementById("expense-chart")?.getContext("2d");
    if (!ctx) return;
    if (pieChart) pieChart.destroy();

    const catTotals = {};
    expenses.forEach(e => {
      const amt = Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
      catTotals[e.category] = (catTotals[e.category] || 0) + amt;
    });

    if (Object.keys(catTotals).length === 0) {
      pieChart = new Chart(ctx, { type: "doughnut", data: { labels: ["No data"], datasets: [{ data: [1], backgroundColor: ["rgba(255,117,24,0.2)"] }] }, options: { plugins: { legend: { labels: { color: "white" } } } } });
      return;
    }

    pieChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: Object.keys(catTotals),
        datasets: [{ data: Object.values(catTotals), backgroundColor: PALETTE, borderColor: "transparent", hoverOffset: 12 }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: "white", font: { family: "Poppins" } } },
          tooltip: { callbacks: { label: ctx => ` ${Currency.getSymbol(currency)}${ctx.raw.toFixed(2)}` } }
        }
      }
    });
  }

  // Line chart — monthly trend
  function renderTrendChart(expenses, currency) {
    const ctx = document.getElementById("trend-chart")?.getContext("2d");
    if (!ctx) return;
    if (trendChart) trendChart.destroy();

    const monthlyTotals = {};
    expenses.forEach(e => {
      const m = moment(e.date).format("MMM YY");
      const amt = Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
      monthlyTotals[m] = (monthlyTotals[m] || 0) + amt;
    });

    const sortedMonths = Object.keys(monthlyTotals).sort((a, b) => moment(a, "MMM YY") - moment(b, "MMM YY"));
    const vals = sortedMonths.map(m => monthlyTotals[m]);

    trendChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: sortedMonths,
        datasets: [{
          label: "Monthly Spending",
          data: vals,
          borderColor: "#ff7518",
          backgroundColor: "rgba(255,117,24,0.12)",
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "#ff7518",
          pointRadius: 5
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
          y: { ticks: { color: "#ccc", callback: v => Currency.getSymbol(currency) + v.toFixed(0) }, grid: { color: "rgba(255,255,255,0.05)" } }
        }
      }
    });
  }

  // Spending heatmap by day of week
  function renderHeatmap(expenses, currency) {
    const ctx = document.getElementById("heatmap-chart")?.getContext("2d");
    if (!ctx) return;
    if (heatmapChart) heatmapChart.destroy();

    const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const daySums = new Array(7).fill(0);
    expenses.forEach(e => {
      const d = new Date(e.date).getDay();
      daySums[d] += Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });

    heatmapChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: days,
        datasets: [{
          label: "Spending by Day",
          data: daySums,
          backgroundColor: daySums.map(v => {
            const max = Math.max(...daySums) || 1;
            const ratio = v / max;
            return `rgba(255,117,24,${0.15 + ratio * 0.8})`;
          }),
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#ccc" }, grid: { display: false } },
          y: { ticks: { color: "#ccc", callback: v => Currency.getSymbol(currency) + v.toFixed(0) }, grid: { color: "rgba(255,255,255,0.05)" } }
        }
      }
    });
  }

  // Payment method pie
  function renderPaymentChart(expenses, currency) {
    const ctx = document.getElementById("payment-chart")?.getContext("2d");
    if (!ctx) return;
    if (paymentChart) paymentChart.destroy();

    const totals = {};
    expenses.forEach(e => {
      const method = e.paymentMethod || "Other";
      totals[method] = (totals[method] || 0) + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });

    paymentChart = new Chart(ctx, {
      type: "pie",
      data: {
        labels: Object.keys(totals),
        datasets: [{ data: Object.values(totals), backgroundColor: PALETTE, borderColor: "transparent" }]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: "white", font: { family: "Poppins", size: 11 } } } }
      }
    });
  }

  // Category budgets vs actuals
  function renderCatBudgets(expenses, currency, budgets) {
    const container = document.getElementById("cat-budget-list");
    if (!container) return;
    const catBudgets = budgets.categoryBudgets || {};
    const catTotals = {};
    expenses.forEach(e => {
      const m = moment(e.date).format("YYYY-MM");
      if (m !== moment().format("YYYY-MM")) return;
      catTotals[e.category] = (catTotals[e.category] || 0) + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });

    const sym = Currency.getSymbol(currency);
    const cats = [...new Set([...Object.keys(catTotals), ...Object.keys(catBudgets)])];
    if (cats.length === 0) {
      container.innerHTML = "<p class='text-muted small'>No category data for this month yet.</p>";
      return;
    }

    container.innerHTML = cats.map(cat => {
      const spent = catTotals[cat] || 0;
      const budget = catBudgets[cat] || 0;
      const pct = budget ? Math.min((spent / budget) * 100, 100) : null;
      const color = !budget ? "#6c757d" : pct < 70 ? "#2ecc71" : pct < 90 ? "#f39c12" : "#e74c3c";
      return `
        <div class="health-bar-row">
          <div class="d-flex justify-content-between mb-1">
            <label>${cat}</label>
            <span class="small" style="color:${color}">
              ${sym}${spent.toFixed(2)}${budget ? " / " + sym + budget.toFixed(2) : " (no budget set)"}
            </span>
          </div>
          ${budget ? `<div class="progress" style="height:8px;border-radius:8px;"><div class="progress-bar" style="width:${pct}%;background:${color};border-radius:8px;transition:width 1s;"></div></div>` : ""}
        </div>`;
    }).join("") +
    `<small class="text-muted d-block mt-3">💡 Set category budgets in the Budget Setup section. Currently showing this month's data.</small>`;
  }

  // 12-month spending forecast (linear regression)
  function renderForecast(expenses, currency) {
    const ctx = document.getElementById("forecast-chart")?.getContext("2d");
    if (!ctx) return;
    if (forecastChart) forecastChart.destroy();

    const monthlyTotals = {};
    expenses.forEach(e => {
      const m = moment(e.date).format("YYYY-MM");
      monthlyTotals[m] = (monthlyTotals[m] || 0) + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });

    const sortedMonths = Object.keys(monthlyTotals).sort();
    const actualVals = sortedMonths.map(m => monthlyTotals[m]);
    const n = actualVals.length;

    if (n < 2) {
      document.getElementById("forecast-chart").parentElement.innerHTML += "<p class='text-muted small p-3'>Need at least 2 months of data for forecasting.</p>";
      return;
    }

    // Linear regression
    const x = actualVals.map((_, i) => i);
    const meanX = x.reduce((a, b) => a + b, 0) / n;
    const meanY = actualVals.reduce((a, b) => a + b, 0) / n;
    const slope = x.reduce((sum, xi, i) => sum + (xi - meanX) * (actualVals[i] - meanY), 0) /
                  x.reduce((sum, xi) => sum + (xi - meanX) ** 2, 0);
    const intercept = meanY - slope * meanX;

    // Forecast next 6 months
    const futureMonths = Array.from({length: 6}, (_, i) => {
      return moment(sortedMonths[sortedMonths.length - 1]).add(i + 1, "months").format("MMM YY");
    });
    const futureVals = Array.from({length: 6}, (_, i) => {
      const pred = intercept + slope * (n + i);
      return Math.max(0, parseFloat(pred.toFixed(2)));
    });

    forecastChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: [...sortedMonths.map(m => moment(m, "YYYY-MM").format("MMM YY")), ...futureMonths],
        datasets: [
          {
            label: "Actual",
            data: [...actualVals, ...new Array(6).fill(null)],
            borderColor: "#ff7518",
            backgroundColor: "rgba(255,117,24,0.1)",
            fill: true,
            tension: 0.4,
            pointRadius: 5,
            pointBackgroundColor: "#ff7518"
          },
          {
            label: "Forecast",
            data: [...new Array(n).fill(null), ...futureVals],
            borderColor: "#9b59b6",
            borderDash: [8, 4],
            backgroundColor: "rgba(155,89,182,0.08)",
            fill: true,
            tension: 0.4,
            pointRadius: 5,
            pointBackgroundColor: "#9b59b6"
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: "white" } } },
        scales: {
          x: { ticks: { color: "#ccc", maxTicksLimit: 10 }, grid: { color: "rgba(255,255,255,0.05)" } },
          y: { ticks: { color: "#ccc", callback: v => Currency.getSymbol(currency) + v.toFixed(0) }, grid: { color: "rgba(255,255,255,0.05)" } }
        }
      }
    });
  }

  // Render recurring expense list
  function renderRecurringList(expenses, currency) {
    const container = document.getElementById("recurring-list");
    if (!container) return;
    const recurring = expenses.filter(e => e.recurring);
    if (recurring.length === 0) {
      container.innerHTML = "<p class='text-muted small'>No recurring expenses tracked yet. Mark expenses as recurring when adding them!</p>";
      return;
    }
    // Deduplicate by description
    const seen = {};
    const unique = recurring.filter(e => { const k = e.description.toLowerCase(); if (seen[k]) return false; seen[k] = true; return true; });
    const sym = Currency.getSymbol(currency);
    container.innerHTML = unique.map(e => {
      const amt = Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
      return `
        <div class="col-md-4 col-sm-6">
          <div class="col-item-card">
            <div class="d-flex justify-content-between align-items-center">
              <span class="fw-bold text-orange">${e.description}</span>
              <span class="badge-recurring">Monthly</span>
            </div>
            <div class="mt-1 fw-bold fs-5">${sym}${amt.toFixed(2)}</div>
            <div class="text-muted small">${e.category} · ${e.paymentMethod || "N/A"}</div>
          </div>
        </div>`;
    }).join("");
  }

  // Smart insights text
  function getInsights(expenses, currency, budgets) {
    if (expenses.length === 0) return "Add some expenses to get smart insights! 🏐";
    const sym = Currency.getSymbol(currency);
    const catTotals = {};
    expenses.forEach(e => {
      const amt = Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
      catTotals[e.category] = (catTotals[e.category] || 0) + amt;
    });

    const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
    const thisMonth = moment().format("YYYY-MM");
    const lastMonth = moment().subtract(1,"month").format("YYYY-MM");
    const thisTotal = expenses.filter(e => moment(e.date).format("YYYY-MM") === thisMonth)
                              .reduce((s,e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency||"AUD", currency), 0);
    const lastTotal = expenses.filter(e => moment(e.date).format("YYYY-MM") === lastMonth)
                              .reduce((s,e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency||"AUD", currency), 0);
    const change = lastTotal > 0 ? ((thisTotal - lastTotal)/lastTotal*100) : null;

    let trend = "";
    if (change !== null) {
      if (change > 20) trend = `🚨 <span class='text-danger'>Spending up ${change.toFixed(0)}% vs last month!</span>`;
      else if (change < -10) trend = `✅ <span class='text-success'>Spending down ${Math.abs(change).toFixed(0)}% — nice save! 🛡️</span>`;
      else trend = "📊 Spending stable month-to-month.";
    }

    const recurring = expenses.filter(e => e.recurring);
    const recurringTotal = recurring.reduce((s,e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency||"AUD", currency), 0);

    return `
      <div class='mb-2'>🏆 <strong>Top category:</strong> ${topCat[0]} (${sym}${topCat[1].toFixed(2)})</div>
      ${trend ? `<div class='mb-2'>${trend}</div>` : ""}
      <div class='mb-2'>🔄 <strong>Recurring costs:</strong> ${sym}${recurringTotal.toFixed(2)}/month</div>
      <div class='small text-muted mt-2'>💡 Watch your ${(topCat[0]||"").toLowerCase()} spend — it's spiking like Kageyama's toss! 🏐</div>
    `;
  }

  // Predict next month (simple linear regression on monthly totals)
  function predictNextMonth(expenses, currency) {
    const monthly = {};
    expenses.forEach(e => {
      const m = moment(e.date).format("YYYY-MM");
      monthly[m] = (monthly[m]||0) + Currency.convert(parseFloat(e.amount), e.inputCurrency||"AUD", currency);
    });
    const vals = Object.keys(monthly).sort().map(m => monthly[m]);
    if (vals.length < 2) return null;
    const n = vals.length;
    const meanX = (n-1)/2;
    const meanY = vals.reduce((a,b)=>a+b,0)/n;
    const slope = vals.reduce((s,v,i)=>s+(i-meanX)*(v-meanY),0)/vals.reduce((s,_,i)=>s+(i-meanX)**2,0);
    const intercept = meanY - slope * meanX;
    return Math.max(0, intercept + slope * n);
  }

  return {
    renderPieChart,
    renderTrendChart,
    renderAnalyticsTab,
    renderRecurringList,
    getInsights,
    predictNextMonth
  };
})();
