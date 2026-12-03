import { test, expect, type Page } from '@playwright/test';
async function addBurger(page: Page) {
  await page.getByRole('button', { name: 'Ver detalhes de Burger da casa', exact: true }).click();
  await page.getByLabel('Quantidade', { exact: true }).fill('2');
  await page.getByRole('button', { name: /Adicionar ao carrinho/ }).click();
  await expect(page.locator('.demo-feedback')).toContainText('adicionado ao carrinho');
}
async function checkout(page: Page) {
  await page.getByRole('button', { name: 'Revisar checkout' }).click();
  await page.getByLabel('Pagamento fictício').selectOption('Pix simulado');
  await expect(page.getByText(/sem validade financeira/)).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Confirmar pedido fictício' }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page.getByRole('heading', { name: 'Pedido fictício confirmado' })).toBeVisible();
}
test('CTA opens isolated demo, never a real restaurant', async ({ page }) => {
  // Landing requires operational APIs; mock read-only boot requests for this routing test.
  await page.route('**/api/**', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir demonstração interativa', exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole('heading', { name: 'Restaurante Demonstração Aladay' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Visões da demonstração' }).getByRole('link')).toHaveCount(2);
});
test('cart, checkout, live dashboard, status, reload, tabs and reset never call operational services', async ({ page, context, browser }) => {
  const calls: string[] = [];
  context.on('request', req => { if (new URL(req.url()).pathname.startsWith('/api/')) calls.push(req.url()); });
  const response = await page.goto('/demo/cardapio');
  expect(response?.headers()['content-security-policy']).toContain("connect-src 'none'");
  await expect(page.getByRole('heading', { name: 'Restaurante Demonstração Aladay' })).toBeVisible();
  await page.screenshot({ path: 'docs/demo/catalog-desktop.png', fullPage: true });
  // Even accidental operational calls are blocked by HTTP CSP.
  expect(await page.evaluate(async () => { try { await fetch('/api/v1/orders/checkout', { method: 'POST' }); return false; } catch { return true; } })).toBe(true);
  await addBurger(page);
  await expect(page.getByRole('complementary', { name: 'Carrinho demonstrativo' })).toContainText('R$ 59,80');
  await page.getByRole('button', { name: 'Diminuir Burger da casa' }).click();
  await expect(page.getByLabel('Quantidade no carrinho')).toHaveText('1');
  await page.getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.getByText('Seu carrinho está vazio.')).toBeVisible();
  await addBurger(page);
  await page.reload();
  await expect(page.getByLabel('Quantidade no carrinho')).toHaveText('2');
  const dashboard = await context.newPage();
  await dashboard.goto('/demo/painel');
  await expect(dashboard.getByRole('heading', { name: /A cozinha está esperando/ })).toBeVisible();
  await checkout(page);
  await expect(dashboard.locator('.demo-order')).toHaveCount(1);
  await expect(dashboard.locator('.demo-order')).toContainText('R$ 59,80');
  await dashboard.getByRole('button', { name: 'Em preparo', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Último pedido simulado' })).toContainText('Em preparo');
  await dashboard.getByRole('button', { name: 'Pronto', exact: true }).click();
  await dashboard.getByRole('button', { name: 'Concluído', exact: true }).click();
  await expect(dashboard.locator('.demo-status')).toHaveText('Concluído');
  await dashboard.getByRole('button', { name: 'Ver detalhes', exact: true }).click();
  await expect(dashboard.getByRole('dialog')).toContainText('2 × Burger da casa');
  await dashboard.getByRole('button', { name: 'Fechar detalhes' }).click();
  await dashboard.reload();
  await expect(dashboard.locator('.demo-status')).toHaveText('Concluído');
  const isolated = await browser.newContext();
  const other = await isolated.newPage(); await other.goto('/demo/painel');
  await expect(other.getByRole('heading', { name: /A cozinha está esperando/ })).toBeVisible();
  await isolated.close();
  await dashboard.getByRole('button', { name: 'Reiniciar demonstração', exact: true }).click();
  await dashboard.getByRole('button', { name: 'Apagar simulação e reiniciar' }).click();
  await expect(page.getByRole('region', { name: 'Último pedido simulado' })).toHaveCount(0);
  await expect(dashboard).toHaveURL(/\/demo$/);
  expect(calls).toEqual([]);
  await dashboard.close();
});
test('mobile, categories, keyboard dialog and commercial CTA', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/demo');
  await expect(page.getByRole('heading', { name: 'Restaurante Demonstração Aladay' })).toBeVisible();
  await page.screenshot({ path: 'docs/demo/mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Pizzas', exact: true }).click();
  await expect(page.locator('.demo-product')).toHaveCount(1);
  const button = page.getByRole('button', { name: 'Ver detalhes de Pizza margherita' });
  await button.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  expect(await page.locator('.demo-skip').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/demo/painel');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByRole('link', { name: 'Iniciar teste grátis', exact: true })).toHaveAttribute('href', '/?cadastro=1');
});
test('concurrent carts and concurrent checkout are serialized without duplicates', async ({ page, context }) => {
  await page.goto('/demo');
  const second = await context.newPage(); await second.goto('/demo/cardapio');
  for (const p of [page, second]) {
    await p.getByRole('button', { name: 'Ver detalhes de Burger da casa', exact: true }).click();
  }
  await Promise.all([page, second].map(p => p.getByRole('button', { name: /Adicionar ao carrinho/ }).click()));
  for (const p of [page, second]) await expect(p.getByLabel('Quantidade no carrinho')).toHaveText('2');
  for (const p of [page, second]) {
    await p.getByRole('button', { name: 'Revisar checkout' }).click();
    await p.getByRole('checkbox').check();
  }
  // Dispatch in both pages without Playwright retrying a button removed by sync.
  await Promise.all([page, second].map(p => p.getByRole('button', { name: 'Confirmar pedido fictício' }).evaluate((button: HTMLButtonElement) => button.click())));
  await second.goto('/demo/painel');
  await expect(second.locator('.demo-order')).toHaveCount(1);
  await second.screenshot({ path: 'docs/demo/dashboard.png', fullPage: true });
});
test('fallback without BroadcastChannel refreshes tabs on focus and handles unavailable storage', async ({ browser }) => {
  const context = await browser.newContext();
  await context.addInitScript(() => { Object.defineProperty(window, 'BroadcastChannel', { value: undefined }); });
  const a = await context.newPage(), b = await context.newPage();
  await a.goto('/demo'); await b.goto('/demo');
  await addBurger(a);
  await b.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(b.getByLabel('Quantidade no carrinho')).toHaveText('2');
  await context.close();
  const blocked = await browser.newContext();
  await blocked.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('blocked'); } }); });
  const page = await blocked.newPage(); await page.goto('/demo');
  await expect(page.getByRole('alert')).toContainText('Armazenamento indisponível');
  await expect(page.getByRole('button', { name: 'Reiniciar demonstração' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Ver detalhes de Burger da casa', exact: true })).toHaveCount(0);
  await blocked.close();
});
test('commercial CTA leaves simulation and opens existing trial registration', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.goto('/demo');
  await page.getByRole('link', { name: 'Iniciar teste grátis', exact: true }).click();
  await expect(page).toHaveURL(/\/\?cadastro=1$/);
  await expect(page.getByRole('heading', { name: /Cadastro para Período de Teste Grátis/ })).toBeVisible();
});
