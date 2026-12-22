# Fill in QCEW job counts that BLS withholds ("hidden" county x industry cells),
# using every published total that constrains them, and CBP as a backup.
#
# Sourced by counter_tariff_exposure.Rmd (step 5). Defines functions only.
#
# The idea, for private jobs in each county x 6-digit NAICS industry:
#
#   1. Published cells are kept as they are.
#   2. Each hidden cell starts from a first guess ("seed"):
#        establishments in the cell x the industry's average establishment size
#        in the state (or the county's average size, size_basis = "county").
#   3. CBP backup (optional): where QCEW hides a county's 4-, 5- or 6-digit
#      figure but County Business Patterns publishes it, the seeds under it
#      are rescaled so they add up to CBP's figure (calibrated to QCEW) minus
#      the published QCEW cells under it (finest CBP level wins).
#   4. The seeds are then adjusted (iterative proportional fitting) until they
#      match every published total that contains them:
#        - the county's published 5-, 4- and 3-digit totals, minus the
#          published 6-digit cells under them;
#        - the state's published 6-digit total, minus the published counties.
#      These are exact accounting identities in QCEW, so a good estimate must
#      satisfy them; the seeds only decide how each remainder is shared.
#   5. Backstop: hidden cells can't exceed the county's private jobs that
#      aren't already published.
#
# Exposed industries at 4 or 5 digits (a few Census groups) are the sum of
# their 6-digit cells, or the county's published value at that level.

suppressPackageStartupMessages(library(tidyverse))

# Group sums are the inner loop of the fitting, so each group vector g
# (integers 1..G, NA = no group) carries a precomputed sort order: sums are
# then a cumsum, not rowsum() (which was ~80% of the run time).
.prep <- function(g) {
  ok <- which(!is.na(g))
  o <- ok[order(g[ok])]
  gs <- g[o]
  ends <- if (length(gs)) c(which(diff(gs) != 0L), length(gs)) else integer(0)
  attr(g, "prep") <- list(ok = ok, o = o, ends = ends, ids = gs[ends])
  g
}

# Sum `x` within groups g (1..G)
.gsum <- function(x, g, G) {
  p <- attr(g, "prep"); if (is.null(p)) p <- attr(.prep(g), "prep")
  out <- numeric(G)
  if (length(p$o)) {
    cs <- cumsum(x[p$o])
    out[p$ids] <- diff(c(0, cs[p$ends]))
  }
  out
}

# Multiply x by a per-group factor f (cells outside any group unchanged)
.apply_f <- function(x, g, f) {
  ok <- attr(g, "prep")$ok
  x[ok] <- x[ok] * f[g[ok]]
  x
}

# One pass of proportional scaling: make x sum to target within each group.
# Groups whose target is NA are left alone. If a group's x is all zero but its
# target is positive, the target is shared by `fallback` (e.g. establishments).
.scale_to <- function(x, g, target, fallback) {
  G <- length(target)
  s <- .gsum(x, g, G)
  f <- rep(1, G)
  has <- !is.na(target) & s > 0
  f[has] <- target[has] / s[has]
  x_new <- .apply_f(x, g, f)
  zero <- which(!is.na(target) & s <= 0 & target > 0)
  if (length(zero)) {
    in_zero <- which(!is.na(g) & g %in% zero)
    fb <- .gsum(fallback, g, G)
    x_new[in_zero] <- target[g[in_zero]] * fallback[in_zero] / pmax(fb[g[in_zero]], 1e-9)
  }
  x_new
}

# Scale x down within groups whose sum exceeds an upper bound (NA = no bound)
.cap_to <- function(x, g, ub) {
  s <- .gsum(x, g, length(ub))
  f <- rep(1, length(ub))
  over <- which(!is.na(ub) & s > ub)
  f[over] <- ub[over] / pmax(s[over], 1e-12)
  .apply_f(x, g, f)
}

#' Fill hidden QCEW cells.
#'
#' @param qcew        QCEW single file as read in step 5 (area_fips, own_code,
#'                    industry_code, agglvl_code, emp, estabs, suppressed)
#' @param exposed     exposed industry codes (4-6 digits)
#' @param is_county   function(area_fips) -> TRUE for real counties
#' @param cbp_levels  NAICS digits at which CBP shapes the guesses (3:6; 4 = 4-digit only)
#' @param cbp_weight  1 = rescale seeds fully to CBP; between 0 and 1 = partly
#' @param cbp_cap_margin  where QCEW hides a county's sector, 3- or 4-digit
#'                    total, hidden cells under it can't exceed CBP's figure
#'                    (scaled to QCEW) x this margin. Inf = no CBP caps
#' @param cbp         optional CBP county x industry table (county_fips, naics,
#'                    emp), from read_cbp_county(); NULL to skip
#' @param size_basis  "industry" or "county" (see top of file)
#' @param use_county_totals  use published county 3/4/5-digit totals (TRUE).
#'                    FALSE gives the previous method (state totals only).
#' @param hide        optional tibble (area_fips, industry_code) of published
#'                    cells to treat as hidden (used by the validation test)
#' @param hide_parent_levels  with `hide`: also treat these county ancestor
#'                    levels of the hidden test cells as hidden (e.g. c(4, 5))
#' @param cell_level  finest NAICS level estimated (6, or 5 / 4 to work with
#'                    coarser cells: the same method one or two levels up)
#' @param max_iter, tol, move_tol  IPF settings: stop after max_iter passes, when
#'                    all totals are met within tol, or when total movement
#'                    in a pass is below move_tol of the total
#' @return list(cells = county x 6-digit cells with filled emp and source,
#'              exposed = county x exposed code table for step 6,
#'              diagnostics = list of checks)
fill_hidden_jobs <- function(qcew, exposed, is_county, cbp = NULL,
                             size_basis = "industry", use_county_totals = TRUE,
                             cbp_levels = 3:6, cbp_weight = 0.5, cbp_cap_margin = 2,
                             hide = NULL, hide_parent_levels = integer(0),
                             cell_level = 6,
                             max_iter = 500, tol = 1e-6, move_tol = 1e-6) {

  L <- cell_level
  stopifnot(L %in% 4:6)
  lvl <- \(n, base) as.character(base + n)   # agglvl codes: county 72+n, state 52+n
  sec3 <- unique(str_sub(exposed, 1, 3))
  priv <- qcew |> filter(own_code == "5")
  is_unknown <- \(f) str_detect(f, "^\\d{2}999$") & !str_starts(f, "72")
  in_scope <- \(f) is_county(f) | is_unknown(f)

  # ---- county (and unknown-county) cells at cell_level in the exposed 3-digit groups
  cells <- priv |>
    filter(agglvl_code == lvl(L, 72), in_scope(area_fips), str_sub(industry_code, 1, 3) %in% sec3) |>
    transmute(area_fips, industry_code, estabs = replace_na(estabs, 0),
              emp_pub = emp, hidden = suppressed,
              state = str_sub(area_fips, 1, 2))

  # County ancestors (3-digit up to one level above the cells) with their published totals
  anc <- priv |>
    filter(agglvl_code %in% lvl(3:(L - 1), 72), in_scope(area_fips),
           str_sub(industry_code, 1, 3) %in% sec3) |>
    transmute(area_fips, code = industry_code, level = nchar(industry_code),
              total = if_else(suppressed, NA_real_, emp))

  # Validation: hide some published cells (and optionally their parents)
  if (!is.null(hide)) {
    key <- paste(hide$area_fips, hide$industry_code)
    cells <- cells |> mutate(test = paste(area_fips, industry_code) %in% key,
                             hidden = hidden | test)
    for (lv in hide_parent_levels[hide_parent_levels < L]) {
      pk <- paste(hide$area_fips, str_sub(hide$industry_code, 1, lv))
      anc <- anc |> mutate(total = if_else(level == lv & paste(area_fips, code) %in% pk,
                                           NA_real_, total))
    }
  } else {
    cells$test <- FALSE
  }

  # ---- seeds
  st6 <- priv |>
    filter(agglvl_code == lvl(L, 52), str_detect(area_fips, "^\\d{2}000$"),
           str_sub(industry_code, 1, 3) %in% sec3, !suppressed, estabs > 0) |>
    transmute(state = str_sub(area_fips, 1, 2), industry_code,
              state_emp = emp, state_size = emp / estabs)
  nat6 <- priv |>
    filter(area_fips == "US000", nchar(industry_code) == L,
           str_sub(industry_code, 1, 3) %in% sec3, !suppressed, estabs > 0) |>
    transmute(industry_code, nat_size = emp / estabs)
  cty <- priv |>
    filter(agglvl_code == "71", in_scope(area_fips), estabs > 0) |>
    transmute(area_fips, cty_size = emp / estabs,
              priv_total = if_else(suppressed, NA_real_, emp))

  cells <- cells |>
    left_join(st6, by = c("state", "industry_code")) |>
    left_join(nat6, by = "industry_code") |>
    left_join(cty, by = "area_fips") |>
    mutate(size = if (size_basis == "industry") coalesce(state_size, nat_size, cty_size, 1)
                  else coalesce(cty_size, state_size, nat_size, 1),
           seed = if_else(hidden, estabs * size, NA_real_),
           source = if_else(hidden, "state total", "published"))

  # ---- CBP backup: where QCEW hides a county total (or cell) that CBP
  # publishes, rescale the hidden seeds under it to CBP's figure (calibrated
  # to QCEW) minus the published QCEW cells under it. Coarse to fine, so the
  # finest published CBP level has the last word.
  diag <- list()
  if (!is.null(cbp) && "naics4" %in% names(cbp)) cbp <- rename(cbp, naics = naics4)
  if (!is.null(cbp) && nrow(cbp) > 0) {
    cbp_s <- cbp |> mutate(lv = nchar(naics)) |> filter(lv %in% cbp_levels, lv <= L)
    used <- rep(FALSE, nrow(cells))
    k_used <- c(); agree <- list()
    for (lv in sort(unique(cbp_s$lv))) {
      # QCEW at this level: county total (NA = hidden); 6-digit = the cell itself
      qlv <- if (lv == L) cells |> transmute(area_fips, naics = industry_code, q = if_else(hidden, NA_real_, emp_pub))
             else anc |> filter(level == lv) |> transmute(area_fips, naics = code, q = total)
      pub <- cells |> filter(!hidden) |> group_by(area_fips, naics = str_sub(industry_code, 1, lv)) |>
        summarise(pub = sum(emp_pub), .groups = "drop")
      c_lv <- cbp_s |> filter(lv == !!lv) |> rename(area_fips = county_fips)
      # Calibrate CBP (March, noise-infused, Census frame) to QCEW (annual
      # average, BLS frame) on cells both publish: k = QCEW / CBP by state x
      # industry (>= 3 counties), else national industry, else all; in 0.5-2
      both <- c_lv |> inner_join(qlv |> filter(!is.na(q)), by = c("area_fips", "naics")) |>
        filter(emp > 0) |> mutate(state = str_sub(area_fips, 1, 2))
      k_s <- both |> group_by(state, naics) |> summarise(n = n(), k_s = sum(q) / sum(emp), .groups = "drop") |>
        filter(n >= 3) |> select(-n)
      k_n <- both |> group_by(naics) |> summarise(k_n = sum(q) / sum(emp), .groups = "drop")
      k_all <- if (nrow(both)) sum(both$q) / sum(both$emp) else 1
      k_used[as.character(lv)] <- k_all
      # How close is CBP to QCEW where both publish? (after calibration)
      agree[[length(agree) + 1]] <- both |>
        left_join(k_s, by = c("state", "naics")) |> left_join(k_n, by = "naics") |>
        mutate(r = q / (emp * pmin(pmax(coalesce(k_s, k_n, k_all), 0.5), 2))) |>
        summarise(level = !!lv, cells = n(), median_abs_diff_pct = round(100 * median(abs(r - 1)), 1),
                  within_25pct = round(mean(abs(r - 1) <= 0.25), 3),
                  sd_log_ratio = round(sd(log(pmax(r, 1e-3))), 3))
      target <- c_lv |> left_join(qlv, by = c("area_fips", "naics")) |>
        filter(is.na(q), area_fips %in% cells$area_fips) |>       # QCEW hides it (or has no row)
        mutate(state = str_sub(area_fips, 1, 2)) |>
        left_join(k_s, by = c("state", "naics")) |> left_join(k_n, by = "naics") |>
        mutate(k = pmin(pmax(coalesce(k_s, k_n, k_all), 0.5), 2)) |>
        left_join(pub, by = c("area_fips", "naics")) |>
        transmute(area_fips, naics, remainder = emp * k - replace_na(pub, 0))
      key_c <- paste(cells$area_fips, str_sub(cells$industry_code, 1, lv))
      rem <- target$remainder[match(key_c, paste(target$area_fips, target$naics))]
      seed_sum <- ave(replace_na(cells$seed, 0), key_c, FUN = sum)
      ok <- cells$hidden & !is.na(rem) & rem > 0 & seed_sum > 0
      # cbp_weight 1 = take CBP's total; 0.5 = halfway (geometric) between the
      # first guess and CBP, to hedge against CBP/QCEW differences
      cells$seed[ok] <- cells$seed[ok] * (rem[ok] / seed_sum[ok])^cbp_weight
      used <- used | ok
    }
    cells$source[used] <- "CBP"
    diag$cbp_counties_matched <- n_distinct(cbp$county_fips[cbp$county_fips %in% cells$area_fips])
    diag$cbp_cells_used <- sum(used)
    diag$cbp_calibration <- k_used
    diag$cbp_agreement <- list_rbind(agree)
  }

  # ---- constraints
  h <- cells |> filter(hidden)
  x <- h$seed
  fallback <- pmax(h$estabs, 0.1)

  # county ancestor remainders: published ancestor total - published 6-digit cells under it
  pub_by <- function(lv) cells |> filter(!hidden) |>
    group_by(area_fips, code = str_sub(industry_code, 1, lv)) |>
    summarise(pub = sum(emp_pub), .groups = "drop")
  levels_used <- if (use_county_totals && L > 3) (L - 1):3 else integer(0)
  groups <- list()
  for (lv in levels_used) {
    tg <- anc |> filter(level == lv, !is.na(total)) |>
      left_join(pub_by(lv), by = c("area_fips", "code")) |>
      transmute(area_fips, code, target = pmax(total - replace_na(pub, 0), 0))
    key_h <- paste(h$area_fips, str_sub(h$industry_code, 1, lv))
    key_t <- paste(tg$area_fips, tg$code)
    gid <- match(key_h, unique(key_h))
    tgt <- tg$target[match(unique(key_h), key_t)]
    groups[[paste0("county_", lv)]] <- list(g = .prep(gid), target = tgt)
    # remember which hidden cells have a published county total at this level
    h[[paste0("has", lv)]] <- !is.na(tgt[gid])
  }

  # state remainders: published state 6-digit total - published counties (incl. unknown county)
  st_pub <- cells |> filter(!hidden) |> group_by(state, industry_code) |>
    summarise(pub = sum(emp_pub), .groups = "drop")
  st_t <- st6 |> left_join(st_pub, by = c("state", "industry_code")) |>
    transmute(state, industry_code, target = pmax(state_emp - replace_na(pub, 0), 0))
  key_h <- paste(h$state, h$industry_code)
  gid <- match(key_h, unique(key_h))
  tgt <- st_t$target[match(unique(key_h), paste(st_t$state, st_t$industry_code))]
  groups$state <- list(g = .prep(gid), target = tgt)
  h$has_state <- !is.na(tgt[gid])

  # ---- upper bounds (applied inside the fitting, and last)
  # Hidden cells in a county can't add up to more than:
  #  - the county's private jobs, minus published cells;
  #  - the county's published QCEW sector total (manufacturing, mining,
  #    agriculture), minus published cells and published 3-digit totals of
  #    other industries in the sector;
  #  - where QCEW hides those, CBP's sector, 3- or 4-digit total (scaled to
  #    QCEW) x cbp_cap_margin, minus published cells. This stops a tiny county
  #    with one hidden plant soaking up a big state leftover.
  sector_of <- \(code) if_else(str_sub(code, 1, 2) %in% c("31", "32", "33"), "31-33", str_sub(code, 1, 2))
  h$sector <- sector_of(h$industry_code)
  pub_cells <- cells |> filter(!hidden) |> mutate(sector = sector_of(industry_code))
  caps <- list()
  add_cap <- function(nm, key_h, keys, ub) {
    gid <- match(key_h, unique(key_h))
    u <- ub[match(unique(key_h), keys)]
    caps[[nm]] <<- list(g = .prep(gid), ub = u)
  }
  # private total
  pc <- cells |> distinct(area_fips, priv_total) |>
    left_join(pub_cells |> group_by(area_fips) |> summarise(pub = sum(emp_pub)), by = "area_fips") |>
    mutate(ub = pmax(priv_total - replace_na(pub, 0), 0))
  add_cap("private", h$area_fips, pc$area_fips, pc$ub)
  # QCEW sector totals; 3-digit industries outside this file's set
  q_sec <- priv |> filter(agglvl_code == "74", in_scope(area_fips)) |>
    transmute(area_fips, sector = industry_code, q = if_else(suppressed, NA_real_, emp))
  other3 <- priv |> filter(agglvl_code == "75", in_scope(area_fips), !suppressed,
                           !str_sub(industry_code, 1, 3) %in% sec3) |>
    mutate(sector = sector_of(industry_code)) |> group_by(area_fips, sector) |>
    summarise(other = sum(emp), .groups = "drop")
  pub_sec <- pub_cells |> group_by(area_fips, sector) |> summarise(pub = sum(emp_pub), .groups = "drop")
  sec_t <- q_sec |> left_join(pub_sec, by = c("area_fips", "sector")) |>
    left_join(other3, by = c("area_fips", "sector")) |>
    mutate(ub = pmax(q - replace_na(pub, 0) - replace_na(other, 0), 0))
  add_cap("qcew_sector", paste(h$area_fips, h$sector), paste(sec_t$area_fips, sec_t$sector), sec_t$ub)
  # CBP sector / 3- / 4-digit, where QCEW hides that level
  if (!is.null(cbp) && nrow(cbp) > 0 && is.finite(cbp_cap_margin)) {
    cb <- cbp |> filter(nchar(naics) %in% 2:4, !str_starts(naics, "11")) |>
      mutate(lv = nchar(naics), code = if_else(naics == "31", "31-33", naics)) |>
      rename(area_fips = county_fips)
    n_capped <- 0
    for (lv in 2:min(4, L - 1)) {
      qlv <- if (lv == 2) q_sec |> rename(code = sector) else
        anc |> filter(level == lv) |> transmute(area_fips, code, q = total)
      key_of <- \(code6) if (lv == 2) sector_of(code6) else str_sub(code6, 1, lv)
      pubs <- pub_cells |> mutate(code = key_of(industry_code)) |> group_by(area_fips, code) |>
        summarise(pub = sum(emp_pub), .groups = "drop")
      if (lv == 2) pubs <- pubs |> left_join(other3 |> rename(code = sector), by = c("area_fips", "code")) |>
        mutate(pub = pub + replace_na(other, 0)) |> select(-other)
      c_lv <- cb |> filter(lv == !!lv)
      both <- c_lv |> inner_join(qlv |> filter(!is.na(q)), by = c("area_fips", "code")) |> filter(emp > 0)
      k_n <- both |> group_by(code) |> summarise(k_n = sum(q) / sum(emp), .groups = "drop")
      k_all <- if (nrow(both)) sum(both$q) / sum(both$emp) else 1
      ubt <- c_lv |> left_join(qlv, by = c("area_fips", "code")) |> filter(is.na(q)) |>
        left_join(k_n, by = "code") |> left_join(pubs, by = c("area_fips", "code")) |>
        mutate(k = pmin(pmax(coalesce(k_n, k_all), 0.5), 2),
               ub = pmax(emp * k * cbp_cap_margin - replace_na(pub, 0), 0))
      add_cap(paste0("cbp_", lv), paste(h$area_fips, key_of(h$industry_code)),
              paste(ubt$area_fips, ubt$code), ubt$ub)
    }
  }

  # ---- iterative proportional fitting (county levels, then state; state last)
  err <- function(x) {
    e <- vapply(groups, function(gr) {
      s <- .gsum(x, gr$g, length(gr$target)); ok <- !is.na(gr$target)
      if (!any(ok)) return(0)
      sum(abs(s[ok] - gr$target[ok])) / max(sum(gr$target[ok]), 1)
    }, numeric(1))
    e
  }
  iter <- 0
  if (nrow(h) > 0) {
    for (iter in seq_len(max_iter)) {
      x_prev <- x
      for (nm in names(groups)) x <- .scale_to(x, groups[[nm]]$g, groups[[nm]]$target, fallback)
      for (cp in caps) x <- .cap_to(x, cp$g, cp$ub)
      # stop when the totals are met, or when nothing moves any more (caps can
      # make the totals impossible to meet exactly)
      if (sum(abs(x - x_prev)) < move_tol * sum(x)) break
      if (iter %% 10 == 0 && max(err(x)) < tol) break
    }
  }
  x_uncapped <- x
  for (cp in caps) x <- .cap_to(x, cp$g, cp$ub)
  diag$ipf_iterations <- iter
  diag$caps_binding <- vapply(caps, function(cp) {
    s <- .gsum(x, cp$g, length(cp$ub)); sum(!is.na(cp$ub) & s >= cp$ub - 1e-6 & s > 0)
  }, numeric(1))
  diag$ipf_relative_error <- if (nrow(h) > 0) round(err(x), 6) else NULL

  h$emp_fill <- x
  # Name the tightest published total each hidden cell was fitted to
  if (use_county_totals) {
    for (lv in 4:5) if (is.null(h[[paste0("has", lv)]])) h[[paste0("has", lv)]] <- FALSE
    h <- h |> mutate(source = case_when(
      has5 | has4 ~ "county 4-5 digit total",
      source == "CBP" ~ "CBP",
      has3 ~ "county 3-digit total",
      TRUE ~ source))
  }

  cells <- cells |>
    left_join(h |> select(area_fips, industry_code, emp_fill), by = c("area_fips", "industry_code")) |>
    mutate(emp = if_else(hidden, emp_fill, emp_pub)) |>
    left_join(h |> select(area_fips, industry_code, src2 = source), by = c("area_fips", "industry_code")) |>
    mutate(source = coalesce(src2, source)) |>
    select(-src2, -emp_fill)

  # ---- exposed codes by county: 6-digit cells, or 4-/5-digit sums
  real <- cells |> filter(is_county(area_fips))
  ex6 <- exposed[nchar(exposed) == L]
  exs <- exposed[nchar(exposed) < L]
  out6 <- real |> filter(industry_code %in% ex6) |>
    transmute(area_fips, industry_code, suppressed = hidden, estabs, emp, source)
  outs <- map(exs, function(code) {
    lv <- nchar(code)
    pub <- anc |> filter(code == !!code, is_county(area_fips))
    real |> filter(str_starts(industry_code, code)) |>
      group_by(area_fips) |>
      summarise(emp_sum = sum(emp), estabs_sum = sum(estabs), any_hidden = any(hidden),
                source = if (any(hidden)) first(source[hidden]) else "published", .groups = "drop") |>
      left_join(pub |> select(area_fips, total), by = "area_fips") |>
      transmute(area_fips, industry_code = code,
                suppressed = is.na(total) & any_hidden,
                estabs = estabs_sum,
                emp = coalesce(total, emp_sum),
                source = if_else(is.na(total), source, "published"))
  }) |> list_rbind()
  exposed_tbl <- bind_rows(out6, outs)

  diag$hidden_cells <- sum(cells$hidden)
  diag$jobs_by_source <- cells |> filter(is_county(area_fips), hidden) |>
    group_by(source) |> summarise(cells = n(), jobs = round(sum(emp)), .groups = "drop")
  diag$exposed_jobs_by_source <- exposed_tbl |> group_by(source) |>
    summarise(cells = n(), jobs = round(sum(emp)), .groups = "drop")

  list(cells = cells, exposed = exposed_tbl, diagnostics = diag)
}

#' Validation: hide a random sample of published small cells, re-estimate them
#' with each method, and compare with the published (true) values.
#'
#' @param n_test     number of published cells to hide
#' @param max_estabs only test cells with at most this many establishments
#'                   (the kind BLS usually hides)
#' @param hide_parent_levels  also hide the test cells' county 4-/5-digit totals,
#'                   as BLS's extra suppression often does (makes the test harder,
#'                   and is where CBP can help)
validate_fill <- function(qcew, exposed, is_county, cbp = NULL, n_test = 2000,
                          max_estabs = 4, hide_parent_levels = c(4, 5), seed = 1,
                          cell_level = 6, return_cells = FALSE) {
  sec3 <- unique(str_sub(exposed, 1, 3))
  pool <- qcew |>
    filter(own_code == "5", agglvl_code == as.character(72 + cell_level), is_county(area_fips),
           str_sub(industry_code, 1, 3) %in% sec3, !suppressed,
           estabs >= 1, estabs <= max_estabs, emp > 0) |>
    select(area_fips, industry_code, truth = emp)
  set.seed(seed)
  test <- pool |> slice_sample(n = min(n_test, nrow(pool)))

  methods <- list(
    "previous: state totals only, county average size" =
      list(use_county_totals = FALSE, size_basis = "county", cbp = NULL),
    "state totals only, industry average size" =
      list(use_county_totals = FALSE, size_basis = "industry", cbp = NULL),
    "+ county 3-5 digit totals" =
      list(use_county_totals = TRUE, size_basis = "industry", cbp = NULL),
    "+ county totals + CBP 4-digit, full weight" =
      list(use_county_totals = TRUE, size_basis = "industry", cbp = cbp, cbp_levels = 4, cbp_weight = 1),
    "+ county totals + CBP 4-6 digit, full weight" =
      list(use_county_totals = TRUE, size_basis = "industry", cbp = cbp, cbp_levels = 4:6, cbp_weight = 1),
    "+ county totals + CBP 4-6 digit, half weight, no CBP caps" =
      list(use_county_totals = TRUE, size_basis = "industry", cbp = cbp, cbp_levels = 4:6, cbp_weight = 0.5,
           cbp_cap_margin = Inf),
    "+ county totals + CBP 4-6 digit, half weight, CBP caps (default)" =
      list(use_county_totals = TRUE, size_basis = "industry", cbp = cbp, cbp_levels = 4:6, cbp_weight = 0.5))
  if (is.null(cbp)) methods <- methods[1:3]

  stats <- function(nm, d) tibble(method = nm, cells = nrow(d),
    total_error_pct = round(100 * sum(abs(d$est - d$truth)) / sum(d$truth), 1),
    median_error_pct = round(100 * median(abs(d$est - d$truth) / d$truth), 1),
    within_25pct = round(100 * mean(abs(d$est - d$truth) <= 0.25 * d$truth), 1),
    correlation = round(cor(d$est, d$truth), 3))
  default_est <- NULL
  out <- map(names(methods), function(nm) {
    m <- methods[[nm]]
    r <- fill_hidden_jobs(qcew, exposed, is_county, cbp = m$cbp, size_basis = m$size_basis,
                          use_county_totals = m$use_county_totals,
                          cbp_levels = m$cbp_levels %||% 3:6, cbp_weight = m$cbp_weight %||% 0.5,
                          cbp_cap_margin = m$cbp_cap_margin %||% 2,
                          hide = test, hide_parent_levels = hide_parent_levels,
                          cell_level = cell_level)
    est <- r$cells |> filter(test) |> select(area_fips, industry_code, est = emp)
    d <- test |> left_join(est, by = c("area_fips", "industry_code")) |> mutate(est = replace_na(est, 0))
    if (str_detect(nm, "default") || is.null(cbp)) default_est <<- d
    stats(nm, d)
  }) |> list_rbind()
  # CBP as the main source: its 6-digit figure where published, 0 where it
  # drops the cell (< 3 establishments); and CBP where published, else ours
  if (!is.null(cbp)) {
    c6 <- cbp |> filter(nchar(naics) == cell_level) |> select(area_fips = county_fips, industry_code = naics, cbp = emp)
    d <- test |> left_join(c6, by = c("area_fips", "industry_code"))
    out <- bind_rows(out,
      stats("CBP alone (0 where CBP doesn't publish)", d |> mutate(est = replace_na(cbp, 0))),
      stats("CBP where published, else default", d |> left_join(default_est |> select(area_fips, industry_code, def = est),
                                                                 by = c("area_fips", "industry_code")) |>
              mutate(est = coalesce(cbp, def))))
    attr(out, "cbp_published_share") <- mean(!is.na(d$cbp))
  }
  # Cell-level results of the default method (true and estimated jobs), for
  # error ranges
  if (return_cells) attr(out, "cells") <- default_est
  out
}

#' County Business Patterns, county x 4- to 6-digit NAICS employment.
#'
#' Reads the Census flat file if present (cbp23co.zip or cbp23co.txt from
#' https://www2.census.gov/programs-surveys/cbp/datasets/2023/cbp23co.zip),
#' otherwise calls the Census API (needs CENSUS_API_KEY) one state at a time.
#' The result is cached to `cache` so later runs don't download again.
#' Returns county_fips, naics (2-6 digits; "31" = all manufacturing), emp, estabs. CBP publishes a cell only if it has
#' 3+ establishments, so missing rows mean "not published", not zero.
read_cbp_county <- function(year = 2023, dir = ".", cache = file.path(dir, sprintf("cbp%d_county_naics.csv", year)),
                            states = NULL, key = Sys.getenv("CENSUS_API_KEY")) {
  if (file.exists(cache)) {
    return(read_csv(cache, col_types = cols(county_fips = "c", naics = "c", emp = "d", estabs = "d")))
  }
  yy <- sprintf("%02d", year %% 100)
  flat <- c(file.path(dir, sprintf("cbp%sco.zip", yy)), file.path(dir, sprintf("cbp%sco.txt", yy)))
  flat <- flat[file.exists(flat)]
  if (length(flat)) {
    d <- read_csv(flat[1], col_types = cols(.default = "c"), progress = FALSE)
    names(d) <- tolower(names(d))
    out <- d |>
      mutate(naics = str_remove_all(naics, "[-/]")) |>
      filter(str_detect(naics, "^\\d{2,6}$")) |>
      transmute(county_fips = paste0(str_pad(fipstate, 2, pad = "0"), str_pad(fipscty, 3, pad = "0")),
                naics, emp = as.numeric(emp), estabs = as.numeric(est))
  } else {
    if (key == "") stop("No CBP file in ", dir, " and no CENSUS_API_KEY set. Download ",
                        sprintf("https://www2.census.gov/programs-surveys/cbp/datasets/%d/cbp%sco.zip", year, yy),
                        " into ", dir, " or set the key.")
    if (is.null(states)) states <- sprintf("%02d", setdiff(c(1:56), c(3, 7, 14, 43, 52)))
    # CBP's industry variable is NAICS2017 for 2017-2023 releases; try newer names too
    fetch <- function(st, var) {
      u <- sprintf("https://api.census.gov/data/%d/cbp?get=%s,EMP,ESTAB&for=county:*&in=state:%s&key=%s",
                   year, var, st, key)
      r <- tryCatch(jsonlite::fromJSON(u), error = function(e) NULL)
      if (is.null(r) || nrow(r) < 2) return(NULL)
      as_tibble(r[-1, , drop = FALSE], .name_repair = ~ r[1, ])
    }
    var <- NULL
    for (v in c("NAICS2017", "NAICS2022")) if (!is.null(fetch(states[1], v))) { var <- v; break }
    if (is.null(var)) stop("CBP API call failed for ", year, " (checked NAICS2017 and NAICS2022).")
    out <- map(states, \(st) { Sys.sleep(0.2); fetch(st, var) }, .progress = TRUE) |> list_rbind() |>
      rename(code = all_of(var)) |>
      filter(str_detect(code, "^\\d{2,6}$")) |>
      transmute(county_fips = paste0(state, county), naics = code,
                emp = as.numeric(EMP), estabs = as.numeric(ESTAB))
  }
  # If several rows per cell came back (e.g. size classes), the total is the largest
  out <- out |> filter(!is.na(emp), emp > 0, !str_ends(county_fips, "999")) |>
    group_by(county_fips, naics) |> slice_max(emp, n = 1, with_ties = FALSE) |> ungroup()
  write_csv(out, cache)
  out
}
