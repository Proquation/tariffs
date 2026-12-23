<!--
	6-digit vs 4-digit industry detail for the counter-tariff exposure map,
	side by side, each with or without estimates for hidden QCEW cells.
	State is mirrored to the URL, e.g.
	/mt/retaliatory/naics?detail2=n6&estimates2=pub   (6-digit with vs without estimates)
-->
<script>
	import MapPage from '../MapPage.svelte';
	import ToggleGroup from '../ToggleGroup.svelte';
	import { root } from '$lib/site/paths.js';
	import { syncUrlState } from '$lib/utils/urlState.svelte.js';
	import { UPDATED, US_VIEW } from './config.js';
	import { COMPARE, DEFAULTS, DETAILS, ESTIMATES, GEOGRAPHIES, LISTS, METRICS, derive, resolveSelection } from './naicsConfig.js';

	let sel = $state({ ...DEFAULTS });
	const details = { values: DETAILS.map((d) => d.value) };
	const estimates = { values: ESTIMATES.map((e) => e.value) };
	syncUrlState(
		sel,
		{
			compare: { values: COMPARE.map((c) => c.value) },
			list: { values: LISTS.map((l) => l.code) },
			metric: { values: METRICS.map((m) => m.value) },
			detail: details,
			estimates: estimates,
			detail2: details,
			estimates2: estimates
		},
		DEFAULTS
	);

	// Both maps show the same goods and display; each has its own detail and estimates.
	const sideA = {
		get detail() { return sel.detail; }, set detail(v) { sel.detail = v; },
		get estimates() { return sel.estimates; }, set estimates(v) { sel.estimates = v; }
	};
	const sideB = {
		get detail() { return sel.detail2; }, set detail(v) { sel.detail2 = v; },
		get estimates() { return sel.estimates2; }, set estimates(v) { sel.estimates2 = v; }
	};

	const selection = $derived(resolveSelection(sel));
	const selectionB = $derived(
		resolveSelection({ list: sel.list, metric: sel.metric, detail: sel.detail2, estimates: sel.estimates2 })
	);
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
</script>

{#snippet pickers(side)}
	<p class="control-label">Industry detail:</p>
	<ToggleGroup label="Industry detail" options={DETAILS} bind:value={side.detail} />
	<p class="control-label">Hidden jobs:</p>
	<ToggleGroup label="Hidden jobs" options={ESTIMATES} bind:value={side.estimates} />
{/snippet}

<MapPage
	title="U.S. exposure to Canada's counter-tariffs: 6-digit vs 4-digit industries"
	geographies={GEOGRAPHIES}
	view={selection.view}
	format={selection.format}
	description={selection.description}
	formatBreak={selection.formatBreak}
	label={selection.label}
	{compare}
	{derive}
	initialView={US_VIEW}
	searchCountries="us"
	basemapOptions={{ cities: 'populated-places-us.geojson', censusDivisions: false }}
>
	{#snippet byline()}
		<p>
			<i>Experimental methods comparison, not for publication. Data updated {UPDATED}.</i>
		</p>
	{/snippet}

	{#snippet controls()}
		<p class="control-label">Compare two views:</p>
		<ToggleGroup label="Compare" options={COMPARE} bind:value={sel.compare} />

		<label class="control-label" for="naics-list">Select the goods subject to Canada's counter-tariffs:</label>
		<select id="naics-list" bind:value={sel.list}>
			{#each LISTS as l (l.code)}
				<option value={l.code}>{l.label}</option>
			{/each}
		</select>

		<p class="control-label">Choose how to display employees (work):</p>
		<ToggleGroup label="Display" options={METRICS} bind:value={sel.metric} />

		{#if comparing}
			<h3 class="side-heading"><span class="side-tag">A</span> <span class="wide">Left</span><span class="narrow">Top</span> map</h3>
			{@render pickers(sideA)}
			<h3 class="side-heading"><span class="side-tag">B</span> <span class="wide">Right</span><span class="narrow">Bottom</span> map</h3>
			{@render pickers(sideB)}
		{:else}
			{@render pickers(sideA)}
		{/if}
	{/snippet}

	{#snippet notes()}
		<p>
			A methods check for the <a href="{root}/retaliatory">counter-tariff exposure map</a>. Both maps show employees
			(by work location) in industries that make tariffed goods, weighted by the industry's tariffed exports to Canada
			÷ its exports to the world. They differ in two ways:
		</p>
		<ul>
			<li>
				<b>Industry detail.</b> <b>6-digit</b> (the main map) weights each detailed industry, e.g. motor homes.
				<b>4-digit</b> weights whole industry groups, e.g. motor vehicle bodies and trailers, so the weight is averaged
				over tariffed and untariffed industries in the group. Fewer county figures are hidden at 4 digits.
			</li>
			<li>
				<b>Hidden jobs.</b> The U.S. Bureau of Labor Statistics withholds employment for many small county
				industries. <b>With estimates</b> fills them in (from establishment counts, state and county totals and County
				Business Patterns), as on the main map. <b>Published only</b> counts them as zero: the lowest possible value,
				not a better one. On "With estimates" maps, white counties (0%) have no business in any exposed industry. "Published only"
			maps use no estimates at all: every county without published exposed jobs is grey (no published data).
			</li>
		</ul>
		<p>
			Suggested comparisons: 6-digit vs 4-digit (with estimates) for the effect of industry detail; one detail with vs
			without estimates for how much of each county's value is estimated. All four versions share one colour scale.
		</p>
	{/snippet}
</MapPage>

<style>
	.side-heading {
		margin: 22px 0 0;
		padding-top: 10px;
		border-top: 1px dashed var(--brandGray);
		font-size: 18px;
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
		vertical-align: 2px;
	}

	.narrow {
		display: none;
	}

	@media (max-width: 840px) {
		.wide {
			display: none;
		}
		.narrow {
			display: inline;
		}
	}
</style>
