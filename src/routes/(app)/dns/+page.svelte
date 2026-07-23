<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import type { ActionData, PageData } from './$types';
	let { data, form }: { data: PageData; form: ActionData } = $props();
	let selectedId = $state<string | null>();
	$effect(() => {
		if (!selectedId || !data.zones.some((zone) => zone.id === selectedId)) {
			selectedId =
				data.selectedId && data.zones.some((zone) => zone.id === data.selectedId)
					? data.selectedId
					: data.zones[0]?.id;
		}
	});
	let selected = $derived(data.zones.find((zone) => zone.id === selectedId));
	let query = $state('');
	let filteredRecords = $derived(
		selected?.records.filter((record) =>
			`${record.type} ${record.subDomain} ${record.target}`
				.toLowerCase()
				.includes(query.toLowerCase())
		) ?? []
	);
	let zoneModal: HTMLDialogElement;
	let recordModal: HTMLDialogElement;
	let nameServerModal: HTMLDialogElement;
	let editingZone = $state(false);
	let editingRecord = $state<PageData['zones'][number]['records'][number] | null>(null);
	function openZone(edit = false) {
		editingZone = edit;
		zoneModal.showModal();
	}
	function openRecord(record: typeof editingRecord = null) {
		editingRecord = record;
		recordModal.showModal();
	}
	const date = new Intl.DateTimeFormat('fr-FR', {
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
</script>

<svelte:head><title>Zones DNS — Orbital</title></svelte:head>
<section class="page-heading">
	<div>
		<p class="eyebrow">Infrastructure réseau</p>
		<h1 class="page-title">Zones DNS</h1>
		<p class="page-subtitle">
			Inspectez et modifiez les zones, enregistrements et serveurs de noms associés à vos
			applications.
		</p>
	</div>
	<button class="button primary" onclick={() => openZone(false)}
		><Icon name="plus" size={17} /> Nouvelle zone</button
	>
</section>
{#if form?.message}<p
		class:form-success={form.success}
		class:form-error={!form.success}
		role="status"
	>
		{form.message}
	</p>{/if}

<div class="dns-console surface">
	<aside class="zones-panel">
		<div class="zones-head"><span>Zones actives</span><b>{data.zones.length}</b></div>
		<div class="zone-options">
			{#each data.zones as zone (zone.id)}
				<button class:active={selectedId === zone.id} onclick={() => (selectedId = zone.id)}
					><span><Icon name="globe" size={16} /></span>
					<div><strong>{zone.zoneName}</strong><small>{zone.records.length} entrée(s)</small></div>
					<i class={zone.status}></i></button
				>
			{/each}
		</div>
		<button class="new-zone" onclick={() => openZone(false)}
			><Icon name="plus" size={15} /> Ajouter une zone</button
		>
	</aside>

	<section class="zone-workspace">
		{#if selected}
			<header class="zone-header">
				<div>
					<div class="zone-domain">
						<span><Icon name="globe" /></span>
						<div>
							<p class="eyebrow">Zone sélectionnée</p>
							<h2>{selected.zoneName}</h2>
						</div>
					</div>
					<div class="badges">
						<span class="status {selected.status}">{selected.status}</span><span
							>{selected.providerMode === 'demo' ? 'Inventaire local' : 'OVH live'}</span
						>{#if selected.dnssecSupported}<span class="secure"
								><Icon name="shield" size={12} /> DNSSEC</span
							>{/if}
					</div>
				</div>
				<div class="zone-actions">
					<button class="button small" onclick={() => openZone(true)}
						><Icon name="edit" size={14} /> Paramètres</button
					>
					<form
						method="POST"
						action="?/deleteZone"
						use:enhance
						onsubmit={(e) => {
							if (!confirm(`Supprimer la zone ${selected?.zoneName} ?`)) e.preventDefault();
						}}
					>
						<input type="hidden" name="id" value={selected.id} /><button
							class="icon-button danger-icon"
							aria-label="Supprimer la zone"><Icon name="trash" size={15} /></button
						>
					</form>
				</div>
			</header>

			<div class="zone-metrics">
				<div>
					<span>Dernière mise à jour</span><strong>{date.format(selected.lastUpdate)}</strong>
				</div>
				<div><span>Enregistrements</span><strong>{selected.records.length}</strong></div>
				<div>
					<span>Anycast</span><strong>{selected.hasDnsAnycast ? 'Actif' : 'Standard'}</strong>
				</div>
				<div>
					<span>TTL médian</span><strong
						>{selected.records.length
							? Math.round(
									selected.records.reduce((n, r) => n + r.ttl, 0) / selected.records.length
								)
							: 0}s</strong
					>
				</div>
			</div>

			<div class="records-head">
				<div>
					<p class="eyebrow">Zone file</p>
					<h3>Enregistrements DNS</h3>
				</div>
				<div class="record-tools">
					<div class="record-search">
						<Icon name="search" size={15} /><input
							aria-label="Filtrer les enregistrements"
							bind:value={query}
							placeholder="Filtrer…"
						/>
					</div>
					<button class="button cyan small" onclick={() => openRecord()}
						><Icon name="plus" size={14} /> Ajouter</button
					>
				</div>
			</div>
			<div class="table-wrap">
				<table>
					<thead
						><tr
							><th>Type</th><th>Sous-domaine</th><th>Cible</th><th>TTL</th><th
								><span class="sr-only">Actions</span></th
							></tr
						></thead
					><tbody
						>{#each filteredRecords as record (record.id)}<tr
								><td><b class="record-type">{record.type}</b></td><td class="mono"
									>{record.subDomain || '@'}</td
								><td class="target mono">{record.target}</td><td class="mono">{record.ttl}s</td><td
									><div class="row-actions">
										<button
											class="icon-button"
											aria-label="Modifier l’enregistrement"
											onclick={() => openRecord(record)}><Icon name="edit" size={14} /></button
										>
										<form
											method="POST"
											action="?/deleteRecord"
											use:enhance
											onsubmit={(e) => {
												if (!confirm('Supprimer cet enregistrement ?')) e.preventDefault();
											}}
										>
											<input type="hidden" name="id" value={record.id} /><input
												type="hidden"
												name="zoneId"
												value={selected.id}
											/><button
												class="icon-button danger-icon"
												aria-label="Supprimer l’enregistrement"
												><Icon name="trash" size={14} /></button
											>
										</form>
									</div></td
								></tr
							>{:else}<tr
								><td colspan="5" class="table-empty"
									>Aucun enregistrement ne correspond au filtre.</td
								></tr
							>{/each}</tbody
					>
				</table>
			</div>

			<section class="nameservers">
				<div>
					<p class="eyebrow">Délégation</p>
					<h3>Serveurs de noms</h3>
				</div>
				<div class="ns-list">
					{#each selected.nameServers as ns (ns.id)}<div>
							<Icon name="server" size={15} /><span class="mono">{ns.nameServer}</span>
							<form method="POST" action="?/deleteNameServer" use:enhance>
								<input type="hidden" name="id" value={ns.id} /><input
									type="hidden"
									name="zoneId"
									value={selected.id}
								/><button aria-label={`Supprimer ${ns.nameServer}`}
									><Icon name="close" size={13} /></button
								>
							</form>
						</div>{/each}<button onclick={() => nameServerModal.showModal()}
						><Icon name="plus" size={14} /> Ajouter</button
					>
				</div>
			</section>
		{:else}
			<div class="empty-zone">
				<span><Icon name="globe" size={28} /></span>
				<h2>Aucune zone DNS</h2>
				<p>Ajoutez votre première zone ou synchronisez une application OVH.</p>
				<button class="button primary" onclick={() => openZone(false)}>Créer une zone</button>
			</div>
		{/if}
	</section>
</div>

<dialog class="modal" bind:this={zoneModal}>
	<div class="modal-header">
		<div>
			<h2>{editingZone ? 'Paramètres de la zone' : 'Nouvelle zone DNS'}</h2>
			<p>Crée une zone dans l’inventaire de la console.</p>
		</div>
		<button class="icon-button" aria-label="Fermer" onclick={() => zoneModal.close()}
			><Icon name="close" size={17} /></button
		>
	</div>
	<form
		method="POST"
		action={editingZone ? '?/updateZone' : '?/createZone'}
		use:enhance={() =>
			({ update, result }) => {
				update();
				if (result.type === 'success') zoneModal.close();
			}}
		class="modal-body"
	>
		{#if editingZone && selected}<input type="hidden" name="id" value={selected.id} />{/if}
		<div class="form-grid">
			<div class="field wide">
				<label for="zone-name">Nom de domaine</label><input
					id="zone-name"
					name="zoneName"
					value={editingZone ? selected?.zoneName : ''}
					placeholder="exemple.com"
					required
				/>
			</div>
			<div class="field wide">
				<label for="zone-app">Application OVH associée</label><select
					id="zone-app"
					name="applicationId"
					><option value="">Aucune — inventaire local</option
					>{#each data.applications as app (app.id)}<option
							value={app.id}
							selected={editingZone && selected?.applicationId === app.id}>{app.name}</option
						>{/each}</select
				>
			</div>
			<label class="check"
				><input
					type="checkbox"
					name="dnssecSupported"
					checked={editingZone ? selected?.dnssecSupported : true}
				/><span
					><strong>DNSSEC pris en charge</strong><small>Marquer la zone comme protégée.</small
					></span
				></label
			><label class="check"
				><input
					type="checkbox"
					name="hasDnsAnycast"
					checked={editingZone ? selected?.hasDnsAnycast : false}
				/><span><strong>DNS Anycast</strong><small>Routage global à faible latence.</small></span
				></label
			>
		</div>
		<div class="form-actions">
			<button class="button" type="button" onclick={() => zoneModal.close()}>Annuler</button><button
				class="button primary"
				type="submit">{editingZone ? 'Enregistrer' : 'Créer la zone'}</button
			>
		</div>
	</form>
</dialog>

<dialog class="modal" bind:this={recordModal} onclose={() => (editingRecord = null)}>
	<div class="modal-header">
		<div>
			<h2>{editingRecord ? 'Modifier l’enregistrement' : 'Nouvel enregistrement'}</h2>
			<p>{selected?.zoneName}</p>
		</div>
		<button class="icon-button" aria-label="Fermer" onclick={() => recordModal.close()}
			><Icon name="close" size={17} /></button
		>
	</div>
	<form
		method="POST"
		action={editingRecord ? '?/updateRecord' : '?/createRecord'}
		use:enhance={() =>
			({ update, result }) => {
				update();
				if (result.type === 'success') recordModal.close();
			}}
		class="modal-body"
	>
		<input type="hidden" name="zoneId" value={selected?.id} />{#if editingRecord}<input
				type="hidden"
				name="id"
				value={editingRecord.id}
			/>{/if}
		<div class="form-grid">
			<div class="field">
				<label for="record-type">Type</label><select
					id="record-type"
					name="type"
					value={editingRecord?.type ?? 'A'}
					>{#each ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'CAA'] as type (type)}<option
							value={type}>{type}</option
						>{/each}</select
				>
			</div>
			<div class="field">
				<label for="ttl">TTL</label><input
					id="ttl"
					name="ttl"
					type="number"
					min="60"
					max="86400"
					value={editingRecord?.ttl ?? 3600}
					required
				/>
			</div>
			<div class="field wide">
				<label for="subdomain">Sous-domaine</label><input
					id="subdomain"
					name="subDomain"
					value={editingRecord?.subDomain ?? ''}
					placeholder="@ pour la racine"
				/><span class="field-hint">Laissez vide pour cibler la racine de la zone.</span>
			</div>
			<div class="field wide">
				<label for="target">Cible / valeur</label><textarea
					id="target"
					name="target"
					placeholder="51.38.64.21"
					required>{editingRecord?.target ?? ''}</textarea
				>
			</div>
		</div>
		<div class="form-actions">
			<button class="button" type="button" onclick={() => recordModal.close()}>Annuler</button
			><button class="button primary" type="submit"
				>{editingRecord ? 'Enregistrer' : 'Ajouter'}</button
			>
		</div>
	</form>
</dialog>

<dialog class="modal small-modal" bind:this={nameServerModal}>
	<div class="modal-header">
		<div>
			<h2>Ajouter un serveur de noms</h2>
			<p>{selected?.zoneName}</p>
		</div>
		<button class="icon-button" aria-label="Fermer" onclick={() => nameServerModal.close()}
			><Icon name="close" size={17} /></button
		>
	</div>
	<form
		method="POST"
		action="?/addNameServer"
		use:enhance={() =>
			({ update, result }) => {
				update();
				if (result.type === 'success') nameServerModal.close();
			}}
		class="modal-body"
	>
		<input type="hidden" name="zoneId" value={selected?.id} />
		<div class="field">
			<label for="ns-name">Nom d’hôte</label><input
				id="ns-name"
				name="nameServer"
				placeholder="ns200.anycast.me"
				required
			/>
		</div>
		<div class="form-actions">
			<button class="button" type="button" onclick={() => nameServerModal.close()}>Annuler</button
			><button class="button primary">Ajouter</button>
		</div>
	</form>
</dialog>

<style>
	.dns-console {
		display: grid;
		grid-template-columns: 245px minmax(0, 1fr);
		min-height: 680px;
		overflow: hidden;
	}
	.zones-panel {
		border-right: 1px solid var(--line);
		padding: 1rem;
		display: flex;
		flex-direction: column;
		background: #0a1621;
	}
	.zones-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		color: var(--faint);
		font: 600 0.62rem var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		padding: 0.25rem 0.35rem 1rem;
	}
	.zones-head b {
		font-weight: 600;
		background: rgba(255, 255, 255, 0.05);
		padding: 0.2rem 0.38rem;
		border-radius: 5px;
	}
	.zone-options {
		display: grid;
		gap: 0.35rem;
	}
	.zone-options button {
		width: 100%;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 0.65rem;
		align-items: center;
		text-align: left;
		border: 1px solid transparent;
		background: transparent;
		border-radius: 10px;
		padding: 0.7rem;
		color: var(--muted);
		cursor: pointer;
	}
	.zone-options button:hover {
		background: rgba(255, 255, 255, 0.03);
	}
	.zone-options button.active {
		background: var(--cyan-soft);
		border-color: rgba(69, 214, 232, 0.14);
		color: var(--ink);
	}
	.zone-options button > span {
		width: 30px;
		height: 30px;
		display: grid;
		place-items: center;
		color: var(--cyan);
	}
	.zone-options button div {
		display: grid;
		gap: 0.2rem;
		min-width: 0;
	}
	.zone-options strong {
		font-size: 0.73rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.zone-options small {
		font: 500 0.57rem var(--mono);
		color: var(--faint);
	}
	.zone-options button > i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--faint);
	}
	.zone-options button > i.active {
		background: var(--lime);
	}
	.new-zone {
		margin-top: auto;
		border: 1px dashed var(--line-strong);
		border-radius: 9px;
		background: transparent;
		color: var(--muted);
		padding: 0.7rem;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		font-size: 0.68rem;
		cursor: pointer;
	}
	.new-zone:hover {
		color: var(--cyan);
		border-color: rgba(69, 214, 232, 0.35);
	}
	.zone-workspace {
		min-width: 0;
		padding: 1.5rem;
	}
	.zone-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.4rem;
		border-bottom: 1px solid var(--line);
	}
	.zone-domain {
		display: flex;
		align-items: center;
		gap: 0.8rem;
	}
	.zone-domain > span {
		width: 42px;
		height: 42px;
		display: grid;
		place-items: center;
		border-radius: 11px;
		background: var(--cyan-soft);
		color: var(--cyan);
	}
	.zone-domain h2 {
		margin: 0;
		font: 600 1.2rem var(--mono);
		letter-spacing: -0.03em;
	}
	.zone-domain .eyebrow {
		font-size: 0.55rem;
		margin-bottom: 0.35rem;
	}
	.badges {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		margin-top: 0.75rem;
	}
	.badges > span:not(.status) {
		font: 600 0.55rem var(--mono);
		text-transform: uppercase;
		color: var(--muted);
		border: 1px solid var(--line);
		padding: 0.27rem 0.4rem;
		border-radius: 5px;
	}
	.badges .secure {
		color: var(--lime) !important;
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.zone-actions {
		display: flex;
		gap: 0.45rem;
	}
	.zone-actions form {
		display: flex;
	}
	.danger-icon {
		color: #ffaaa6;
	}
	.zone-metrics {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		border-bottom: 1px solid var(--line);
	}
	.zone-metrics div {
		padding: 1.2rem 1rem;
		border-right: 1px solid var(--line);
		display: grid;
		gap: 0.4rem;
	}
	.zone-metrics div:first-child {
		padding-left: 0;
	}
	.zone-metrics div:last-child {
		border-right: 0;
	}
	.zone-metrics span {
		font: 500 0.56rem var(--mono);
		color: var(--faint);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.zone-metrics strong {
		font: 600 0.74rem var(--mono);
	}
	.records-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		padding: 1.6rem 0 0.8rem;
	}
	.records-head h3,
	.nameservers h3 {
		font-size: 0.95rem;
		margin: 0;
	}
	.records-head .eyebrow,
	.nameservers .eyebrow {
		font-size: 0.55rem;
		margin-bottom: 0.35rem;
	}
	.record-tools {
		display: flex;
		gap: 0.55rem;
	}
	.record-search {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		padding: 0 0.55rem;
		color: var(--faint);
	}
	.record-search input {
		height: 34px;
		width: 130px;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--ink);
		font-size: 0.7rem;
	}
	.table-wrap {
		overflow: auto;
		border: 1px solid var(--line);
		border-radius: 10px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		min-width: 680px;
	}
	th {
		text-align: left;
		color: var(--faint);
		font: 600 0.57rem var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.07em;
		background: #0a1520;
		padding: 0.72rem 0.8rem;
	}
	td {
		padding: 0.7rem 0.8rem;
		border-top: 1px solid var(--line);
		font-size: 0.68rem;
		color: #aabac9;
	}
	tr:hover td {
		background: rgba(255, 255, 255, 0.018);
	}
	.record-type {
		display: inline-grid;
		place-items: center;
		min-width: 42px;
		padding: 0.28rem 0.4rem;
		border-radius: 5px;
		background: var(--cyan-soft);
		color: var(--cyan);
		font: 700 0.6rem var(--mono);
	}
	.target {
		max-width: 330px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.row-actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.3rem;
	}
	.row-actions .icon-button {
		width: 30px;
		height: 30px;
		border: 0;
	}
	.row-actions form {
		display: flex;
	}
	.table-empty {
		text-align: center !important;
		color: var(--faint);
		padding: 2.5rem !important;
	}
	.nameservers {
		display: grid;
		grid-template-columns: 150px 1fr;
		gap: 1rem;
		padding-top: 1.6rem;
	}
	.ns-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.ns-list > div,
	.ns-list > button {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.02);
		padding: 0.55rem 0.65rem;
		color: var(--muted);
		font-size: 0.64rem;
	}
	.ns-list form {
		display: flex;
	}
	.ns-list form button {
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--faint);
		cursor: pointer;
	}
	.ns-list > button {
		border-style: dashed;
		cursor: pointer;
	}
	.empty-zone {
		min-height: 600px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
	}
	.empty-zone > span {
		width: 58px;
		height: 58px;
		display: grid;
		place-items: center;
		border-radius: 16px;
		background: var(--cyan-soft);
		color: var(--cyan);
	}
	.empty-zone h2 {
		margin: 1rem 0 0.3rem;
	}
	.empty-zone p {
		color: var(--muted);
		font-size: 0.8rem;
		margin: 0 0 1rem;
	}
	.check {
		display: flex;
		align-items: flex-start;
		gap: 0.7rem;
		border: 1px solid var(--line);
		border-radius: 10px;
		padding: 0.8rem;
		cursor: pointer;
	}
	.check input {
		margin-top: 0.15rem;
		accent-color: var(--lime);
	}
	.check span {
		display: grid;
		gap: 0.2rem;
	}
	.check strong {
		font-size: 0.76rem;
	}
	.check small {
		color: var(--faint);
		font-size: 0.65rem;
	}
	.small-modal {
		max-width: 480px;
	}
	@media (max-width: 1000px) {
		.dns-console {
			grid-template-columns: 1fr;
		}
		.zones-panel {
			border-right: 0;
			border-bottom: 1px solid var(--line);
		}
		.zone-options {
			display: flex;
			overflow: auto;
		}
		.zone-options button {
			min-width: 190px;
		}
		.new-zone {
			margin-top: 0.8rem;
		}
		.zone-metrics {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	@media (max-width: 650px) {
		.zone-workspace {
			padding: 1rem;
		}
		.zone-header {
			flex-direction: column;
		}
		.records-head {
			align-items: stretch;
			flex-direction: column;
		}
		.record-tools {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			width: 100%;
		}
		.record-search {
			min-width: 0;
		}
		.record-search input {
			width: 100%;
			min-width: 0;
		}
		.record-tools .button {
			width: 100%;
		}
		.nameservers {
			grid-template-columns: 1fr;
		}
		.badges {
			flex-wrap: wrap;
		}
		.zone-metrics div:nth-child(2) {
			border-right: 0;
		}
		.zone-metrics div:nth-child(-n + 2) {
			border-bottom: 1px solid var(--line);
		}
	}
</style>
