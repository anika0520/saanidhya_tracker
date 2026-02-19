/* ============================================================
   gemini.js — Gemini API Integration
   Auto-categorization + AI Financial Assistant
   ============================================================ */

const Gemini = (() => {
  const MODEL = "gemini-2.0-flash"; // Fast, free tier model
  const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

  function getApiKey() {
    return localStorage.getItem("geminiApiKey") || "";
  }

  async function callGemini(prompt) {
    const apiKey = getApiKey();
    if (!apiKey) {
      return "⚠️ Please set your Gemini API key in the AI Assistant tab first. Get one free at aistudio.google.com.";
    }
    try {
      const res = await fetch(
        `${BASE_URL}/${MODEL}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
          }),
        },
      );
      if (!res.ok) {
        const err = await res.json();
        if (res.status === 400 || res.status === 403)
          return "❌ Invalid API key. Please check and update it in the AI Assistant tab.";
        if (res.status === 429)
          return "⚡ Rate limit hit. Wait a moment and try again!";
        return `❌ API Error ${res.status}: ${err?.error?.message || "Unknown error"}`;
      }
      const data = await res.json();
      return (
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No response from AI."
      );
    } catch (e) {
      return "🏐 Network error — can't reach Gemini. Check your internet connection!";
    }
  }

  // Build a rich financial context from expenses data
  function buildFinancialContext(expenses, currency, rates, budgets, income) {
    const rates_obj = Currency.getRates();
    const sym = Currency.getSymbol(currency);

    // Aggregate stats
    const catTotals = {};
    const monthlyTotals = {};
    const paymentTotals = {};
    let totalSpent = 0;

    expenses.forEach((exp) => {
      const amt = Currency.convert(
        parseFloat(exp.amount),
        exp.inputCurrency || "AUD",
        currency,
      );
      totalSpent += amt;
      catTotals[exp.category] = (catTotals[exp.category] || 0) + amt;
      const month = moment(exp.date).format("YYYY-MM");
      monthlyTotals[month] = (monthlyTotals[month] || 0) + amt;
      paymentTotals[exp.paymentMethod] =
        (paymentTotals[exp.paymentMethod] || 0) + amt;
    });

    const months = Object.keys(monthlyTotals).sort();
    const avgMonthly = months.length > 0 ? totalSpent / months.length : 0;
    const thisMonth = moment().format("YYYY-MM");
    const thisMonthSpent = monthlyTotals[thisMonth] || 0;
    const recurring = expenses.filter((e) => e.recurring);

    return `
You are a friendly AI financial advisor named "Mochi-Sensei" for a student named Saanidhya who moved from India to Australia. 
You're knowledgeable, supportive, and occasionally make Haikyuu references. Be concise and practical.

FINANCIAL DATA SUMMARY (all in ${currency}):
- Total expenses recorded: ${expenses.length}
- Total spent: ${sym}${totalSpent.toFixed(2)}
- This month (${thisMonth}): ${sym}${thisMonthSpent.toFixed(2)}
- Average monthly spending: ${sym}${avgMonthly.toFixed(2)}
- Monthly budget: ${sym}${(budgets?.monthly || 0).toFixed(2)}
- Monthly income: ${income ? sym + income.toFixed(2) : "Not set"}

SPENDING BY CATEGORY:
${Object.entries(catTotals)
  .sort((a, b) => b[1] - a[1])
  .map(([cat, amt]) => `  - ${cat}: ${sym}${amt.toFixed(2)}`)
  .join("\n")}

MONTHLY TREND (last 6 months):
${months
  .slice(-6)
  .map((m) => `  - ${m}: ${sym}${(monthlyTotals[m] || 0).toFixed(2)}`)
  .join("\n")}

PAYMENT METHODS:
${Object.entries(paymentTotals)
  .map(([m, a]) => `  - ${m}: ${sym}${a.toFixed(2)}`)
  .join("\n")}

RECURRING EXPENSES: ${recurring.length} item(s)
${recurring
  .slice(0, 5)
  .map(
    (r) =>
      `  - ${r.description}: ${sym}${Currency.convert(parseFloat(r.amount), r.inputCurrency || "AUD", currency).toFixed(2)}/month`,
  )
  .join("\n")}

All amounts are shown in ${currency}. Rates used: AUD=1, INR≈${(rates_obj.INR || 54).toFixed(1)}, USD≈${(rates_obj.USD || 0.645).toFixed(3)}

USER QUESTION: `;
  }

  // AI Financial assistant chat
  async function chat(userMessage, expenses, currency, rates, budgets, income) {
    const context = buildFinancialContext(
      expenses,
      currency,
      rates,
      budgets,
      income,
    );
    const fullPrompt =
      context +
      userMessage +
      "\n\nPlease respond in 3-5 sentences max unless a detailed plan is requested. Use the currency " +
      currency +
      " in your answer. Be specific with numbers from the data provided.";
    return await callGemini(fullPrompt);
  }

  // Auto-categorize a description
  async function categorize(description, existingCategories) {
    const prompt = `Given this expense description: "${description}"
Available categories: ${existingCategories.join(", ")}
What single category fits best? Reply with ONLY the category name, nothing else.`;
    const result = await callGemini(prompt);
    const cleaned = result.trim().replace(/[^a-zA-Z\s]/g, "");
    return (
      existingCategories.find(
        (c) => c.toLowerCase() === cleaned.toLowerCase(),
      ) || cleaned
    );
  }

  return { chat, categorize, getApiKey, callGemini, buildFinancialContext };
})();
