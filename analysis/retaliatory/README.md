# U.S. exposure to Canada's counter-tariffs (experimental)

Where are the U.S. jobs that make goods subject to Canada's counter-tariffs?
This is the U.S.-side mirror of [potential direct exposure](../README.md#direct-exposure),
which maps Canadian jobs and businesses exposed to U.S. tariffs.

- **Page:** `/mt/retaliatory` (not linked from the site nav yet)
- **Script:** [`counter_tariff_exposure.Rmd`](counter_tariff_exposure.Rmd)
- **Site data:** `static/data/retaliatory/counties.json` (values) and
  `static/tiles/retaliatory/us-counties.pmtiles` (county shapes)

## Method

| Step | Canada page (U.S. tariffs) | This page (Canada's counter-tariffs) |
|---|---|---|
| 1. Tariffed goods | U.S. tariff lists, HS codes | Finance Canada counter-tariff list, 648 tariff items (HS8) |
| 2. Goods → industries | StatCan HS → NAICS concordance | StatCan HS10 → NAICS concordance (imports), matched on HS8; NAICS Canada → U.S. NAICS via StatCan comparability flags |
| 3. Weight | Tariffed exports to the U.S. ÷ exports to the world, by NAICS and province | Tariffed exports to Canada ÷ U.S. exports to the world, by NAICS (national) |
| 4. Jobs | Establishment counts × employee size bands, by DA | QCEW 2024 private employment by county × industry |
| 5. Exposure | Jobs × weight, summed by area ÷ all employees | Jobs × weight, summed by county ÷ all jobs |

The weight in step 3 is computed as two shares:
`share of the industry's imports from the U.S. that are tariffed (CIMT, C$)` ×
`share of the industry's U.S. exports that go to Canada (Census, US$)`.
Each share comes from one source, so no currency conversion is needed.

Also on the map: an **upper bound** (every job in an industry with at least one
tariffed product) and the **2024 presidential margin**.

### Differences from the Canada page
- **Weight:** national, not per state (Canada's is per province).
- **Jobs:** QCEW counts, not size-band estimates. QCEW withholds many small
  county × industry cells; these are filled in from state totals, shared by
  establishments × average establishment size, and capped at the county's
  published 3-digit industry total and its total private jobs. About half of
  counties are entirely filled in, so small-county values are approximate.
- **Industry detail:** where NAICS Canada and U.S. NAICS split differently at
  6 digits, the shared 5- (or 4-) digit code is used. Two industries had no
  U.S. export data at their own level and use their parent's Canada share
  (326130 → 3261, 33152 → 3315).
- **CUSMA:** Canada's counter-tariffs apply regardless of CUSMA, except on
  vehicles, where only non-compliant vehicles and content are tariffed. Autos
  (HS 8703/8704) are included in full, so auto counties are overstated.
- **Not yet included:** businesses, employees by place of residence, tariff
  categories, metro-area rankings.
- **Geography:** 2024 county boundaries, the same vintage as QCEW 2024, so
  Connecticut is shown by its 9 planning regions (county equivalents since
  2022) and Alaska by its post-2019 areas. Kalawao, HI has no QCEW data.
  Alaska and Puerto Rico have no county-level election results.

## Data sources

| Data | Where | Notes |
|---|---|---|
| Counter-tariff list | [Department of Finance Canada](https://www.canada.ca/en/department-finance/programs/international-trade-finance-policy/canadas-response-us-tariffs/complete-list-us-products-subject-to-counter-tariffs.html) | Scraped to CSV (tariff item, HS heading); save the page HTML too, it is edited over time |
| HS10 → NAICS concordance (`C616_HS10toNaics6_concord_202505.xlsx`) | Statistics Canada (on request) | Imports side; current codes only (end date 999912) |
| NAICS Canada 2022 structure | [StatCan CSV](https://www.statcan.gc.ca/en/statistical-programs/document/naics-scian-2022-structure-v1-eng.csv) | `Superscript` = comparability flag |
| Canadian imports from the U.S., 2024, HS10 | [CIMT](https://www150.statcan.gc.ca/n1/pub/71-607-x/2021004/imp-eng.htm) | Data extraction, HS10, Annual, Country = United States |
| U.S. exports by NAICS, 2024 | [Census international trade API](https://api.census.gov/data/timeseries/intltrade/exports/naics) | Needs a free key in `.Renviron` (`CENSUS_API_KEY`); cached to `us_exports_2024.csv` |
| County employment, 2024 | [BLS QCEW](https://www.bls.gov/cew/downloadable-data-files.htm) | CSVs → Single Files → Annual Averages (~500 MB, not in repo) |
| County boundaries, 2024 | [Census cartographic boundary files](https://www2.census.gov/geo/tiger/GENZ2024/shp/) | `cb_2024_us_county_500k.zip`; names (`NAMELSAD`) used as labels |
| 2024 presidential results by county | [tonmcg/US_County_Level_Election_Results_08-24](https://github.com/tonmcg/US_County_Level_Election_Results_08-24) | Downloaded by the script; DC wards summed; margin = (Republican − Democratic votes) ÷ all votes |

## Updating

1. Put the inputs next to the script and knit it (one run per counter-tariff
   list; set `scenario` and `f_tariffs` at the top). Each run also writes one
   result per sector (`county_exposure_<scenario>_<sector>.csv`); sectors are
   HS-chapter groups set in step 1.
   Step 8a (`lodes_flows.R`, also runnable on its own with `Rscript lodes_flows.R`)
   downloads LODES commuting files (~2 GB, cached in `lodes/`; set
   `use_lodes <- FALSE` to skip) for the Employees (home) measure, and needs
   `ct_tract_2020_to_planning_region.csv` (in this folder) next to the script.
2. Copy `web/counties.json` (and `web/msa.json`, for the metro rankings page
   `/mt/retaliatory/rankings`) to `static/data/retaliatory/`. `msa.json` needs
   the July 2023 CBSA delineation (`list1_2023.xlsx`, Census "List 1") and only
   changes when the delineation does.
3. Add the list to `LISTS` in `src/lib/components/maps/retaliatory/config.js`
   (its code must match `scenario`; sector entries are `<scenario>_<sector>`).
   Check the legend `breaks` against the
   suggested breaks the script prints at the end of step 8.
4. Only if county boundaries change: rebuild the tiles (step 9 of the script).
