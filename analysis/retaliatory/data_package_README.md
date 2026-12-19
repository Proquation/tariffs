# U.S. exposure to Canada's counter-tariffs: data package

School of Cities, University of Toronto. Experimental, not yet published.

Estimates of U.S. jobs and businesses in industries that make goods subject to
Canada's counter-tariffs in effect from September 8, 2026, by county and
metropolitan area. All years are 2024 unless noted. Codes are text: keep
leading zeros (e.g. HS `0402…`, county `01001`).

## Method in brief

- **Export weight** (per U.S. NAICS industry, national):
  tariffed U.S. exports to Canada / U.S. exports to the world.
  Tariffed exports to Canada = for each U.S. export product (Schedule B,
  10 digits), exports to Canada x the tariffed share of its HS6 product.
- **Employees (work)** = for each exposed industry, private jobs in the county
  (QCEW) x export weight, added up / all jobs in the county.
- **Employees (home)** = Employees (work) moved to the counties where workers
  live, using LODES 2023 commuting shares of goods-producing jobs / all jobs
  held by the county's residents.
- **Businesses** = establishments in exposed industries / all establishments
  in the county. Not weighted.
- **Hidden job counts**: where BLS withholds a county's jobs in an industry,
  we estimate them. First guess: the cell's establishments × the industry's
  average establishment size in the state. Where BLS hides a county's 4-, 5-
  or 6-digit figure that County Business Patterns 2023 publishes, the guesses
  are moved halfway towards CBP (scaled to QCEW levels). The guesses are then adjusted to add
  up to every published total that contains them (the county's 3-, 4- and
  5-digit industry totals and the state's 6-digit total, minus published
  cells), and capped at the county's unpublished private jobs, its
  manufacturing (or other sector) total, and 2 × CBP's total where BLS hides it.
- **Exposed industry**: an industry with any tariffed exports to Canada.
- **Sectors**: tariffed products grouped by HS chapter (first 2 digits).
  Employees add up across sectors to the all-goods total; businesses do not.

## Files

| File | One row per | Columns |
|---|---|---|
| `01_tariff_lines_hs8.csv` | Tariff line on Canada's list | `hs8` Canadian tariff item (8 digits); `sector`, `sector_name` |
| `02_hs6_tariffed_share.csv` | HS6 product with tariffed trade | `hs6`; `sector`; `import_value_cad` Canada's imports from the U.S., C$; `tariffed_value_cad` the part on the list; `tariffed_share` = tariffed / all |
| `03_schedule_b_to_naics.csv` | U.S. export product | `schedule_b` (10 digits); `naics` U.S. NAICS 2022 (6 digits; a few Census groups at 4-5) |
| `04_us_exports_schedule_b_2024.csv` | U.S. export product | `schedule_b`; `hs6`; `naics`; `sector`; `exports_world_usd`, `exports_canada_usd` (US$); `tariffed_share` from file 02; `tariffed_exports_canada_usd` = exports to Canada x tariffed share |
| `05_industry_weights.csv` | Exposed U.S. industry | `naics`; `naics_digits`; exports to the world and to Canada, tariffed exports to Canada (US$); `weight` = tariffed exports to Canada / exports to the world |
| `06_industry_weights_by_sector.csv` | Industry x sector | `naics`; `sector`; `tariffed_exports_canada_usd`; `weight` (sector weights add up to the industry weight) |
| `07_county_industry_jobs.csv` | County x exposed industry | `area_fips`; `naics`; `establishments`; `jobs` private jobs, annual average; `jobs_estimated` TRUE where BLS withholds the count and the value is our estimate; `estimated_from` the tightest published total the estimate was fitted to (`published`, `county 4-5 digit total`, `CBP`, `county 3-digit total`, `state total`) |
| `08_county_exposure.csv` | County x goods (all, or one sector) | `area_fips`; `county`; `goods`; `employees_work`, `employees_work_pct`; `share_estimated` share of `employees_work` from estimated cells; `employees_home`, `employees_home_pct`; `businesses`, `businesses_pct`; `all_jobs`; `all_establishments`; `all_jobs_of_residents`; `rep_margin_2024` (Republican minus Democratic share) |
| `09_metro_exposure.csv` | Metro area x goods | `cbsa`; `metro`; `goods`; the counts from file 08 summed over the metro's counties; percentages = summed counts / summed totals |
| `10_lodes_county_flows.csv` | Work county x home county | `work_county`; `home_county`; `year` (2023; Michigan 2021; Alaska not available); `all_jobs` (LODES S000); `goods_jobs` (SI01, goods-producing) |

Percentages are shares (0.012 = 1.2%). Counties use 2024 boundaries
(Connecticut by planning region); Puerto Rico and the other territories are
excluded. Metro areas use the July 2023 OMB delineation.

## Sources

- Department of Finance Canada: complete list of U.S. products subject to counter-tariffs (as of September 8, 2026)
- Statistics Canada: Canadian International Merchandise Trade, 2024 imports from the United States, HS10
- U.S. Census Bureau: international trade API, 2024 exports by Schedule B; commodity concordance (January and July 2024)
- U.S. Bureau of Labor Statistics: Quarterly Census of Employment and Wages, 2024 annual averages
- U.S. Census Bureau: County Business Patterns, 2023 (backup for hidden QCEW cells)
- U.S. Census Bureau: LEHD Origin-Destination Employment Statistics (LODES 8), 2023
- U.S. Census Bureau: 2024 county cartographic boundaries; OMB July 2023 CBSA delineation
- 2024 presidential results by county: tonmcg/US_County_Level_Election_Results_08-24

## Caveats

- About 63% of exposed jobs (all goods) come from estimated cells; more in
  small counties. Treat small-county job figures as approximate.
- Motor vehicles (HS 87) are counted in full; Canada's counter-tariff applies
  only to vehicles and content that do not meet CUSMA rules, so autos are
  overstated.
- The weight assumes an industry's exposed share of jobs equals its exposed
  share of exports.
