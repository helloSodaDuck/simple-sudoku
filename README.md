# Sudoku (Expo / React Native, Android + iOS)

## Run it on your phone

1. Install **Node.js LTS** from https://nodejs.org (if `node -v` doesn't work yet).
2. Install the **Expo Go** app on your Android or iPhone.
3. In a terminal, inside this folder:
   ```
   npm install
   npx expo install --fix
   npx expo start
   ```
   `expo install --fix` lines up package versions with your Expo SDK. If Expo Go says the
   project's SDK is too old, run `npx expo install expo@latest` and then `npx expo install --fix` again.
4. Scan the QR code: on Android, with the Expo Go app; on iPhone, with the Camera app.
   Your computer and phone must be on the same Wi-Fi.

## Project layout

| File | What it does |
|---|---|
| `src/sudoku.ts` | Puzzle generator and solver. Every puzzle has exactly one solution. Clue targets: easy 40, medium 32, hard 26 |
| `src/game.ts` | Game rules: marker, pencil, erase, undo/redo, conflict checking, completion |
| `src/storage.ts` | Saves settings and up to 10 unfinished games on the device |
| `src/theme.tsx` | Light and dark color palettes |
| `src/components/` | Board, number panel, tool buttons, modals (settings, erase confirmation, success) |
| `src/screens/` | Menu, Game, Previous Games |

## Settings you might want to change

- `CLEAR_ALL_BOX_NOTES` in `src/game.ts`: when `true`, placing a number clears **all** notes in its 3x3 box.
  When `false`, it removes only that number from the box's notes, the same way rows and columns work.
- `TARGET_CLUES` in `src/sudoku.ts`: controls difficulty.
- `MAX_SAVED_GAMES` in `src/storage.ts`: number of unfinished games kept (10).

## Web version on GitHub Pages

`.github/workflows/deploy-web.yml` builds the web version and publishes it each time you push to `main`.
1. Push the project to GitHub, including `package-lock.json`.
2. In the repo, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open the **Actions** tab and run "Deploy web version" (it also runs on every push).
4. The site appears at `https://<your-username>.github.io/<repo-name>/`, or at your custom domain if one is set
   in Settings → Pages. The build detects which and sets the base path itself.

Pages on a **private** repository needs a paid GitHub plan. On the free plan, make the repo public,
or host on Expo instead: `npx expo export -p web`, then `eas deploy --prod`.

To build the web version locally: `npm run export:web` (output in `dist/`).

## Publishing later

To build store apps, use EAS: `npm i -g eas-cli`, then `eas build -p android` / `eas build -p ios`.
An iOS build needs an Apple Developer account. Before publishing, change the `bundleIdentifier` and `package` in `app.json`.
