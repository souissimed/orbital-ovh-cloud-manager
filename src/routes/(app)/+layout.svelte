<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '$lib/components/Icon.svelte';
	import type { LayoutData } from './$types';
	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();
	let open = $state(false);
	const nav = [
		{ href: '/dashboard', label: 'Vue d’ensemble', icon: 'grid' },
		{ href: '/applications', label: 'Applications OVH', icon: 'cloud' },
		{ href: '/dns', label: 'Zones DNS', icon: 'globe' }
	] as const;
	let initials = $derived(
		data.user.name
			.split(/\s+/)
			.map((part) => part[0])
			.join('')
			.slice(0, 2)
			.toUpperCase()
	);
</script>

<div class="app-shell">
	<aside class:open>
		<a class="logo" href={resolve('/dashboard')} aria-label="Orbital accueil"
			><span>O</span>
			<div><b>ORBITAL</b><small>Cloud operations</small></div></a
		>
		<nav aria-label="Navigation principale">
			<p>Console</p>
			{#each nav as item (item.href)}
				<a
					href={resolve(item.href)}
					class:active={page.url.pathname.startsWith(item.href)}
					onclick={() => (open = false)}
					><Icon name={item.icon} size={18} /><span>{item.label}</span
					>{#if page.url.pathname.startsWith(item.href)}<i></i>{/if}</a
				>
			{/each}
		</nav>
		<div class="sidebar-foot">
			<div class="region"><span><i></i> OVH Europe</span><small>EU-WEST · en ligne</small></div>
			<form method="POST" action="/logout">
				<button type="submit"><Icon name="logout" size={17} /> Déconnexion</button>
			</form>
		</div>
	</aside>
	{#if open}<button class="scrim" aria-label="Fermer le menu" onclick={() => (open = false)}
		></button>{/if}
	<div class="workspace">
		<header>
			<button class="mobile-menu" aria-label="Ouvrir le menu" onclick={() => (open = true)}
				><Icon name="menu" /></button
			>
			<div class="crumb">
				<span>OVH CLOUD</span><i>/</i><strong
					>{nav.find((item) => page.url.pathname.startsWith(item.href))?.label ?? 'Console'}</strong
				>
			</div>
			<div class="user">
				<div>
					<strong>{data.user.name}</strong><small
						>{data.demoMode ? 'Démo publique' : 'DevSecOps'}</small
					>
				</div>
				<span>{initials}</span>
			</div>
		</header>
		<main>{@render children()}</main>
	</div>
</div>

<style>
	.app-shell {
		min-height: 100vh;
		display: grid;
		grid-template-columns: 245px minmax(0, 1fr);
		background:
			radial-gradient(circle at 90% -10%, rgba(69, 214, 232, 0.055), transparent 28%), #071019;
	}
	aside {
		position: sticky;
		top: 0;
		height: 100vh;
		padding: 1.4rem 1rem;
		display: flex;
		flex-direction: column;
		border-right: 1px solid var(--line);
		background: rgba(8, 18, 27, 0.92);
		backdrop-filter: blur(18px);
		z-index: 20;
	}
	.logo {
		display: flex;
		align-items: center;
		gap: 0.8rem;
		padding: 0.45rem 0.65rem;
		margin-bottom: 3rem;
	}
	.logo > span {
		width: 36px;
		height: 36px;
		display: grid;
		place-items: center;
		transform: rotate(45deg);
		border: 1px solid rgba(69, 214, 232, 0.4);
		color: var(--cyan);
		font: 700 0.95rem var(--mono);
	}
	.logo > span::first-letter {
		transform: rotate(-45deg);
	}
	.logo div {
		display: grid;
	}
	.logo b {
		font: 700 0.78rem var(--mono);
		letter-spacing: 0.16em;
	}
	.logo small {
		color: var(--faint);
		font-size: 0.58rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		margin-top: 0.15rem;
	}
	nav p {
		padding: 0 0.8rem;
		color: #52677b;
		font: 600 0.6rem var(--mono);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		margin: 0 0 0.7rem;
	}
	nav a {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 44px;
		padding: 0.65rem 0.8rem;
		border-radius: 9px;
		color: #7f94aa;
		font-size: 0.82rem;
		font-weight: 600;
		margin: 0.2rem 0;
		transition: 0.17s ease;
	}
	nav a:hover {
		color: #dfeaf5;
		background: rgba(255, 255, 255, 0.035);
	}
	nav a.active {
		color: var(--ink);
		background: var(--cyan-soft);
	}
	nav a.active :global(svg) {
		color: var(--cyan);
	}
	nav a i {
		position: absolute;
		right: -1rem;
		width: 2px;
		height: 20px;
		background: var(--cyan);
		box-shadow: 0 0 14px var(--cyan);
	}
	.sidebar-foot {
		margin-top: auto;
		border-top: 1px solid var(--line);
		padding: 0.9rem 0.45rem 0;
	}
	.region {
		display: grid;
		gap: 0.28rem;
		padding: 0.6rem 0.4rem 0.85rem;
	}
	.region span {
		font: 600 0.68rem var(--mono);
		color: #a7b8c8;
	}
	.region span i {
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--lime);
		box-shadow: 0 0 9px var(--lime);
		margin-right: 0.38rem;
	}
	.region small {
		font: 500 0.58rem var(--mono);
		color: var(--faint);
		margin-left: 1rem;
	}
	.sidebar-foot form button {
		width: 100%;
		border: 0;
		background: transparent;
		color: #73879a;
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.7rem 0.45rem;
		cursor: pointer;
		font-size: 0.78rem;
	}
	.sidebar-foot form button:hover {
		color: #ffaaa6;
	}
	.workspace {
		min-width: 0;
	}
	.workspace > header {
		height: 74px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 clamp(1.2rem, 3vw, 3rem);
		border-bottom: 1px solid var(--line);
		background: rgba(7, 16, 25, 0.78);
		backdrop-filter: blur(16px);
		position: sticky;
		top: 0;
		z-index: 15;
	}
	.crumb {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		font: 600 0.65rem var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.crumb span {
		color: var(--cyan);
	}
	.crumb i {
		color: #415568;
	}
	.crumb strong {
		color: #8497aa;
	}
	.user {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		text-align: right;
	}
	.user div {
		display: grid;
	}
	.user strong {
		font-size: 0.74rem;
	}
	.user small {
		font: 500 0.6rem var(--mono);
		color: var(--faint);
		text-transform: uppercase;
	}
	.user > span {
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: var(--lime);
		color: #11200a;
		display: grid;
		place-items: center;
		font: 750 0.68rem var(--mono);
	}
	main {
		padding: clamp(1.5rem, 4vw, 3.5rem);
		max-width: 1600px;
		margin: 0 auto;
	}
	.mobile-menu {
		display: none;
		border: 0;
		background: transparent;
		padding: 0.4rem;
	}
	.scrim {
		display: none;
	}
	@media (max-width: 850px) {
		.app-shell {
			grid-template-columns: 1fr;
		}
		aside {
			position: fixed;
			left: 0;
			transform: translateX(-101%);
			width: 245px;
			transition: transform 0.22s ease;
		}
		aside.open {
			transform: translateX(0);
		}
		.scrim {
			display: block;
			position: fixed;
			inset: 0;
			border: 0;
			background: rgba(0, 0, 0, 0.58);
			z-index: 19;
		}
		.mobile-menu {
			display: grid;
		}
		.crumb {
			display: none;
		}
		.workspace > header {
			padding: 0 1rem;
		}
		.user div {
			display: none;
		}
		main {
			padding: 1.4rem 1rem;
		}
	}
</style>
