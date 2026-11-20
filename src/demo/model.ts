export interface DemoProduct { id: string; name: string; description: string; price: number; image: string; category: string; available: boolean }
export interface DemoCartItem { productId: string; quantity: number; unitPrice: number; notes: string; selectedOptions: string[] }
export type DemoStatus = 'RECEBIDO' | 'EM_PREPARO' | 'PRONTO' | 'CONCLUIDO';
export type DemoPayment = 'Cartão fictício' | 'Pix simulado' | 'Dinheiro fictício';
export interface DemoOrder { id: string; items: DemoCartItem[]; subtotal: number; total: number; createdAt: string; status: DemoStatus; paymentMethod: DemoPayment; paymentStatus: 'SIMULADO' }
export interface DemoSession { sessionId: string; cart: DemoCartItem[]; orders: DemoOrder[]; selectedOrderId: string | null }
export const statusLabels: Record<DemoStatus, string> = { RECEBIDO: 'Recebido', EM_PREPARO: 'Em preparo', PRONTO: 'Pronto', CONCLUIDO: 'Concluído' };
export const nextStatus: Partial<Record<DemoStatus, DemoStatus>> = { RECEBIDO: 'EM_PREPARO', EM_PREPARO: 'PRONTO', PRONTO: 'CONCLUIDO' };
export const payments: DemoPayment[] = ['Cartão fictício', 'Pix simulado', 'Dinheiro fictício'];
export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export const catalog: DemoProduct[] = [
  { id: 'demo-burger', name: 'Burger da casa', description: 'Pão macio, hambúrguer artesanal, queijo e salada fresca.', price: 2990, image: 'burger', category: 'Lanches', available: true },
  { id: 'demo-veggie', name: 'Burger de grão-de-bico', description: 'Grão-de-bico, folhas e molho da casa em pão artesanal.', price: 2790, image: 'leaf', category: 'Lanches', available: true },
  { id: 'demo-pizza', name: 'Pizza margherita', description: 'Molho de tomate, muçarela e manjericão. Individual.', price: 3690, image: 'pizza', category: 'Pizzas', available: true },
  { id: 'demo-juice', name: 'Suco de laranja', description: 'Laranja espremida na hora. Copo de 300 ml.', price: 890, image: 'juice', category: 'Bebidas', available: true },
  { id: 'demo-brownie', name: 'Brownie de chocolate', description: 'Chocolate intenso, casquinha fina e interior macio.', price: 1490, image: 'cake', category: 'Sobremesas', available: true },
];
export function emptySession(): DemoSession { return { sessionId: crypto.randomUUID(), cart: [], orders: [], selectedOrderId: null }; }
export function validateCart(cart: DemoCartItem[]): DemoCartItem[] {
  if (!Array.isArray(cart) || !cart.length || cart.length > catalog.length) throw new Error('Revise os itens do carrinho.');
  const seen = new Set<string>();
  return cart.map(item => {
    const product = catalog.find(p => p.id === item.productId && p.available);
    if (!product || seen.has(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 || item.unitPrice !== product.price || typeof item.notes !== 'string' || item.notes.length > 200 || !Array.isArray(item.selectedOptions) || item.selectedOptions.length) throw new Error('Carrinho inválido. Revise produtos e quantidades.');
    seen.add(item.productId);
    return { ...item, unitPrice: product.price, selectedOptions: [] };
  });
}
export const total = (items: DemoCartItem[]) => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
export function createOrder(session: DemoSession, payment: DemoPayment, attemptId: string, expectedCart: string): DemoSession {
  if (session.orders.some(order => order.id === attemptId)) return session;
  if (!payments.includes(payment) || !attemptId.startsWith('DEMO-')) throw new Error('Pagamento demonstrativo inválido.');
  if (JSON.stringify(session.cart) !== expectedCart) throw new Error('O carrinho mudou em outra aba. Revise antes de confirmar.');
  const items = validateCart(session.cart);
  const order: DemoOrder = { id: attemptId, items, subtotal: total(items), total: total(items), createdAt: new Date().toISOString(), status: 'RECEBIDO', paymentMethod: payment, paymentStatus: 'SIMULADO' };
  return { ...session, cart: [], orders: [order, ...session.orders], selectedOrderId: order.id };
}
export function changeStatus(session: DemoSession, id: string, from: DemoStatus): DemoSession {
  const order = session.orders.find(o => o.id === id);
  if (!order || order.status !== from || !nextStatus[from]) throw new Error('Este pedido já mudou. Confira seu status atual.');
  return { ...session, orders: session.orders.map(o => o.id === id ? { ...o, status: nextStatus[from]! } : o) };
}
