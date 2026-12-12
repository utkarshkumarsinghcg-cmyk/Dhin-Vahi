# Dinvahi - Starter Kit

A daily milk-delivery and billing app for small dairies and milk vendors (Gujarati + English).

## How to use this kit

1. Install Node.js (LTS) and an AI coding tool (Claude Code, Cursor, etc.).
2. Create the Expo project:
   ```bash
   npx create-expo-app@latest dinvahi --template default
   cd dinvahi
   ```
3. Copy these into the new project:
   - `CLAUDE.md` -> project root (the AI tool reads this as permanent context)
   - `src/` folder -> project root (database schema, billing logic, translations)
4. Open the project in your AI tool and paste the **MASTER PROMPT** from `PROMPTS.md`.
5. Then give the step prompts (Step 1, 2, 3...) ONE at a time. Run the app and test after every step.

## Rules that save you pain
- One step at a time. Never ask the AI to "build the whole app".
- Test on a real Android phone (Expo Go app or a development build).
- Commit to git after every working step.
- Keep money as integer paise, quantity as integer millilitres.

## App icon setup
Copy the `assets/` folder files into your project's `assets/images/` and set these in `app.json`:
```json
{
  "expo": {
    "name": "Dinvahi",
    "icon": "./assets/images/icon.png",
    "android": {
      "package": "com.yourname.dinvahi",
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#0F766E"
      }
    }
  }
}
```
- `icon.png` (1024x1024): app icon
- `adaptive-icon.png`: Android adaptive icon foreground
- `play-store-icon-512.png`: upload to Play Console as the store icon
- `icon.svg`: editable source (open in Figma, Canva or Inkscape)
- Before launch, search the Play Store to make sure the name "Dinvahi" is not already taken.

## Pan-India notes
- Launch with Hindi, English and Gujarati (ready). Add Marathi, Punjabi and Bengali next, then the South Indian languages.
- Translations I wrote are a starting draft. Get each language reviewed by a native speaker (a shopkeeper, friend or freelancer) before turning on `ready: true`.
- Use Step 1B in PROMPTS.md to build the language picker.
