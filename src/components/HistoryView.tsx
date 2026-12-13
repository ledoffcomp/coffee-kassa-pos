import { useState } from 'react';
import { Banknote, CreditCard, Printer, RotateCcw, Search, Split, X } from 'lucide-react';
import { PaymentKind, Receipt } from '../types';
import { fmtRub, fmtTime, formatModsSummary, itemUnitPrice } from '../utils/calc';

interface Props {
  receipts: Receipt[];
  shopName: string;
  onRefund: (receiptNo: number) => void;
}

function PaymentIcon({ kind }: { kind: PaymentKind }) {
  if (kind === 'Наличные') return <Banknote size={14} color="var(--ok)" />;
  if (kind === 'Карта') return <CreditCard size={14} color="var(--ac)" />;
  return <Split size={14} color="#60a5fa" />;
}

export function HistoryView({ receipts, shopName, onRefund }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Receipt | null>(null);

  const filtered = receipts.filter((r) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      String(r.no).includes(q) ||
      r.cashier.toLowerCase().includes(q) ||
      (r.guestName && r.guestName.toLowerCase().includes(q)) ||
      r.items.some((i) => i.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="view">
      <div className="hd">
        <h2>История чеков ({receipts.length})</h2>
        <div className="search-wrap" style={{ maxWidth: 320 }}>
          <Search size={16} />
          <input
            className="search"
            placeholder="Поиск по номеру, гостю, товару…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((r) => {
            const visibleThumbs = r.items.slice(0, 3);
            const extraCount = r.items.length - visibleThumbs.length;
            return (
              <button key={r.no} className="list-row" onClick={() => setSelected(r)}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0 }}>
                  <div className="thumb-stack">
                    {visibleThumbs.map((item) => (
                      <div key={item.uid} className="thumb-mini" title={item.name}>
                        {item.image ? <img src={item.image} alt={item.name} /> : item.emoji}
                      </div>
                    ))}
                    {extraCount > 0 && <div className="thumb-mini thumb-more">+{extraCount}</div>}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--ac)' }}>№{r.no}</span>
                      <span style={{ fontWeight: 600 }}>
                        {r.items
                          .map((i) => `${i.name}${i.size ? ' ' + i.size : ''}${i.qty > 1 ? ` ×${i.qty}` : ''}`)
                          .join(', ')}
                      </span>
                    </div>
                    <small style={{ color: 'var(--mut)', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                      <PaymentIcon kind={r.paymentKind} />
                      <span>
                        {fmtTime(r.time)} · {r.paymentKind} · {r.cashier}
                        {r.guestName ? ` · ${r.guestName}` : ''}
                      </span>
                      {r.refunded && <span style={{ color: 'var(--bad)', fontWeight: 700 }}> · ВОЗВРАТ</span>}
                    </small>
                  </div>
                </div>
                <b
                  style={{
                    fontSize: 17,
                    whiteSpace: 'nowrap',
                    textDecoration: r.refunded ? 'line-through' : undefined,
                    color: r.refunded ? 'var(--mut)' : 'var(--tx)',
                  }}
                >
                  {fmtRub(r.total)}
                </b>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="empty">Продаж пока нет</div>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal-box print-area" onClick={(e) => e.stopPropagation()}>
            <div className="hd">
              <div>
                <h2>Чек №{selected.no}</h2>
                <small style={{ color: 'var(--mut)' }}>
                  {shopName} · {fmtTime(selected.time)} · Кассир: {selected.cashier}
                </small>
              </div>
              <button className="icon-btn" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                borderTop: '1px dashed var(--line)',
                borderBottom: '1px dashed var(--line)',
                padding: '14px 0',
              }}
            >
              {selected.items.map((item) => (
                <div key={item.uid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <div className="thumb" style={{ width: 42, height: 42, borderRadius: 11 }}>
                      {item.image ? <img src={item.image} alt={item.name} /> : item.emoji}
                    </div>
                    <div>
                      <b>
                        {item.name} {item.size}
                      </b>{' '}
                      ×{item.qty}
                      {item.hasMods && (
                        <div style={{ fontSize: 12, color: 'var(--mut)' }}>{formatModsSummary(item)}</div>
                      )}
                    </div>
                  </div>
                  <b>{fmtRub(itemUnitPrice(item) * item.qty)}</b>
                </div>
              ))}
            </div>

            <div className="sum">
              {selected.discountPct > 0 && (
                <div className="sum-row">
                  <span>Скидка</span>
                  <span>{selected.discountPct}%</span>
                </div>
              )}
              {selected.pointsUsed > 0 && (
                <div className="sum-row">
                  <span>Списано баллов</span>
                  <span>−{selected.pointsUsed} б.</span>
                </div>
              )}
              {selected.pointsEarned > 0 && (
                <div className="sum-row">
                  <span>Начислено баллов</span>
                  <span style={{ color: 'var(--ok)' }}>+{selected.pointsEarned} б.</span>
                </div>
              )}
              <div className="sum-row">
                <span>Способ оплаты</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <PaymentIcon kind={selected.paymentKind} />
                  {selected.paymentKind}
                  {selected.paymentKind === 'Смешанная'
                    ? ` (нал ${fmtRub(selected.cashAmount)} + карта ${fmtRub(selected.cardAmount)})`
                    : ''}
                </span>
              </div>
              {selected.change > 0 && (
                <div className="sum-row">
                  <span>Сдача</span>
                  <span>{fmtRub(selected.change)}</span>
                </div>
              )}
              <div className="sum-total">
                <span>Итого</span>
                <span>{fmtRub(selected.total)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }} className="no-print">
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => window.print()}>
                <Printer size={16} /> Печать (80 мм)
              </button>
              {!selected.refunded && (
                <button
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => {
                    onRefund(selected.no);
                    setSelected({ ...selected, refunded: true });
                  }}
                >
                  <RotateCcw size={16} /> Возврат
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
