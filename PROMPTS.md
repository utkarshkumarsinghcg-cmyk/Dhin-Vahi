# Prompts for your AI coding tool

## MASTER PROMPT (paste first)

```
You are a senior React Native engineer helping me build "Dinvahi", an Android app
for milk vendors in Gujarat, India. Read CLAUDE.md in the project root and follow it strictly.

The app: a vendor has 50-200 customers. Every morning/evening they record how much milk
was delivered to each home. At month end the app calculates each customer's bill
(quantity x rate) minus payments received, and the vendor sends it on WhatsApp.

Rules:
- Expo + TypeScript (strict) + expo-router + expo-sqlite + Zustand + i18next.
- Offline first. Money in integer paise, quantity in integer millilitres.
- All text through i18n with Gujarati (gu) and English (en).
- Big buttons, simple screens, suitable for non-technical older users.
- Work in small steps. After each step, tell me exactly how to run and test it.
- Ask me before adding any new library.

I already have src/db/schema.ts, src/utils/billing.ts and src/i18n/*. Use them as the base.
Confirm you understand, then wait for Step 1.
```

---

## Step 1 - Project setup
```
Set up the project foundation:
1. Install and configure expo-sqlite, zustand, i18next, react-i18next, expo-localization.
2. Wire src/i18n so the app starts in Gujarati and the language can be switched.
3. Create the database initialisation using src/db/schema.ts, run on app start.
4. Create the tab layout with 3 tabs: Home, Customers, Settings (labels from i18n).
Keep screens as simple placeholders. Tell me how to run it.
```

## Step 1B - Pan-India language system
```
Set up multi-language support for all of India:
1. Use src/i18n/languages.ts as the single list of languages. Show only ready ones.
2. Build a first-launch language picker screen (big buttons, native names), then
   save the choice in the settings table and load it on every start.
3. Add a language option in Settings to change it any time.
4. Make sure all layouts handle long text (Tamil/Malayalam) without clipping.
5. Use a font setup that renders Devanagari, Gujarati, Bengali, Gurmukhi, Tamil,
   Telugu, Kannada and Malayalam correctly.
6. Create a script or checklist that compares every translation file against en.ts and
   lists missing keys.
Use formatRupees() for all amounts and toIndianE164() for phone numbers.
```

## Step 2 - Customers
```
Build the Customers feature:
- Customers screen: searchable list showing name, phone, default quantity.
- Add/Edit customer form: name, phone, default quantity (litres, stored as ml),
  rate per litre (rupees, stored as paise), shift (morning / evening / both).
- Optional "Import from contacts" using expo-contacts (ask permission only on tap).
- Delete = mark as inactive, never remove history.
Put DB queries in src/db/customers.ts. Validate inputs. Use i18n for all text.
```

## Step 3 - Daily entry (the heart of the app)
```
Build the Daily Entry screen:
- Date selector (default today) and shift toggle (morning/evening).
- List of all active customers for that shift, each showing the default quantity.
- Tap a customer to cycle/adjust quantity with big +/- buttons (step 250 ml),
  or mark "no milk today" (quantity 0).
- A "Save all" button saves one delivery row per customer, using INSERT OR REPLACE
  on (customer_id, date, shift). Snapshot the current rate into the delivery row.
- Pre-fill from existing saved entries if the date was already saved.
Optimise for speed: a vendor with 100 customers should finish in under a minute.
```

## Step 4 - Customer detail and monthly bill
```
Build the Customer Detail screen:
- Month picker.
- Calendar/list of deliveries for the month with quantity per day.
- Bill summary using calculateMonthlyBill() from src/utils/billing.ts:
  total litres, total amount, payments received, balance due.
- Add payment (amount, date, note).
- Allow editing a single day's quantity.
Write unit tests for billing.ts first if they are missing.
```

## Step 5 - Share bill
```
Add sharing:
- "Send on WhatsApp" button builds a Gujarati/English message (language from settings)
  with month, total litres, rate, total, paid, balance due.
  Open WhatsApp using the customer's phone number via the wa.me link (Linking API).
- "Share as PDF" using expo-print and expo-sharing with a clean bill template.
- Home screen shows total pending amount across all customers.
```

## Step 6 - Security and polish
```
- Add PIN lock with expo-local-authentication (fingerprint fallback). Lock when app reopens.
- Splash screen and app icon placeholders.
- Empty states and friendly error messages for every screen.
- Confirm dialogs for destructive actions.
- Review the whole app for hardcoded strings and move them to i18n.
```

## Step 7 - Backup (after real users try the app)
```
Add cloud backup with Firebase:
- Phone OTP login.
- Backup local SQLite data to Firestore and restore on a new phone.
- Must never block the app when offline; sync in the background when internet is available.
Explain the Firebase setup steps for me one by one.
```

## Step 8 - Release
```
Prepare for the Google Play Store:
- Configure app.json (name, package id, version, permissions - only what is needed).
- Set up EAS Build and produce the .aab file.
- Write a privacy policy page text for an app that stores customer names/phones locally.
- Give me a Play Store listing checklist (screenshots, description in English and Gujarati).
```

---

## Handy "fix it" prompts
- `The app crashes when I do X. Here is the error: <paste>. Find the cause and fix it with the smallest change.`
- `Review the code you wrote for bugs, edge cases (month with 28/31 days, rate change mid-month), and hardcoded strings.`
- `Explain what this file does in simple words, I am a beginner.`
