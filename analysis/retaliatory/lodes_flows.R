# LODES commuting flows summed to U.S. county pairs, for the Employees (home)
# measure (step 8a of counter_tariff_exposure.Rmd).
#
# Run on its own, from a terminal in this folder (uses less memory than RStudio
# with the QCEW file loaded, and shows errors instead of "R Session Aborted"):
#
#   Rscript lodes_flows.R
#
# or from the R Markdown, which sources this file. It works one state at a time
# and saves each state's result in lodes/flows_<state>.csv, so if it stops,
# running it again picks up where it left off. Output: lodes_county_flows.csv
# with columns w (work county), h (home county), year, all (S000 jobs),
# goods (SI01 goods-producing jobs).

suppressPackageStartupMessages(library(tidyverse))

if (!exists("lodes_dir"))  lodes_dir  <- "lodes"
if (!exists("lodes_year")) lodes_year <- 2023
if (!exists("f_ct_xwalk")) f_ct_xwalk <- "ct_tract_2020_to_planning_region.csv"
f_flows <- "lodes_county_flows.csv"

options(timeout = 900)                       # big files: allow 15 min each
dir.create(lodes_dir, showWarnings = FALSE)

# LODES uses 2020 census blocks, which carry Connecticut's old county codes
# (090xx): move them to the planning regions (each 2020 tract is in one region).
ct_xwalk  <- read_csv(f_ct_xwalk, col_types = cols(.default = "c"))
ct_region <- set_names(ct_xwalk$planning_region, ct_xwalk$tract_2020)

to_county <- function(block) {
  cty <- str_sub(block, 1, 5)
  old_ct <- str_starts(block, "090")
  cty[old_ct] <- unname(ct_region[str_sub(block[old_ct], 1, 11)])
  cty
}

# Download one file. It goes to a ".part" name first and is renamed only when
# complete, so an interrupted download is never mistaken for a good file.
get_file <- function(st, part, yr) {
  f <- file.path(lodes_dir, sprintf("%s_od_%s_JT00_%d.csv.gz", st, part, yr))
  if (file.exists(f)) return(f)
  url <- sprintf("https://lehd.ces.census.gov/data/lodes/LODES8/%s/od/%s_od_%s_JT00_%d.csv.gz",
                 st, st, part, yr)
  tmp <- paste0(f, ".part")
  ok <- tryCatch(download.file(url, tmp, mode = "wb", quiet = TRUE) == 0,
                 error = \(e) FALSE, warning = \(w) FALSE)
  if (!ok) { unlink(tmp); return(NULL) }
  file.rename(tmp, f)
  f
}

# One part of a state's file, latest year available (up to 5 years back).
# "main": home and work in the state; "aux": work in the state, home elsewhere.
read_part <- function(st, part) {
  for (yr in lodes_year:(lodes_year - 5)) {
    f <- get_file(st, part, yr)
    if (is.null(f)) next
    # lazy = FALSE, one thread: avoids crashes reading large .gz files on Windows
    d <- read_csv(f, col_types = cols_only(w_geocode = "c", h_geocode = "c", S000 = "d", SI01 = "d"),
                  lazy = FALSE, num_threads = 1, progress = FALSE)
    return(mutate(d, year = yr))
  }
  warning("No LODES file for ", st, " (", part, ") in ", lodes_year - 5, "-", lodes_year,
          ": left out (no commuting assumed there, see step 8)", call. = FALSE)
  NULL
}

state_flows <- function(st) {
  out <- file.path(lodes_dir, paste0("flows_", st, ".csv"))
  if (file.exists(out)) return(read_csv(out, col_types = cols(w = "c", h = "c")))
  message(st, " ...")
  od <- bind_rows(read_part(st, "main"), read_part(st, "aux"))
  res <- if (nrow(od) == 0) {
    tibble(w = character(), h = character(), year = integer(), all = double(), goods = double())
  } else {
    od |>
      group_by(w = to_county(w_geocode), h = to_county(h_geocode), year) |>
      summarise(all = sum(S000), goods = sum(SI01), .groups = "drop")
  }
  # cache only real results, so a state that failed to download is retried next time
  if (nrow(res) > 0) write_csv(res, out)
  rm(od); gc()
  res
}

if (file.exists(f_flows)) {
  flows <- read_csv(f_flows, col_types = cols(w = "c", h = "c"))
} else {
  states <- tolower(c(state.abb, "DC"))
  flows <- map(states, state_flows) |> list_rbind()
  write_csv(flows, f_flows)
}

print(count(flows, year))                             # mostly 2023, earlier years where 2023 is missing
print(n_distinct(str_sub(flows$w, 1, 2)))            # workplace states with flows: 51 minus any left out (AK)
print(filter(flows, is.na(w) | is.na(h)))            # unmatched Connecticut blocks: should be 0 rows
print(sum(flows$all) / 1e6)                          # jobs in LODES, millions (~150)
