import { useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Delete,
  QrCode,
  Split,
  Wifi,
  X,
} from 'lucide-react';
import { PaymentKind } from '../types';
import { fmtRub } from '../utils/calc';

interface Props {
  total: number;
  initialMode: PaymentKind;
  onClose: () => void;
  onComplete: (kind: PaymentKind, cashAmount: number, cardAmount: number, change: number) => void;
  onDefer: () => void;
}

// Декоративный паттерн для превью СБП QR
const QR_PATTERN = [
  1,1,1,0,1,1,1,
  1,0,1,1,1,0,1,
  1,1,1,0,1,1,1,
  0,1,0,1,0,1,0,
  1,1,0,1,1,0,1,
  1,0,1,0,0,1,0,
  1,1,1,0,1,0,1,
];

export function PaymentModal({ total, initialMode, onClose, onComplete, onDefer }: Props) {
  const [mode, setMode] = useState<PaymentKind | 'Отложенный'>(initialMode);
  const [cardSub, setCardSub] = useState<'nfc' | 'sbp'>('nfc');
  const [cashStr, setCashStr] = useState(
    initialMode === 'Наличные' ? '' : String(Math.floor(total / 2))
  );

  const cashVal = Number(cashStr) || 0;
  const change = Math.max(0, cashVal - total);
  const shortage = Math.max(0, total - cashVal);
  const splitCash = Math.min(Math.max(0, cashVal), total);
  const splitCard = Math.max(0, total - splitCash);

  const pressKey = (k: string) => {
    if (k === '←') {
      setCashStr((s) => s.slice(0, -1));
    } else if (k === 'C') {
      setCashStr('');
    } else {
      setCashStr((s) => (s + k).slice(0, 6));
    }
  };

  const quickBills = [100, 200, 500, 1000, 2000, 5000].filter((b) => b >= total);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box pay-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pay-header">
          <div>
            <small style={{ color: 'var(--mut)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              К оплате по чеку
            </small>
            <div className="pay-total-badge">
              <b>{fmtRub(total)}</b>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} title="Закрыть">
            <X size={19} />
          </button>
        </div>

        <div className="pay-body">
          {/* Левый выбор способа оплаты */}
          <div className="pay-sidebar">
            <button
              className={`pay-method ${mode === 'Наличные' ? 'on-cash' : ''}`}
              onClick={() => {
                setMode('Наличные');
                setCashStr('');
              }}
            >
              <div className="kpi-icon" style={{ width: 38, height: 38, background: 'var(--ok-soft)', color: 'var(--ok)' }}>
                <Banknote size={19} />
              </div>
              <div>
                <b>Наличные</b>
                <small>Купюры и сдача</small>
              </div>
            </button>

            <button
              className={`pay-method ${mode === 'Карта' ? 'on' : ''}`}
              onClick={() => setMode('Карта')}
            >
              <div className="kpi-icon" style={{ width: 38, height: 38, background: 'var(--ac-soft)', color: 'var(--ac)' }}>
                <CreditCard size={19} />
              </div>
              <div>
                <b>По карте / СБП</b>
                <small>Терминал или QR</small>
              </div>
            </button>

            <button
              className={`pay-method ${mode === 'Смешанная' ? 'on' : ''}`}
              onClick={() => {
                setMode('Смешанная');
                setCashStr(String(Math.floor(total / 2)));
              }}
            >
              <div className="kpi-icon" style={{ width: 38, height: 38, background: 'rgba(96, 165, 250, 0.16)', color: '#60a5fa' }}>
                <Split size={19} />
              </div>
              <div>
                <b>Нал + карта</b>
                <small>Разделить чек</small>
              </div>
            </button>

            <button
              className={`pay-method ${mode === 'Отложенный' ? 'on' : ''}`}
              onClick={() => setMode('Отложенный')}
            >
              <div className="kpi-icon" style={{ width: 38, height: 38, background: 'rgba(245, 185, 66, 0.16)', color: 'var(--warn)' }}>
                <Clock size={19} />
              </div>
              <div>
                <b>Отложенный</b>
                <small>Оплата позже</small>
              </div>
            </button>
          </div>

          {/* Правая рабочая область */}
          <div className="pay-content">
            {mode === 'Наличные' && (
              <>
                <div className="cash-display">
                  <div>
                    <div className="lbl">Получено от гостя</div>
                    <div className="cash-display-val" style={{ color: cashStr ? 'var(--tx)' : 'var(--mut)' }}>
                      {cashStr ? fmtRub(cashVal) : '0 ₽'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {cashVal >= total ? (
                      <>
                        <div className="lbl" style={{ color: 'var(--ok)' }}>Сдача</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--ok)' }}>
                          {fmtRub(change)}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="lbl">Осталось</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--bad)' }}>
                          {fmtRub(shortage)}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="bill-grid">
                  <button className="bill-btn exact" onClick={() => setCashStr(String(total))}>
                    Без сдачи · {total} ₽
                  </button>
                  {quickBills.map((b) => (
                    <button key={b} className="bill-btn" onClick={() => setCashStr(String(b))}>
                      {b} ₽
                    </button>
                  ))}
                </div>

                <div className="pay-pad">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map((k) => (
                    <button key={k} onClick={() => pressKey(k)}>
                      {k === '←' ? <Delete size={20} style={{ margin: '0 auto', display: 'block' }} /> : k}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                    Отмена
                  </button>
                  <button
                    className="btn btn-ok"
                    style={{ flex: 2, padding: 13, fontSize: 15 }}
                    disabled={cashVal < total}
                    onClick={() => onComplete('Наличные', total, 0, change)}
                  >
                    <CheckCircle2 size={18} /> Пробить чек · {fmtRub(total)}
                  </button>
                </div>
              </>
            )}

            {mode === 'Карта' && (
              <>
                <div className="tabs" style={{ width: 'fit-content', margin: '0 auto' }}>
                  <button
                    className={`tab ${cardSub === 'nfc' ? 'on' : ''}`}
                    onClick={() => setCardSub('nfc')}
                  >
                    <CreditCard size={15} /> Карта / NFC
                  </button>
                  <button
                    className={`tab ${cardSub === 'sbp' ? 'on' : ''}`}
                    onClick={() => setCardSub('sbp')}
                  >
                    <QrCode size={15} /> СБП по QR
                  </button>
                </div>

                <div className="terminal-stage">
                  {cardSub === 'nfc' ? (
                    <>
                      <div className="bank-card-visual">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div className="card-chip" />
                          <div className="nfc-ring">
                            <Wifi size={20} style={{ transform: 'rotate(90deg)' }} />
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 12, opacity: 0.65, letterSpacing: '0.12em' }}>
                            •••• •••• •••• 4290
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.8 }}>TERMINAL READY</span>
                            <b style={{ fontSize: 22, color: 'var(--ac2)' }}>{fmtRub(total)}</b>
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <h3>Приложите карту или телефон к терминалу</h3>
                        <small style={{ color: 'var(--mut)' }}>Ожидание подтверждения от банковского терминала…</small>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="qr-box">
                        {QR_PATTERN.map((cell, i) => (
                          <div key={i} className={`qr-cell ${cell ? '' : 'off'}`} />
                        ))}
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <h3>Покажите QR-код гостю (СБП)</h3>
                        <small style={{ color: 'var(--mut)' }}>Сумма {fmtRub(total)} подставится в банке автоматически</small>
                      </div>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                    Отмена
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 2, padding: 16, fontSize: 16 }}
                    onClick={() => onComplete('Карта', 0, total, 0)}
                  >
                    <CheckCircle2 size={18} /> Оплата прошла
                  </button>
                </div>
              </>
            )}

            {mode === 'Смешанная' && (
              <>
                <div className="split-cards">
                  <div className="split-box" style={{ borderColor: 'rgba(61, 220, 151, 0.35)' }}>
                    <span className="lbl" style={{ color: 'var(--ok)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Banknote size={14} /> Наличными
                    </span>
                    <div className="amount-input-wrap">
                      <input
                        className="amount-input"
                        style={{ fontSize: 24, padding: '10px 36px 10px 14px' }}
                        type="number"
                        min={0}
                        max={total}
                        value={cashStr}
                        onChange={(e) => setCashStr(e.target.value)}
                      />
                      <span className="amount-rub" style={{ fontSize: 18 }}>₽</span>
                    </div>
                  </div>

                  <div className="split-box" style={{ borderColor: 'rgba(255, 138, 61, 0.35)' }}>
                    <span className="lbl" style={{ color: 'var(--ac)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CreditCard size={14} /> Остаток по карте
                    </span>
                    <div style={{ fontSize: 30, fontWeight: 900, color: 'var(--ac)', marginTop: 6 }}>
                      {fmtRub(splitCard)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <input
                    className="split-range"
                    type="range"
                    min={0}
                    max={total}
                    step={10}
                    value={splitCash}
                    onChange={(e) => setCashStr(e.target.value)}
                  />
                  <div className="split-bar">
                    <div className="split-cash" style={{ width: `${total ? (splitCash / total) * 100 : 50}%` }} />
                    <div className="split-card" style={{ width: `${total ? (splitCard / total) * 100 : 50}%` }} />
                  </div>
                </div>

                <div className="opts">
                  <button className="opt-chip" onClick={() => setCashStr(String(Math.floor(total / 2)))}>
                    Пополам ({Math.floor(total / 2)} ₽)
                  </button>
                  {[50, 100, 200, 500].filter((v) => v < total).map((v) => (
                    <button key={v} className="opt-chip" onClick={() => setCashStr(String(v))}>
                      {v} ₽ нал
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                    Отмена
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 2, padding: 16, fontSize: 15 }}
                    disabled={splitCash <= 0 || splitCash >= total}
                    onClick={() => onComplete('Смешанная', splitCash, splitCard, 0)}
                  >
                    <CheckCircle2 size={18} /> Принять {fmtRub(splitCash)} + {fmtRub(splitCard)}
                  </button>
                </div>
              </>
            )}

            {mode === 'Отложенный' && (
              <>
                <div className="terminal-stage">
                  <div
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: 26,
                      background: 'rgba(245, 185, 66, 0.16)',
                      border: '1px solid rgba(245, 185, 66, 0.35)',
                      color: 'var(--warn)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Clock size={40} />
                  </div>
                  <div style={{ textAlign: 'center', maxWidth: 360 }}>
                    <h3 style={{ marginBottom: 6 }}>Отложить оплату заказа</h3>
                    <p style={{ color: 'var(--mut)', fontSize: 14, lineHeight: 1.5 }}>
                      Заказ останется в очереди с жёлтой меткой «Отложен», чтобы можно было принять оплату позже. Перед закрытием смены касса напомнит пробить его.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                    Отмена
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 2, padding: 16, fontSize: 16 }}
                    onClick={onDefer}
                  >
                    Отложить заказ · {fmtRub(total)}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
