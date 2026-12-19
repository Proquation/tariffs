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
| 2. Goods → industries | StatCan HS → NAICS concordance | Census Schedule B (HS10) → U.S. NAICS concordance; tariffed share of each HS6 product from Canada's imports from the U.S. (CIMT, matched on HS8) |
| 3. Weight | Tariffed exports to the U.S. ÷ exports to the world, by NAICS and province | Tariffed exports to Canada ÷ U.S. exports to the world, by U.S. NAICS 6-digit (national) |
| 4. Jobs | Establishment counts × employee size bands, by DA | QCEW 2024 private employment by county × industry |
| 5. Exposure | Jobs × weight, summed by area ÷ all employees | Jobs × weight, summed by county ÷ all jobs |

The weight in step 3, per U.S. industry: for each U.S. export product
(Schedule B, 10 digits), `2024 exports to Canada × the tariffed share of its
HS6 product` (the share of that HS6's value in Canada's 2024 imports from the
U.S. that is on the tariff list); summed by industry and divided by the
industry's 2024 exports to the world. U.S. and Canadian product codes agree at
6 digits, so this is where the two meet; the shares are unitless, so no
currency conversion is needed.

Also on the map: an **upper bound** (every job in an industry with at least one
tariffed product) and the **2024 presidential margin**.

### Differences from the Canada page
- **Weight:** national, not per state (Canada's is per province).
- **Jobs:** QCEW counts, not size-band estimates. QCEW withholds many small
  county × industry cells; these are estimated in `fill_hidden_jobs.R`:
  establishments × the industry's average establishment size in the state as
  a first guess; County Business Patterns (CBP) as a backup where QCEW hides
  a county's 4-, 5- or 6-digit figure and CBP publishes it (guesses moved
  halfway towards CBP, scaled to QCEW levels); then fitted (iterative
  proportional fitting) to every published total that contains the cell: the
  county's 3-, 4- and 5-digit totals and the state's 6-digit total, each minus
  its published cells. Capped throughout at the county's unpublished private
  jobs, its published QCEW sector total, and (where QCEW hides it) 2 × CBP's
  sector, 3- or 4-digit total.
  QCEW stays the base because it counts every employer; CBP leaves out cells
  with fewer than 3 establishments, crop and animal production, and
  government. Step 5b checks the method by hiding published cells and
  re-estimating them (`fill_validation.csv`). Many small counties are
  entirely estimated, so small-county values are approximate.
- **Industry detail:** U.S. NAICS 6-digit throughout, from the Census
  concordance. A few Census product groups end in X (e.g. `31131X` sugar) and
  are read at the shorter code. A product HS6 that is only partly on the tariff
  list counts in proportion to its tariffed value.
- **CUSMA:** Canada's counter-tariffs apply regardless of CUSMA, except on
  vehicles, where only non-compliant vehicles and content are tariffed. Autos
  (HS 8703/8704) are included in full, so auto counties are overstated.
- **Geography:** 2024 county boundaries, the same vintage as QCEW 2024, so
  Connecticut is shown by its 9 planning regions (county equivalents since
  2022) and Alaska by its post-2019 areas. Kalawao, HI has no QCEW data.
  Alaska and Puerto Rico have no county-level election results.

## Data sources

| Data | Where | Notes |
|---|---|---|
| Counter-tariff list | [Department of Finance Canada](https://www.canada.ca/en/department-finance/programs/international-trade-finance-policy/canadas-response-us-tariffs/complete-list-us-products-subject-to-counter-tariffs.html) | Scraped to CSV (tariff item, HS heading); save the page HTML too, it is edited over time |
| Schedule B → NAICS concordance, 2024 | [Census commodity concordance](https://www.census.gov/foreign-trade/data/dataproducts/concordance) | `CONCCOMM2407.ZIP` and `CONCCOMM2401.ZIP`; export records (type 1), NAICS in columns 240–245 |
| Canadian imports from the U.S., 2024, HS10 | [CIMT](https://www150.statcan.gc.ca/n1/pub/71-607-x/2021004/imp-eng.htm) | Data extraction, HS10, Annual, Country = United States |
| U.S. exports by Schedule B (HS10), 2024 | [Census international trade API](https://api.census.gov/data/timeseries/intltrade/exports/hs) | To Canada (`CTY_CODE=1220`) and to the world; needs a free key in `.Renviron` (`CENSUS_API_KEY`); cached to `us_exports_hs10_2024.csv` |
| County employment, 2024 | [BLS QCEW](https://www.bls.gov/cew/downloadable-data-files.htm) | CSVs → Single Files → Annual Averages (~500 MB, not in repo) |
| County Business Patterns, 2023 | [Census CBP datasets](https://www.census.gov/programs-surveys/cbp/data/datasets.html) | `cbp23co.zip` (county file); or downloaded from the CBP API with `CENSUS_API_KEY`. Cached to `cbp2023_county_naics.csv`. Set `use_cbp <- FALSE` to skip |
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
   Step 5 needs `fill_hidden_jobs.R` (in this folder) next to the script;
   step 5b (`run_validation`) prints how well each fill-in method recovers
   hidden-then-revealed cells. Step 11 (optional) compares with the CBP-based
   estimate if `all_counties_employment_exposure.csv` is in the folder.
   Step 10 writes `data_package/` (tables + README from
   `data_package_README.md`) to send to others on request; zip it, don't commit it.
2. Copy `web/counties.json` (and `web/msa.json`, for the metro rankings page
   `/mt/retaliatory/rankings`) to `static/data/retaliatory/`. `msa.json` needs
   the July 2023 CBSA delineation (`list1_2023.xlsx`, Census "List 1") and only
   changes when the delineation does.
3. Add the list to `LISTS` in `src/lib/components/maps/retaliatory/config.js`
   (its code must match `scenario`; sector entries are `<scenario>_<sector>`).
   Check the legend `breaks` against the
   suggested breaks the script prints at the end of step 8.
4. Only if county boundaries change: rebuild the tiles (step 9 of the script).
