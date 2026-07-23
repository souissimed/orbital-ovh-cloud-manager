<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '$lib/components/Icon.svelte';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const formatter = new Intl.DateTimeFormat('fr-FR', {
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
</script>

<svelte:head><title>Vue d’ensemble — Orbital</title></svelte:head>

<section class="page-heading">
	<div>
		<p class="eyebrow">Centre de commande</p>
		<h1 class="page-title">Vue d’ensemble</h1>
		<p class="page-subtitle">
			Surveillez vos connexions OVH et la santé de votre patrimoine DNS depuis un seul point de
			contrôle.
		</p>
	</div>
	<a class="button primary" href={resolve(data.demoMode ? '/dns' : '/applications')}
		><Icon name={data.demoMode ? 'globe' : 'plus'} size={17} />
		{data.demoMode ? 'Explorer les zones DNS' : 'Connecter une application'}</a
	>
</section>

<section class="stats" aria-label="Indicateurs principaux">
	<article>
		<div class="stat-head"><span>Applications</span><Icon name="cloud" size={18} /></div>
		<strong>{data.stats.applications.toString().padStart(2, '0')}</strong>
		<p><i></i>{data.stats.connected} connexion(s) disponible(s)</p>
	</article>
	<article>
		<div class="stat-head"><span>Zones DNS</span><Icon name="globe" size={18} /></div>
		<strong>{data.stats.zones.toString().padStart(2, '0')}</strong>
		<p><i></i>{data.stats.dnssec} zone(s) avec DNSSEC</p>
	</article>
	<article>
		<div class="stat-head"><span>Enregistrements</span><Icon name="record" size={18} /></div>
		<strong>{data.stats.records.toString().padStart(2, '0')}</strong>
		<p><i></i>Configuration centralisée</p>
	</article>
	<article class="health">
		<div class="stat-head"><span>Santé globale</span><Icon name="activity" size={18} /></div>
		<strong>{data.stats.health === 'operational' ? 'OK' : 'À vérifier'}</strong>
		<p>
			<i class:warning={data.stats.health !== 'operational'}></i>{data.stats.health ===
			'operational'
				? 'Toutes les connexions répondent'
				: 'Une connexion requiert votre attention'}
		</p>
	</article>
</section>

<section class="dashboard-grid">
	<div class="surface resource-panel">
		<div class="panel-title">
			<div>
				<p class="eyebrow">Ressources</p>
				<h2>Zones surveillées</h2>
			</div>
			<a href={resolve('/dns')}>Tout afficher <Icon name="arrow" size={15} /></a>
		</div>
		{#if data.zones.length}
			<div class="zone-list">
				{#each data.zones.slice(0, 4) as zone (zone.id)}
					<a href={resolve('/dns')}
						><span class="zone-icon"><Icon name="globe" size={18} /></span>
						<div>
							<strong>{zone.zoneName}</strong><small
								>{zone.records.length} enregistrement(s) · {zone.providerMode}</small
							>
						</div>
						<span class="status {zone.status}">{zone.status}</span><Icon
							name="chevron"
							size={16}
						/></a
					>
				{/each}
			</div>
		{:else}<div class="mini-empty">Aucune zone DNS configurée.</div>{/if}
	</div>

	<div class="surface activity-panel">
		<div class="panel-title">
			<div>
				<p class="eyebrow">Journal</p>
				<h2>Activité récente</h2>
			</div>
			<span class="live"><i></i> EN DIRECT</span>
		</div>
		{#if data.recentActivity.length}
			<ol>
				{#each data.recentActivity as item (item.id)}<li>
						<span></span>
						<div>
							<strong>{item.action}</strong>
							<p>{item.resourceName} {item.detail ? `— ${item.detail}` : ''}</p>
							<time datetime={item.createdAt.toISOString()}>{formatter.format(item.createdAt)}</time
							>
						</div>
					</li>{/each}
			</ol>
		{:else}<div class="mini-empty">Les événements apparaîtront ici.</div>{/if}
	</div>
</section>

<style>
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1px;
		background: var(--line);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
		margin-bottom: 1.2rem;
	}
	.stats article {
		background: #0c1824;
		padding: 1.35rem 1.4rem;
		min-height: 165px;
		position: relative;
	}
	.stats article::after {
		content: '';
		position: absolute;
		inset: auto 1.4rem 0;
		height: 2px;
		background: linear-gradient(90deg, var(--cyan), transparent);
		opacity: 0.45;
	}
	.stat-head {
		display: flex;
		justify-content: space-between;
		color: #71869a;
		font: 600 0.67rem var(--mono);
		letter-spacing: 0.07em;
		text-transform: uppercase;
	}
	.stat-head :global(svg) {
		color: #536b80;
	}
	.stats strong {
		display: block;
		font: 600 2.65rem/1 var(--mono);
		letter-spacing: -0.08em;
		margin: 1.3rem 0 0.75rem;
	}
	.stats p {
		font-size: 0.69rem;
		color: var(--muted);
		margin: 0;
	}
	.stats p i {
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--lime);
		margin-right: 0.45rem;
		box-shadow: 0 0 8px var(--lime);
	}
	.stats p i.warning {
		background: #ffb45e;
		box-shadow: 0 0 8px #ffb45e;
	}
	.health > strong {
		font-size: 2rem;
		letter-spacing: -0.04em;
	}
	.stats .health::after {
		background: linear-gradient(90deg, var(--lime), transparent);
	}
	.dashboard-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.45fr) minmax(330px, 0.8fr);
		gap: 1.2rem;
	}
	.resource-panel,
	.activity-panel {
		padding: 1.4rem;
	}
	.panel-title {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.1rem;
	}
	.panel-title h2 {
		font-size: 1.12rem;
		margin: 0;
	}
	.panel-title .eyebrow {
		font-size: 0.58rem;
		margin-bottom: 0.35rem;
	}
	.panel-title > a {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		color: var(--cyan);
		font-size: 0.72rem;
	}
	.live {
		font: 600 0.58rem var(--mono);
		color: var(--lime);
		letter-spacing: 0.08em;
	}
	.live i {
		display: inline-block;
		width: 5px;
		height: 5px;
		background: var(--lime);
		border-radius: 50%;
		margin-right: 0.35rem;
		box-shadow: 0 0 7px var(--lime);
	}
	.zone-list {
		display: grid;
	}
	.zone-list > a {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.9rem;
		padding: 1rem 0.2rem;
		border-top: 1px solid var(--line);
		transition:
			padding 0.18s ease,
			background 0.18s ease;
	}
	.zone-list > a:hover {
		padding-left: 0.6rem;
		padding-right: 0.6rem;
		background: rgba(255, 255, 255, 0.02);
	}
	.zone-icon {
		width: 38px;
		height: 38px;
		display: grid;
		place-items: center;
		border: 1px solid var(--line);
		border-radius: 10px;
		color: var(--cyan);
		background: var(--cyan-soft);
	}
	.zone-list div {
		display: grid;
		gap: 0.25rem;
	}
	.zone-list strong {
		font-size: 0.82rem;
	}
	.zone-list small {
		color: var(--faint);
		font: 500 0.62rem var(--mono);
	}
	.zone-list > a > :global(svg) {
		color: var(--faint);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		position: relative;
		display: grid;
		grid-template-columns: 14px 1fr;
		gap: 0.7rem;
		padding: 0 0 1.25rem;
	}
	li:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 3px;
		top: 11px;
		bottom: 0;
		width: 1px;
		background: var(--line);
	}
	li > span {
		width: 7px;
		height: 7px;
		border: 2px solid var(--cyan);
		border-radius: 50%;
		margin-top: 0.25rem;
		background: #0d1925;
		z-index: 1;
	}
	li div {
		min-width: 0;
	}
	li strong {
		font-size: 0.76rem;
	}
	li p {
		color: var(--muted);
		font-size: 0.7rem;
		line-height: 1.45;
		margin: 0.25rem 0;
	}
	li time {
		color: var(--faint);
		font: 500 0.58rem var(--mono);
		text-transform: uppercase;
	}
	.mini-empty {
		display: grid;
		place-items: center;
		min-height: 180px;
		border-top: 1px solid var(--line);
		color: var(--faint);
		font-size: 0.78rem;
	}
	@media (max-width: 1100px) {
		.stats {
			grid-template-columns: repeat(2, 1fr);
		}
		.dashboard-grid {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 560px) {
		.stats {
			grid-template-columns: 1fr;
		}
		.stats article {
			min-height: 140px;
		}
		.zone-list > a {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}
		.zone-list .status {
			display: none;
		}
	}
</style>
