# Project: Dinvahi

Mobile app (React Native + Expo + TypeScript) for milk vendors in Gujarat, India.
Vendor delivers milk to many homes daily (morning/evening). App records daily deliveries,
calculates monthly bills, and sends them via WhatsApp.

## Users
Small milk vendors, often older and not very tech-savvy. UI must be simple, large buttons,
minimal text, readable in bright sunlight.

## Tech stack
- Expo (managed + dev build), TypeScript strict mode, expo-router
- expo-sqlite for local DB (OFFLINE FIRST, app must work with no internet)
- Zustand for state
- i18next + expo-localization (Gujarati default `gu`, English `en`)
- expo-contacts, expo-print + expo-sharing, expo-local-authentication, expo-notifications
- Firebase (auth + Firestore backup) is added LATER, not in v1 core

## Hard rules
- Money = integer paise. Quantity = integer millilitres. NEVER use floats for money.
- Balances are calculated from records, never stored.
- Every user-visible string goes through i18n (`t('key')`). No hardcoded text.
- Keep components small. Business logic lives in `src/utils` and `src/db`, not in screens.
- Request only the permissions actually needed.
- Add short comments only where logic is non-obvious.
- Do not add libraries without telling me why.

## Data model
See `src/db/schema.ts`. Billing logic is in `src/utils/billing.ts`.

## Screens (v1)
1. Home: today's date, total customers, total pending amount, big "Daily Entry" button
2. Customers: list + add/edit (name, phone, default qty, rate per litre, shift)
3. Daily Entry: all customers listed with default qty; tap to change; mark skipped
4. Customer Detail: month calendar of deliveries, bill, payments
5. Monthly Bill: totals + Share on WhatsApp / PDF
6. Settings: language, PIN lock, backup (later)

## Pan-India requirements
- Target: all of India. Languages roll out in phases (see src/i18n/languages.ts):
  Phase 1 hi/en/gu, Phase 2 mr/pa/bn, Phase 3 ta/te/kn/ml.
- Adding a language = one new translation file + one line in languages.ts. No screen code changes.
- First launch shows a language picker (native names). App also remembers the choice in settings.
- Layouts must not break with longer text (Tamil/Malayalam strings are long). No fixed-width labels.
- Use fonts that render all Indic scripts (system font or Noto Sans variants). Test every script on a real phone.
- Amounts always shown with Indian grouping via formatRupees() in src/utils/format.ts.
- Phone numbers are Indian (+91); use toIndianE164() before building WhatsApp links.
- Do not assume milk or litres in shared code: use words like "item", "unit", "quantity" in logic;
  trade-specific text lives only in translation files, so new trades can be added later.
- Support low-end Android phones (2 GB RAM) and slow networks. Keep the APK small.
