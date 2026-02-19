/* ============================================================
   currency.js — Live Exchange Rates + Conversion Utilities
   Uses exchangerate-api (free tier) with localStorage fallback
   ============================================================ */

const Currency = (() => {
  // Fallback static rates (AUD base) — updated approx. 2025
  const FALLBACK_RATES = {
    AUD: 1,
    USD: 0.645,
    INR: 54.2,
    GBP: 0.505,
    EUR: 0.593
  };

  let liveRates = JSON.parse(localStorage.getItem("liveRates")) || null;
  let ratesTimestamp = parseInt(localStorage.getItem("ratesTimestamp")) || 0;
  const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

  // Symbols map
  const SYMBOLS = { AUD: "A$", USD: "US$", INR: "₹", GBP: "£", EUR: "€" };

  function getSymbol(code) {
    return SYMBOLS[code] || code + " ";
  }

  function getRates() {
    return liveRates || FALLBACK_RATES;
  }

  // Convert amount from one currency to another (all rates are AUD-based)
  function convert(amount, fromCurrency, toCurrency) {
    const rates = getRates();
    if (fromCurrency === toCurrency) return amount;
    const inAUD = amount / (rates[fromCurrency] || 1);
    return inAUD * (rates[toCurrency] || 1);
  }

  // Format a number with symbol
  function format(amount, currencyCode) {
    const sym = getSymbol(currencyCode);
    return sym + parseFloat(amount).toFixed(2);
  }

  // Fetch live rates using exchangerate.host (free, no key required)
  async function fetchLiveRates() {
    const now = Date.now();
    if (liveRates && now - ratesTimestamp < CACHE_TTL) {
      console.log("[Currency] Using cached rates");
      return liveRates;
    }
    try {
      // Use open exchange rates alternative: Frankfurt API (ECB based, free)
      const res = await fetch("https://api.frankfurter.app/latest?from=AUD&to=USD,INR,GBP,EUR");
      if (!res.ok) throw new Error("Rate fetch failed");
      const data = await res.json();
      // data.rates = { USD: x, INR: y, GBP: z, EUR: w } relative to AUD
      liveRates = { AUD: 1, ...data.rates };
      localStorage.setItem("liveRates", JSON.stringify(liveRates));
      localStorage.setItem("ratesTimestamp", now.toString());
      console.log("[Currency] Live rates loaded:", liveRates);
      return liveRates;
    } catch (err) {
      console.warn("[Currency] Using fallback rates:", err.message);
      liveRates = null;
      return FALLBACK_RATES;
    }
  }

  // Get rate string for display
  function getRateDisplay(from, to) {
    const rates = getRates();
    const rate = convert(1, from, to);
    const isLive = !!liveRates;
    return `1 ${from} = ${getSymbol(to)}${rate.toFixed(4)} ${to} ${isLive ? "(live)" : "(approx)"}`;
  }

  return { convert, format, getSymbol, getRates, fetchLiveRates, getRateDisplay, FALLBACK_RATES };
})();
