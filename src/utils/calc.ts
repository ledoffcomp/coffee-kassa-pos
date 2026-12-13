import { CartItem, Order } from '../types';

export function fmtRub(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`;
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function itemUnitPrice(item: Omit<CartItem, 'uid' | 'qty'>): number {
  const extrasSum = item.extras.reduce((s, e) => s + e.add, 0);
  return Math.max(0, item.price + item.milk.add + item.syrup.add + extrasSum);
}

export function itemKey(item: Omit<CartItem, 'uid' | 'qty'>): string {
  const ex = item.extras.map((e) => e.name).sort().join(',');
  return `${item.productId}|${item.size}|${item.milk.name}|${item.syrup.name}|${ex}`;
}

export function orderSubtotal(order: Order): number {
  return order.items.reduce((s, i) => s + itemUnitPrice(i) * i.qty, 0);
}

export function orderAfterDiscount(order: Order): number {
  return Math.round(orderSubtotal(order) * (1 - order.discountPct / 100));
}

export function orderTotal(order: Order): number {
  return Math.max(0, orderAfterDiscount(order) - order.pointsUsed);
}

export function formatModsSummary(item: Omit<CartItem, 'uid' | 'qty'>): string {
  if (!item.hasMods) return '';
  const parts: string[] = [];
  if (item.milk.name !== 'Обычное') parts.push(item.milk.name);
  if (item.syrup.name !== 'Без сиропа') parts.push(`сироп: ${item.syrup.name}`);
  item.extras.forEach((e) => parts.push(e.name));
  return parts.length ? parts.join(' · ') : 'Классика';
}
