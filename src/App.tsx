import { useEffect, useState } from 'react';
import {
  Banknote,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  History,
  Lock,
  Moon,
  Percent,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES, DEFAULT_STATE, MILKS, SYRUPS } from './data/defaults';
import { AppState, CartItem, PaymentKind, Product, Receipt } from './types';
import {
  fmtRub,
  formatModsSummary,
  itemKey,
  itemUnitPrice,
  orderAfterDiscount,
  orderTotal,
} from './utils/calc';
import { ModifierModal } from './components/ModifierModal';
import { PaymentModal } from './components/PaymentModal';
import { GuestModal } from './components/GuestModal';
import { HistoryView } from './components/HistoryView';
import { ShiftView } from './components/ShiftView';
import { MenuView } from './components/MenuView';
import { PinLockModal } from './components/PinLockModal';
import { SettingsModal } from './components/SettingsModal';
import { AmbientBackground } from './components/AmbientBackground';
import { clearAppState, loadAppState, saveAppState } from './utils/db';

function normalizeState(raw: Partial<AppState> | null): AppState {
  if (!raw) return DEFAULT_STATE;
  const parsed: AppState = { ...DEFAULT_STATE, ...raw };
  const migratedProducts = (parsed.products || DEFAULT_STATE.products).map((p) => {
    let next = p;
    if (next.category === 'Не кофе') {
      next = { ...next, category: next.name.toLowerCase().includes('какао') ? 'Напитки' : 'Чай' };
    }
    if (next.category === 'Прочее') {
      next = { ...next, category: 'Напитки' };
    }
    const def = DEFAULT_STATE.products.find((d) => d.id === next.id);
    if (def?.image && (!next.image || next.image.endsWith('.svg') || (next.id === 18 && next.image === '/img/p2.jpg'))) {
      next = { ...next, image: def.image };
    }
    return next;
  });
  const existingIds = new Set(migratedProducts.map((p) => p.id));
  DEFAULT_STATE.products.forEach((def) => {
    if (!existingIds.has(def.id)) migratedProducts.push(def);
  });
  return { ...parsed, products: migratedProducts };
}

export function App() {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<'cash' | 'hist' | 'shift' | 'menu'>('cash');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [query, setQuery] = useState('');
  const [modProduct, setModProduct] = useState<Product | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [payMode, setPayMode] = useState<PaymentKind | null>(null);
  const [guestOpen, setGuestOpen] = useState(false);
  const [discOpen, setDiscOpen] = useState(false);
  const [discDraft, setDiscDraft] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<Receipt | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  useEffect(() => {
    let alive = true;
    loadAppState().then((loaded) => {
      if (!alive) return;
      if (loaded) setState(normalizeState(loaded));
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      saveAppState(state);
    }, 150);
    return () => clearTimeout(timer);
  }, [state, hydrated]);

  useEffect(() => {
    document.body.classList.toggle('light', state.settings.theme === 'light');
  }, [state.settings.theme]);

  // Глобальный перехватчик сканера штрихкодов (быстрый ввод + Enter)
  useEffect(() => {
    let buf = '';
    let lastTs = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if (view !== 'cash' || locked || payMode || modProduct || guestOpen || settingsOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const now = Date.now();
      if (now - lastTs > 120) buf = '';
      lastTs = now;

      if (e.key === 'Enter' && buf.length >= 4) {
        const code = buf;
        buf = '';
        const found = state.products.find((p) => p.inStock && p.barcode === code);
        if (found) {
          handleProductClick(found);
          showToast(`Сканер: ${found.name}`);
        } else {
          showToast(`Штрихкод ${code} не найден`);
        }
      } else if (e.key.length === 1) {
        buf += e.key;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, locked, payMode, modProduct, guestOpen, settingsOpen, state.products, state.activeOrderIdx]);

  const activeStaff =
    state.staff.find((s) => s.id === state.activeStaffId) || state.staff[0];
  const currentOrder = state.orders[state.activeOrderIdx] || state.orders[0];
  const activeGuest = state.guests.find((g) => g.id === currentOrder.guestId) || null;
  const total = orderTotal(currentOrder);
  const afterDisc = orderAfterDiscount(currentOrder);

  const updateCurrentOrder = (updater: (order: typeof currentOrder) => typeof currentOrder) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o, idx) => (idx === prev.activeOrderIdx ? updater(o) : o)),
    }));
  };

  const addItemToOrder = (item: Omit<CartItem, 'uid' | 'qty'>) => {
    const key = itemKey(item);
    updateCurrentOrder((order) => {
      const existing = order.items.find((i) => itemKey(i) === key);
      if (existing) {
        return {
          ...order,
          items: order.items.map((i) => (i.uid === existing.uid ? { ...i, qty: i.qty + 1 } : i)),
        };
      }
      return {
        ...order,
        items: [...order.items, { ...item, uid: `${Date.now()}_${Math.random()}`, qty: 1 }],
      };
    });
  };

  const replaceCartItem = (uid: string, updated: Omit<CartItem, 'uid' | 'qty'>) => {
    updateCurrentOrder((order) => {
      const nextItems = order.items.map((i) =>
        i.uid === uid ? { ...updated, uid: i.uid, qty: i.qty } : i
      );
      const nextAfterDisc = Math.round(
        nextItems.reduce((s, i) => s + itemUnitPrice(i) * i.qty, 0) * (1 - order.discountPct / 100)
      );
      return {
        ...order,
        items: nextItems,
        pointsUsed: Math.min(order.pointsUsed, nextAfterDisc),
      };
    });
  };

  const handleProductClick = (product: Product) => {
    if (!product.inStock) return;
    if (!product.hasMods) {
      addItemToOrder({
        productId: product.id,
        name: product.name,
        emoji: product.emoji,
        image: product.image,
        size: '',
        price: product.prices[0],
        milk: MILKS[0],
        syrup: SYRUPS[0],
        extras: [],
        hasMods: false,
      });
      return;
    }
    setModProduct(product);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim()) {
      const exactBarcode = state.products.find(
        (p) => p.inStock && p.barcode && p.barcode === query.trim()
      );
      if (exactBarcode) {
        handleProductClick(exactBarcode);
        setQuery('');
      }
    }
  };

  const changeQty = (uid: string, delta: number) => {
    updateCurrentOrder((order) => {
      const nextItems = order.items
        .map((i) => (i.uid === uid ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
      const nextAfterDisc = Math.round(
        nextItems.reduce((s, i) => s + itemUnitPrice(i) * i.qty, 0) * (1 - order.discountPct / 100)
      );
      return {
        ...order,
        items: nextItems,
        pointsUsed: Math.min(order.pointsUsed, nextAfterDisc),
      };
    });
  };

  const handleCompletePayment = (
    kind: PaymentKind,
    cashAmount: number,
    cardAmount: number,
    change: number
  ) => {
    const earned = activeGuest ? Math.round((total * state.settings.cashbackPct) / 100) : 0;
    const receipt: Receipt = {
      no: state.receiptSeq,
      orderId: currentOrder.id,
      time: Date.now(),
      cashier: activeStaff.name,
      items: currentOrder.items,
      discountPct: currentOrder.discountPct,
      guestId: activeGuest?.id || null,
      guestName: activeGuest?.name || null,
      pointsUsed: currentOrder.pointsUsed,
      pointsEarned: earned,
      total,
      paymentKind: kind,
      cashAmount,
      cardAmount,
      change,
      refunded: false,
      shiftId: state.shift.id,
    };

    setState((prev) => {
      const nextOrders = prev.orders.filter((_, idx) => idx !== prev.activeOrderIdx);
      const nextSeq = prev.orderSeq + (nextOrders.length ? 0 : 1);
      if (!nextOrders.length) {
        nextOrders.push({
          id: nextSeq,
          items: [],
          discountPct: 0,
          guestId: null,
          pointsUsed: 0,
          createdAt: Date.now(),
        });
      }

      const nextGuests = prev.guests.map((g) => {
        if (g.id !== activeGuest?.id) return g;
        const recent = [
          ...currentOrder.items.map(({ uid, qty, ...rest }) => rest),
          ...g.lastItems,
        ].slice(0, 5);
        return {
          ...g,
          points: Math.max(0, g.points - currentOrder.pointsUsed) + earned,
          visits: g.visits + 1,
          lastItems: recent,
        };
      });

      return {
        ...prev,
        guests: nextGuests,
        orders: nextOrders,
        activeOrderIdx: 0,
        orderSeq: nextSeq,
        receiptSeq: prev.receiptSeq + 1,
        receipts: [receipt, ...prev.receipts],
      };
    });

    setPayMode(null);
    setLastReceipt(receipt);
  };

  const handleDeferOrder = () => {
    setState((prev) => {
      const nextSeq = prev.orderSeq + 1;
      const updated = prev.orders.map((o, idx) =>
        idx === prev.activeOrderIdx ? { ...o, deferred: true } : o
      );
      updated.push({
        id: nextSeq,
        items: [],
        discountPct: 0,
        guestId: null,
        pointsUsed: 0,
        createdAt: Date.now(),
      });
      return {
        ...prev,
        orders: updated,
        activeOrderIdx: updated.length - 1,
        orderSeq: nextSeq,
      };
    });
    setPayMode(null);
  };

  const createNewOrder = () => {
    setState((prev) => {
      const nextSeq = prev.orderSeq + 1;
      return {
        ...prev,
        orders: [
          ...prev.orders,
          {
            id: nextSeq,
            items: [],
            discountPct: 0,
            guestId: null,
            pointsUsed: 0,
            createdAt: Date.now(),
          },
        ],
        activeOrderIdx: prev.orders.length,
        orderSeq: nextSeq,
      };
    });
  };

  const clearOrRemoveOrder = () => {
    setState((prev) => {
      if (prev.orders.length > 1) {
        const nextOrders = prev.orders.filter((_, idx) => idx !== prev.activeOrderIdx);
        return {
          ...prev,
          orders: nextOrders,
          activeOrderIdx: Math.max(0, prev.activeOrderIdx - 1),
        };
      }
      return {
        ...prev,
        orders: prev.orders.map((o, idx) =>
          idx === prev.activeOrderIdx
            ? { ...o, items: [], discountPct: 0, guestId: null, pointsUsed: 0, deferred: false }
            : o
        ),
      };
    });
  };

  const visibleProducts = state.products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (q) {
      return p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q));
    }
    return p.category === category;
  });

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kassa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`app ${view !== 'cash' ? 'nocart' : ''}`}>
      <AmbientBackground
        view={view}
        theme={state.settings.theme}
        enabled={state.settings.liveBg !== false}
      />
      <div className="main">
        <div className="topbar">
          <div className="tabs">
            <button className={`tab ${view === 'cash' ? 'on' : ''}`} onClick={() => setView('cash')}>
              <ShoppingBag size={16} /> Касса
            </button>
            <button className={`tab ${view === 'hist' ? 'on' : ''}`} onClick={() => setView('hist')}>
              <History size={16} /> История
            </button>
            <button className={`tab ${view === 'shift' ? 'on' : ''}`} onClick={() => setView('shift')}>
              <ClipboardList size={16} /> Смена
            </button>
            <button className={`tab ${view === 'menu' ? 'on' : ''}`} onClick={() => setView('menu')}>
              <BookOpen size={16} /> Меню
            </button>
          </div>

          {view === 'cash' && (
            <div className="search-wrap">
              <Search size={17} />
              <input
                className="search"
                style={{ paddingRight: query ? 38 : 14 }}
                placeholder="Поиск или скан штрихкода…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
              {query && (
                <button
                  style={{ position: 'absolute', right: 10, color: 'var(--mut)', padding: 4 }}
                  title="Очистить поиск"
                  onClick={() => setQuery('')}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          )}

          <button
            className="icon-btn"
            title="Переключить тему"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                },
              }))
            }
          >
            {state.settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button className="icon-btn" title="Настройки" onClick={() => setSettingsOpen(true)}>
            <Settings size={17} />
          </button>

          <button className="icon-btn" title="Сменить кассира / Заблокировать" onClick={() => setLocked(true)}>
            <Lock size={16} /> {activeStaff.name}
          </button>
        </div>

        {view === 'cash' && (
          <>
            <div className="cats">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  className={`cat ${category === c ? 'on' : ''}`}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {activeGuest && activeGuest.lastItems.length > 0 && (
              <div className="guest-favs">
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ac)', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={14} /> Любимое ({activeGuest.name}):
                </span>
                {activeGuest.lastItems.map((fav, idx) => (
                  <button
                    key={idx}
                    className="guest-fav-chip"
                    onClick={() => addItemToOrder(fav)}
                  >
                    <span>{fav.emoji}</span>
                    <span>
                      {fav.name} {fav.size}
                    </span>
                    <span style={{ color: 'var(--ac)' }}>{fmtRub(itemUnitPrice(fav))}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="grid">
              {visibleProducts.map((p, idx) => (
                <button
                  key={p.id}
                  className={`product-card ${!p.inStock ? 'out' : ''}`}
                  style={{ ['--i' as string]: idx }}
                  onClick={() => handleProductClick(p)}
                >
                  <div className="product-img">
                    {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <span>{p.emoji}</span>}
                    <span className={`card-badge ${!p.inStock ? 'stop' : ''}`}>
                      {p.inStock ? p.category : 'Стоп-лист'}
                    </span>
                    {p.inStock && (
                      <span className="card-add">
                        <Plus size={20} strokeWidth={2.6} />
                      </span>
                    )}
                  </div>
                  <div className="card-info">
                    <b>{p.name}</b>
                    <span className="price-pill">
                      {p.prices.length > 1 ? `от ${fmtRub(p.prices[0])}` : fmtRub(p.prices[0])}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {view === 'hist' && (
          <HistoryView
            receipts={state.receipts}
            shopName={state.settings.shopName}
            onRefund={(no) =>
              setState((prev) => {
                const target = prev.receipts.find((r) => r.no === no);
                if (!target || target.refunded) return prev;
                const nextGuests = target.guestId
                  ? prev.guests.map((g) =>
                      g.id === target.guestId
                        ? {
                            ...g,
                            points: Math.max(0, g.points + target.pointsUsed - target.pointsEarned),
                          }
                        : g
                    )
                  : prev.guests;
                return {
                  ...prev,
                  guests: nextGuests,
                  receipts: prev.receipts.map((r) => (r.no === no ? { ...r, refunded: true } : r)),
                };
              })
            }
          />
        )}

        {view === 'shift' && (
          <ShiftView
            shift={state.shift}
            closedShifts={state.closedShifts || []}
            products={state.products}
            receipts={state.receipts}
            cashOps={state.cashOps}
            deferredOrders={state.orders.filter((o) => o.deferred && o.items.length > 0)}
            onAddCashOp={(type, amount, reason) =>
              setState((prev) => ({
                ...prev,
                cashOps: [
                  {
                    id: `${Date.now()}`,
                    time: Date.now(),
                    shiftId: prev.shift.id,
                    type,
                    amount,
                    reason,
                    cashier: activeStaff.name,
                  },
                  ...prev.cashOps,
                ],
              }))
            }
            onDeleteCashOp={(id) =>
              setState((prev) => ({
                ...prev,
                cashOps: prev.cashOps.filter((o) => o.id !== id),
              }))
            }
            onUpdateShift={(patch) =>
              setState((prev) => ({ ...prev, shift: { ...prev.shift, ...patch } }))
            }
            onCloseShift={(summary) =>
              setState((prev) => ({
                ...prev,
                closedShifts: [summary, ...(prev.closedShifts || [])],
                shift: {
                  id: prev.shift.id + 1,
                  openedAt: Date.now(),
                  cashier: activeStaff.name,
                  openingCash: prev.shift.actualCash ?? prev.shift.openingCash,
                  actualCash: null,
                  actualCard: null,
                  checklistOpen: {},
                  checklistClose: {},
                },
              }))
            }
          />
        )}

        {view === 'menu' && (
          <MenuView
            products={state.products}
            onSaveProduct={(prod) =>
              setState((prev) => {
                const exists = prev.products.some((p) => p.id === prod.id);
                return {
                  ...prev,
                  products: exists
                    ? prev.products.map((p) => (p.id === prod.id ? prod : p))
                    : [...prev.products, prod],
                };
              })
            }
            onToggleStock={(id) =>
              setState((prev) => ({
                ...prev,
                products: prev.products.map((p) => (p.id === id ? { ...p, inStock: !p.inStock } : p)),
              }))
            }
            onDeleteProduct={(id) =>
              setState((prev) => ({
                ...prev,
                products: prev.products.filter((p) => p.id !== id),
              }))
            }
          />
        )}
      </div>

      {view === 'cash' && (
        <aside className="side">
          <div className="hd">
            <h2>
              Заказ №{currentOrder.id}
              {currentOrder.deferred && (
                <span className="pill-warn" style={{ marginLeft: 8, fontSize: 11 }}>
                  Отложен
                </span>
              )}
            </h2>
            <button className="btn btn-ghost" style={{ padding: '8px 12px' }} onClick={createNewOrder}>
              <Plus size={16} /> Заказ
            </button>
          </div>

          <div className="queue">
            {state.orders.map((o, idx) => (
              <button
                key={o.id}
                className={`q-btn ${idx === state.activeOrderIdx ? 'on' : ''} ${o.deferred ? 'def' : ''}`}
                onClick={() => setState((prev) => ({ ...prev, activeOrderIdx: idx }))}
              >
                №{o.id} · {o.items.reduce((s, i) => s + i.qty, 0)}
              </button>
            ))}
          </div>

          <div className="cart">
            {currentOrder.items.length ? (
              currentOrder.items.map((item) => (
                <div key={item.uid} className="cart-item">
                  <div
                    className="thumb"
                    style={{ cursor: item.hasMods ? 'pointer' : undefined }}
                    title={item.hasMods ? 'Нажмите, чтобы изменить добавки' : undefined}
                    onClick={() => {
                      if (!item.hasMods) return;
                      const prod = state.products.find((p) => p.id === item.productId);
                      if (prod) {
                        setEditingCartItem(item);
                        setModProduct(prod);
                      }
                    }}
                  >
                    {item.image ? <img src={item.image} alt={item.name} /> : item.emoji}
                  </div>
                  <b
                    style={{ cursor: item.hasMods ? 'pointer' : undefined }}
                    onClick={() => {
                      if (!item.hasMods) return;
                      const prod = state.products.find((p) => p.id === item.productId);
                      if (prod) {
                        setEditingCartItem(item);
                        setModProduct(prod);
                      }
                    }}
                  >
                    {item.name} {item.size}
                  </b>
                  <b>{fmtRub(itemUnitPrice(item) * item.qty)}</b>
                  <small>
                    {formatModsSummary(item)}
                    {item.hasMods && (
                      <button
                        style={{ color: 'var(--ac)', marginLeft: 8, fontWeight: 600 }}
                        onClick={() => {
                          const prod = state.products.find((p) => p.id === item.productId);
                          if (prod) {
                            setEditingCartItem(item);
                            setModProduct(prod);
                          }
                        }}
                      >
                        изм.
                      </button>
                    )}
                  </small>
                  <div className="qty-row">
                    <div className="qty">
                      <button onClick={() => changeQty(item.uid, -1)}>−</button>
                      <span>{item.qty}</span>
                      <button onClick={() => changeQty(item.uid, 1)}>+</button>
                    </div>
                    <small style={{ color: 'var(--mut)' }}>{fmtRub(itemUnitPrice(item))} / шт.</small>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty">
                Корзина пуста
                <br />
                Нажмите на карточку товара слева
              </div>
            )}
          </div>

          <div className="guest-box">
            <div className="guest-top">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color={activeGuest ? 'var(--ac)' : 'var(--mut)'} />
                {activeGuest ? (
                  <div>
                    <b>{activeGuest.name}</b>{' '}
                    <span style={{ color: 'var(--ok)', fontWeight: 700 }}>· {activeGuest.points} б.</span>
                  </div>
                ) : (
                  <span style={{ color: 'var(--mut)' }}>Гость не выбран</span>
                )}
              </div>
              <button style={{ color: 'var(--ac)', fontWeight: 700 }} onClick={() => setGuestOpen(true)}>
                {activeGuest ? 'Сменить' : 'Выбрать'}
              </button>
            </div>

            {activeGuest && activeGuest.points > 0 && afterDisc > 0 && (
              <div className="points-bar">
                {currentOrder.pointsUsed > 0 ? (
                  <>
                    <span style={{ color: 'var(--ok)', fontWeight: 600 }}>
                      Списано: {currentOrder.pointsUsed} б.
                    </span>
                    <button
                      style={{ color: 'var(--bad)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => updateCurrentOrder((o) => ({ ...o, pointsUsed: 0 }))}
                    >
                      <X size={14} /> Отменить
                    </button>
                  </>
                ) : (
                  <>
                    <span style={{ color: 'var(--mut)' }}>
                      Можно списать до {Math.min(activeGuest.points, afterDisc)} б.
                    </span>
                    <button
                      style={{ color: 'var(--ok)', fontWeight: 700 }}
                      onClick={() =>
                        updateCurrentOrder((o) => ({
                          ...o,
                          pointsUsed: Math.min(activeGuest.points, afterDisc),
                        }))
                      }
                    >
                      Списать
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="sum">
            <div className="sum-row">
              <span>Скидка</span>
              <button
                style={{ color: 'var(--ac)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => {
                  setDiscDraft(String(currentOrder.discountPct || ''));
                  setDiscOpen(true);
                }}
              >
                <Percent size={13} /> {currentOrder.discountPct}% · задать
              </button>
            </div>
            <div className="sum-total">
              <span>Итого</span>
              <span>{fmtRub(total)}</span>
            </div>
          </div>

          <div className="pay-grid">
            <button
              className="btn btn-ok pay-big"
              disabled={!currentOrder.items.length}
              onClick={() => setPayMode('Наличные')}
            >
              <Banknote size={19} /> Наличные
            </button>
            <button
              className="btn btn-primary pay-big"
              disabled={!currentOrder.items.length}
              onClick={() => setPayMode('Карта')}
            >
              <CreditCard size={19} /> По карте
            </button>
          </div>

          <button className="btn btn-danger" onClick={clearOrRemoveOrder}>
            <Trash2 size={15} /> {state.orders.length > 1 ? 'Удалить заказ' : 'Очистить заказ'}
          </button>
        </aside>
      )}

      {modProduct && (
        <ModifierModal
          product={modProduct}
          initialItem={editingCartItem || undefined}
          onClose={() => {
            setModProduct(null);
            setEditingCartItem(null);
          }}
          onAdd={(item) => {
            if (editingCartItem) {
              replaceCartItem(editingCartItem.uid, item);
            } else {
              addItemToOrder(item);
            }
          }}
        />
      )}

      {toast && <div className="toast-pill">{toast}</div>}

      {payMode && (
        <PaymentModal
          total={total}
          initialMode={payMode}
          onClose={() => setPayMode(null)}
          onComplete={handleCompletePayment}
          onDefer={handleDeferOrder}
        />
      )}

      {guestOpen && (
        <GuestModal
          guests={state.guests}
          cashbackPct={state.settings.cashbackPct}
          selectedGuestId={currentOrder.guestId}
          onSelect={(guestId) =>
            updateCurrentOrder((o) => ({ ...o, guestId, pointsUsed: 0 }))
          }
          onCreate={(name, phone) => {
            const newId = `g_${Date.now()}`;
            setState((prev) => ({
              ...prev,
              guests: [
                { id: newId, name, phone, points: 0, visits: 0, lastItems: [] },
                ...prev.guests,
              ],
              orders: prev.orders.map((o, idx) =>
                idx === prev.activeOrderIdx ? { ...o, guestId: newId, pointsUsed: 0 } : o
              ),
            }));
          }}
          onClose={() => setGuestOpen(false)}
        />
      )}

      {discOpen && (
        <div className="modal-backdrop" onClick={() => setDiscOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 360 }} onClick={(e) => e.stopPropagation()}>
            <h2>Скидка на заказ, %</h2>
            <div className="opts">
              {[0, 5, 10, 15, 20, 50].map((v) => (
                <button
                  key={v}
                  className={`opt-chip ${Number(discDraft) === v ? 'on' : ''}`}
                  onClick={() => setDiscDraft(String(v))}
                >
                  {v}%
                </button>
              ))}
            </div>
            <input
              className="field"
              type="number"
              min={0}
              max={100}
              value={discDraft}
              onChange={(e) => setDiscDraft(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setDiscOpen(false)}>
                Отмена
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 2 }}
                onClick={() => {
                  const val = Math.min(100, Math.max(0, Number(discDraft) || 0));
                  updateCurrentOrder((o) => ({ ...o, discountPct: val, pointsUsed: 0 }));
                  setDiscOpen(false);
                }}
              >
                Применить
              </button>
            </div>
          </div>
        </div>
      )}

      {lastReceipt && (
        <div className="modal-backdrop" onClick={() => setLastReceipt(null)}>
          <div className="modal-box" style={{ maxWidth: 400, textAlign: 'center', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: 'var(--ok-soft)', color: 'var(--ok)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={36} />
            </div>
            <h2>Чек №{lastReceipt.no} пробит</h2>
            <div className="lbl">
              {lastReceipt.paymentKind} · {fmtRub(lastReceipt.total)}
            </div>
            {lastReceipt.change > 0 && (
              <div className="big-num" style={{ color: 'var(--ok)' }}>
                Сдача: {fmtRub(lastReceipt.change)}
              </div>
            )}
            {lastReceipt.pointsEarned > 0 && (
              <span className="pill-ok">
                Гостю начислено +{lastReceipt.pointsEarned} баллов
              </span>
            )}
            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => setLastReceipt(null)}
            >
              Новый заказ
            </button>
          </div>
        </div>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={state.settings}
          onSave={(next) => setState((prev) => ({ ...prev, settings: next }))}
          onExportBackup={exportBackup}
          onImportBackup={(imported) => {
            setState(normalizeState(imported));
            showToast('База успешно восстановлена из бэкапа');
          }}
          onResetDemo={() => {
            clearAppState();
            setState(DEFAULT_STATE);
            setSettingsOpen(false);
            showToast('Демо-данные сброшены');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {locked && (
        <PinLockModal
          staff={state.staff}
          onUnlock={(member) => {
            setState((prev) => ({
              ...prev,
              activeStaffId: member.id,
              shift: { ...prev.shift, cashier: member.name },
            }));
            setLocked(false);
          }}
        />
      )}
    </div>
  );
}
