<!--
	6-digit vs 4-digit industry detail for the counter-tariff exposure map,
	side by side. Goods, display and hidden jobs (with estimates / published
	only) apply to both maps; each map has its own industry detail. One legend:
	both maps share the same scale. State is mirrored to the URL, e.g.
	/mt/retaliatory/naics?estimates=pub
-->
<script>
	import MapPage from '../MapPage.svelte';
	import ToggleGroup from '../ToggleGroup.svelte';
	import { root } from '$lib/site/paths.js';
	import { syncUrlState } from '$lib/utils/urlState.svelte.js';
	import { onMount } from 'svelte';
	import { UPDATED, US_VIEW, formatCount, formatPercent } from './config.js';
	import { COMPARE, DEFAULTS, DETAILS, ESTIMATES, GEOGRAPHIES, LISTS, METRICS, derive, resolveSelection } from './naicsConfig.js';

	let sel = $state({ ...DEFAULTS });
	const details = { values: DETAILS.map((d) => d.value) };
	syncUrlState(
		sel,
		{
			compare: { values: COMPARE.map((c) => c.value) },
			list: { values: LISTS.map((l) => l.code) },
			metric: { values: METRICS.map((m) => m.value) },
			estimates: { values: ESTIMATES.map((e) => e.value) },
			detail: details,
			detail2: details
		},
		DEFAULTS
	);

	const selection = $derived(resolveSelection(sel));
	const selectionB = $derived(resolveSelection({ ...sel, detail: sel.detail2 }));
	const comparing = $derived(sel.compare === 'on');
	const compare = $derived(
		comparing
			? {
					view: selectionB.view,
					format: selectionB.format,
					description: selectionB.description,
					formatBreak: selectionB.formatBreak,
					label: selectionB.label
				}
			: null
	);

	// summary stats

	//null state
	let naicsData = $state(null);
	
	//async funcftion for getting the county data
	onMount(async () => {
		naicsData = await (await fetch(GEOGRAPHIES.county.data)).json();
	});

	function stats(detail) {
		if (!naicsData) return null;
		const key = `${detail}_${sel.list}_${sel.estimates}`;
		const jobs = naicsData.cols[`${key}_jobs`] ?? [];
		const all = (naicsData.cols[`${key}_pct`] ?? []).filter((v) => v != null);
		const pct = all.filter((v) => v > 0).sort((a, b) => a - b);   // counties with data only
		const q = (p) => (pct.length ? pct[Math.min(pct.length - 1, Math.floor(p * pct.length))] : null);
		return {
			naics: detail.slice(1),
			total: jobs.reduce((s, v) => s + (v ?? 0), 0),
			exposed: pct.filter((v) => v > 0).length,
			zero: all.filter((v) => v === 0).length,
			median: q(0.5),
			p90: q(0.9),
			max: pct.at(-1)
		};
	}
	const statsA = $derived(stats(sel.detail));
	const statsB = $derived(comparing ? stats(sel.detail2) : null);

	$inspect(sel.detail, sel.detail2);
</script>

{#snippet statLine(tag, s)}
	<p>
		{#if tag}<span class="side-tag">{tag}</span>{/if}
		NAICS{s.naics} -
		<b>{formatCount(Math.round(s.total))}</b> exposed jobs · {s.exposed.toLocaleString('en-CA')} counties exposed,
		{s.zero.toLocaleString('en-CA')} {sel.estimates === 'pub' ? 'with no published data' : 'at 0%'} · median county
		{formatPercent(s.median)}, 90th percentile {formatPercent(s.p90)}, max {formatPercent(s.max)}
	</p>
{/snippet}

<MapPage
	title="Counter-tariff exposure: 6-digit vs 4-digit industries"
	geographies={GEOGRAPHIES}
	view={selection.view}
	format={selection.format}
	description={selection.description}
	formatBreak={selection.formatBreak}
	label={selection.label}
	{compare}
	sharedLegend
	{derive}
	initialView={US_VIEW}
	searchCountries="us"
	basemapOptions={{ cities: 'populated-places-us.geojson', censusDivisions: false }}
>
	{#snippet byline()}
<p><i>Experimental methods comparison of employees (work) by 4 and 6 digit NAICS industries.
	QCEW 2024 for published jobs only. QCEW totals helped by CBP for hidden/suppressed jobs estimates. </i></p>	{/snippet}

	
	{#snippet controls()}

		{#if statsA}
			<div class="stats">
				{@render statLine(comparing ? 'A' : '', statsA)}
				{#if statsB}{@render statLine('B', statsB)}{/if}
			</div>
		{/if}

		<label class="control-label" for="naics-list">Goods:</label>
		<select id="naics-list" bind:value={sel.list}>
			{#each LISTS as l (l.code)}
				<option value={l.code}>{l.label}</option>
			{/each}
		</select>

		<p class="control-label">Hidden jobs (both maps):</p>
		<ToggleGroup label="Hidden jobs" options={ESTIMATES} bind:value={sel.estimates} />

		<p class="control-label">Industry detail:</p>
		<div class="row">
			{#if comparing}<span class="side-tag">A</span>{/if}
			<ToggleGroup label="Industry detail, map A" options={DETAILS} bind:value={sel.detail} />
		</div>
		{#if comparing}
			<div class="row">
				<span class="side-tag">B</span>
				<ToggleGroup label="Industry detail, map B" options={DETAILS} bind:value={sel.detail2} />
			</div>
		{/if}

		<div class="pair">
			<div>
				<p class="control-label">Display:</p>
				<ToggleGroup label="Display" options={METRICS} bind:value={sel.metric} />
			</div>
			<div>
				<p class="control-label">Maps:</p>
				<ToggleGroup label="Compare" options={COMPARE} bind:value={sel.compare} />
			</div>
		</div>
	{/snippet}

	{#snippet notes()}
		<p>
			A methods check for the <a href="{root}/retaliatory">counter-tariff exposure map</a>: employees (by work
			location) in industries that make tariffed goods, weighted by the industry's tariffed exports to Canada ÷ its
			exports to the world.
		</p>
		<ul>
			<li>
				<b>Industry detail.</b> <b>6-digit</b> (the main map) weights each detailed industry, e.g. motor homes.
				<b>4-digit</b> weights whole industry groups, e.g. motor vehicle bodies and trailers, averaging tariffed and
				untariffed industries.
			</li>
			<li>
				<b>Hidden jobs.</b> <b>With estimates</b> fills in county jobs the Bureau of Labor Statistics withholds, as on
				the main map; white counties (0%) have no business in any exposed industry. <b>Published only</b> uses no
				estimates: every county without published exposed jobs is grey.
			</li>
		</ul>
	{/snippet}
</MapPage>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 6px;
	}

	.row :global(> :last-child) {
		flex: 1;
	}

	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}

	.side-tag {
		display: inline-block;
		min-width: 18px;
		padding: 0 4px;
		border-radius: 3px;
		background: var(--brandDarkBlue);
		color: var(--brandWhite);
		font-family: OpenSansBold, sans-serif;
		font-size: 12px;
		line-height: 18px;
		text-align: center;
	}

	.stats {
		margin: -6px 0 0px;
		font-size: 8px;
		line-height: 0.5;
		color: var(--brandGray70, #4d4d4d);
	}

	.stats p {
		margin: 0 0 2px;
		font-size: 12px;
		line-height: 0.8;
	}
</style>
