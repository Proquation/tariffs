<!--
	U.S. metropolitan area (MSA) rankings by exposure to Canada's counter-tariffs:
	data + controls for RankedBarChart. The U.S. counterpart of CmaRankingChart.

	Metro values are summed from the county lookup used by the map
	(static/data/retaliatory/counties.json) with the metro membership in
	msa.json, so the rankings always match the map:
	    metro jobs = sum of county jobs; metro % = metro jobs / metro all jobs.
-->
<script>
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { scaleLinear } from 'd3';
	import RankedBarChart from '../RankedBarChart.svelte';
	import ToggleGroup from '$lib/components/maps/ToggleGroup.svelte';
	import { GRADUATED_COLOURS } from '$lib/components/maps/exposure/config.js';
	import { LISTS, formatPercent } from '$lib/components/maps/retaliatory/config.js';
	import { SCALES } from './config.js';

	// Same measures as the map, minus the vote layer. `total`: the county column the
	// metro percent divides by.
	const MEASURES = [
		{ value: 'weighted', label: 'Employees (work)', col: '_jobs', total: 'all_emp', who: 'Estimated % and number of employees (by work location)' },
		{ value: 'home', label: 'Employees (home)', col: '_home', total: 'all_res', who: 'Estimated % and number of employees (by home)' },
		{ value: 'upper', label: 'Upper bound', col: '_jobs_max', total: 'all_emp', who: 'Upper bound: % and number of employees (by work location)' },
		{ value: 'business', label: 'Businesses', col: '_bus', total: 'all_estabs', who: '% and number of businesses' }
	];
	const RANK_BY = [
		{ value: 'percent', label: 'Percent' },
		{ value: 'count', label: 'Total' }
	];
	// Metro size by number of jobs (QCEW 2024, all ownerships), whatever the measure
	const SIZES = [
		{ value: 'large', label: '500K+', min: 500000, max: Infinity },
		{ value: 'mid', label: '100K–500K', min: 100000, max: 500000 },
		{ value: 'small', label: 'Under 100K', min: 0, max: 100000 }
	];

	let list = $state(LISTS[0].code);
	let measure = $state('weighted');
	let rankBy = $state('count');
	let size = $state('large');
	let scale = $state('linear');

	let metros = $state.raw([]); // [{ id, name, idx: county indices, jobs: all jobs (for the size filter) }]
	let cols = $state.raw(null); // county columns from counties.json
	let loadError = $state('');

	const l = $derived(LISTS.find((x) => x.code === list) ?? LISTS[0]);
	const m = $derived(MEASURES.find((x) => x.value === measure) ?? MEASURES[0]);
	const sz = $derived(SIZES.find((x) => x.value === size) ?? SIZES[0]);

	const rows = $derived.by(() => {
		const values = cols?.[l.code + m.col];
		const totals = cols?.[m.total];
		if (!values || !totals) return [];
		return metros
			.filter((r) => r.jobs >= sz.min && r.jobs < sz.max)
			.map((r) => {
				let sum = 0;
				let all = 0;
				for (const i of r.idx) {
					sum += values[i] ?? 0;
					all += totals[i] ?? 0;
				}
				return { id: r.id, label: r.name, bar: sum, box: all > 0 ? (100 * sum) / all : 0 };
			})
			.sort((a, b) => (rankBy === 'percent' ? b.box - a.box : b.bar - a.bar));
	});

	// Gridlines from the data: 4 round steps up to the largest bar
	const ticks = $derived.by(() => {
		const max = Math.max(1, ...rows.map((r) => r.bar));
		if (scale === 'linear') {
			const t = scaleLinear().domain([0, max]).nice(4).ticks(4);
			return t.at(-1) < max ? [...t, t.at(-1) + (t[1] - t[0])] : t;
		}
		const top = scaleLinear().domain([0, max]).nice(4).domain()[1];
		const round = (v) => Number(v.toPrecision(1));
		return [0, round(top / 100), round(top / 10), round(top / 2), top];
	});

	// Colour classes for the percent box: quintiles of the metros shown, rounded
	const boxBreaks = $derived.by(() => {
		const v = rows.map((r) => r.box).sort((a, b) => a - b);
		if (v.length < 5) return [];
		const round = (x) => (x >= 1 ? Math.round(x * 4) / 4 : Number(x.toPrecision(1)));
		const b = [0.2, 0.4, 0.6, 0.8].map((p) => round(v[Math.floor(p * (v.length - 1))]));
		return b.every((x, i) => i === 0 || x > b[i - 1]) ? b : [];
	});

	onMount(async () => {
		try {
			const [counties, msa] = await Promise.all(
				['counties', 'msa'].map((f) =>
					fetch(`${base}/data/retaliatory/${f}.json`).then((r) => {
						if (!r.ok) throw new Error(`${f}.json: ${r.status}`);
						return r.json();
					})
				)
			);
			const index = new Map(counties.ids.map((id, i) => [id, i]));
			const all = counties.cols.all_emp;
			metros = msa.codes.map((code, k) => {
				const idx = msa.counties[k].map((f) => index.get(f)).filter((i) => i !== undefined);
				return { id: code, name: msa.names[k], idx, jobs: idx.reduce((s, i) => s + (all[i] ?? 0), 0) };
			});
			cols = counties.cols;
		} catch (err) {
			loadError = `Couldn't load chart data (${err.message}).`;
		}
	});
</script>

<RankedBarChart
	{rows}
	{ticks}
	{scale}
	formatTick={(n) => (n >= 1000 ? `${n / 1000}K` : String(n))}
	formatBox={(n) => formatPercent(n / 100)}
	barName="Total"
	boxName="Percent"
	{boxBreaks}
	colours={GRADUATED_COLOURS}
	formatBoxBreak={(b) => `${b}%`}
	description={`${m.who} directly exposed to ${l.subject} (as of ${l.asOf}). Colours: quintiles of the metros shown.`}
	note="Note: metropolitan statistical areas, 2023 delineation (Puerto Rico not included). Pay attention to the scale when interpreting the chart."
	error={loadError}
	ariaLabel="Ranked bar chart of U.S. metropolitan areas"
>
	{#snippet controls()}
		<label class="control-label" for="msa-list">Select the goods subject to Canada's counter-tariffs:</label>
		<select id="msa-list" bind:value={list}>
			{#each LISTS as option (option.code)}
				<option value={option.code}>{option.label}</option>
			{/each}
		</select>
		{#if l.note}<p class="control-note">{l.note}</p>{/if}

		<p class="control-label">Select an indicator:</p>
		<ToggleGroup label="Indicator" options={MEASURES} bind:value={measure} />

		<p class="control-label">Metropolitan areas with jobs:</p>
		<ToggleGroup label="Metro size" options={SIZES} bind:value={size} />

		<p class="control-label">Choose how to rank this indicator:</p>
		<ToggleGroup label="Rank by" options={RANK_BY} bind:value={rankBy} />

		<p class="control-label">Choose the scale you want to use:</p>
		<ToggleGroup label="Scale" options={SCALES} bind:value={scale} />
	{/snippet}
</RankedBarChart>
