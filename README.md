# Ludo Exotic Realms

Ludo Exotic Realms is a mobile-first Ludo game built around six themed Guardians. It runs as a Vite web app and can be packaged as an Android app with Capacitor. The arena is rendered with Phaser; menus, HUD, dialogs and settings use TypeScript and DOM/CSS.

## Game modes

| Mode | What changes |
| --- | --- |
| Classic | Standard four-piece Ludo rules and captures. |
| Quick | Shorter matches with two pieces per player. |
| Blitz | Classic play with a turn clock. |
| Power | Ludo plus player powers and Guardian terrain runes on the track. |
| Tournament | A staged competition with rounds, qualification and a final. |

All modes support two, three or four players where the setup allows it. Bot players use the same game engine and have mode-specific decision logic.

## Guardians and presentation

The six Guardians are Chrono Scarab, Void Leviathan, Solar Phoenix, Shadow Oni, Astral Golem and Venomous Wyrm. Guardian configuration, sprite metadata, movement profiles and Fatality metadata are defined in `src/game/board/guardians.config.ts` and related board catalog files. Art is under `public/assets/sprites/`.

The arena includes animated Guardian pieces, a 3D-style die, capture and Fatality sequences, terrain effects, status indicators, sound and haptics. Motion is implemented with Phaser tweens and the Fatality director. The mobile board uses compact HUD layouts and scales pieces to keep them legible inside cells.

## Power mode

Power mode combines Ludo's normal rules with two standardized, complementary systems — no pre-match card selection or deck-building required:

1. **Fixed Player Power Dock (3 Powers):** Every player begins every Power match with the same balanced trio of active tactical powers (`DEFAULT_POWER_HAND` in `src/game/modes/PowerCatalog.ts`):
   - **Impulse (+2):** adds 2 track spaces to the current die result before rolling or during piece selection.
   - **Mist Shield:** arms a protective aura that absorbs one hostile capture, trap, poison, or terrain Fatality before being consumed.
   - **Yard Magnet:** deploys a reserve piece from the yard without needing a 6, subject to target/safety rules.
   Each power starts with `1/1` charge (max 1 active power per turn). Reaching **100% Overdrive Charge** triggers **Power Surge**, automatically refilling spent powers and Guardian Dice charges.
2. **Guardian Terrain Runes:** Elemental runes (`BOOST`, `SHIELD`, `WALL`, `TRAP`, `POISON`, `PORTAL`, and capped `FATALITY` runes) placed along the track based on each seat's Guardian profile. Runes trigger automatically when landed on, are consumed on activation, and respawn deterministically after three rounds.

Landing on a rune resolves its effect after an ordinary capture at that destination; Impulse uses the final landing cell for both capture and terrain resolution. A shield blocks one eligible hostile effect. A wall blocks a capture without consuming a shield that is also present.

The rules, power definitions, and rune layout are defined in `src/game/modes/PowerCatalog.ts`, `src/game/modes/PowerTerrain.ts` and `src/game/core/GameEngine.ts`. Keep the concise user-facing explanations in both supported locales in `src/services/I18nService.ts`.

## Requirements

- Node.js and npm compatible with the current Vite/TypeScript toolchain.
- For Android builds: Android Studio/SDK and JDK 21. See [`ANDROID.md`](ANDROID.md).

## Run locally

From the repository root:

```powershell
npm install
npm run dev
```

Vite binds to `0.0.0.0:3000`, so a device on the same network can open `http://<computer-ip>:3000`. For a production preview:

```powershell
npm run build
npm run preview
```

## Checks

```powershell
npm test -- --test-concurrency=1
npm run lint
npm run build
```

The test suite covers movement and capture, all Power player powers, terrain effects, Fatality sequences, turn rules, tournament progression, rendering metrics, and full games in Classic, Quick, Blitz, Power and Tournament modes.

## Android debug APK

From the repository root in PowerShell:

```powershell
npm install
npm run build
npx cap sync android
.\android\gradlew.bat -p android assembleDebug
```

The generated APK is at `android/app/build/outputs/apk/debug/app-debug.apk`. This is a locally signed debug build, not a Play Store release. Install it on a connected device with:

```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

## Android launch, splash and audio

Android uses Capacitor's native Splash Screen plugin. The app holds the native splash until the first app screen is rendered, then transitions from the full launch artwork shown by the initial WebView document. The launch artwork is stored locally as `public/assets/brand/ludo-arena-launch.webp` and generated from `tools/assets/ludo-arena-splash-source.png` by `tools/generate_android_branding.py`.

Android 12 and later constrain the **native system splash** to the platform's icon-and-background composition. The full portrait artwork is therefore shown by the first WebView frame; it cannot replace the Android 12+ native composition. The supplied crowned-die art is used for the app icon and native splash icon.

`AudioService` listens for Capacitor app foreground/background changes. It stops scheduled music and suspends Web Audio while the app is inactive, then resumes music only if it was playing before backgrounding and sound is not muted.

## Implemented project work

- Reworked the mobile-first menu, mode/player setup and gameplay HUD to reduce crowding and keep core controls usable on phone-sized screens.
- Improved Guardian visibility and sizing on the board, piece stacking, movement locomotion, dice feedback, terrain markers, status badges and capture/Fatality presentation.
- Added/expanded tournament stages, Power mode player abilities and per-Guardian terrain rune profiles, with consumable/respawning cells and concise cell-help tooltips.
- Corrected six deployment when a player has no piece active, Shield/Wall interactions, Impulse destination capture and rune resolution, pause/resume timing, and tooltip auto-dismissal.
- Added the **Vingança (Revenge)** system across all modes (marking capturers as revenge targets, focused bot pursuit, `+1` Guardian Dice charge, crimson Fatality banner/callout), **Kill Milestone** rewards (`3`, `6`, `10`, and `+4` beyond `10` kills granting Guardian Dice charges and banked extra rolls), and automatic match conclusion when the sole human player finishes 1st against bots.
- Added Android packaging, generated icon/splash resources from the supplied art, delayed splash dismissal until the app's first screen is ready, and background audio suspension.

The test suite covers movement, capture, Vingança, Kill Milestones, all Power abilities, terrain runes, Fatality sequences, solo-human win completion, and full engine-driven games across all five modes. A physical-device runtime check depends on an Android phone/emulator being connected; build success alone is not a device test.

## Project map

```text
src/
  game/
    board/       Board paths, piece state, Guardian definitions and metrics
    bots/        Bot move and power decisions
    core/        GameEngine, state, movement, capture, turn and win rules
    fatality/    Fatality sequencing and overdrive rules
    modes/       Power catalog, terrain and tournament rules
  phaser/
    scenes/      BoardScene and arena rendering/animation
  services/     Audio, haptics, localization, navigation, random and storage
  ui/
    components/  Dice, debug panel, Guardian previews and Fatality screen FX
    screens/     Main menu, setup, mode select, game, results, settings, profile
  styles/        Global, screen, game and component styles
tests/           Node test-runner tests, including full game simulations
tools/           Android branding generator and source art
android/         Capacitor Android wrapper and native resources
```

## QA notes

- The in-game debug menu can set up useful board states and shorten manual checks. Prefer it for visual QA when an interactive browser/device is available.
- `npm run build` currently reports that the Phaser chunk is above Vite's 500 kB warning threshold. The game screen is lazy-loaded, and Phaser is emitted as its own chunk. Do not suppress the warning as a substitute for measuring startup performance.
- A successful Android build confirms packaging, not behavior on a physical phone. Record whether a device/emulator was connected for any runtime or visual claims.
