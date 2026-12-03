import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { catalog, emptySession, validateCart, total, createOrder, changeStatus } from '../src/demo/model';
const cart = () => [{ productId: catalog[0].id, quantity: 2, unitPrice: 2990, notes: '', selectedOptions: [] }];
test('demo catalog and money are fictitious integer cents', () => {
  assert.ok(catalog.every(p => p.id.startsWith('demo-') && Number.isSafeInteger(p.price)));
  assert.equal(total(validateCart(cart())), 5980);
  for (const quantity of [0, -1, 1.5, 21, NaN]) assert.throws(() => validateCart([{ ...cart()[0], quantity }]));
  assert.throws(() => validateCart([{ ...cart()[0], unitPrice: 1 }]));
  assert.throws(() => validateCart([{ ...cart()[0], productId: 'real-product' }]));
  assert.throws(() => validateCart([{ ...cart()[0], selectedOptions: ['paid-option'] }]));
});
test('checkout creates one local order, clears cart and is idempotent', () => {
  const initial = { ...emptySession(), cart: cart() };
  const result = createOrder(initial, 'Pix simulado', 'DEMO-attempt', JSON.stringify(initial.cart));
  assert.equal(result.cart.length, 0); assert.equal(result.orders.length, 1);
  assert.equal(result.orders[0].total, 5980); assert.equal(result.orders[0].paymentStatus, 'SIMULADO');
  assert.match(result.orders[0].createdAt, /Z$/);
  assert.equal(result.selectedOrderId, result.orders[0].id);
  assert.equal(createOrder(result, 'Pix simulado', 'DEMO-attempt', '[]'), result);
  assert.throws(() => createOrder(initial, 'Pix simulado', 'DEMO-other', '[]'));
  assert.throws(() => createOrder({ ...initial, cart: [] }, 'Pix simulado', 'DEMO-empty', '[]'));
});
test('status transitions reject stale updates and completion', () => {
  const initial = { ...emptySession(), cart: cart() };
  let session = createOrder(initial, 'Cartão fictício', 'DEMO-status', JSON.stringify(initial.cart));
  for (const status of ['RECEBIDO', 'EM_PREPARO', 'PRONTO'] as const) session = changeStatus(session, 'DEMO-status', status);
  assert.equal(session.orders[0].status, 'CONCLUIDO');
  assert.throws(() => changeStatus(session, 'DEMO-status', 'CONCLUIDO'));
  assert.throws(() => changeStatus(session, 'DEMO-status', 'RECEBIDO'));
});
test('new and reset sessions contain no shared objects', () => {
  const a = emptySession(), b = emptySession();
  assert.notEqual(a.sessionId, b.sessionId); a.cart.push(cart()[0]);
  assert.equal(b.cart.length, 0); assert.equal(b.orders.length, 0); assert.equal(b.selectedOrderId, null);
});
test('entry isolates demo before operational imports and CTA cannot open tenant menu', () => {
  const entry = readFileSync('src/main.tsx', 'utf8');
  assert.match(entry, /demoRoute\s*\?/); assert.match(entry, /if \(!demoRoute\)/);
  assert.match(readFileSync('src/App.tsx', 'utf8'), /onNavigateToDemoMenu=\{\(\) => window.location.assign\('\/demo'\)\}/);
  for (const file of readdirSync('src/demo').filter(f => /\.tsx?$/.test(f))) {
    const source = readFileSync(`src/demo/${file}`, 'utf8');
    assert.doesNotMatch(source, /fetch\s*\(|XMLHttpRequest|sendBeacon|\/api\/|sessionFetch|pixPayloadGenerator|ConsumerMenuView|RestaurantAdminView|import\.meta\.env|process\.env/);
  }
});
test('demo HTTP policy blocks operational and external effects', async () => {
  const { demoContentSecurityPolicy, isDemoPath } = await import('../backend/demoSecurity');
  assert.match(demoContentSecurityPolicy, /connect-src 'none'/);
  assert.match(demoContentSecurityPolicy, /form-action 'none'/);
  assert.match(demoContentSecurityPolicy, /worker-src 'none'/);
  for (const path of ['/demo', '/demo/cardapio', '/demo/painel/']) assert.ok(isDemoPath(path));
  assert.equal(isDemoPath('/demonstracao-real'), false);
});
