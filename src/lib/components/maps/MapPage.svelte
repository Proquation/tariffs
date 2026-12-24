<!--
	Full-height map page: side panel (title, byline, controls, legend, hover
	readout, notes) + AreaMap. Each map supplies its content as snippets and its
	data through `geographies` / `view` / `derive`; everything else is shared.

	Snippet content is styled through the `.panel-body :global(...)` rules below, so
	maps get consistent labels, selects, notes etc. without repeating CSS. The site
	footer sits after .panel-body, at the end of the panel's scroll, so
	those rules don't reach it.

	Optional side-by-side comparison: pass `compare` = { view, format, description,
	formatBreak, label } (and `label` for the main map). A second map opens next to
	the first (below it on narrow screens) on the same geography, with the cameras
	kept in sync and the hover readout showing both values.
-->
<script>
	import AreaMap from './AreaMap.svelte';
	import Legend from './Legend.svelte';
	import Footer from '$lib/components/layout/Footer.svelte';

	let {
		title,
		geographies,
		view,
		/** (value|null) => string, for the tooltip and hover readout */
		format,
		/** optional computed columns, see AreaMap */
		derive = null,
		/** text above the legend */
		description = '',
		/** legend tick formatter */
		formatBreak,
		byline,
		controls,
		notes,
		/** optional starting view, see AreaMap (default: Canada) */
		initialView = undefined,
		/** optional address-search countries, see AreaMap (default: Canada) */
		searchCountries = undefined,
		/** optional basemap options, see AreaMap */
		basemapOptions = undefined,
		/** short name of the main map, shown on it in comparison mode */
		label = '',
		/** optional second map: { view, format, description, formatBreak, label } */
		compare = null,
		/** comparison mode: both maps share one scale, so show a single legend
		 *  (the main map's description and legend, without the A/B labels) */
		sharedLegend = false
	} = $props();

	let hovered = $state(null);
	let hoveredB = $state(null);
	let mapA = $state();
	let mapB = $state();

	// Comparison: the area under the pointer on one map is highlighted on the other
	$effect(() => {
		const h = hovered;
		if (compare) mapB?.highlight(h?.id ?? null, h);
	});
	$effect(() => {
		const h = hoveredB;
		if (compare) mapA?.highlight(h?.id ?? null, h);
	});

	// Comparison readout: the area under the pointer (on either map) and its value on both
	const readout = $derived.by(() => {
		if (!compare) return null;
		const h = hovered ?? hoveredB;
		if (!h) return null;
		const a = hovered ?? mapA?.lookup(h.id);
		const b = hoveredB ?? mapB?.lookup(h.id);
		return { name: h.name, a: format(a?.value ?? null), b: compare.format(b?.value ?? null) };
	});
</script>

<div class="layout">
	<aside class="panel">
		<div class="panel-body">
			<h1>{title}</h1>
			{#if byline}<div class="byline">{@render byline()}</div>{/if}

			<section class="controls">
				{@render controls()}
			</section>

			<section class="legend">
				{#if compare && !sharedLegend}<p class="map-tag"><span class="tag">A</span> {label}</p>{/if}
				<p class="description">{description}</p>
				<Legend mode={view.mode} breaks={view.breaks} colours={view.colours} sizes={view.sizes} {formatBreak} noDataLabel={view.noDataLabel} zeroColour={view.zeroColour} zeroLabel={view.zeroLabel} />
			</section>

			{#if compare}
				{#if !sharedLegend}
				<section class="legend">
					<p class="map-tag"><span class="tag">B</span> {compare.label}</p>
					<p class="description">{compare.description}</p>
					<Legend mode={compare.view.mode} breaks={compare.view.breaks} colours={compare.view.colours} sizes={compare.view.sizes} formatBreak={compare.formatBreak} noDataLabel={compare.view.noDataLabel} zeroColour={compare.view.zeroColour} zeroLabel={compare.view.zeroLabel} />
				</section>
				{/if}

				<p class="hovered" aria-live="polite">
					<i>Hovered area</i>:
					{#if readout}
						{#if readout.name}{readout.name}{/if}
						<br /><span class="tag">A</span> <strong>{readout.a}</strong>
						<br /><span class="tag">B</span> <strong>{readout.b}</strong>
					{:else}
						hover over either map to see both values
					{/if}
				</p>
			{:else}
				<p class="hovered" aria-live="polite">
					<i>Hovered area</i>:
					{#if hovered}
						{#if hovered.name}{`${hovered.name}: `}{/if}<strong>{format(hovered.value)}</strong>
					{:else}
						hover over the map to see values
					{/if}
				</p>
			{/if}

			{#if notes}<section class="notes">{@render notes()}</section>{/if}
		</div>

		<!-- site footer at the end of the panel: only seen when the panel is scrolled to the bottom -->
		<Footer />
	</aside>

	<div class="map" class:split={!!compare}>
		<div class="pane">
			<AreaMap
				bind:this={mapA}
				{geographies}
				{view}
				{format}
				{derive}
				{initialView}
				{searchCountries}
				{basemapOptions}
				oncamera={compare ? (c) => mapB?.setCamera(c) : null}
				bind:hovered
			/>
			{#if compare}<div class="pane-label"><span class="tag">A</span> {label}</div>{/if}
		</div>
		{#if compare}
			<div class="pane">
				<AreaMap
					bind:this={mapB}
					{geographies}
					view={compare.view}
					format={compare.format}
					{derive}
					{initialView}
					{searchCountries}
					{basemapOptions}
					oncamera={(c) => mapA?.setCamera(c)}
					onready={() => mapB?.setCamera(mapA?.getCamera())}
					bind:hovered={hoveredB}
				/>
				<div class="pane-label"><span class="tag">B</span> {compare.label}</div>
			</div>
		{/if}
	</div>
</div>

<style>
	.layout {
		display: flex;
		height: calc(100dvh - var(--header-height));
		overflow: hidden;
	}

	.panel {
		flex: 0 0 450px;
		height: 100%;
		overflow-y: auto;
		box-sizing: border-box;
		padding: 0;
		background: var(--brandWhite);
		border-right: 1px solid var(--brandDarkBlue);
		/* the footer at the end of the panel: it lays itself out by its own (narrow) width */
		--footer-gap: 40px;
	}

	/* panel content; padding here (not on .panel) so the footer runs edge to edge */
	.panel-body {
		padding: 20px;
	}

	.map {
		flex: 1;
		min-width: 0;
		height: 100%;
		display: flex;
	}

	.pane {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		height: 100%;
	}

	.map.split .pane + .pane {
		border-left: 2px solid var(--brandDarkBlue);
	}

	/* which map is which, bottom centre (search is top left, controls top right) */
	.pane-label {
		position: absolute;
		bottom: 28px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 2;
		max-width: calc(100% - 20px);
		padding: 3px 10px;
		border: 1px solid var(--brandGray);
		border-radius: 4px;
		background: rgba(255, 255, 255, 0.92);
		font-family: OpenSans, sans-serif;
		font-size: 13px;
		line-height: 18px;
		color: var(--brandGray90);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		pointer-events: none;
	}

	.tag {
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

	.map-tag {
		margin: 12px 0 0;
		font-family: TradeGothicBold, sans-serif;
		font-size: 16px;
	}

	@media (max-width: 840px) {
		.layout {
			flex-direction: column;
		}
		.map {
			order: -1;
			flex: 0 0 50dvh;
			border-bottom: 1px solid var(--brandDarkBlue);
		}
		/* comparison: maps stacked, a bit taller in total */
		.map.split {
			flex-basis: 64dvh;
			flex-direction: column;
		}
		.map.split .pane + .pane {
			border-left: none;
			border-top: 2px solid var(--brandDarkBlue);
		}
		.panel {
			flex: 1 1 auto;
			width: 100%;
			border-right: none;
		}
	}

	h1 {
		margin-top: 4px;
		font-size: 28px;
		line-height: 36px;
	}

	.byline :global(p) {
		font-size: 14px;
		line-height: 20px;
		margin-top: 20px;
	}

	.controls {
		border-top: 1px solid var(--brandGray);
		padding-top: 5px;
	}

	.panel-body :global(.control-label) {
		display: block;
		margin: 14px 0 8px;
		padding: 0;
		font-family: SourceSerif, serif;
		font-size: 16px;
		line-height: 22px;
		color: var(--brandGray90);
	}

	.panel-body :global(select) {
		width: 100%;
		padding: 8px 10px;
		border: 1px solid var(--brandGray);
		border-radius: 5px;
		background: var(--brandWhite);
		font-family: TradeGothicBold, sans-serif;
		font-size: 16px;
		color: var(--brandGray90);
		cursor: pointer;
	}

	.panel-body :global(select:hover),
	.panel-body :global(select:focus) {
		border-color: var(--brandMedBlue);
	}

	/* explanatory note under a control (e.g. tariff or scenario description) */
	.panel-body :global(.control-note) {
		margin: 8px 0 0;
		padding: 4px 10px;
		border-left: 3px solid var(--brandLightBlue);
		background-color: #f7f9fb;
		font-size: 13px;
		line-height: 18px;
	}

	.panel-body :global(.summary) {
		font-size: 15px;
		line-height: 21px;
	}

	.legend {
		margin-top: 20px;
		border-top: 1px solid var(--brandGray);
	}

	.description {
		font-size: 16px;
		line-height: 22px;
	}

	.hovered {
		margin-top: 10px;
		padding-bottom: 20px;
		border-bottom: 1px solid var(--brandGray);
		font-size: 16px;
	}

	.notes :global(p),
	.notes :global(li) {
		font-size: 14px;
		line-height: 20px;
	}

	.notes :global(li) {
		padding-bottom: 4px;
	}

	.notes :global(h2) {
		font-size: 18px;
		margin-top: 20px;
	}

	.panel-body :global(a) {
		color: var(--brandBlack);
		text-decoration: underline;
	}

	.panel-body :global(a:hover) {
		color: var(--brandMedGreen);
	}
</style>
