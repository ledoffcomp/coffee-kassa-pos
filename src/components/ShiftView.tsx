import { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  BarChart3,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coffee,
  CreditCard,
  Flame,
  Milk,
  Plus,
  Printer,
  Receipt as ReceiptIcon,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { CLOSE_CHECKLIST, OPEN_CHECKLIST } from '../data/defaults';
import { CashOperation, ClosedShift, Order, Product, Receipt, ShiftState } from '../types';
import { fmtRub, fmtTime, itemUnitPrice } from '../utils/calc';

interface Props {
  shift: ShiftState;
  closedShifts: ClosedShift[];
  products: Product[];
  receipts: Receipt[];
  cashOps: CashOperation[];
  deferredOrders: Order[];
  onAddCashOp: (type: 'in' | 'out', amount: number, reason: string) => void;
  onDeleteCashOp: (id: string) => void;
  onUpdateShift: (patch: Partial<ShiftState>) => void;
  onCloseShift: (summary: ClosedShift) => void;
}

const QUICK_OP_AMOUNTS = [500, 1000, 2000, 5000];
const QUICK_REASONS_OUT = ['Инкассация', 'Закупка молока', 'Хозрасходы', 'Аванс бариста'];
const QUICK_REASONS_IN = ['Размен в кассу', 'Возврат подотчёта', 'Пополнение кассы'];

function ProgressRing({ pct, color }: { pct: number; color: string }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="ring-wrap">
      <svg width="60" height="60" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
      </svg>
      <span className="ring-text" style={{ color }}>
        {pct}%
      </span>
    </div>
  );
}

function checklistIcon(text: string) {
  const t = text.toLowerCase();
  if (t.includes('кофемашин')) return <Coffee size={16} />;
  if (t.includes('молок') || t.includes('выпечк')) return <Milk size={16} />;
  if (t.includes('размен') || t.includes('наличн') || t.includes('инкассац')) return <Banknote size={16} />;
  if (t.includes('принтер') || t.includes('лент')) return <Printer size={16} />;
  if (t.includes('терминал') || t.includes('сверк')) return <CreditCard size={16} />;
  return <Sparkles size={16} />;
}

export function ShiftView({
  shift,
  closedShifts,
  products,
  receipts,
  cashOps,
  deferredOrders,
  onAddCashOp,
  onDeleteCashOp,
  onUpdateShift,
  onCloseShift,
}: Props) {
  const [subTab, setSubTab] = useState<'report' | 'cash' | 'checklists' | 'archive'>('report');
  const [opType, setOpType] = useState<'in' | 'out'>('out');
  const [opAmount, setOpAmount] = useState('');
  const [opReason, setOpReason] = useState('');
  const [opFilter, setOpFilter] = useState<'all' | 'in' | 'out'>('all');
  const [newOpenTask, setNewOpenTask] = useState('');
  const [newCloseTask, setNewCloseTask] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);

  const shiftReceipts = receipts.filter((r) => r.shiftId === shift.id && !r.refunded);
  const shiftRefunds = receipts.filter((r) => r.shiftId === shift.id && r.refunded);
  const shiftOps = cashOps.filter((o) => o.shiftId === shift.id);

  const revTotal = shiftReceipts.reduce((s, r) => s + r.total, 0);
  const revCash = shiftReceipts.reduce((s, r) => s + r.cashAmount, 0);
  const revCard = shiftReceipts.reduce((s, r) => s + r.cardAmount, 0);
  const cashIn = shiftOps.filter((o) => o.type === 'in').reduce((s, o) => s + o.amount, 0);
  const cashOut = shiftOps.filter((o) => o.type === 'out').reduce((s, o) => s + o.amount, 0);

  const expectedCash = shift.openingCash + revCash + cashIn - cashOut;
  const cashDiff = shift.actualCash !== null ? shift.actualCash - expectedCash : null;
  const cardDiff = shift.actualCard !== null ? shift.actualCard - revCard : null;

  const cashPct = revTotal > 0 ? Math.round((revCash / revTotal) * 100) : 50;
  const cardPct = revTotal > 0 ? 100 - cashPct : 50;

  const elapsedMin = Math.max(1, Math.floor((Date.now() - shift.openedAt) / 60000));
  const elapsedLabel =
    elapsedMin >= 60 ? `${Math.floor(elapsedMin / 60)} ч ${elapsedMin % 60} мин` : `${elapsedMin} мин`;

  // Почасовая выручка (с 9:00 до 20:00)
  const hours = Array.from({ length: 12 }, (_, idx) => idx + 9);
  const hourlyMap: Record<number, number> = {};
  shiftReceipts.forEach((r) => {
    const h = new Date(r.time).getHours();
    hourlyMap[h] = (hourlyMap[h] || 0) + r.total;
  });
  const maxHour = Math.max(1, ...hours.map((h) => hourlyMap[h] || 0));

  // Популярные позиции
  const topMap: Record<string, { name: string; count: number; sum: number; image?: string; emoji: string }> = {};
  shiftReceipts.forEach((r) =>
    r.items.forEach((i) => {
      const prod = products.find((p) => p.id === i.productId);
      const prev = topMap[i.name];
      topMap[i.name] = {
        name: i.name,
        count: (prev?.count || 0) + i.qty,
        sum: (prev?.sum || 0) + itemUnitPrice(i) * i.qty,
        image: i.image || prod?.image,
        emoji: i.emoji || prod?.emoji || '☕',
      };
    })
  );
  const topItems = Object.values(topMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxTop = topItems[0]?.count || 1;

  const openItems = [...OPEN_CHECKLIST, ...(shift.customOpenItems || [])];
  const closeItems = [...CLOSE_CHECKLIST, ...(shift.customCloseItems || [])];
  const openDone = openItems.filter((i) => shift.checklistOpen[i]).length;
  const closeDone = closeItems.filter((i) => shift.checklistClose[i]).length;
  const totalCheckDone = openDone + closeDone;
  const totalCheckCount = openItems.length + closeItems.length;
  const filteredOps = shiftOps.filter((o) => opFilter === 'all' || o.type === opFilter);

  const addCustomTask = (kind: 'open' | 'close') => {
    const text = (kind === 'open' ? newOpenTask : newCloseTask).trim();
    if (!text) return;
    if (kind === 'open') {
      onUpdateShift({ customOpenItems: [...(shift.customOpenItems || []), text] });
      setNewOpenTask('');
    } else {
      onUpdateShift({ customCloseItems: [...(shift.customCloseItems || []), text] });
      setNewCloseTask('');
    }
  };

  const toggleAllTasks = (kind: 'open' | 'close') => {
    const list = kind === 'open' ? openItems : closeItems;
    const map = kind === 'open' ? shift.checklistOpen : shift.checklistClose;
    const allChecked = list.every((i) => map[i]);
    const next: Record<string, boolean> = { ...map };
    list.forEach((i) => {
      next[i] = !allChecked;
    });
    if (kind === 'open') onUpdateShift({ checklistOpen: next });
    else onUpdateShift({ checklistClose: next });
  };

  const handleOpSubmit = () => {
    const val = Number(opAmount);
    if (!val || val <= 0) return;
    onAddCashOp(opType, val, opReason.trim() || (opType === 'in' ? 'Внесение размена' : 'Инкассация'));
    setOpAmount('');
    setOpReason('');
  };

  return (
    <div className="view" style={{ gap: 16 }}>
      {/* Верхняя панель навигации смены */}
      <div className="hd" style={{ flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 15,
              background: 'linear-gradient(135deg, var(--ac), var(--ac2))',
              color: '#1a1006',
              fontWeight: 900,
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 20px -8px var(--ac)',
            }}
          >
            {shift.cashier[0]}
          </div>
          <div>
            <h2>
              Смена №{shift.id} · {shift.cashier}
            </h2>
            <small style={{ color: 'var(--mut)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={13} /> Открыта {fmtTime(shift.openedAt)} ({elapsedLabel})
            </small>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab ${subTab === 'report' ? 'on' : ''}`} onClick={() => setSubTab('report')}>
            <TrendingUp size={15} /> Дашборд
          </button>
          <button className={`tab ${subTab === 'cash' ? 'on' : ''}`} onClick={() => setSubTab('cash')}>
            <Wallet size={15} /> Касса и инкассация
          </button>
          <button className={`tab ${subTab === 'checklists' ? 'on' : ''}`} onClick={() => setSubTab('checklists')}>
            <ClipboardCheck size={15} /> Чек-листы ({totalCheckDone}/{totalCheckCount})
          </button>
          <button className={`tab ${subTab === 'archive' ? 'on' : ''}`} onClick={() => setSubTab('archive')}>
            <Archive size={15} /> Архив ({closedShifts.length})
          </button>
        </div>
      </div>

      {deferredOrders.length > 0 && (
        <div
          className="card-panel"
          style={{
            borderColor: 'var(--warn)',
            background: 'rgba(245, 185, 66, 0.08)',
            flexDirection: 'row',
            alignItems: 'center',
          }}
        >
          <AlertTriangle color="var(--warn)" size={22} />
          <div>
            <b>Есть отложенные заказы ({deferredOrders.length})</b>
            <div style={{ fontSize: 13, color: 'var(--mut)' }}>
              Перед закрытием смены пробейте чеки или отмените отложенные заказы на вкладке «Касса».
            </div>
          </div>
        </div>
      )}

      {subTab === 'report' && (
        <>
          {/* Hero-блок смены */}
          <div className="shift-hero">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="shift-live">
                <span className="live-dot" /> Смена активна
              </span>
              <div className="shift-rev-big">{fmtRub(revTotal)}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--mut)', marginTop: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Banknote size={14} color="var(--ok)" /> Наличные: <b style={{ color: 'var(--tx)' }}>{fmtRub(revCash)}</b> ({cashPct}%)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CreditCard size={14} color="var(--ac)" /> Карта: <b style={{ color: 'var(--tx)' }}>{fmtRub(revCard)}</b> ({cardPct}%)
                </span>
              </div>
              <div className="split-bar">
                <div className="split-cash" style={{ width: `${cashPct}%` }} />
                <div className="split-card" style={{ width: `${cardPct}%` }} />
              </div>
            </div>

            <div className="hero-metrics">
              <div className="hero-mini">
                <div className="kpi-icon" style={{ width: 34, height: 34, background: 'rgba(96, 165, 250, 0.16)', color: '#60a5fa' }}>
                  <ReceiptIcon size={17} />
                </div>
                <small>Чеков</small>
                <b>{shiftReceipts.length}</b>
              </div>
              <div className="hero-mini">
                <div className="kpi-icon" style={{ width: 34, height: 34, background: 'var(--ok-soft)', color: 'var(--ok)' }}>
                  <ShoppingBag size={17} />
                </div>
                <small>Средний чек</small>
                <b>{fmtRub(shiftReceipts.length ? revTotal / shiftReceipts.length : 0)}</b>
              </div>
              <div className="hero-mini">
                <div className="kpi-icon" style={{ width: 34, height: 34, background: 'var(--bad-soft)', color: 'var(--bad)' }}>
                  <RotateCcw size={17} />
                </div>
                <small>Возвраты</small>
                <b>{shiftRefunds.length}</b>
              </div>
            </div>
          </div>

          {/* Две премиальные карточки сверки (Наличные и Банк) */}
          <div className="shift-grid-2">
            <div className="wallet-card cash-accent">
              <div className="hd">
                <div className="panel-head" style={{ margin: 0 }}>
                  <div className="kpi-icon" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}>
                    <Banknote size={21} />
                  </div>
                  <div>
                    <h3>Денежный ящик</h3>
                    <small style={{ color: 'var(--mut)' }}>Учёт наличных и сверка</small>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <small style={{ color: 'var(--mut)', fontSize: 11, textTransform: 'uppercase' }}>Должно быть</small>
                  <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--ok)' }}>{fmtRub(expectedCash)}</div>
                </div>
              </div>

              <div className="wallet-stat-grid">
                <div className="wallet-stat">
                  <small>Размен на начало</small>
                  <input
                    className="field"
                    style={{ padding: '4px 8px', fontWeight: 700, fontSize: 15 }}
                    type="number"
                    value={shift.openingCash}
                    onChange={(e) => onUpdateShift({ openingCash: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="wallet-stat">
                  <small>Выручка налом</small>
                  <b>+{fmtRub(revCash)}</b>
                </div>
                <div className="wallet-stat">
                  <small>Внесения</small>
                  <b style={{ color: 'var(--ok)' }}>+{fmtRub(cashIn)}</b>
                </div>
                <div className="wallet-stat">
                  <small>Инкассация / изъятия</small>
                  <b style={{ color: 'var(--bad)' }}>−{fmtRub(cashOut)}</b>
                </div>
              </div>

              <div className="reconcile-box">
                <div className="lbl">Фактическая сумма в кассе</div>
                <div className="reconcile-row">
                  <input
                    className="field"
                    type="number"
                    placeholder="Пересчитайте и введите…"
                    value={shift.actualCash ?? ''}
                    onChange={(e) =>
                      onUpdateShift({ actualCash: e.target.value === '' ? null : Number(e.target.value) })
                    }
                  />
                  <button
                    className="btn btn-ok"
                    style={{ whiteSpace: 'nowrap', padding: '11px 14px' }}
                    onClick={() => onUpdateShift({ actualCash: expectedCash })}
                  >
                    <Check size={16} /> Совпадает
                  </button>
                </div>
                {cashDiff !== null && (
                  <div>
                    {cashDiff === 0 ? (
                      <span className="pill-ok">
                        <CheckCircle2 size={15} /> Касса сходится рубль в рубль
                      </span>
                    ) : (
                      <span className="pill-bad">
                        {cashDiff > 0 ? `Излишек: +${fmtRub(cashDiff)}` : `Недостача: ${fmtRub(cashDiff)}`}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="wallet-card card-accent">
              <div className="hd">
                <div className="panel-head" style={{ margin: 0 }}>
                  <div className="kpi-icon" style={{ background: 'var(--ac-soft)', color: 'var(--ac)' }}>
                    <CreditCard size={21} />
                  </div>
                  <div>
                    <h3>Банковский терминал</h3>
                    <small style={{ color: 'var(--mut)' }}>Безналичные оплаты и Z-отчёт</small>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <small style={{ color: 'var(--mut)', fontSize: 11, textTransform: 'uppercase' }}>По кассе</small>
                  <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--ac)' }}>{fmtRub(revCard)}</div>
                </div>
              </div>

              <div className="reconcile-box">
                <div className="lbl">Сумма по сверке итогов терминала</div>
                <div className="reconcile-row">
                  <input
                    className="field"
                    type="number"
                    placeholder="Введите сумму из чека терминала…"
                    value={shift.actualCard ?? ''}
                    onChange={(e) =>
                      onUpdateShift({ actualCard: e.target.value === '' ? null : Number(e.target.value) })
                    }
                  />
                  <button
                    className="btn btn-primary"
                    style={{ whiteSpace: 'nowrap', padding: '11px 14px' }}
                    onClick={() => onUpdateShift({ actualCard: revCard })}
                  >
                    <Check size={16} /> Совпадает
                  </button>
                </div>
                {cardDiff !== null && (
                  <div>
                    {cardDiff === 0 ? (
                      <span className="pill-ok">
                        <CheckCircle2 size={15} /> Итоги по банку совпали
                      </span>
                    ) : (
                      <span className="pill-bad">Расхождение по банку: {fmtRub(cardDiff)}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Почасовой график продаж */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="lbl" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <BarChart3 size={14} color="var(--ac)" /> Продажи по часам
                  </span>
                  <small style={{ color: 'var(--mut)', fontSize: 12 }}>09:00 — 20:00</small>
                </div>
                <div className="hourly-chart">
                  {hours.map((h) => {
                    const val = hourlyMap[h] || 0;
                    const pct = val > 0 ? Math.max(12, Math.round((val / maxHour) * 100)) : 4;
                    return (
                      <div key={h} className="hour-col" title={`${h}:00 — ${fmtRub(val)}`}>
                        <div className="hour-bar-wrap">
                          <div
                            className="hour-bar"
                            style={{
                              height: `${pct}%`,
                              opacity: val > 0 ? 1 : 0.2,
                            }}
                          />
                        </div>
                        <span>{h}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', gap: 10 }}>
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => window.print()}>
                  <Printer size={16} /> X-отчёт
                </button>
                <button
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmClose(true)}
                >
                  Закрыть смену
                </button>
              </div>
            </div>
          </div>

          {/* Популярные позиции с фото и рейтингом */}
          <div className="card-panel" style={{ borderRadius: 24, padding: 20 }}>
            <div className="hd">
              <div className="panel-head" style={{ margin: 0 }}>
                <div className="kpi-icon" style={{ background: 'var(--ac-soft)', color: 'var(--ac)' }}>
                  <Flame size={21} />
                </div>
                <div>
                  <h3>Топ позиций за смену</h3>
                  <small style={{ color: 'var(--mut)' }}>Самые востребованные напитки и блюда сегодня</small>
                </div>
              </div>
              {topItems.length > 0 && (
                <span className="pill-ok">
                  <Sparkles size={14} /> Лидер: {topItems[0].name}
                </span>
              )}
            </div>

            {topItems.length ? (
              <div className="top-cards-grid">
                {topItems.map((item, idx) => (
                  <div key={item.name} className="top-prod-card">
                    <span className={`rank-badge ${idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : 'rank-n'}`}>
                      #{idx + 1}
                    </span>
                    <div className="thumb" style={{ width: 56, height: 56, borderRadius: 14, flexShrink: 0 }}>
                      {item.image ? <img src={item.image} alt={item.name} /> : item.emoji}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: 'block', fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </b>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--mut)', marginTop: 2 }}>
                        <span>{item.count} шт.</span>
                        <b style={{ color: 'var(--ac)' }}>{fmtRub(item.sum)}</b>
                      </div>
                      <div className="bar">
                        <i style={{ width: `${(item.count / maxTop) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty" style={{ padding: '22px 0' }}>
                Продаж в этой смене пока нет — пробейте первый чек на вкладке «Касса»
              </div>
            )}
          </div>
        </>
      )}

      {subTab === 'cash' && (
        <>
          <div className="cash-kpi-strip">
            <div className="cash-kpi-card accent-main">
              <div>
                <small style={{ color: 'var(--mut)', fontWeight: 600 }}>Сейчас в денежном ящике</small>
                <b style={{ color: 'var(--ac)' }}>{fmtRub(expectedCash)}</b>
                <small style={{ color: 'var(--mut)', fontSize: 12 }}>
                  Размен {fmtRub(shift.openingCash)} + нал {fmtRub(revCash)}
                </small>
              </div>
              <div className="kpi-icon" style={{ width: 46, height: 46, background: 'var(--ac-soft)', color: 'var(--ac)' }}>
                <Wallet size={22} />
              </div>
            </div>

            <div className="cash-kpi-card accent-ok">
              <div>
                <small style={{ color: 'var(--mut)', fontWeight: 600 }}>Всего внесений</small>
                <b style={{ color: 'var(--ok)' }}>+{fmtRub(cashIn)}</b>
                <small style={{ color: 'var(--mut)', fontSize: 12 }}>
                  Операций: {shiftOps.filter((o) => o.type === 'in').length}
                </small>
              </div>
              <div className="kpi-icon" style={{ width: 46, height: 46, background: 'var(--ok-soft)', color: 'var(--ok)' }}>
                <ArrowDownCircle size={22} />
              </div>
            </div>

            <div className="cash-kpi-card accent-bad">
              <div>
                <small style={{ color: 'var(--mut)', fontWeight: 600 }}>Изъятия и инкассация</small>
                <b style={{ color: 'var(--bad)' }}>−{fmtRub(cashOut)}</b>
                <small style={{ color: 'var(--mut)', fontSize: 12 }}>
                  Операций: {shiftOps.filter((o) => o.type === 'out').length}
                </small>
              </div>
              <div className="kpi-icon" style={{ width: 46, height: 46, background: 'var(--bad-soft)', color: 'var(--bad)' }}>
                <ArrowUpCircle size={22} />
              </div>
            </div>
          </div>

          <div className="shift-grid-2">
            <div className={`wallet-card ${opType === 'in' ? 'cash-accent' : 'card-accent'}`}>
              <div className="panel-head">
                <div
                  className="kpi-icon"
                  style={{
                    background: opType === 'in' ? 'var(--ok-soft)' : 'var(--bad-soft)',
                    color: opType === 'in' ? 'var(--ok)' : 'var(--bad)',
                  }}
                >
                  {opType === 'in' ? <ArrowDownCircle size={21} /> : <ArrowUpCircle size={21} />}
                </div>
                <div>
                  <h3>Новая операция</h3>
                  <small style={{ color: 'var(--mut)' }}>Фиксация движения наличных в смене</small>
                </div>
              </div>

              <div className="seg-switch">
                <button
                  className={`seg-btn ${opType === 'in' ? 'on-in' : ''}`}
                  onClick={() => setOpType('in')}
                >
                  <ArrowDownCircle size={16} /> Внесение
                </button>
                <button
                  className={`seg-btn ${opType === 'out' ? 'on-out' : ''}`}
                  onClick={() => setOpType('out')}
                >
                  <ArrowUpCircle size={16} /> Изъятие
                </button>
              </div>

              <div className="lbl">Сумма операции</div>
              <div className="amount-input-wrap">
                <input
                  className="amount-input"
                  type="number"
                  placeholder="0"
                  value={opAmount}
                  onChange={(e) => setOpAmount(e.target.value)}
                />
                <span className="amount-rub">₽</span>
              </div>

              <div className="opts">
                {QUICK_OP_AMOUNTS.map((a) => (
                  <button
                    key={a}
                    className={`opt-chip ${Number(opAmount) === a ? 'on' : ''}`}
                    onClick={() => setOpAmount(String(a))}
                  >
                    {a} ₽
                  </button>
                ))}
                {opType === 'out' && revCash > 0 && (
                  <button
                    className={`opt-chip ${Number(opAmount) === revCash ? 'on' : ''}`}
                    onClick={() => setOpAmount(String(revCash))}
                  >
                    Вся выручка ({revCash} ₽)
                  </button>
                )}
              </div>

              <div className="lbl">Комментарий / причина</div>
              <input
                className="field"
                placeholder={opType === 'in' ? 'Размен на кассу' : 'Инкассация / закупка молока'}
                value={opReason}
                onChange={(e) => setOpReason(e.target.value)}
              />
              <div className="opts">
                {(opType === 'in' ? QUICK_REASONS_IN : QUICK_REASONS_OUT).map((r) => (
                  <button
                    key={r}
                    className={`opt-chip ${opReason === r ? 'on' : ''}`}
                    onClick={() => setOpReason(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                className={`btn ${opType === 'in' ? 'btn-ok' : 'btn-primary'}`}
                style={{ padding: 15, fontSize: 15, marginTop: 4 }}
                disabled={!Number(opAmount) || Number(opAmount) <= 0}
                onClick={handleOpSubmit}
              >
                {opType === 'in' ? 'Внести в кассу' : 'Провести изъятие'}
                {Number(opAmount) > 0 ? ` · ${fmtRub(Number(opAmount))}` : ''}
              </button>
            </div>

            <div className="wallet-card">
              <div className="hd" style={{ flexWrap: 'wrap' }}>
                <div>
                  <h3>Журнал операций ({filteredOps.length})</h3>
                  <small style={{ color: 'var(--mut)' }}>История движений за смену №{shift.id}</small>
                </div>
                <div className="tabs" style={{ padding: 3 }}>
                  <button
                    className={`tab ${opFilter === 'all' ? 'on' : ''}`}
                    style={{ padding: '6px 11px', fontSize: 12 }}
                    onClick={() => setOpFilter('all')}
                  >
                    Все
                  </button>
                  <button
                    className={`tab ${opFilter === 'in' ? 'on' : ''}`}
                    style={{ padding: '6px 11px', fontSize: 12 }}
                    onClick={() => setOpFilter('in')}
                  >
                    Внесения
                  </button>
                  <button
                    className={`tab ${opFilter === 'out' ? 'on' : ''}`}
                    style={{ padding: '6px 11px', fontSize: 12 }}
                    onClick={() => setOpFilter('out')}
                  >
                    Изъятия
                  </button>
                </div>
              </div>

              {filteredOps.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filteredOps.map((op) => (
                    <div key={op.id} className="list-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          className="kpi-icon"
                          style={{
                            width: 40,
                            height: 40,
                            background: op.type === 'in' ? 'var(--ok-soft)' : 'var(--bad-soft)',
                            color: op.type === 'in' ? 'var(--ok)' : 'var(--bad)',
                          }}
                        >
                          {op.type === 'in' ? <ArrowDownCircle size={19} /> : <ArrowUpCircle size={19} />}
                        </div>
                        <div>
                          <b>{op.reason}</b>
                          <div style={{ fontSize: 12, color: 'var(--mut)' }}>
                            {fmtTime(op.time)} · {op.cashier}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <b style={{ fontSize: 17, color: op.type === 'in' ? 'var(--ok)' : 'var(--bad)' }}>
                          {op.type === 'in' ? '+' : '−'}
                          {fmtRub(op.amount)}
                        </b>
                        <button
                          className="icon-btn"
                          style={{ padding: 8, color: 'var(--bad)' }}
                          title="Удалить операцию"
                          onClick={() => onDeleteCashOp(op.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-box">
                  <div className="empty-icon">
                    <Wallet size={26} />
                  </div>
                  <b>Операций пока нет</b>
                  <small style={{ maxWidth: 260 }}>
                    Добавьте внесение размена или инкассацию слева — остаток денежного ящика пересчитается автоматически.
                  </small>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {subTab === 'checklists' && (
        <>
          <div className="check-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <ProgressRing
                pct={totalCheckCount ? Math.round((totalCheckDone / totalCheckCount) * 100) : 0}
                color="var(--ok)"
              />
              <div>
                <h3>Готовность смены: {totalCheckDone} из {totalCheckCount} задач</h3>
                <small style={{ color: 'var(--mut)' }}>
                  Открытие: {openDone}/{openItems.length} · Закрытие: {closeDone}/{closeItems.length}
                </small>
              </div>
            </div>
            {totalCheckDone === totalCheckCount && totalCheckCount > 0 ? (
              <span className="pill-ok">
                <CheckCircle2 size={16} /> Все стандарты смены выполнены
              </span>
            ) : (
              <span className="pill-warn">
                <Clock size={15} /> Осталось задач: {totalCheckCount - totalCheckDone}
              </span>
            )}
          </div>

          <div className="shift-grid-2">
            <div className="wallet-card cash-accent">
              <div className="hd">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <ProgressRing
                    pct={openItems.length ? Math.round((openDone / openItems.length) * 100) : 0}
                    color="var(--ok)"
                  />
                  <div>
                    <h3>Чек-лист открытия</h3>
                    <small style={{ color: 'var(--mut)' }}>
                      Выполнено {openDone} из {openItems.length}
                    </small>
                  </div>
                </div>
                <button className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => toggleAllTasks('open')}>
                  <CheckCheck size={15} /> {openDone === openItems.length ? 'Сбросить' : 'Все'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {openItems.map((item) => {
                  const checked = !!shift.checklistOpen[item];
                  return (
                    <button
                      key={item}
                      className={`check-card ${checked ? 'done' : ''}`}
                      onClick={() =>
                        onUpdateShift({
                          checklistOpen: { ...shift.checklistOpen, [item]: !checked },
                        })
                      }
                    >
                      <span className="check-box">{checked && <Check size={15} strokeWidth={3} />}</span>
                      <span className="check-item-icon">{checklistIcon(item)}</span>
                      <span style={{ flex: 1, textDecoration: checked ? 'line-through' : undefined, color: checked ? 'var(--mut)' : 'var(--tx)' }}>
                        {item}
                      </span>
                      {checked && <span className="pill-ok" style={{ fontSize: 11, padding: '3px 8px' }}>Готово</span>}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                <input
                  className="field"
                  placeholder="Добавить пункт открытия…"
                  value={newOpenTask}
                  onChange={(e) => setNewOpenTask(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomTask('open')}
                />
                <button className="btn btn-ok" style={{ padding: '0 14px' }} onClick={() => addCustomTask('open')}>
                  <Plus size={18} />
                </button>
              </div>
            </div>

            <div className="wallet-card card-accent">
              <div className="hd">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <ProgressRing
                    pct={closeItems.length ? Math.round((closeDone / closeItems.length) * 100) : 0}
                    color="var(--ac)"
                  />
                  <div>
                    <h3>Чек-лист закрытия</h3>
                    <small style={{ color: 'var(--mut)' }}>
                      Выполнено {closeDone} из {closeItems.length}
                    </small>
                  </div>
                </div>
                <button className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 12 }} onClick={() => toggleAllTasks('close')}>
                  <CheckCheck size={15} /> {closeDone === closeItems.length ? 'Сбросить' : 'Все'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {closeItems.map((item) => {
                  const checked = !!shift.checklistClose[item];
                  return (
                    <button
                      key={item}
                      className={`check-card ${checked ? 'done' : ''}`}
                      onClick={() =>
                        onUpdateShift({
                          checklistClose: { ...shift.checklistClose, [item]: !checked },
                        })
                      }
                    >
                      <span className="check-box">{checked && <Check size={15} strokeWidth={3} />}</span>
                      <span className="check-item-icon">{checklistIcon(item)}</span>
                      <span style={{ flex: 1, textDecoration: checked ? 'line-through' : undefined, color: checked ? 'var(--mut)' : 'var(--tx)' }}>
                        {item}
                      </span>
                      {checked && <span className="pill-ok" style={{ fontSize: 11, padding: '3px 8px' }}>Готово</span>}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                <input
                  className="field"
                  placeholder="Добавить пункт закрытия…"
                  value={newCloseTask}
                  onChange={(e) => setNewCloseTask(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomTask('close')}
                />
                <button className="btn btn-primary" style={{ padding: '0 14px' }} onClick={() => addCustomTask('close')}>
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {subTab === 'archive' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {closedShifts.length ? (
            closedShifts.map((cs) => {
              const diff = cs.actualCash !== null ? cs.actualCash - cs.expectedCash : null;
              return (
                <div key={`${cs.id}_${cs.closedAt}`} className="wallet-card">
                  <div className="hd" style={{ flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="kpi-icon" style={{ background: 'var(--ac-soft)', color: 'var(--ac)' }}>
                        <Archive size={20} />
                      </div>
                      <div>
                        <h3>
                          Смена №{cs.id} · {cs.cashier}
                        </h3>
                        <small style={{ color: 'var(--mut)' }}>
                          {fmtTime(cs.openedAt)} — {fmtTime(cs.closedAt)}
                        </small>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <b style={{ fontSize: 24, color: 'var(--ac)' }}>{fmtRub(cs.revTotal)}</b>
                      <div style={{ fontSize: 12, color: 'var(--mut)' }}>
                        Чеков: {cs.receiptsCount} · Возвратов: {cs.refundsCount}
                      </div>
                    </div>
                  </div>
                  <div className="wallet-stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                    <div className="wallet-stat">
                      <small>Наличные</small>
                      <b>{fmtRub(cs.revCash)}</b>
                    </div>
                    <div className="wallet-stat">
                      <small>По карте</small>
                      <b>{fmtRub(cs.revCard)}</b>
                    </div>
                    <div className="wallet-stat">
                      <small>Внесения / Инкассация</small>
                      <b>+{fmtRub(cs.cashIn)} / −{fmtRub(cs.cashOut)}</b>
                    </div>
                    <div className="wallet-stat">
                      <small>Сверка ящика</small>
                      {diff === null ? (
                        <span style={{ color: 'var(--mut)', fontSize: 13 }}>Не вводилась</span>
                      ) : diff === 0 ? (
                        <b style={{ color: 'var(--ok)' }}>Сошлась ✓</b>
                      ) : (
                        <b style={{ color: 'var(--bad)' }}>{diff > 0 ? `+${fmtRub(diff)}` : fmtRub(diff)}</b>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="wallet-card">
              <div className="empty-box">
                <div className="empty-icon">
                  <Archive size={26} />
                </div>
                <b>Закрытых смен пока нет</b>
                <small style={{ maxWidth: 280 }}>
                  После закрытия смены её Z-отчёт автоматически сохранится здесь.
                </small>
              </div>
            </div>
          )}
        </div>
      )}

      {confirmClose && (
        <div className="modal-backdrop" onClick={() => setConfirmClose(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>Закрыть смену №{shift.id}?</h2>
            <p style={{ color: 'var(--mut)', fontSize: 14 }}>
              Выручка за смену: <b>{fmtRub(revTotal)}</b> ({shiftReceipts.length} чеков). История чеков сохранится, откроется новая смена №{shift.id + 1}.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmClose(false)}>
                Отмена
              </button>
              <button
                className="btn btn-danger"
                style={{ flex: 1 }}
                onClick={() => {
                  onCloseShift({
                    id: shift.id,
                    openedAt: shift.openedAt,
                    closedAt: Date.now(),
                    cashier: shift.cashier,
                    receiptsCount: shiftReceipts.length,
                    refundsCount: shiftRefunds.length,
                    revTotal,
                    revCash,
                    revCard,
                    cashIn,
                    cashOut,
                    openingCash: shift.openingCash,
                    expectedCash,
                    actualCash: shift.actualCash,
                    actualCard: shift.actualCard,
                  });
                  setConfirmClose(false);
                }}
              >
                Закрыть смену
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
