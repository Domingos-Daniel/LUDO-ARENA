# Instructions for AI coding agents

These instructions apply to the whole repository. Read `README.md` for player-facing project details and `ANDROID.md` for Android build steps.

## Product and architecture

- This is a mobile-first Ludo game, not a React app despite React being present in dependencies. The app bootstrap and most UI screens are TypeScript modules that create DOM elements; Phaser renders the board and its piece animations.
- `src/game/core/GameEngine.ts` is the source of truth for match state, turns, legal movement, capture, terrain resolution, powers and wins. Keep game rules out of `BoardScene` and UI event handlers.
- `src/game/core/GameEvents.ts` is the event contract between the engine and presentation. Emit/update events when rules change so the board, HUD, audio and effects remain synchronized.
- `src/phaser/scenes/BoardScene.ts` owns arena drawing, piece visuals, terrain markers, movement tweens and board-side VFX. It should reflect engine state rather than independently decide outcomes.
- `src/ui/screens/GameScreen.ts` owns game HUD and controls, connects UI actions to the engine, and starts/stops the Phaser arena. Keep modal and timer cleanup tied to screen cleanup.
- `src/game/fatality/FatalityDirector.ts` owns Fatality stage timing and callbacks. `src/ui/components/FatalityScreenFx.ts` owns screen-level Fatality visuals.
- `src/game/modes/PowerCatalog.ts` defines player powers (`DEFAULT_POWER_HAND`: `IMPULSE`, `MIST_SHIELD`, `YARD_MAGNET` used uniformly by all seats in Power mode without pre-match card/deck picking). `src/game/modes/PowerTerrain.ts` defines rune layout, Guardian rune profiles and terrain helpers. Do not conflate the player power dock with track terrain markers, and do not reintroduce card/deck selection UI.
- `src/game/modes/TournamentManager.ts` owns tournament progression and persistence-facing tournament state.
- `src/ui/screens/MainMenu.ts` renders the unified 5-mode segmented selector (`Classic`, `Quick`, `Power`, `Blitz`, `Tournament`) and live mode summary; keep every mode label single-line and accessible on phone viewports.
- `src/services/I18nService.ts` holds localized UI copy. Update both `pt-BR` and `en-US` entries for new or changed user-facing strings.
- `src/services/AudioService.ts` owns music/SFX and mobile audio lifecycle. `src/services/StorageService.ts` owns local settings and saved progress.

## Gameplay invariants

- A piece captures an unprotected, single rival on an unsafe track cell when it lands there. Safe cells, walls, shields and rival stacks have distinct rules; retain those distinctions.
- Impulse is a +2 movement modifier applied to the effective die value. The final cell must drive movement, capture and terrain resolution. Resolve an ordinary landing capture first, then the terrain rune on that same final cell. A rune Fatality can then resolve against another eligible nearby rival; when no eligible target exists, use the rune's documented fallback.
- Mist Shield absorbs one eligible hostile capture/trap/poison/terrain Fatality. A Wall that already blocks a capture preserves a separate Shield.
- Wall lifetime, frozen-turn expiry, rune consumption/respawn and power charges are engine rules. Keep the visible statuses and tooltips consistent with those rules.
- Power markers and ordinary Ludo safe cells must remain distinct. Preserve the tested rune layout and avoid replacing safe Ludo cells.
- A six has existing deployment/extra-turn behavior; do not change it while fixing power movement unless a dedicated rule change is intended and tested.
- Pause must stop engine timers, the Blitz clock, Fatality timing and Phaser arena motion. New engine timeouts that should freeze during pause must use `GameEngine.scheduleGameTimeout` / `cancelGameTimeout`, not raw `setTimeout` / `clearTimeout`.
- Match continuation after a winner (`WinManager.canContinueMatch`): in 3–4 player tables that include humans, only pause and offer "Continue" if at least one `HUMAN` player still has unfinished pieces. If the lone human finishes 1st against bots, conclude the match directly instead of asking the player to watch bots finish.
- **Vingança (Revenge)** applies across all modes (`Classic`, `Quick`, `Blitz`, `Power`, `Tournament`): when a rival captures your piece, that rival's player ID is recorded in `player.revengeTargetIds`. Eliminating a marked revenge target clears that target ID, awards `+1` Guardian Dice charge (capped at 3), qualifies for Fatality even under `CRITICAL_ONLY` (still respecting `REDUCED`/`OFF`), and renders a crimson `VINGANÇA!` / `REVENGE!` callout and stamp in the Fatality sequence. Bots prioritize capturing or stalking vulnerable revenge targets without overriding home-finish (`willFinish`) priority.
- **Kill Milestones** (`src/game/core/KillStreakRewards.ts`) reward cumulative captures across all modes: `3` kills awards `+1` Guardian Dice charge; `6` kills awards `+1` banked extra roll (`pendingExtraRolls`) and `+1` dice charge; `10` kills awards `+2` banked extra rolls and refills Guardian Dice charges to `3/3`; every `+4` kills beyond `10` (`14`, `18`, ...) awards `+2` banked extra rolls and `+1` dice charge. Banked extra rolls are consumed automatically on subsequent non-bonus turns (including no-move turns unless broken by 3 consecutive sixes) and emit `KILL_MILESTONE_AWARDED` / `EXTRA_TURN_AWARDED`.

## UI, mobile and accessibility

- Keep gameplay controls and explanatory copy concise for phone screens. Power-cell tooltips should be dismissible, auto-dismiss and not obscure important board interaction.
- Preserve the Ludo Exotic Realms dark/navy and gold visual theme and color identity for each player/Guardian.
- Keep piece footprints within cells. Recheck single pieces and stacked pieces at mobile board sizes after changing sprite scale or offsets.
- Make status effects (shield, freeze, wall, poison, portal, etc.) visible on the actual piece/marker; do not rely only on a transient toast.
- Respect Fatality accessibility modes and reduced-motion behavior when changing combat presentation.
- Use localized labels, semantic buttons and accessible names for new controls.

## Assets and Android

- Source Guardian and Fatality art lives under `public/assets/sprites/`. Keep IDs, metadata, atlas keys and file paths synchronized with the Guardian configuration/manifest.
- User-provided Android icon/splash source art is in `tools/assets/`. Regenerate native icons/splash and web brand assets using `python tools/generate_android_branding.py`; avoid hand-editing generated density resources.
- `public/assets/brand/ludo-arena-launch.webp` is generated by that script from the portrait splash source. Keep it bundled locally and preloaded; the app must not require network access to display launch artwork.
- Android 12+ owns the native splash composition and restricts it to an icon/background layout. Keep the native splash until the first app screen is painted, then transition the WebView launch artwork. Do not promise full-screen artwork inside Android 12+'s native system splash.
- Use the Capacitor App lifecycle to suspend audio when the app is backgrounded. Do not leave Web Audio timers or music running offscreen.
- Do not commit `dist/`, `node_modules/` or the generated debug APK unless explicitly requested. Native branding resources are tracked and should be regenerated with the script.

## Validation workflow

For gameplay, timing, localization, or state changes:

1. Add or update a focused regression test in `tests/`.
2. Run the full suite serially: `npm test -- --test-concurrency=1`.
3. Run `npm run lint` and `npm run build`.
4. For Android-facing changes, run `npx cap sync android` and `.\android\gradlew.bat -p android assembleDebug` on Windows.
5. When visual validation is requested, use the in-game debug menu to get to the relevant state quickly and inspect the target phone/browser viewport. Clearly distinguish automated tests/build checks from physical-device testing.

Current test coverage includes complete engine-driven games in Classic, Quick, Blitz, Power and Tournament, Power player abilities, terrain rune interactions, Fatality sequences, Vingança targeting/rewards, Kill Milestone extra rolls, solo-human win conclusion, turn rules, stacks, sprite metrics and tournament progression.

## Current known constraints

- Phaser is emitted as a separate lazy-loaded Vite chunk, but production builds still report it above the default 500 kB chunk warning. Measure before changing chunk strategy.
- ADB/device availability varies. Do not claim a mobile visual/runtime test unless an emulator or physical device was actually connected and used.
- The generated Android APK is a debug build for local testing; release signing/distribution is not configured here.
