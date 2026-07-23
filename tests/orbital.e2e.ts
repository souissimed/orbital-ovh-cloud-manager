import { expect, test } from '@playwright/test';

test('public demo is isolated, safe, and navigable', async ({ browser, request }) => {
	const health = await request.get('/health');
	expect(health.ok()).toBe(true);
	await expect(health.json()).resolves.toEqual({ status: 'ok' });

	const firstContext = await browser.newContext();
	const page = await firstContext.newPage();
	await page.goto('/login');
	await expect(page.getByRole('heading', { name: 'Explorer Orbital.' })).toBeVisible();
	await expect(page.getByLabel('Adresse email')).toHaveCount(0);
	await page.getByRole('button', { name: 'Espace de démonstration' }).click();
	await expect(page).toHaveURL(/\/dashboard$/);
	await expect(page.getByRole('heading', { name: 'Vue d’ensemble' })).toBeVisible();
	await expect(page.getByText('OK', { exact: true })).toBeVisible();
	await page.getByRole('link', { name: 'Applications OVH' }).click();
	await expect(page.getByRole('heading', { name: 'Applications OVH' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Ajouter une application' })).toHaveCount(0);

	const blocked = await page.request.post('/applications?/create', {
		form: {
			name: 'Forbidden live profile',
			description: '',
			endpoint: 'ovh-eu',
			applicationKey: 'real-key',
			applicationSecret: 'real-secret',
			consumerKey: 'real-consumer-key',
			serviceName: ''
		}
	});
	expect(blocked.status()).toBe(403);

	await page.getByRole('link', { name: 'Zones DNS' }).click();
	await expect(page.getByRole('heading', { name: 'Zones DNS' })).toBeVisible();
	await expect(page.getByText('orbital.example', { exact: true }).first()).toBeVisible();
	await page.getByRole('button', { name: 'Nouvelle zone' }).click();
	await page.getByLabel('Nom de domaine').fill('visitor-one.example');
	await page.getByRole('button', { name: 'Créer la zone' }).click();
	await expect(page.getByText('visitor-one.example', { exact: true })).toBeVisible();

	const secondContext = await browser.newContext();
	const secondPage = await secondContext.newPage();
	await secondPage.goto('/login');
	await secondPage.getByRole('button', { name: 'Espace de démonstration' }).click();
	await secondPage.getByRole('link', { name: 'Zones DNS', exact: true }).click();
	await expect(secondPage.getByText('orbital.example', { exact: true }).first()).toBeVisible();
	await expect(secondPage.getByText('visitor-one.example', { exact: true })).toHaveCount(0);

	await firstContext.close();
	await secondContext.close();
});
