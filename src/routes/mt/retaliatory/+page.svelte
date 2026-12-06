<script>
	import Seo from '$lib/components/post/Seo.svelte';
	import RetaliatoryMap from '$lib/components/maps/retaliatory/RetaliatoryMap.svelte';
</script>

<Seo
	title="Mapping U.S. exposure to Canada's counter-tariffs"
	description="Experimental map of U.S. jobs, by county, in industries that make goods subject to Canada's counter-tariffs."
/>

<svelte:head>
	<!-- experimental page: keep it out of search engines until it's published -->
	<meta name="robots" content="noindex" />
</svelte:head>

<RetaliatoryMap />
