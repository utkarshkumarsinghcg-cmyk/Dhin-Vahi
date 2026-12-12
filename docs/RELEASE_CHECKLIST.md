# Release checklist (Android + Google Play)

Everything here is done from the project root.

## 0. One-time accounts

1. Expo account: https://expo.dev/signup
2. Google Play developer account: https://play.google.com/console (one-time fee)
3. Install EAS CLI once (no global install needed if you use `npx`):

```bash
npx eas-cli --version
```

## 1. First EAS setup (one time)

```bash
npx eas-cli login
npx eas-cli init      # creates the EAS project and writes extra.eas.projectId to app.json
```

`eas init` asks to create an Android keystore on the first build; say yes. EAS
keeps the keystore for you. **Do not lose access to the Expo account** - without
it you cannot ship updates signed with the same key.

Check the package name before the first upload:

- `app.json` -> `expo.android.package` = `com.dinvahi.app`

If that id is already taken on Play, change it now (for example
`com.yourname.dinvahi`). Changing it later means a new Play listing.

## 2. Test build (APK, share with 2-3 vendors)

```bash
npx eas-cli build --platform android --profile preview
```

Install the APK from the link EAS prints. Test on a low-end Android phone:

- first launch language picker, then restart the app
- add 3 customers, record a morning shift, save, reopen and confirm
- change a quantity the next day and save again (no duplicate rows)
- open a customer, check the calendar and bill totals by hand
- add a payment and confirm the balance changes
- send the WhatsApp message and open the PDF
- turn the PIN on, close the app, reopen (should ask for the PIN)
- enable the daily reminder and check it fires
- switch to हिन्दी and ગુજરાતી and confirm nothing is cut off

## 3. Production build (AAB for Play)

```bash
npx eas-cli build --platform android --profile production
```

This produces an `.aab`. `autoIncrement` raises `android.versionCode` on every
production build, which Play requires.

Version name: bump `expo.version` in `app.json` (for example `1.0.1`) before
each release.

## 4. Upload to Play

```bash
npx eas-cli submit --platform android --profile production
```

First upload must be manual in Play Console (Play requires the first AAB to be
uploaded by you): Play Console -> your app -> Testing -> Internal testing ->
Create release -> upload the AAB.

Then promote: Internal testing -> Closed testing -> Production.

## 5. Play Console fields

Use `docs/STORE_LISTING.md` for:

- app name, short and full description (English + Gujarati)
- screenshots and feature graphic
- data safety answers
- content rating questionnaire
- privacy policy URL (host `docs/PRIVACY_POLICY.md` publicly)

## 6. After release

- Keep the same keystore (EAS manages it) for every update.
- If you enable Firebase backup later, update the data safety form first.
- Watch Android vitals for crashes in the first week.

## Common errors

| Error | Fix |
| --- | --- |
| `Version code 1 has already been used` | Increase `expo.android.versionCode` (production profile does it automatically) |
| `Package name already exists` | Change `expo.android.package` before the first upload only |
| `App bundle was signed with the wrong key` | Use the same Expo account / keystore; do not create a new keystore |
| `eas init` cannot find the project | Run `npx eas-cli login` again and confirm you are in the project folder |
| Build fails on `expo-contacts` permissions | Keep the `READ_CONTACTS` entry in `app.json` |

## Dry run without EAS

To confirm the JavaScript and routes are healthy before building:

```bash
npm run typecheck
npm test
npm run check:i18n
npx expo export --platform android
```
