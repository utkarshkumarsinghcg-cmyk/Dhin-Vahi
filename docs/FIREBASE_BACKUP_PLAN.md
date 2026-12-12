# Cloud backup plan (Step 7) - do this after real users try the app

This is a **plan**, not built code. It needs your own Firebase project, a Google
Play developer account and a decision about who pays for the free tier. Adding
Firebase now would slow the first release and increase the APK size.

## Why not include it in v1

- Firebase Phone Auth needs Google Play Services + a development build (Expo Go
  cannot run it).
- It adds roughly 3-5 MB to the APK and a network permission, which conflicts
  with the "offline first, small APK" goal for the first release.
- Most support requests in the first month will be about entry speed and bills,
  not backup. Fix those first.

## What to build

Local SQLite stays the source of truth. The cloud is a copy.

1. **Sign-in**: phone number + OTP, one account per vendor phone.
2. **Push**: after a shift is saved, queue the changed rows in an `outbox` table.
3. **Pull**: on a new phone, sign in and restore the latest snapshot.
4. **Never block**: if there is no network, the app works exactly as today.

## Packages (add only when starting this step)

```bash
npx expo install @react-native-firebase/app @react-native-firebase/auth @react-native-firebase/firestore
```

Why these: the JS `firebase` SDK cannot do phone OTP in a React Native build
without reCAPTCHA, so the native RNFirebase modules are required. Expect a
development build (`npx expo run:android` or EAS `development` profile).

## Firestore layout

```
users/{uid}                       { vendorName, phone, language, updatedAt }
users/{uid}/customers/{localId}   { name, phone, qtyMl, ratePaise, shift, active, createdAt, updatedAt }
users/{uid}/deliveries/{localId}  { customerLocalId, date, shift, qtyMl, ratePaise, updatedAt }
users/{uid}/payments/{localId}    { customerLocalId, date, amountPaise, note, updatedAt }
```

- Keep the same integer units: `qtyMl`, `ratePaise`, `amountPaise`.
- Use the SQLite `id` as the document id so re-syncs are idempotent.
- Store `updatedAt` as a number (epoch ms) written by the phone, not the server,
  so a vendor who works all day offline still wins with their latest edit.

## Sync rules

- **Write path**: save to SQLite first, then insert one row per changed record
  into `outbox` (`table_name`, `row_id`, `op`, `attempts`). A background task
  (expo-background-task / expo-task-manager) flushes the outbox when online.
- **Read path (restore)**: on a fresh install, after sign-in, download all
  documents for the uid and insert with `INSERT OR REPLACE`, keeping the highest
  `updatedAt` per id.
- **Conflict**: last write wins per record. Deliveries are per
  `(customer, date, shift)`, so two phones editing the same shift is the only
  real conflict; keep the larger `updatedAt`.
- **Deletes**: soft delete (`active = 0`) as today; never delete delivery or
  payment documents from the cloud on the phone side.

## Security rules (start from this)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Do not allow listing all users. Every vendor reads only their own subtree.

## Cost

Firestore free tier (Spark): 50k reads + 20k writes per day.

Rough load per vendor per day: ~200 delivery docs + reads on restore. 50 active
vendors is around 10k writes/day, still inside the free tier; beyond that move to
Blaze (pay as you go) and set a budget alert at ₹100/month.

## Firebase setup steps (when you start)

1. https://console.firebase.google.com -> Add project -> name `dinvahi`.
2. Add an **Android** app with package `com.dinvahi.app`.
3. Add your debug SHA-1 and SHA-256 (`npx eas-cli credentials` shows the build
   key; or run `cd android && ./gradlew signingReport`). Phone Auth needs these.
4. Enable **Authentication -> Phone**.
5. Create **Firestore** in production mode (Mumbai / `asia-south1`).
6. Download `google-services.json` into the project root.
7. Add the plugin to `app.json`:

```json
"plugins": [
  "expo-router",
  "@react-native-firebase/app",
  "@react-native-firebase/auth"
]
```

8. Paste the security rules above.
9. Add test phone numbers in Firebase Auth so you can log in without spending
   SMS credits during development.
10. Build a **development build** and test the full flow with airplane mode on
    and off.

## UI changes

- Settings -> Backup: show "Sign in with phone", last backup time and a "Restore"
  button.
- Keep the existing "All data stays on this phone" note only when signed out.
- Add a short line in the privacy policy once data leaves the device.
