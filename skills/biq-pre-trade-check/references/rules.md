# Pre-trade verdict rules

Same logic as `scripts/verdict.mjs` (unit-tested in `test/verdict.test.mjs`).

Inputs: the `/brief` payload, optionally the `/calendar` payload, `asset`, `horizonHours`, current time.

1. Event source: the calendar if `horizonHours > 48` and it was fetched, otherwise `brief.events` (covers 48h).
2. Event times are US Eastern wall-clock (`date` + `time`, `HH:MM`; empty time = midnight ET). Convert to UTC with the correct EST/EDT offset.
3. Keep events with `importance >= 3` that start between 1 hour ago and `now + horizonHours`.
4. `near` = kept events starting within 12 hours.
5. Verdict:
   - `near` not empty -> **WAIT**
   - else any kept event, or `abs(change24h) >= 8` -> **REDUCE SIZE**
   - else -> **CLEAR**
6. Reasons: one line for near events, one for the count of other events in the horizon, one for a big 24h move, one per brief `flags` entry. If none, state that the horizon is clear and give the 24h move.
