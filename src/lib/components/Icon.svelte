<script lang="ts">
	type IconName =
		| 'grid'
		| 'cloud'
		| 'globe'
		| 'activity'
		| 'plus'
		| 'arrow'
		| 'shield'
		| 'server'
		| 'key'
		| 'refresh'
		| 'edit'
		| 'trash'
		| 'close'
		| 'logout'
		| 'search'
		| 'chevron'
		| 'check'
		| 'menu'
		| 'record'
		| 'copy';

	let {
		name,
		size = 20,
		strokeWidth = 1.8
	}: { name: IconName; size?: number; strokeWidth?: number } = $props();

	const paths: Record<IconName, string[]> = {
		grid: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
		cloud: ['M17.5 19H6a4 4 0 0 1-.6-7.96A6.5 6.5 0 0 1 18 9.5h.5a4.5 4.5 0 0 1-1 9.5Z'],
		globe: [
			'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z',
			'M3.6 9h16.8M3.6 15h16.8M12 3c2.2 2.46 3.3 5.46 3.3 9S14.2 18.54 12 21c-2.2-2.46-3.3-5.46-3.3-9S9.8 5.46 12 3Z'
		],
		activity: ['M3 12h4l2.2-6 4.1 12 2.2-6H21'],
		plus: ['M12 5v14M5 12h14'],
		arrow: ['M5 12h14M13 6l6 6-6 6'],
		shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z', 'm9 12 2 2 4-4'],
		server: ['M4 4h16v6H4zM4 14h16v6H4z', 'M8 7h.01M8 17h.01'],
		key: ['M21 2 19 4m-7.6 7.6a5 5 0 1 1-7.07 7.07 5 5 0 0 1 7.07-7.07ZM14 9l2 2 3-3-2-2'],
		refresh: ['M20 11a8 8 0 0 0-14.9-3M4 4v5h5M4 13a8 8 0 0 0 14.9 3M20 20v-5h-5'],
		edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z'],
		trash: ['M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5'],
		close: ['M6 6l12 12M18 6 6 18'],
		logout: ['M10 17l5-5-5-5M15 12H3M14 3h6v18h-6'],
		search: ['m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z'],
		chevron: ['m9 18 6-6-6-6'],
		check: ['m5 12 4 4L19 6'],
		menu: ['M4 7h16M4 12h16M4 17h16'],
		record: ['M5 5h14v14H5z', 'M9 9h6v6H9z'],
		copy: ['M8 8h11v11H8z', 'M5 16H4V5h11v1']
	};
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={strokeWidth}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#each paths[name] as path (path)}<path d={path}></path>{/each}
</svg>
