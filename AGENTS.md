# Project architecture

- Keep secret-room placement, revelation, and minimap terrain masking in `src/utils/secretRoomLogic.ts`; all floor-entry paths must use the generated room so hidden geometry, loot, and discovery stay consistent.
- Secret entrances use ordinary terrain types with metadata, not a distinct rendered tile; only player movement into the marked block reveals its chamber.
- Secret chests use the shared chest interaction with a minimum equipment rarity; standard chest and monster drop tables remain unchanged.
- Keep Bun rule tests in `tests/` outside the browser source tree so test-runner imports do not enter the app bundle.
- Keep run-results content scrollable with a non-shrinking restart footer, and pass the shop's current progression to restart so small screens and recent purchases cannot block a new run.