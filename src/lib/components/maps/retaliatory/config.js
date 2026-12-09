// Configuration for the U.S. counties map of Canada's counter-tariffs
// (/mt/retaliatory). Experimental: not linked from the site nav yet.
//
// Mirror of the Canadian direct-exposure map (../exposure/config.js), using the
// same map engine (AreaMap), colours and legend. The data come from
// analysis/retaliatory/counter_tariff_exposure.Rmd:
//
//   static/tiles/retaliatory/us-counties.pmtiles   county shapes (FIPS code only)
//   static/data/retaliatory/counties.json          values per county, joined on FIPS
//
// Lookup columns (fractions for percents, 0.01 = 1%):
//   <list>_pct, <list>_jobs           export-weighted exposure (Canada-page method)
//   <list>_pct_max, <list>_jobs_max   upper bound: every job in an exposed industry
//   <list>_imputed                    share of <list>_jobs filled in from state totals
//   <list>_bus_pct, <list>_bus        businesses: establishments in exposed industries
//   <list>_home_pct, <list>_home      export-weighted exposed jobs by where the workers live (LODES)
//   all_emp, all_estabs, all_res      all jobs, establishments (2024), jobs held by residents (LODES)
//   rep_margin                        2024 presidential margin
// where <list> is a LISTS code: sep26 (all goods) or sep26_<sector> (one sector).
import { base } from '$app/paths';
import { GRADUATED_COLOURS, formatCount } from '../exposure/config.js';

// Sector values are often a few hundredths of a percent: two decimals below 1%
export const formatPercent = (v) => {
	const a = Math.abs(v);
	if (a > 0 && a < 0.00005) return '<0.01%';
	return `${(a * 100).toFixed(a < 0.01 ? 2 : 1)}%`;
};
export { formatCount };

// Legend ticks: up to two decimals for small percents (0.25%), as integers for counts
const formatBreak = (metric) => (b) =>
	metric === 'percent' ? `${+(b * 100).toFixed(2)}%` : b.toLocaleString('en-CA');

export const UPDATED = 'December 2026';

// Dropdown order = array order. `code` is the column prefix in counties.json.
// Sectors are groups of HS chapters, set in the R script (step 1).
// `breaks` overrides the layer's legend breaks (see LAYERS) for that list. Sector
// breaks are set from the December 2026 run (county 50th/75th/90th/97th
// percentiles, rounded); the R script prints new suggestions at the end of step 8.
const AS_OF = 'September 8, 2026';
export const LISTS = [
	{
		code: 'sep26',
		label: 'All goods subject to tariffs (effective September 8, 2026)',
		short: 'All goods',
		subject: "Canada's counter-tariffs",
		asOf: AS_OF
	},
	{
		code: 'sep26_autos',
		label: 'Motor vehicles and parts',
		short: 'Motor vehicles',
		subject: "Canada's counter-tariffs on motor vehicles and parts",
		note: 'HS chapter 87.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.0005, 0.001, 0.0025, 0.005], count: [5, 25, 100, 500] },
			upper: { percent: [0.005, 0.01, 0.025, 0.05], count: [50, 200, 500, 2500] },
			business: { percent: [0.0005, 0.001, 0.0025, 0.005], count: [1, 3, 5, 10] }
		}
	},
	{
		code: 'sep26_steel',
		label: 'Steel',
		short: 'Steel',
		subject: "Canada's counter-tariffs on steel and steel products",
		note: 'HS chapters 72–73: iron and steel, and articles of iron or steel.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.001, 0.0025, 0.005, 0.01], count: [10, 50, 200, 1000] },
			upper: { percent: [0.01, 0.02, 0.03, 0.05], count: [50, 250, 1000, 2500] },
			business: { percent: [0.001, 0.0025, 0.005, 0.01], count: [2, 5, 25, 100] }
		}
	},
	{
		code: 'sep26_alum',
		label: 'Aluminum',
		short: 'Aluminum',
		subject: "Canada's counter-tariffs on aluminum and aluminum products",
		note: 'HS chapter 76.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.0001, 0.0005, 0.001, 0.0025], count: [2, 10, 50, 200] },
			upper: { percent: [0.0025, 0.005, 0.01, 0.025], count: [25, 200, 500, 2000] },
			business: { percent: [0.001, 0.0025, 0.005, 0.0075], count: [1, 5, 10, 50] }
		}
	},
	{
		code: 'sep26_mach',
		label: 'Machinery, appliances and electrical',
		short: 'Machinery',
		subject: "Canada's counter-tariffs on machinery, appliances and electrical goods",
		note: 'HS chapters 84–86: machinery, household appliances, electrical equipment and rail equipment.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.0002, 0.0005, 0.001, 0.0025], count: [2, 10, 25, 100] },
			upper: { percent: [0.01, 0.02, 0.03, 0.05], count: [100, 250, 1000, 2500] },
			business: { percent: [0.001, 0.0025, 0.005, 0.01], count: [2, 5, 25, 100] }
		}
	},
	{
		code: 'sep26_wood',
		label: 'Wood and paper',
		short: 'Wood and paper',
		subject: "Canada's counter-tariffs on wood and paper products",
		note: 'HS chapters 44, 47–49: wood, pulp, paper and printed products.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.0005, 0.001, 0.002, 0.005], count: [5, 20, 50, 250] },
			upper: { percent: [0.005, 0.01, 0.02, 0.05], count: [50, 200, 500, 1000] },
			business: { percent: [0.001, 0.0025, 0.005, 0.01], count: [2, 5, 25, 50] }
		}
	},
	{
		code: 'sep26_other',
		label: 'Food, clothing and other goods',
		short: 'Food, clothing, other',
		subject: "Canada's counter-tariffs on food, clothing and other goods",
		note: 'All other tariffed products: dairy and food, clothing and carpets, cosmetics, plastics, tools, furniture, toys and more.',
		asOf: AS_OF,
		breaks: {
			weighted: { percent: [0.001, 0.002, 0.005, 0.01], count: [10, 50, 100, 500] },
			upper: { percent: [0.01, 0.02, 0.03, 0.05], count: [100, 500, 1000, 5000] },
			business: { percent: [0.0025, 0.005, 0.01, 0.015], count: [5, 10, 50, 200] }
		}
	}
];

export const GEOGRAPHIES = {
	county: {
		label: 'Counties',
		tiles: `${base}/tiles/retaliatory/us-counties.pmtiles`,
		sourceLayer: 'counties',
		idField: 'area_fips',
		data: `${base}/data/retaliatory/counties.json`,
		linePaint: {
			'line-color': '#808080',
			'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.3, 10, 1.5],
			'line-opacity': 0.3
		}
	}
};

// Contiguous U.S. on load; the re-centre button returns here.
export const US_VIEW = { center: [-96, 38.5], zoom: 3.4, minZoom: 1, maxZoom: 11.9, pitch: 5 };

// What to colour the map by, in toggle order (exposed jobs first, as the Canadian
// map leads with its main measure). `breaks` are for all goods; sectors use the
// list's own breaks (LISTS) or else `sectorBreaks`. Jobs breaks: 4 class breaks ->
// 5 classes, set from the December 2026 run so each class holds a few hundred counties.
export const LAYERS = [
	{
		value: 'weighted',
		label: 'Employees (work)',
		lead: { percent: 'Estimated % of employees (by work location)', count: 'Estimated number of employees (by work location)' },
		unit: { percent: '% of employees (work)', count: 'employees (work)' },
		suffix: { percent: '_pct', count: '_jobs' },
		breaks: { percent: [0.0025, 0.005, 0.01, 0.02], count: [25, 100, 500, 2000] }
	},
	{
		value: 'home',
		label: 'Employees (home)',
		lead: { percent: 'Estimated % of employees (by home)', count: 'Estimated number of employees (by home)' },
		unit: { percent: '% of employees (home)', count: 'employees (home)' },
		suffix: { percent: '_home_pct', count: '_home' },
		// same scale as by work location; sectors use the lists' `weighted` breaks
		breaksFrom: 'weighted',
		breaks: { percent: [0.0025, 0.005, 0.01, 0.02], count: [25, 100, 500, 2000] }
	},
	{
		value: 'upper',
		label: 'Upper bound',
		lead: { percent: 'Upper bound: % of employees (by work location)', count: 'Upper bound: number of employees (by work location)' },
		unit: { percent: '% of employees (work)', count: 'employees (work)' },
		suffix: { percent: '_pct_max', count: '_jobs_max' },
		breaks: { percent: [0.01, 0.025, 0.05, 0.1], count: [100, 500, 2500, 10000] }
	},
	{
		value: 'business',
		label: 'Businesses',
		lead: { percent: '% of businesses', count: 'Number of businesses' },
		unit: { percent: '% of businesses', count: 'number of businesses' },
		suffix: { percent: '_bus_pct', count: '_bus' },
		breaks: { percent: [0.01, 0.015, 0.02, 0.03], count: [10, 25, 100, 500] }
	},
	{
		value: 'politics',
		label: '2024 vote',
		column: 'rep_margin',
		// split at 0 (no neutral class): D+20+, D 0-20, R 0-20, R 20-50, R+50+
		breaks: [-0.2, 0, 0.2, 0.5]
	}
];

export const METRICS = [
	{ value: 'percent', label: 'Percent' },
	{ value: 'count', label: 'Total' }
];

// Democratic blue | Republican red, darker = wider margin
export const POLITICS_COLOURS = ['#0055A4', '#6b9bd6', '#ec8a8a', '#E81B23', '#9b0a10'];

// Circle sizes for the Total view. Smaller than the Canadian map's
// (GRADUATED_SIZES = [5, 9, 15, 24, 34]): at national zoom only the two largest
// classes are drawn, and U.S. metros sit much closer together.
export const US_SIZES = [5, 9, 13, 17, 23];

export const DEFAULTS = {
	list: LISTS[0].code,
	layer: 'weighted',
	metric: 'percent',
	// side-by-side comparison (map B)
	compare: 'off',
	list2: LISTS[0].code,
	layer2: 'upper',
	metric2: 'percent'
};

export const COMPARE = [
	{ value: 'off', label: 'One map' },
	{ value: 'on', label: 'Side by side' }
];

const margin = (v) => (Math.abs(v) < 0.0005 ? 'Even' : `${v > 0 ? 'R' : 'D'}+${(Math.abs(v) * 100).toFixed(1)}`);

/** Resolve the UI selection to everything the map + legend need. */
export function resolveSelection({ list, layer, metric }) {
	const l = LISTS.find((x) => x.code === list) ?? LISTS[0];
	const lay = LAYERS.find((x) => x.value === layer) ?? LAYERS[0];

	if (lay.value === 'politics') {
		return {
			list: l,
			layer: lay,
			label: '2024 presidential vote',
			description: '2024 presidential election margin (Republican minus Democratic share of the vote)',
			format: (v) => (v == null ? 'No data' : margin(v)),
			formatBreak: (b) => (b === 0 ? 'Even' : `${b > 0 ? 'R' : 'D'}+${Math.round(Math.abs(b) * 100)}`),
			view: { geo: 'county', mode: 'fill', column: lay.column, breaks: lay.breaks, colours: POLITICS_COLOURS, sizes: US_SIZES }
		};
	}

	const isPercent = metric === 'percent';
	const key = isPercent ? 'percent' : 'count';
	return {
		list: l,
		layer: lay,
		label: `${lay.label} · ${lay.unit[key]} · ${l.short}`,
		description: `${lay.lead[key]} directly exposed to ${l.subject} (as of ${l.asOf})`,
		format: (v) => (v == null ? 'No data' : isPercent ? formatPercent(v) : formatCount(v)),
		formatBreak: formatBreak(metric),
		view: {
			geo: 'county',
			mode: isPercent ? 'fill' : 'circle',
			column: `${l.code}${lay.suffix[key]}`,
			breaks: (l.breaks?.[lay.breaksFrom ?? lay.value] ?? (l.code !== LISTS[0].code ? lay.sectorBreaks : null) ?? lay.breaks)[key],
			colours: GRADUATED_COLOURS,
			sizes: US_SIZES
		}
	};
}
