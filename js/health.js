/* ============================================================
   health.js — Financial Health Score Calculator
   Scoring: savings ratio, budget adherence, emergency fund,
   debt level, spending consistency, recurring expense ratio
   ============================================================ */

const Health = (() => {

  function calculate(expenses, currency, budgets, income, savings, debt) {
    const sym = Currency.getSymbol(currency);
    const inc = parseFloat(income) || 0;
    const sav = parseFloat(savings) || 0;
    const dbt = parseFloat(debt) || 0;

    // Monthly spending this month
    const thisMonth = moment().format("YYYY-MM");
    const monthlySpent = expenses
      .filter(e => moment(e.date).format("YYYY-MM") === thisMonth)
      .reduce((s, e) => s + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency), 0);

    // All-time monthly avg
    const monthly = {};
    expenses.forEach(e => {
      const m = moment(e.date).format("YYYY-MM");
      monthly[m] = (monthly[m] || 0) + Currency.convert(parseFloat(e.amount), e.inputCurrency || "AUD", currency);
    });
    const avgMonthly = Object.values(monthly).length ? Object.values(monthly).reduce((a, b) => a + b, 0) / Object.values(monthly).length : 0;
    const budget = budgets.monthly || 0;

    let score = 0;
    const breakdown = [];

    // 1. Savings Ratio (0-30 pts)
    let savingsScore = 0;
    if (inc > 0) {
      const savingsRate = (inc - avgMonthly) / inc;
      savingsScore = Math.min(30, Math.round(Math.max(0, savingsRate) * 60));
      breakdown.push({ label: "Savings Rate", score: savingsScore, max: 30, value: `${(savingsRate * 100).toFixed(1)}%`, color: savingsScore > 20 ? "#2ecc71" : savingsScore > 10 ? "#f39c12" : "#e74c3c" });
    } else {
      breakdown.push({ label: "Savings Rate", score: 0, max: 30, value: "Income not set", color: "#6c757d" });
    }
    score += savingsScore;

    // 2. Budget Adherence (0-20 pts)
    let budgetScore = 0;
    if (budget > 0) {
      const adherence = 1 - Math.max(0, monthlySpent - budget) / budget;
      budgetScore = Math.min(20, Math.round(Math.max(0, adherence) * 20));
      const pct = (monthlySpent / budget * 100).toFixed(0);
      breakdown.push({ label: "Budget Adherence", score: budgetScore, max: 20, value: `${pct}% of budget used`, color: budgetScore > 14 ? "#2ecc71" : budgetScore > 8 ? "#f39c12" : "#e74c3c" });
    } else {
      budgetScore = 10; score += 10;
      breakdown.push({ label: "Budget Adherence", score: 10, max: 20, value: "No budget set (partial credit)", color: "#f39c12" });
    }
    score += budgetScore;

    // 3. Emergency Fund (0-20 pts)
    const emergencyTarget = avgMonthly * 3; // 3 months of expenses
    let emergencyScore = 0;
    if (sav > 0 && avgMonthly > 0) {
      const months = sav / avgMonthly;
      emergencyScore = Math.min(20, Math.round((months / 6) * 20));
      breakdown.push({ label: "Emergency Fund", score: emergencyScore, max: 20, value: `${months.toFixed(1)} months covered`, color: emergencyScore > 14 ? "#2ecc71" : emergencyScore > 8 ? "#f39c12" : "#e74c3c" });
    } else {
      breakdown.push({ label: "Emergency Fund", score: 0, max: 20, value: "Savings not set", color: "#6c757d" });
    }
    score += emergencyScore;

    // 4. Debt Level (0-15 pts)
    let debtScore = 15;
    if (inc > 0 && dbt > 0) {
      const debtRatio = dbt / (inc * 12);
      debtScore = Math.max(0, Math.round(15 - debtRatio * 30));
      breakdown.push({ label: "Debt Level", score: debtScore, max: 15, value: `Debt-to-annual-income: ${(debtRatio * 100).toFixed(0)}%`, color: debtScore > 10 ? "#2ecc71" : debtScore > 5 ? "#f39c12" : "#e74c3c" });
    } else if (dbt === 0) {
      breakdown.push({ label: "Debt Level", score: 15, max: 15, value: "No debt 🎉", color: "#2ecc71" });
    } else {
      breakdown.push({ label: "Debt Level", score: 8, max: 15, value: "Income not set for ratio", color: "#f39c12" });
      debtScore = 8;
    }
    score += debtScore;

    // 5. Spending Consistency (0-15 pts)
    const vals = Object.values(monthly);
    let consistencyScore = 0;
    if (vals.length >= 2) {
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const stdDev = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length);
      const cv = mean > 0 ? stdDev / mean : 1;
      consistencyScore = Math.min(15, Math.round(Math.max(0, (1 - cv)) * 15));
      breakdown.push({ label: "Spending Consistency", score: consistencyScore, max: 15, value: `CV: ${(cv * 100).toFixed(0)}% variation`, color: consistencyScore > 10 ? "#2ecc71" : consistencyScore > 6 ? "#f39c12" : "#e74c3c" });
    } else {
      breakdown.push({ label: "Spending Consistency", score: 0, max: 15, value: "Need 2+ months of data", color: "#6c757d" });
    }
    score += consistencyScore;

    score = Math.min(100, Math.round(score));

    // Grade
    let grade, label, gradeColor;
    if (score >= 85) { grade = "A+"; label = "Excellent! You're the Kageyama of finance 🏐"; gradeColor = "#2ecc71"; }
    else if (score >= 70) { grade = "B"; label = "Good shape — keep that serve consistent!"; gradeColor = "#3498db"; }
    else if (score >= 55) { grade = "C"; label = "Average — time to train harder, Hinata!"; gradeColor = "#f39c12"; }
    else if (score >= 40) { grade = "D"; label = "Struggling — Coach Ukai would have thoughts."; gradeColor = "#e67e22"; }
    else { grade = "F"; label = "Financial red card! Time for serious changes! 🚨"; gradeColor = "#e74c3c"; }

    // Recommendations
    const recs = [];
    if (savingsScore < 15) recs.push("💰 Try to save at least 20% of your income each month.");
    if (budgetScore < 10 && budget > 0) recs.push("📉 You're exceeding your monthly budget — review your top spending categories.");
    if (emergencyScore < 10) recs.push("🆘 Build an emergency fund of at least 3 months of expenses.");
    if (debtScore < 8) recs.push("💳 High debt ratio detected — prioritize debt repayment.");
    if (consistencyScore < 8) recs.push("📊 High variance in spending — try to create a consistent monthly budget.");
    if (!budget) recs.push("🎯 Set a monthly budget to earn full budget adherence points.");
    if (!income) recs.push("📌 Add your monthly income in the Health Score tab for a full analysis.");
    if (recs.length === 0) recs.push("🌟 Outstanding! Keep maintaining these great financial habits!");

    // Emergency fund detail
    const emergencyTarget3 = avgMonthly * 3;
    const emergencyTarget6 = avgMonthly * 6;
    const emergencyGap3 = Math.max(0, emergencyTarget3 - sav);
    const emergencyGap6 = Math.max(0, emergencyTarget6 - sav);
    const monthsToTarget = inc > avgMonthly && emergencyGap3 > 0 ? emergencyGap3 / (inc - avgMonthly) : null;

    const riskScore = Math.round(100 - score);
    const riskLevel = riskScore < 20 ? "Low" : riskScore < 40 ? "Moderate" : riskScore < 60 ? "High" : "Critical";
    const riskColor = riskScore < 20 ? "#2ecc71" : riskScore < 40 ? "#f39c12" : "#e74c3c";

    return {
      score, grade, label, gradeColor, breakdown, recs,
      emergencyTarget3, emergencyTarget6, emergencyGap3, emergencyGap6,
      monthsToTarget, riskScore, riskLevel, riskColor, avgMonthly, sym
    };
  }

  function render(result) {
    const { score, grade, label, gradeColor, breakdown, recs, emergencyTarget3, emergencyGap3, monthsToTarget, riskScore, riskLevel, riskColor, avgMonthly, sym } = result;

    // Score circle
    const circle = document.getElementById("health-score-circle");
    const numEl = document.getElementById("health-score-num");
    if (circle && numEl) {
      numEl.textContent = score;
      const deg = (score / 100) * 360;
      circle.style.background = `conic-gradient(${gradeColor} ${deg}deg, rgba(255,117,24,0.12) ${deg}deg)`;
    }
    const gradeEl = document.getElementById("health-grade");
    const labelEl = document.getElementById("health-label");
    if (gradeEl) { gradeEl.textContent = grade; gradeEl.style.color = gradeColor; }
    if (labelEl) labelEl.textContent = label;

    // Breakdown bars
    const breakEl = document.getElementById("health-breakdown");
    if (breakEl) {
      breakEl.innerHTML = breakdown.map(b => `
        <div class="health-bar-row">
          <div class="d-flex justify-content-between mb-1">
            <label>${b.label}</label>
            <span class="small fw-bold" style="color:${b.color}">${b.score}/${b.max} — ${b.value}</span>
          </div>
          <div class="progress" style="height:8px;border-radius:8px;">
            <div class="progress-bar" style="width:${(b.score/b.max)*100}%;background:${b.color};border-radius:8px;transition:width 1.2s;"></div>
          </div>
        </div>`).join("");
    }

    // Recommendations
    const recEl = document.getElementById("health-recommendations");
    if (recEl) {
      recEl.innerHTML = recs.map(r => `<div class="mb-2 small">${r}</div>`).join("") +
        `<div class="mt-3 p-3 rounded" style="background:rgba(231,76,60,0.1);border:1px solid rgba(231,76,60,0.3);">
          <strong style="color:${riskColor}">Financial Risk Score: ${riskScore}/100 — ${riskLevel} Risk</strong>
        </div>`;
    }

    // Emergency fund panel
    const efEl = document.getElementById("emergency-fund-panel");
    if (efEl) {
      efEl.innerHTML = `
        <div class="mb-3">
          <div class="d-flex justify-content-between">
            <span class="small">3-Month Target</span>
            <span class="small fw-bold text-orange">${sym}${(emergencyTarget3||0).toFixed(2)}</span>
          </div>
          <div class="d-flex justify-content-between">
            <span class="small">Gap remaining</span>
            <span class="small fw-bold ${emergencyGap3 > 0 ? "text-danger" : "text-success"}">${emergencyGap3 > 0 ? sym + emergencyGap3.toFixed(2) : "✅ Covered!"}</span>
          </div>
          ${monthsToTarget ? `<div class="text-muted small mt-1">At current save rate: ~${monthsToTarget.toFixed(1)} months to 3-month fund</div>` : ""}
        </div>
        <div class="mb-3">
          <div class="d-flex justify-content-between">
            <span class="small">Avg monthly expenses</span>
            <span class="small fw-bold">${sym}${(avgMonthly||0).toFixed(2)}</span>
          </div>
        </div>
        <div class="p-2 rounded text-center" style="background:rgba(255,117,24,0.08);">
          <span class="small text-muted">Financial Risk</span><br>
          <strong style="color:${riskColor};font-size:1.2rem;">${riskLevel}</strong>
        </div>`;
    }
  }

  return { calculate, render };
})();
