<script lang="ts">
	import favicon from '$lib/assets/favicon.svg';
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="manifest" href="/manifest.webmanifest" />
	<meta name="theme-color" content="#071019" />
	<meta name="description" content="Console unifiée de gestion des ressources OVHcloud" />
	<title>Orbital — OVH Cloud Manager</title>
</svelte:head>

{@render children()}
