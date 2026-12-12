# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2053.03] - 2026-12-12

### Added
- Click upgrades now use your last five minutes of clicks, refreshed every 30 seconds to keep rankings stable. Wait estimates account for expiring buffs.
- With auto-buy enabled, the new **Auto buy special upgrades** option defaults to on. It picks up affordable, unranked upgrades with no immediate gain, including lucky and seasonal upgrades. It respects your vault and bank reserve, skips switches and leaves Chocolate egg out of this priority.
- Auto-buy confirms only the One mind warning it triggers. Manual purchases and other prompts still require confirmation.

### Changed
- Recommendations now use A* with built-in tuning. Removed Beam and the strategy settings panel.
- After a purchase, recommendations use fresh scores without blending in the previous ranking. Ordinary purchases no longer trigger an ascension reset, reducing interruptions during rapid buying.

### Fixed
- Options respond to mouse and keyboard after menu refreshes. Editing a field pauses menu refreshes until focus leaves.
- Manual x10/x100 purchases now wait for the entire batch to reach the next multiple while preserving your reserve. Timers show the wait for that batch.
- Auto-buy pauses during ascension and reincarnation and checks the reserve after accounting for each upgrade.
- Store rankings and building order stay visible during recalculation. Switches keep their native colors and unranked timers stay white. Compact upgrade labels fit rank and percentage on one line and use the game's text shadows.

## [2053.01] - 2026-11-23
### Fix
- Validate deferred-gains native bulk prices against each step's bank reserve before buying; projected building trials also fill the next ownership multiple.
- Bulk auto-buy preflight tracks the remaining cookie balance, then restores it, so balance-dependent prices cannot be checked against an unspent balance.
- Refresh pending native gains before scoring purchases, preventing stale production from distorting recommendations and experimental audits.
- Auto-buy x10/x100 fills the next ownership multiple using one native batch, after checking batch prices and bank reserves.
- Include measured click income in simulation cache invalidation; measure adaptive simulation cost without enabling diagnostic logs.
### Improve
- Use exact building projections for verified Cookie Clicker 2.053 rules; unknown rules and hooks keep native calculation.
- Skip intermediate production only when the guarded model proves the whole batch affordable, including bank reserves.
- Optional experimental bulk100 approximation skips only affordable steps; strict calculation remains the default, with native audits and mismatch diagnostics.
- Add isolated profiling, purchase observation, unlock probes and repeatable Windows commands.
- Avoid redundant store node moves, notation text replacement and color calculations.
- Reject unsupported upgrade records, inherited accessors and aliased effect owners before projection.
### Release
- Build release archives with the existing Yarn lockfile and platform-selected esbuild binary; run source and profiling-tool checks in CI.

## [2053.4] - 2026.03.01
### Improve
- Make auto-buy simulation aware of current bulk buy count (x1/x10/x100), including tier unlock projections.
- Add purchase-units tracking and units/sec metric for better auto-buy speed visibility.
- Add a quick Auto buy toggle and live speed indicator near the store title.
### Fix
- Clarify banking target descriptions: `42000`/`302400` are Frenzy (7x) scenarios (commonly enabled by `Get Lucky`), not direct `Get Lucky` formula changes.

## [2053.3] - 2026.03.01
### Improve
- Add store quick controls and debugging helpers for auto-buy testing and runtime inspection.
- Improve bulk-buy planning behavior and auto-buy observability in the TypeScript code path.

## [2053.2] - 2026.02.28
### Improve
- Improve adaptive hybrid budgeting for simulation updates to reduce stale scoring and recalculation overhead.

## [2053.1] - 2026.02.28
### Change
- Bump supported game/mod line to 2.053 / 2053.1.

## [2048.15] - 2026.02.28
### Add
- Automate `ModVersion` bumping on each commit via pre-commit workflow.
### Change
- Refactor the mod into a TypeScript workspace and add one-command deployment workflow.
- Add MCP-based debugging tooling and improve rank labeling utilities.

## [2048.14] - 2026.01.15
- Change Mod Display name as "Cookie Payback Planner"

## [2048.13] - 2024.09.30
### Change
- Change mod display name as "Cookie Profit Predictor".

## [2048.12] - 2024.03.22
- Fix auto buy sell out buildings when sell mode is on

## [2048.11] - 2024.03.18
### Feature
- Add auto buy feature to buy the best deal automatically

## [2048.10] - 2023.01.18
### Fix
- Fix broken Sort Grandmapocalypse switch

## [2048.09] - 2023.01.13
### Improve
- Use cookiesPsRaw when calculating banking cookies, in order to get a stable cookie banking target.
### Fix
- Correct the banking CpS about `Lucky!`, `Cookie chain` and `Get Lucky upgrade`

## [2048.08] - 2022.10.15
### Improve
- UI improvements
### Fix
- Remove Idleverse toggle button (not useful in game)

## [2048.07] - 2022.09.10
### Improve
- UI improvements

## [2048.06] - 2022.09.03
### New
- Force lock banking items
### Fix
- calculate waiting time based on raw CPS rather then buffed CPS

## [2048.05] - 2022.09.02
### Improve
- Classic menu theme

## [2048.04] - 2022.08.30
### Add
- Changeable update interval in milliseconds

## [2048.03] - 2022.08.08
### Add
- New config to set Backing target (cookie in seconds)
- Increase text contrast

## [2048.02] - 2022.07.01
### Fix
- The calculation of rainbow deals does not take into account multiple purchases

## [2048.01] - 2022.06.03
### Fix
- Freeze at Game version 2.048

## [2043.10] - 2022.04.24
### New
- Add month as waiting time unit
- Add switch for Sort/Ignore upgrades that cause Grandmapocalypse
### Change
- Refactoring code, break down main function

## [2043.09] - 2022.04.09
### Fixed
- Fix bug with tiered upgrades -- thanks Michael Precup

## [2043.08] - 2022.03.12
### Added
- Allow change color in settings page

## [2043.07] - 2022.02.13
### Update
- Improve the calculation of the best deal helper
 
## [2043.06] - 2022.01.31
### Added
- Excluding Idleverses (togglable)

## [2043.05] - 2022.01.09
### Changed
- Rewrite buying chain calculation based on accumulated waiting time instead of accumulated price
- Use VS code ts-check and fix typing errors

## [2043.04] - 2022.01.07
### Fixed
- game hangs 0.x second after each buying

## [2043.03] - 2022.01.03
### Fixed
- CPS glitch #1

## [2043.02] - 2021.12.21
### Fixed
- Loading error with Steam Workshop version

## [2043.01] - 2021.12.21
### Changed
- Publish to Steam Workshop

## [2042.14] - 2021.09.25
### Changed
- Change: fix overestimated waiting time. the score is weighted too much on avoiding waiting, thus it increases quickly when deals are getting affordable; All good things are worth waiting for and worth fighting for.   

## [2042.13] - 2021.09.22
### Added
- Add: `cpsAcceleration` now consider multiple buying until next tier upgrade.
- Add: button to ignore Wizard Tower.

## [2042.12] - 2021.09.21
### Added
- Auto increase decimalPlaces for small number.

### Changed
- Change: rollback the algorithm about deltaTime.
- Improve: tweak layout of buildings.

### Fixed
- Fix: sort tech upgrades in their own list.
- Fix: skip sorting vaulted upgrades.

## [2042.11] - 2021.09.19
### Added
- Add: Highlight pre-deal that can advance best-deal waiting time.
- Add: Waiting time for deals.

### Changed
- Change: calc deltaTime from price / deltaCps

## [2042.10] - 2021.09.19
### Fixed
- Ignore toggle type upgrades

## [2042.9] - 2021.09.18
### Changed
- Suppress notation on 0% upgrades.
- Avoid sorting upgrades in toggle pool.

### Fixed
- Fix errors afters ascend.
- Fix that best deals do not show in blue if multiple deals have same ratio.
- Fix errors with Mile Selector.
- Fix 0% rate updates are included in normalizing process.

## [2042.8] - 2021.09.18
### Fixed
- Fix "raw cookies per second" get changed incorrect. However, this Mod cannot detect whether your stat is correct or incorrectly; Please export your save, visit https://coderpatsy.bitbucket.io/cookies/editor.html, change `Highest raw CpS` to 0 and import modified save back to fix the value.

### Changed
- Grandmapocalypse related upgrades are set to 0%, including "One mind", "Communal brainsweep", "Elder pact".


## [2042.7] - 2021.09.18
### Added
- Include upgrades now!

### Changed
- Improve: change The metric of deal quality from `Price–PerBuildingCPS ratio` to `cpsAcceleration ratio`, in order to gain most cps in the shortest time.
- Improve: hue for notations.

## [2042.6] - 2021.09.15
### Fixed
- Loading error about CCSE init

## [2042.5] - 2021.09.15
### Added
- Colors!

### Changed
- Improve efficiency of sorting buildings. Only sort them if the order has changed.

## [2042.4] - 2021.09.13
### Fixed
- Normalized notation cause price flickering

## [2042.3] - 2021.09.13
### Added
- Button to toggle sorting buildings.

### Changed
- Require CCSE now.

## [2042.2] - 2021.09.12
### Fixed
- Normalized notation does not show after enter/leave Frenzy.

## [2042.1] - 2021.09.11
### Added
- Sort buildings by gained CPS / price per building.
- Show normalized notation of `gained CPS / price` of buildings for comparing.
