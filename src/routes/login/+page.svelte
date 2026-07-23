<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import type { ActionData, PageData } from './$types';
	let { data, form }: { data: PageData; form: ActionData } = $props();
	let register = $state(false);
	$effect(() => {
		if (form && 'register' in form && form.register) register = true;
	});
</script>

<svelte:head><title>Connexion — Orbital</title></svelte:head>

<main class="login-shell">
	<section class="story-panel" aria-labelledby="brand-title">
		<div class="story-grid" aria-hidden="true"></div>
		<div class="brand-mark"><span>O</span><i></i></div>
		<div class="story-copy">
			<p class="eyebrow">OVH Cloud Operations</p>
			<h1 id="brand-title">Le cloud, placé<br />sous contrôle.</h1>
			<p>
				Une console DevSecOps pour superviser les accès, les applications et chaque changement DNS.
			</p>
		</div>
		<div class="signal-card">
			<div class="signal-line">
				<span>État plateforme</span><strong><i></i> Opérationnel</strong>
			</div>
			<div class="bars" aria-hidden="true">
				<b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b>
			</div>
			<div class="signal-meta">
				<span>EU-WEST</span><span>{data.demoMode ? 'DONNÉES FICTIVES' : 'CONSOLE PRIVÉE'}</span
				><span>{data.demoMode ? 'ESPACE ISOLÉ' : 'SURVEILLÉE'}</span>
			</div>
		</div>
	</section>

	<section class="auth-panel" aria-labelledby="auth-title">
		<div class="auth-wrap">
			<div class="mobile-brand">
				<div class="brand-mark"><span>O</span><i></i></div>
				<span>ORBITAL</span>
			</div>
			<p class="eyebrow">Accès sécurisé</p>
			<h2 id="auth-title">
				{data.demoMode ? 'Explorer Orbital.' : register ? 'Créer votre espace' : 'Bienvenue.'}
			</h2>
			<p class="intro">
				{data.demoMode
					? 'Ouvrez un espace isolé avec des données fictives. Aucune clé OVH réelle ne vous sera demandée.'
					: register
						? 'Initialisez votre console OVHcloud.'
						: 'Identifiez-vous pour ouvrir la console.'}
			</p>

			{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}

			{#if !data.demoMode}<form
					method="POST"
					action={register ? '?/signUp' : '?/signIn'}
					use:enhance
				>
					{#if register}
						<div class="field">
							<label for="name">Nom complet</label><input
								id="name"
								name="name"
								autocomplete="name"
								value={form && 'name' in form ? (form.name ?? '') : ''}
								required
							/>
						</div>
					{/if}
					<div class="field">
						<label for="email">Adresse email</label><input
							id="email"
							name="email"
							type="email"
							autocomplete="email"
							placeholder="nom@entreprise.com"
							value={form && 'email' in form ? (form.email ?? '') : ''}
							required
						/>
					</div>
					<div class="field">
						<label for="password">Mot de passe</label><input
							id="password"
							name="password"
							type="password"
							autocomplete={register ? 'new-password' : 'current-password'}
							minlength="8"
							placeholder="••••••••••••"
							required
						/>
					</div>
					<button class="button primary auth-submit" type="submit"
						>{register ? 'Créer le compte' : 'Ouvrir la console'}<Icon
							name="arrow"
							size={17}
						/></button
					>
				</form>

				<button class="switch" type="button" onclick={() => (register = !register)}
					>{register
						? 'Déjà un compte ? Se connecter'
						: 'Nouveau sur Orbital ? Créer un compte'}</button
				>
				<div class="separator"><span>ou continuer avec</span></div>{/if}
			<div class="provider-actions">
				<form method="POST" action="?/demo" use:enhance>
					<button class="button provider" type="submit"
						><Icon name="activity" size={17} /> Espace de démonstration</button
					>
				</form>
				{#if !data.demoMode}<form method="POST" action="?/oidc">
						<button
							class="button provider"
							class:disabled={!data.oidcEnabled}
							type="submit"
							aria-disabled={!data.oidcEnabled}
							><Icon name="key" size={17} /> Fournisseur OIDC</button
						>
					</form>{/if}
			</div>
			<p class="security-note">
				<Icon name="shield" size={14} />
				{data.demoMode
					? 'Données fictives · Espace isolé · Suppression automatique'
					: 'Session chiffrée · Cookies HTTP-only · Accès journalisé'}
			</p>
		</div>
	</section>
</main>

<style>
	.login-shell {
		min-height: 100vh;
		display: grid;
		grid-template-columns: minmax(0, 1.08fr) minmax(430px, 0.92fr);
		background: #071019;
	}
	.story-panel {
		position: relative;
		overflow: hidden;
		min-height: 100vh;
		padding: 3.2rem clamp(2rem, 6vw, 6rem);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		border-right: 1px solid var(--line);
		background:
			radial-gradient(circle at 20% 15%, rgba(69, 214, 232, 0.13), transparent 30%), #09141e;
	}
	.story-grid {
		position: absolute;
		inset: 0;
		opacity: 0.18;
		background-image:
			linear-gradient(rgba(113, 157, 180, 0.18) 1px, transparent 1px),
			linear-gradient(90deg, rgba(113, 157, 180, 0.18) 1px, transparent 1px);
		background-size: 48px 48px;
		mask-image: linear-gradient(to bottom, black, transparent 75%);
	}
	.story-panel::after {
		content: '';
		position: absolute;
		width: 430px;
		height: 430px;
		border: 1px solid rgba(69, 214, 232, 0.25);
		border-radius: 50%;
		right: -190px;
		top: 22%;
		box-shadow:
			0 0 0 70px rgba(69, 214, 232, 0.025),
			0 0 0 140px rgba(69, 214, 232, 0.018);
	}
	.brand-mark {
		position: relative;
		width: 44px;
		height: 44px;
		border: 1px solid rgba(69, 214, 232, 0.38);
		display: grid;
		place-items: center;
		transform: rotate(45deg);
		background: #0c1d29;
		z-index: 1;
	}
	.brand-mark span {
		font: 700 1.05rem var(--mono);
		color: var(--cyan);
		transform: rotate(-45deg);
	}
	.brand-mark i {
		position: absolute;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--lime);
		right: -4px;
		top: -4px;
		box-shadow: 0 0 14px var(--lime);
	}
	.story-copy {
		position: relative;
		z-index: 1;
		max-width: 690px;
	}
	.story-copy h1 {
		margin: 0;
		font-size: clamp(3.2rem, 6.5vw, 6.7rem);
		line-height: 0.91;
		letter-spacing: -0.072em;
		font-weight: 610;
	}
	.story-copy p:last-child {
		max-width: 570px;
		margin: 1.7rem 0 0;
		color: var(--muted);
		font-size: 1.05rem;
		line-height: 1.7;
	}
	.signal-card {
		position: relative;
		z-index: 1;
		max-width: 560px;
		border-top: 1px solid var(--line-strong);
		padding-top: 1rem;
	}
	.signal-line,
	.signal-meta {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		font: 600 0.68rem var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--faint);
	}
	.signal-line strong {
		color: var(--lime);
	}
	.signal-line strong i {
		display: inline-block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--lime);
		margin-right: 0.35rem;
	}
	.bars {
		height: 46px;
		display: flex;
		align-items: flex-end;
		gap: 5px;
		margin: 0.9rem 0;
	}
	.bars b {
		flex: 1;
		background: linear-gradient(to top, rgba(69, 214, 232, 0.15), var(--cyan));
		height: 35%;
		animation: pulse 2.6s ease-in-out infinite alternate;
	}
	.bars b:nth-child(2) {
		height: 52%;
		animation-delay: 0.15s;
	}
	.bars b:nth-child(3) {
		height: 38%;
		animation-delay: 0.3s;
	}
	.bars b:nth-child(4) {
		height: 75%;
		animation-delay: 0.45s;
	}
	.bars b:nth-child(5) {
		height: 60%;
		animation-delay: 0.6s;
	}
	.bars b:nth-child(6) {
		height: 90%;
		animation-delay: 0.75s;
	}
	.bars b:nth-child(7) {
		height: 67%;
		animation-delay: 0.9s;
	}
	.bars b:nth-child(8) {
		height: 82%;
		animation-delay: 1.05s;
	}
	@keyframes pulse {
		to {
			opacity: 0.48;
			transform: scaleY(0.72);
		}
	}
	.auth-panel {
		display: grid;
		place-items: center;
		padding: 2rem;
		background: radial-gradient(circle at 100% 0, rgba(182, 243, 107, 0.045), transparent 30%);
	}
	.auth-wrap {
		width: min(410px, 100%);
	}
	.auth-wrap h2 {
		font-size: 2.7rem;
		letter-spacing: -0.055em;
		margin: 0;
		line-height: 1;
	}
	.intro {
		color: var(--muted);
		margin: 0.75rem 0 2rem;
	}
	.auth-wrap form {
		display: grid;
		gap: 1rem;
	}
	.auth-submit {
		width: 100%;
		justify-content: space-between;
		margin-top: 0.25rem;
		min-height: 48px;
	}
	.switch {
		display: block;
		margin: 1rem auto 0;
		border: 0;
		background: transparent;
		color: var(--cyan);
		font-size: 0.8rem;
		cursor: pointer;
	}
	.separator {
		display: flex;
		align-items: center;
		gap: 1rem;
		color: var(--faint);
		font: 500 0.65rem var(--mono);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		margin: 1.65rem 0;
	}
	.separator::before,
	.separator::after {
		content: '';
		height: 1px;
		background: var(--line);
		flex: 1;
	}
	.provider-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.7rem;
	}
	.provider-actions:has(> form:only-child) {
		grid-template-columns: 1fr;
	}
	.provider-actions form {
		display: block;
	}
	.provider {
		width: 100%;
		min-height: 64px;
		flex-direction: column;
		font-size: 0.74rem;
	}
	.provider.disabled {
		opacity: 0.45;
	}
	.security-note {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		color: var(--faint);
		font-size: 0.7rem;
		margin: 1.6rem 0 0;
	}
	.mobile-brand {
		display: none;
		align-items: center;
		gap: 1rem;
		font: 700 0.8rem var(--mono);
		letter-spacing: 0.18em;
		margin-bottom: 4rem;
	}
	@media (max-width: 900px) {
		.login-shell {
			grid-template-columns: 1fr;
		}
		.story-panel {
			display: none;
		}
		.auth-panel {
			min-height: 100vh;
		}
		.mobile-brand {
			display: flex;
		}
		.provider-actions {
			grid-template-columns: 1fr 1fr;
		}
	}
	@media (max-width: 470px) {
		.auth-panel {
			padding: 1.3rem;
		}
		.provider-actions {
			grid-template-columns: 1fr;
		}
		.auth-wrap h2 {
			font-size: 2.25rem;
		}
	}
</style>
