# Dinvahi

Offline-first Android app for small milk vendors: record daily deliveries, keep a running
balance per customer, and send the monthly bill on WhatsApp or as a PDF.

Built with Expo (SDK 58) + TypeScript strict + expo-router + expo-sqlite + Zustand + i18next.
All data lives on the phone; nothing is uploaded.

## Run it

```bash
npm install
npm start          # Expo dev server, scan the QR with Expo Go
npm run android    # same, opening on a connected Android phone/emulator
npm run web        # browser preview (handy for quick checks)
```

Tests and checks:

```bash
npm test           # billing, dates, format, validation, bill message (Jest)
npm run typecheck  # TypeScript strict, zero errors expected
npm run check:i18n # every translation file vs en.ts
```

First launch: pick a language (English / हिन्दी / ગુજરાતી), then add a customer.
The database is created on first start (`dinvahi.db`, WAL mode). Everything works
with no internet.

## What is built

| Area | Where | Notes |
| --- | --- | --- |
| Schema + migrations | `src/db/schema.ts` | money = paise, qty = ml, dates = `YYYY-MM-DD` |
| Customers | `src/db/customers.ts` | soft delete only, history never removed |
| Deliveries | `src/db/deliveries.ts` | one row per `(customer, date, shift)`, rate is snapshotted |
| Payments | `src/db/payments.ts` | reduce the balance, never edit deliveries |
| Bills / dashboard | `src/db/reports.ts` | balances derived from records, never stored |
| Billing math | `src/utils/billing.ts` | pure, unit-tested |
| App state | `src/store/app.ts` | settings mirrored from the DB (language, defaults, PIN) |
| Screens | `app/` | expo-router file routes |
| UI kit | `src/components/` | big touch targets, high contrast |

### Screens

```
app/
  _layout.tsx                 root: DB load, language gate, PIN lock on resume
  (tabs)/index.tsx            Home: today, customers, pending, Morning/Evening, Daily Entry
  (tabs)/customers.tsx        searchable list + pending per customer
  (tabs)/settings.tsx         language, defaults, reminder, PIN, delete data
  entry.tsx                   Daily Entry: date + shift, +/- 250 ml, "No milk", save all
  customer/new.tsx            add customer (contacts import on tap)
  customer/[id]/index.tsx     month calendar, bill summary, payments, day editor
  customer/[id]/edit.tsx      edit / deactivate
  bill/[id].tsx               WhatsApp message + PDF share + delivery table
```

## Design

- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) - palette, type scale, spacing,
  component contracts, accessibility checklist, and what we deliberately skipped.
- Tokens live in `src/theme/theme.ts`. The app is light-only, system font only
  (for Gujarati/Devanagari coverage), and every touch target is at least 48 dp.
- Money uses tabular numerals so totals do not jitter while steppers change.

## Rules that the code follows

- Money is **integer paise**, quantity is **integer millilitres**. No floats anywhere.
- Balances are always calculated from deliveries and payments.
- Every visible string comes from `src/i18n/*` via `t('key')`.
- Layouts use flexible widths, so long Tamil/Malayalam strings do not clip.
- Quantity is entered in litres but stored as ml (`1.5` -> `1500`).
- Rate is entered in rupees but stored as paise (`62.50` -> `6250`).

## Adding a language

1. Copy `src/i18n/en.ts` to `src/i18n/xx.ts` and translate the values.
2. Add it to `resources` in `src/i18n/index.ts`.
3. Flip `ready: true` for that code in `src/i18n/languages.ts`.

No screen changes are needed. `npm run check:i18n` lists missing keys.

## Not built yet

- Cloud backup (Step 7): the full plan, packages, Firestore layout and security
  rules are in [`docs/FIREBASE_BACKUP_PLAN.md`](docs/FIREBASE_BACKUP_PLAN.md).
  It needs your Firebase project and a development build, so it is intentionally
  deferred until real vendors are using v1.

## Release

- [`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) - EAS setup, test APK,
  production AAB, Play Console upload, common errors.
- [`docs/STORE_LISTING.md`](docs/STORE_LISTING.md) - English + Gujarati store
  text, screenshots, data safety answers.
- [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md) - privacy policy (English
  and Gujarati). Fill in the support email and host it publicly before upload.
- `eas.json` is ready with `development`, `preview` (APK) and `production` (AAB)
  profiles.

## Dependency note

`@expo/metro-runtime` was added only so `npm run web` (browser preview) works with
expo-router. It is not used by the Android app build.

## Visual QA status

The UI pass (tokens, Home, Customers, Daily Entry, Customer detail, Bill,
Settings, language picker) is typechecked, unit-tested and bundles for Android,
but has not been checked on a physical phone yet (no device attached during this
work). Before release, walk the list in
[`docs/RELEASE_CHECKLIST.md`](docs/RELEASE_CHECKLIST.md) on a low-end Android
device, especially the 320 dp width and 200% font-size cases.
