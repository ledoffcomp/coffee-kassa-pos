import { useState } from 'react';
import { Lock } from 'lucide-react';
import { StaffMember } from '../types';

interface Props {
  staff: StaffMember[];
  onUnlock: (member: StaffMember) => void;
}

export function PinLockModal({ staff, onUnlock }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const press = (k: string) => {
    setError(false);
    if (k === '←') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (k === 'C') {
      setPin('');
      return;
    }
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      const found = staff.find((s) => s.pin === next);
      if (found) {
        onUnlock(found);
      } else {
        setError(true);
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  return (
    <div className="modal-backdrop" style={{ background: 'var(--bg)' }}>
      <div className="modal-box" style={{ maxWidth: 380, textAlign: 'center' }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 18,
            margin: '0 auto',
            background: 'var(--ac-soft)',
            color: 'var(--ac)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Lock size={28} />
        </div>
        <div>
          <h2>Рабочее место кассира</h2>
          <small style={{ color: error ? 'var(--bad)' : 'var(--mut)' }}>
            {error ? 'Неверный PIN-код' : 'Введите 4-значный PIN-код сотрудника'}
          </small>
        </div>

        <div className="pin-dots">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`pin-dot ${i < pin.length ? 'filled' : ''}`} />
          ))}
        </div>

        <div className="pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map((k) => (
            <button key={k} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>

        <small style={{ color: 'var(--mut)' }}>
          Демо-коды: {staff.map((s) => `${s.name} — ${s.pin}`).join(' · ')}
        </small>
      </div>
    </div>
  );
}
