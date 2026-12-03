import { ArrowUpRight, BookOpen, CheckCircle2, ClipboardList, Clock3, MessageSquare, Package, Plus, Receipt, Users, Wallet } from 'lucide-react';
import type { Order, OrderStatus, RestaurantTenant } from '../../types';
import { OrderStatusBadge } from './OrderStatusBadge';

export type MemberData<T> = { status: 'loading' | 'error' } | { status: 'ready'; data: T };

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });
const longDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const dateTime = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const activeStatuses = new Set<OrderStatus>(['received', 'confirmed', 'preparing', 'ready']);
const whatsappStates = { connected: 'Conectado', connecting: 'Conectando', disconnected: 'Desconectado' };
const orderTypes = { dine_in: 'Mesa', delivery: 'Entrega', pickup: 'Retirada' };

function orderDate(order: Order) {
  const raw = order.createdAtIso || order.createdAt;
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function metricValue<T>(resource: MemberData<T>, format: (data: T) => string) {
  if (resource.status === 'ready') return format(resource.data);
  return resource.status === 'loading' ? '…' : '—';
}

interface MemberOverviewProps {
  name?: string;
  tenant: RestaurantTenant;
  orders: MemberData<Order[]>;
  activeProducts: MemberData<number>;
  customers: MemberData<number>;
  now: number;
  onOrders: () => void;
  onAddProduct: () => void;
  onCatalog: () => void;
}

export function MemberOverview({ name, tenant, orders, activeProducts, customers, now, onOrders, onAddProduct, onCatalog }: MemberOverviewProps) {
  const today = day.format(now);
  const todayOrders: MemberData<Order[]> = orders.status === 'ready'
    ? orders.data.every(order => orderDate(order) !== undefined)
      ? { status: 'ready', data: orders.data.filter(order => day.format(orderDate(order)) === today) }
      : { status: 'error' }
    : orders;
  const paid = todayOrders.status === 'ready' ? todayOrders.data.filter(order =>
    order.status !== 'cancelled' && (order.paymentStatus === 'paid_online' || order.paymentStatus === 'paid_on_delivery'),
  ) : [];
  const revenue = paid.reduce((total, order) => total + order.totalCents, 0);
  const recent = orders.status === 'ready' ? orders.data.slice(0, 5) : [];
  const firstName = name?.trim().split(/\s+/)[0];
  const orderCount = new Intl.NumberFormat('pt-BR');
  const periodHint = todayOrders.status === 'error' ? 'Dados do dia indisponíveis'
    : orders.status === 'ready' && orders.data.length >= 100 ? 'Entre os últimos 100 pedidos' : 'Horário local';
  const paymentHint = todayOrders.status === 'error' || (orders.status === 'ready' && orders.data.length >= 100) ? periodHint : undefined;
  const metrics = [
    { label: 'Pedidos de hoje', icon: ClipboardList, value: metricValue(todayOrders, data => orderCount.format(data.length)), hint: periodHint },
    { label: 'Faturamento de hoje', icon: Wallet, value: metricValue(todayOrders, () => currency.format(revenue / 100)), hint: paymentHint || 'Pagamentos confirmados' },
    { label: 'Em andamento', icon: Clock3, value: metricValue(orders, data => orderCount.format(data.filter(order => activeStatuses.has(order.status)).length)), hint: 'Na fila, em preparo ou prontos' },
    { label: 'Concluídos hoje', icon: CheckCircle2, value: metricValue(todayOrders, data => orderCount.format(data.filter(order => order.status === 'delivered').length)), hint: periodHint },
    { label: 'Ticket médio de hoje', icon: Receipt, value: metricValue(todayOrders, () => paid.length ? currency.format(revenue / paid.length / 100) : '—'), hint: paymentHint || 'Por pedido pago' },
    { label: 'Produtos ativos', icon: Package, value: metricValue(activeProducts, data => orderCount.format(data)), hint: activeProducts.status === 'error' ? 'Catálogo indisponível' : 'Disponíveis no cardápio publicado' },
    { label: 'Clientes cadastrados', icon: Users, value: metricValue(customers, data => orderCount.format(data)), hint: customers.status === 'error' ? 'CRM indisponível' : 'Cadastros no CRM' },
    { label: 'WhatsApp', icon: MessageSquare, value: metricValue(activeProducts, () => whatsappStates[tenant.evolutionStatus] || '—'), hint: 'Estado registrado no restaurante' },
  ];
  const emptyCatalog = activeProducts.status === 'ready' && activeProducts.data === 0;
  const activeCount = orders.status === 'ready' ? orders.data.filter(order => activeStatuses.has(order.status)).length : 0;

  return <div className="member-overview">
    <div className="member-welcome">
      <div className="member-page-heading">
        <h1>{firstName ? `Olá, ${firstName}!` : 'Olá, boas-vindas!'}</h1>
        <p>Acompanhe a operação de {tenant.name}.</p>
      </div>
      <time dateTime={new Date(now).toISOString()}>{longDate.format(now)}</time>
    </div>

    <section className="member-banner" aria-label="Prioridade da operação">
      <div>
        <p className="member-banner-label">{emptyCatalog ? 'Configure seu cardápio' : 'Operação do restaurante'}</p>
        <h2>{emptyCatalog ? 'Prepare seu cardápio para receber pedidos' : 'Acompanhe a fila de pedidos'}</h2>
        <p>{emptyCatalog ? 'Cadastre seu primeiro produto e publique o catálogo.' :
          activeCount === 1 ? 'Há 1 pedido em andamento.' :
          activeCount > 1 ? `Há ${activeCount} pedidos em andamento.` : 'Veja o andamento do preparo e das entregas na cozinha.'}</p>
        <button type="button" className="member-button member-button-primary" onClick={emptyCatalog ? onAddProduct : onOrders}>
          {emptyCatalog ? 'Adicionar produto' : 'Gerenciar pedidos'}
        </button>
      </div>
      <div className="member-banner-art" aria-hidden="true">
        <div className="member-banner-receipt"><ClipboardList /><span /><span /><span /></div>
        <span className="member-banner-check"><CheckCircle2 /></span>
      </div>
    </section>

    <section aria-label="Indicadores do restaurante" className="member-metric-grid">
      {metrics.map(({ label, icon: Icon, value, hint }) => <div className="member-card member-metric" key={label}>
        <div><h2>{label}</h2><p className="member-metric-value">{value}</p><p className="member-muted">{hint}</p></div>
        <span className="member-metric-icon"><Icon size={19} aria-hidden="true" /></span>
      </div>)}
    </section>

    <div className="member-overview-details">
      <section className="member-card member-recent" aria-labelledby="member-recent-heading">
        <div className="member-card-heading">
          <h2 id="member-recent-heading">Pedidos recentes</h2>
          <button type="button" className="member-button member-button-secondary" onClick={onOrders}>Abrir pedidos</button>
        </div>
        {orders.status === 'loading' && <p className="member-empty" role="status">Carregando pedidos…</p>}
        {orders.status === 'error' && <p className="member-empty" role="status">Não foi possível consultar os pedidos. A conexão será verificada novamente.</p>}
        {orders.status === 'ready' && recent.length === 0 && <p className="member-empty">Os pedidos recebidos aparecerão aqui.</p>}
        {recent.length > 0 && <ul className="member-recent-list">
          {recent.map(order => {
            const date = orderDate(order);
            return <li key={order.id}>
              <div className="member-order-name"><strong>#{order.ifoodDisplayId || order.orderNumber} · {order.customerName}</strong>
                <span>{order.channel === 'IFOOD' ? 'iFood · ' : ''}{orderTypes[order.type]} · {date ? dateTime.format(date) : order.createdAt}</span></div>
              <OrderStatusBadge status={order.status} />
              <strong className="member-order-total">{currency.format(order.totalCents / 100)}</strong>
            </li>;
          })}
        </ul>}
      </section>
      <section className="member-card member-shortcuts" aria-labelledby="member-shortcuts-heading">
        <div className="member-card-heading"><h2 id="member-shortcuts-heading">Acesso rápido</h2></div>
        <button type="button" className="member-shortcut" onClick={onAddProduct}><Plus size={18} /> Novo produto <ArrowUpRight size={15} aria-hidden="true" /></button>
        <button type="button" className="member-shortcut" onClick={onCatalog}><BookOpen size={18} /> Abrir cardápio digital <ArrowUpRight size={15} aria-hidden="true" /></button>
      </section>
    </div>
  </div>;
}
