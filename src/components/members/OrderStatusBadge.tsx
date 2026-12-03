import type { OrderStatus } from '../../types';

const orderStatusLabels: Record<OrderStatus, string> = {
  received: 'Recebido',
  confirmed: 'Confirmado',
  preparing: 'Em preparo',
  ready: 'Pronto',
  delivered: 'Concluído',
  cancelled: 'Cancelado',
};

export function OrderStatusBadge({status}: {status: OrderStatus}) {
  return <span className="member-order-status" data-status={status}>{orderStatusLabels[status]}</span>;
}
