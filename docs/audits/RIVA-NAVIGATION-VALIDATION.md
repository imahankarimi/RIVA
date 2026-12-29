# RIVA Web navigation validation

Checkpoint tag `riva-navigation-before-1798491941`. Scope is the responsive browser shell and financial page transitions.

## Evidence and changes

- The 46.16 s recording shows the full loading screen near 5.5 s, a chart drawing after scroll near 8 s, selection leading content near 12 s, More at 15–21 s and repeated skeletons and dimmed totals at 24–43 s. It does not show the Advisor error. A full reload can still require session verification.
- Glisse hid the original selected label and used a separate moving copy. Its local active index could change before a route committed. The mixed link and button control also assigned More a negative tab index. The new bar retains the resting glass and geometry, uses native links and a dialog trigger, and derives selection from pathname and dialog state. The old draggable refraction effect is replaced by a single moving selection background.
- Web routes remount on navigation. Page opacity, staggered mount transitions, shared reveal styles and delayed chart observers compounded that behavior. Render amounts and chart values immediately. Keep the last successful populated account and transaction views eligible for reuse for 15 seconds inside the keyed session only. Always revalidate, invalidate on writes and discard on identity changes or failed reads.
- The configured localhost PostgreSQL database was at b7e4c2a9f1d3 without advisor_workspaces. Applied the existing additive Alembic revision c9dd413fa726 locally. Other environments require the same migration. The running local Advisor route returned HTTP 200 and anonymous API access returned 401. Original server output went to interactive terminals without a captured historical stack trace. Authenticated checks used disposable accounts and PostgreSQL.
- Business selection now handles pending and failed requests, focus, outside pointer events, keyboard dismissal and responsive changes. The Assistant drawer shares explicit shell state and uses responsive layout rules.

## Validation

- Local Chrome, 490 by 720, normal motion, signed-in disposable fixtures. After Home settled, alternated Cash and Home four times, waiting 600 ms after each URL commit. Each animation frame checked main summary values and ancestors for computed opacity below .95. The checkpoint produced 281 dimmed frames and 8 without matching values out of 317. The updated build produced zero of either out of 319. This measures rendering during the sampled sequence, not every possible network or device condition.
- Signed-in top 80 pixels at 490 px matched exactly. Guest comparison with scrolling content hidden matched at 375, 768, 1280 and 1440 in light and dark. Use scripts/compare-shell.cjs with the checkpoint and candidate builds.
- Run scripts/workspace-check.cjs using the disposable setup in RIVA-WEB-PARITY.md. Set RIVA_NAV_CHECK=yes for the navigation suite. Use a fresh test server between the two runs for the signup rate limit. The regular run passed 48 route and viewport combinations. The navigation run passed all 16 More links, repeated mobile tabs, motion and visibility monitoring, resize, keyboard, top controls, switching businesses, profile navigation and logout, Advisor direct and linked access, aborted reads and retry after an injected 503. No unexpected console or test server errors observed.
- Production build, typecheck, lint, shared design validation and three financial tests passed. Next lint reports a deprecation notice. Physical device and Safari testing remain open.
