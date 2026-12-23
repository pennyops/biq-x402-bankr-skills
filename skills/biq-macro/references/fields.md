# /macro response fields

`data` is an array of about 15 series, each:

| Field | Type | Meaning |
|---|---|---|
| `seriesId` | string | Source series id (FRED ids such as `A191RL1Q225SBEA`) |
| `label` | string | Human name, e.g. `Real GDP growth` |
| `category` | string | `Growth`, `Inflation`, `Labor`, `Rates`, `Commodities` |
| `value` / `unit` | number / string | Latest reading and its unit (e.g. `% ann. (q/q)`) |
| `asOf` | date | Reference period of `value` (not the fetch time) |
| `priorValue` / `priorAsOf` | number / date | Previous reading, for the direction of change |
| `position` | int | Display order |
| `refreshedAt` | ISO time | When Blockchain IQ last refreshed the series |

Report a series as "Real GDP growth 4.3% (Q3 2026, up from 2.2%)": value, period from `asOf`, direction from `priorValue`.
