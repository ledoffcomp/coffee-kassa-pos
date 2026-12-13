import { useState } from 'react';
import { Delete, Gift, UserPlus, Users, X } from 'lucide-react';
import { Guest } from '../types';

interface Props {
  guests: Guest[];
  cashbackPct: number;
  selectedGuestId: string | null;
  onSelect: (guestId: string | null) => void;
  onCreate: (name: string, phone: string) => void;
  onClose: () => void;
}

export function GuestModal({
  guests,
  cashbackPct,
  selectedGuestId,
  onSelect,
  onCreate,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'search' | 'new'>('search');
  const [digits, setDigits] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('+7 ');

  const filtered = guests.filter((g) => {
    if (!digits) return true;
    const onlyDigits = g.phone.replace(/\D/g, '');
    return (
      onlyDigits.endsWith(digits) ||
      onlyDigits.includes(digits) ||
      g.name.toLowerCase().includes(digits.toLowerCase())
    );
  });

  const handleDigit = (d: string) => {
    if (d === '←') setDigits((v) => v.slice(0, -1));
    else if (d === 'C') setDigits('');
    else if (digits.length < 4) setDigits((v) => v + d);
  };

  const handleCreate = () => {
    if (!newName.trim() || newPhone.replace(/\D/g, '').length < 4) return;
    onCreate(newName.trim(), newPhone.trim());
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box pay-modal" style={{ width: 'min(700px, 95vw)' }} onClick={(e) => e.stopPropagation()}>
        <div className="pay-header">
          <div>
            <h2 style={{ fontSize: 22 }}>Гость и программа лояльности</h2>
            <span className="pill-ok" style={{ marginTop: 6 }}>
              <Gift size={14} /> Кешбэк {cashbackPct}% · списание до 100% от чека
            </span>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="pay-content" style={{ gap: 14 }}>
          <div className="tabs" style={{ width: 'fit-content' }}>
            <button className={`tab ${tab === 'search' ? 'on' : ''}`} onClick={() => setTab('search')}>
              <Users size={15} /> Поиск по телефону
            </button>
            <button className={`tab ${tab === 'new' ? 'on' : ''}`} onClick={() => setTab('new')}>
              <UserPlus size={15} /> Новый гость
            </button>
          </div>

          {tab === 'search' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '230px 1fr', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="cash-display" style={{ justifyContent: 'center', padding: '10px 14px' }}>
                  <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: 6, color: digits ? 'var(--ac)' : 'var(--mut)' }}>
                    {digits || '• • • •'}
                  </div>
                </div>
                <div className="pay-pad">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map((k) => (
                    <button key={k} onClick={() => handleDigit(k)}>
                      {k === '←' ? <Delete size={18} style={{ margin: '0 auto', display: 'block' }} /> : k}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 280, overflow: 'auto' }}>
                <div className="lbl">Найдено гостей: {filtered.length}</div>
                {filtered.map((g) => (
                  <button
                    key={g.id}
                    className="list-row"
                    style={{
                      padding: '11px 14px',
                      borderColor: g.id === selectedGuestId ? 'var(--ac)' : undefined,
                    }}
                    onClick={() => {
                      onSelect(g.id);
                      onClose();
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          background: 'var(--ac-soft)',
                          color: 'var(--ac)',
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {g.name[0]}
                      </div>
                      <div>
                        <b>{g.name}</b>
                        <div style={{ color: 'var(--mut)', fontSize: 12 }}>
                          {g.phone} · визитов: {g.visits}
                        </div>
                      </div>
                    </div>
                    <span className="pill-ok">{g.points} б.</span>
                  </button>
                ))}
                {!filtered.length && (
                  <div className="empty" style={{ padding: 20 }}>
                    Гость с цифрами «{digits}» не найден
                  </div>
                )}

                {selectedGuestId && (
                  <button
                    className="btn btn-danger"
                    style={{ marginTop: 'auto' }}
                    onClick={() => {
                      onSelect(null);
                      onClose();
                    }}
                  >
                    Отвязать гостя (без акции)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="lbl">Имя гостя</div>
              <input
                className="field"
                placeholder="Например, Марина"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <div className="lbl">Телефон</div>
              <input
                className="field"
                placeholder="+7 (999) 000-00-00"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
              />
              <button className="btn btn-primary" style={{ padding: 14 }} onClick={handleCreate}>
                Сохранить и привязать к заказу
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
