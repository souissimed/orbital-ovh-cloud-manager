<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import type { ActionData, PageData } from './$types';
	let { data, form }: { data: PageData; form: ActionData } = $props();
	let modal = $state<HTMLDialogElement>();
	let editing = $state<PageData['applications'][number] | null>(null);
	let search = $state('');
	let filtered = $derived(
		data.applications.filter((item) =>
			`${item.name} ${item.description} ${item.serviceName}`
				.toLowerCase()
				.includes(search.toLowerCase())
		)
	);
	function openCreate() {
		editing = null;
		modal?.showModal();
	}
	function openEdit(item: PageData['applications'][number]) {
		editing = item;
		modal?.showModal();
	}
	const date = new Intl.DateTimeFormat('fr-FR', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	});
</script>

<svelte:head><title>Applications OVH — Orbital</title></svelte:head>
<section class="page-heading">
	<div>
		<p class="eyebrow">Accès fournisseur</p>
		<h1 class="page-title">Applications OVH</h1>
		<p class="page-subtitle">
			Gérez les profils d’accès à l’API. Les secrets restent chiffrés sur le serveur et ne sont
			jamais exposés dans l’interface.
		</p>
	</div>
	{#if !data.demoMode}<button class="button primary" onclick={openCreate}
			><Icon name="plus" size={17} /> Ajouter une application</button
		>{/if}
</section>
{#if data.demoMode}<p class="demo-notice">
		<Icon name="shield" size={16} /> Mode public : les clés OVH sont fictives et leur saisie est désactivée.
	</p>{/if}
{#if form?.message}<p
		class:form-success={form.success}
		class:form-error={!form.success}
		role="status"
	>
		{form.message}
	</p>{/if}

<div class="toolbar">
	<div class="search">
		<Icon name="search" size={17} /><label class="sr-only" for="app-search">Rechercher</label><input
			id="app-search"
			bind:value={search}
			placeholder="Rechercher une application…"
		/>
	</div>
	<span>{filtered.length.toString().padStart(2, '0')} PROFIL(S)</span>
</div>

{#if filtered.length}
	<section class="app-grid">
		{#each filtered as item (item.id)}
			<article class="app-card">
				<div class="card-top">
					<span class="app-icon"><Icon name="cloud" /></span><span class="status {item.status}"
						>{item.status === 'demo' ? 'démo' : item.status}</span
					>
				</div>
				<h2>{item.name}</h2>
				<p class="description">{item.description || 'Aucune description.'}</p>
				<dl>
					<div>
						<dt>Point d’accès</dt>
						<dd>{item.endpoint}</dd>
					</div>
					<div>
						<dt>Service</dt>
						<dd>{item.serviceName || '—'}</dd>
					</div>
					<div>
						<dt>Application key</dt>
						<dd>{item.applicationKeyMasked}</dd>
					</div>
					<div>
						<dt>Consumer key</dt>
						<dd>{item.consumerKeyMasked}</dd>
					</div>
				</dl>
				<div class="card-meta">
					<span>Mis à jour {date.format(item.updatedAt)}</span><span
						>{item.lastCheckedAt
							? `Vérifié ${date.format(item.lastCheckedAt)}`
							: 'Non vérifié'}</span
					>
				</div>
				<div class="card-actions">
					<form method="POST" action="?/verify" use:enhance>
						<input type="hidden" name="id" value={item.id} /><button
							class="button small"
							type="submit"><Icon name="shield" size={14} /> Vérifier</button
						>
					</form>
					<form method="POST" action="?/sync" use:enhance>
						<input type="hidden" name="id" value={item.id} /><button
							class="button small"
							type="submit"><Icon name="refresh" size={14} /> Synchroniser</button
						>
					</form>
					{#if !data.demoMode}<button
							class="icon-button"
							aria-label={`Modifier ${item.name}`}
							onclick={() => openEdit(item)}><Icon name="edit" size={15} /></button
						>
						<form
							method="POST"
							action="?/delete"
							use:enhance
							onsubmit={(event) => {
								if (!confirm(`Supprimer ${item.name} ?`)) event.preventDefault();
							}}
						>
							<input type="hidden" name="id" value={item.id} /><button
								class="icon-button danger-icon"
								aria-label={`Supprimer ${item.name}`}><Icon name="trash" size={15} /></button
							>
						</form>{/if}
				</div>
			</article>
		{/each}
		{#if !data.demoMode}<button class="add-card" onclick={openCreate}
				><span><Icon name="plus" /></span><strong>Nouvelle connexion</strong><small
					>Ajouter des identifiants OVHcloud</small
				></button
			>{/if}
	</section>
{:else}
	<div class="empty-state">
		<div>
			<span class="empty-icon"><Icon name="cloud" /></span>
			<h2>Aucune application trouvée</h2>
			<p>Créez un profil d’accès à l’API OVHcloud pour commencer à synchroniser vos ressources.</p>
			{#if !data.demoMode}<button class="button primary" onclick={openCreate}
					><Icon name="plus" size={16} /> Ajouter une application</button
				>{/if}
		</div>
	</div>
{/if}

{#if !data.demoMode}<dialog class="modal" bind:this={modal} onclose={() => (editing = null)}>
		<div class="modal-header">
			<div>
				<h2>{editing ? 'Modifier l’application' : 'Nouvelle application OVH'}</h2>
				<p>Les trois clés sont stockées côté serveur.</p>
			</div>
			<button class="icon-button" aria-label="Fermer" onclick={() => modal?.close()}
				><Icon name="close" size={17} /></button
			>
		</div>
		<form
			method="POST"
			action={editing ? '?/update' : '?/create'}
			use:enhance={() => {
				return async ({ update, result }) => {
					await update();
					if (result.type === 'success') modal?.close();
				};
			}}
			class="modal-body"
		>
			{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
			<div class="form-grid">
				<div class="field">
					<label for="app-name">Nom</label><input
						id="app-name"
						name="name"
						value={editing?.name ?? ''}
						placeholder="Production OVH"
						required
					/>
				</div>
				<div class="field">
					<label for="endpoint">Point d’accès</label><select
						id="endpoint"
						name="endpoint"
						value={editing?.endpoint ?? 'ovh-eu'}
						><option value="ovh-eu">OVH Europe</option><option value="ovh-ca">OVH Canada</option
						><option value="ovh-us">OVH US</option></select
					>
				</div>
				<div class="field wide">
					<label for="description">Description</label><textarea
						id="description"
						name="description"
						placeholder="Rôle de cette connexion…">{editing?.description ?? ''}</textarea
					>
				</div>
				<div class="field">
					<label for="service-name">Service name</label><input
						id="service-name"
						name="serviceName"
						value={editing?.serviceName ?? ''}
						placeholder="huxium-prod"
					/>
				</div>
				<div class="field">
					<label for="application-key">Application key</label><input
						id="application-key"
						name="applicationKey"
						value={editing?.applicationKey ?? ''}
						autocomplete="off"
						required
					/>
				</div>
				<div class="field">
					<label for="application-secret">Application secret</label><input
						id="application-secret"
						name="applicationSecret"
						type="password"
						autocomplete="new-password"
						placeholder={editing ? 'Laisser vide pour conserver' : '••••••••••••'}
						required={!editing}
					/>
				</div>
				<div class="field">
					<label for="consumer-key">Consumer key</label><input
						id="consumer-key"
						name="consumerKey"
						type="password"
						autocomplete="new-password"
						placeholder={editing ? 'Laisser vide pour conserver' : '••••••••••••'}
						required={!editing}
					/>
				</div>
			</div>
			<div class="form-actions">
				<button class="button" type="button" onclick={() => modal?.close()}>Annuler</button><button
					class="button primary"
					type="submit">{editing ? 'Enregistrer' : 'Ajouter l’application'}</button
				>
			</div>
		</form>
	</dialog>{/if}

<style>
	.toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1rem;
	}
	.demo-notice {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		margin: -0.25rem 0 1rem;
		padding: 0.8rem 0.9rem;
		border: 1px solid rgba(182, 243, 107, 0.24);
		border-radius: 10px;
		background: rgba(182, 243, 107, 0.06);
		color: #c8dfa9;
		font-size: 0.74rem;
	}
	.toolbar > span {
		font: 600 0.62rem var(--mono);
		color: var(--faint);
		letter-spacing: 0.08em;
	}
	.search {
		width: min(380px, 100%);
		display: flex;
		align-items: center;
		gap: 0.6rem;
		border: 1px solid var(--line);
		background: var(--panel);
		border-radius: 10px;
		padding: 0 0.8rem;
		color: var(--faint);
	}
	.search input {
		width: 100%;
		height: 42px;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--ink);
		font-size: 0.8rem;
	}
	.app-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
	}
	.app-card,
	.add-card {
		min-height: 375px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--panel);
		padding: 1.35rem;
	}
	.app-card {
		display: flex;
		flex-direction: column;
	}
	.card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.app-icon {
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border: 1px solid rgba(69, 214, 232, 0.2);
		border-radius: 12px;
		background: var(--cyan-soft);
		color: var(--cyan);
	}
	.app-card h2 {
		font-size: 1.12rem;
		margin: 1.2rem 0 0.4rem;
		letter-spacing: -0.025em;
	}
	.description {
		color: var(--muted);
		font-size: 0.76rem;
		line-height: 1.55;
		margin: 0 0 1.25rem;
		min-height: 2.4rem;
	}
	.app-card dl {
		margin: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		border-top: 1px solid var(--line);
	}
	.app-card dl div {
		min-width: 0;
		padding: 0.75rem 0.3rem;
		border-bottom: 1px solid var(--line);
	}
	.app-card dt {
		color: var(--faint);
		font: 500 0.57rem var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		margin-bottom: 0.28rem;
	}
	.app-card dd {
		margin: 0;
		color: #b9c8d6;
		font: 500 0.65rem var(--mono);
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.card-meta {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		color: var(--faint);
		font-size: 0.58rem;
		margin: auto 0 0.85rem;
		padding-top: 1rem;
	}
	.card-actions {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		border-top: 1px solid var(--line);
		padding-top: 0.85rem;
	}
	.card-actions form {
		display: flex;
	}
	.danger-icon {
		color: #ffaaa6;
	}
	.add-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		color: var(--muted);
		cursor: pointer;
		border-style: dashed;
		transition: 0.18s ease;
	}
	.add-card:hover {
		border-color: rgba(69, 214, 232, 0.45);
		background: var(--cyan-soft);
		color: var(--ink);
	}
	.add-card > span {
		width: 48px;
		height: 48px;
		border: 1px solid var(--line-strong);
		border-radius: 13px;
		display: grid;
		place-items: center;
		color: var(--cyan);
		margin-bottom: 1rem;
	}
	.add-card strong {
		font-size: 0.88rem;
	}
	.add-card small {
		color: var(--faint);
		margin-top: 0.35rem;
	}
	.empty-icon {
		margin: auto;
	}
	@media (max-width: 1200px) {
		.app-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 680px) {
		.app-grid {
			grid-template-columns: 1fr;
		}
		.toolbar {
			align-items: stretch;
			flex-direction: column;
		}
		.app-card,
		.add-card {
			min-height: 350px;
		}
		.card-actions {
			flex-wrap: wrap;
		}
	}
</style>
