/* ============================================================
   split.js — Expense Splitting & Auto-Settlement Tracker
   ============================================================ */

const Split = (() => {
  let splits = JSON.parse(localStorage.getItem("splitExpenses")) || [];

  function save() {
    localStorage.setItem("splitExpenses", JSON.stringify(splits));
  }

  function addSplit(description, totalAmount, paidBy, members, currency) {
    const allMembers = [paidBy, ...members.filter(m => m !== paidBy)];
    const perPerson = totalAmount / allMembers.length;
    const owes = {};
    allMembers.forEach(m => {
      if (m !== paidBy) {
        owes[m] = { amount: perPerson, settled: false };
      }
    });
    splits.push({
      id: Date.now().toString(),
      description,
      totalAmount: parseFloat(totalAmount),
      perPerson: parseFloat(perPerson.toFixed(2)),
      paidBy,
      members: allMembers,
      owes,
      currency,
      date: moment().format("YYYY-MM-DD")
    });
    save();
    render(currency);
  }

  function settleDebt(splitId, person) {
    const split = splits.find(s => s.id === splitId);
    if (split && split.owes[person]) {
      split.owes[person].settled = true;
      save();
      render(split.currency);
    }
  }

  function deleteSplit(splitId) {
    splits = splits.filter(s => s.id !== splitId);
    save();
    render("AUD");
  }

  // Calculate net settlements between all people
  function calcSettlements() {
    const net = {}; // person -> net balance (+ means owed to them, - means they owe)
    splits.forEach(sp => {
      splits.forEach(split => {
        const paidBy = split.paidBy;
        Object.entries(split.owes).forEach(([person, info]) => {
          if (!info.settled) {
            net[paidBy] = (net[paidBy] || 0) + info.amount;
            net[person] = (net[person] || 0) - info.amount;
          }
        });
      });
    });
    return net;
  }

  function render(currency) {
    const container = document.getElementById("split-list");
    const summaryEl = document.getElementById("settlement-summary");
    if (!container) return;

    const sym = Currency.getSymbol(currency);

    if (splits.length === 0) {
      container.innerHTML = "<p class='text-muted small'>No split expenses yet. Add one above!</p>";
      if (summaryEl) summaryEl.innerHTML = "<p class='text-muted small'>No settlements needed.</p>";
      return;
    }

    container.innerHTML = splits.slice().reverse().map(split => {
      const convAmt = Currency.convert(split.totalAmount, split.currency, currency);
      const convPer = convAmt / split.members.length;
      const allSettled = Object.values(split.owes).every(o => o.settled);

      return `
        <div class="split-card">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <div>
              <strong class="text-orange">${split.description}</strong>
              <span class="ms-2 text-muted small">${split.date}</span>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span class="fw-bold">${sym}${convAmt.toFixed(2)}</span>
              ${allSettled ? '<span class="settled-tag">✅ All Settled</span>' : ''}
              <button class="btn btn-sm btn-outline-danger" onclick="Split.deleteSplit('${split.id}')"><i class="fas fa-trash"></i></button>
            </div>
          </div>
          <div class="mb-2">
            <small class="text-muted">Paid by: <strong>${split.paidBy}</strong> · ${sym}${convPer.toFixed(2)} per person</small>
          </div>
          <div class="d-flex flex-wrap gap-2">
            ${Object.entries(split.owes).map(([person, info]) => `
              <div class="d-flex align-items-center gap-1">
                <span class="split-member-tag">${person}: ${sym}${Currency.convert(info.amount, split.currency, currency).toFixed(2)}</span>
                ${info.settled
                  ? '<span class="settled-tag small">Settled ✓</span>'
                  : `<button class="btn btn-sm btn-outline-success" style="font-size:0.7rem;padding:2px 8px;" onclick="Split.settleDebt('${split.id}','${person}')">Settle</button>`
                }
              </div>`).join("")}
          </div>
        </div>`;
    }).join("");

    // Settlement summary
    if (summaryEl) {
      const net = {};
      splits.forEach(split => {
        Object.entries(split.owes).forEach(([person, info]) => {
          if (!info.settled) {
            const convAmt = Currency.convert(info.amount, split.currency, currency);
            net[split.paidBy] = (net[split.paidBy] || 0) + convAmt;
            net[person] = (net[person] || 0) - convAmt;
          }
        });
      });

      const people = Object.entries(net).filter(([_, v]) => Math.abs(v) > 0.01);
      if (people.length === 0) {
        summaryEl.innerHTML = "<p class='text-success small'>🎉 All expenses settled!</p>";
        return;
      }
      summaryEl.innerHTML = people.map(([person, balance]) => {
        const color = balance > 0 ? "#2ecc71" : "#e74c3c";
        const msg = balance > 0 ? `is owed ${sym}${Math.abs(balance).toFixed(2)}` : `owes ${sym}${Math.abs(balance).toFixed(2)}`;
        return `<div class="mb-2 small"><strong style="color:${color}">${person}</strong> ${msg}</div>`;
      }).join("") + `<hr style="border-color:rgba(255,117,24,0.2)"><small class="text-muted">Mark individual payments as settled using the 'Settle' buttons above.</small>`;
    }
  }

  return { addSplit, settleDebt, deleteSplit, render };
})();
