## [2053.02] - 2026-12-12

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
