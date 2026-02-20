Live- https://saanidhyatracker-git-main-anika0520s-projects.vercel.app/

# 🏐 Oikawa's Overdraft — AI Edition
> AI-Powered Smart Expense Tracker for Students Living Abroad

Made by **ANIKA** for **Saanidhya's** Australia adventure 🦘

---

## 📁 Project Structure

```
mochi_advanced/
├── index.html                  ← Main HTML (all 6 tabs)
├── css/
│   └── style.css               ← Full glassmorphism + Haikyuu theme
├── js/
│   ├── currency.js             ← Live exchange rates + conversion engine
│   ├── gemini.js               ← Gemini AI integration (chat + auto-categorize)
│   ├── analytics.js            ← Charts, heatmap, forecasting (linear regression)
│   ├── health.js               ← Financial health score (5 dimensions)
│   ├── split.js                ← Expense splitting + auto-settlement tracker
│   └── app.js                  ← Main app controller + all UI logic
├── assets/
│   ├── haikyuu.png             ← (original asset)
│   └── hinata.png              ← (original asset)
└── intro-video.mp4             ← (copy from original project)
```

---

## 🚀 Setup Instructions

### 1. Copy files
Recreate the folder structure exactly as shown above in VS Code.

### 2. Copy `intro-video.mp4`
Copy your original `intro-video.mp4` file into the `mochi_advanced/` root folder.

### 3. Get a FREE Gemini API Key
1. Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Sign in with Google → Click "Create API Key"
3. Copy the key
4. Open the app → Go to **AI Assistant** tab → Paste key → Click Save

### 4. Open the app
- Double-click `index.html` OR
- Use VS Code Live Server extension (right-click → "Open with Live Server")

> **Note:** Live Server is recommended for the currency API calls to work properly.

---

## ✨ Features

### 🧾 Core Expense Tracking
- Add expenses in **any currency** (AUD, INR, USD, GBP)
- View totals converted to your preferred display currency
- Custom categories + dynamic tags
- Payment mode tracking (UPI, Card, Cash, Bank Transfer)
- Recurring expense auto-detection
- Search, filter by category/time/payment method
- **Export to CSV**

### 💱 Currency System
- **Live exchange rates** via Frankfurter API (ECB-backed, free, no key)
- 6-hour cache to avoid excessive requests
- Falls back to reasonable static rates if offline
- Converts input currency → display currency correctly for every expense
- Standalone **Currency Converter** in the Living Abroad tab

### 🤖 Gemini AI Integration
- **AI Financial Assistant** — chat naturally about your expenses
- Ask: "Where am I spending most?", "Give me a saving plan", "Predict next month"
- **Auto-categorization** — AI suggests category when adding expenses
- Rich financial context built from your data is sent with every query
- Quick-question buttons for common queries

### 📊 Advanced Analytics
- Doughnut chart — spending by category
- Line chart — monthly spending trend
- Bar chart heatmap — spending by day of week
- **Linear regression forecast** — next 6 months prediction
- Payment method distribution
- Category budget vs actual (this month)
- Recurring expense tracker cards

### 💚 Financial Health Score (0–100)
| Dimension | Max Points |
|-----------|-----------|
| Savings Rate | 30 |
| Budget Adherence | 20 |
| Emergency Fund | 20 |
| Debt Level | 15 |
| Spending Consistency | 15 |

- Animated score circle
- Color-coded breakdown bars
- Personalized recommendations
- Emergency fund gap analysis
- Financial risk score

### 👥 Split & Settle
- Add group expenses with total amount + members
- Auto-calculates per-person share
- Track who has settled and who hasn't
- **Settlement summary** showing net balances

### 🌏 Living Abroad (Australia)
- Cost of Living tracker (Rent, Groceries, Transport, Visa, etc.)
- Frequency conversion (weekly/monthly/yearly → monthly AUD)
- Visa & immigration expense tracking
- Live currency converter
- Monthly cost breakdown

---

## 🔑 Key Technical Details

### Currency Conversion Architecture
All expenses are stored with their **original input currency**. When displaying:
```
displayed_amount = convert(stored_amount, input_currency, display_currency)
```
This means if you enter ₹10,000 for rent, it's stored as `{ amount: 10000, inputCurrency: "INR" }` and shown as A$184.50 (using live rates).

### Gemini API
- Model: `gemini-1.5-flash` (fast, free tier)
- Your financial data is sent as context with each message
- API key stored in `localStorage` only (never sent anywhere else)
- Handles rate limits and invalid keys gracefully

### Prediction Algorithm
Linear regression on monthly spending totals:
```js
slope = Σ((xi - x̄)(yi - ȳ)) / Σ((xi - x̄)²)
prediction = intercept + slope * (n + months_ahead)
```

---

## 🏐 Credits
Made with love by **ANIKA** for Saanidhya's "adventure" (aka voluntary bankruptcy in Australia)

LinkedIn: [anika-gangwar](https://www.linkedin.com/in/anika-gangwar-3a10772b1/)  
GitHub: [anika0520](https://github.com/anika0520)
