import { useState } from 'react';
import { EXTRAS, MILKS, SIZES, SYRUPS } from '../data/defaults';
import { CartItem, OptionItem, Product } from '../types';
import { fmtRub } from '../utils/calc';

interface Props {
  product: Product;
  initialItem?: CartItem;
  onClose: () => void;
  onAdd: (item: Omit<CartItem, 'uid' | 'qty'>) => void;
}

export function ModifierModal({ product, initialItem, onClose, onAdd }: Props) {
  const initialSizeIdx = initialItem?.size
    ? Math.max(0, SIZES.indexOf(initialItem.size as (typeof SIZES)[number]))
    : product.prices.length > 1
    ? 1
    : 0;
  const [sizeIdx, setSizeIdx] = useState(initialSizeIdx);
  const [milk, setMilk] = useState<OptionItem>(initialItem?.milk || MILKS[0]);
  const [syrup, setSyrup] = useState<OptionItem>(initialItem?.syrup || SYRUPS[0]);
  const [extras, setExtras] = useState<OptionItem[]>(initialItem?.extras || []);

  const toggleExtra = (ex: OptionItem) => {
    setExtras((prev) =>
      prev.some((x) => x.name === ex.name)
        ? prev.filter((x) => x.name !== ex.name)
        : [...prev, ex]
    );
  };

  const basePrice = product.prices[sizeIdx] ?? product.prices[0];
  const total = Math.max(
    0,
    basePrice + milk.add + syrup.add + extras.reduce((s, e) => s + e.add, 0)
  );

  const handleAdd = () => {
    onAdd({
      productId: product.id,
      name: product.name,
      emoji: product.emoji,
      image: product.image,
      size: product.prices.length > 1 ? SIZES[sizeIdx] : '',
      price: basePrice,
      milk,
      syrup,
      extras,
      hasMods: true,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="thumb" style={{ width: 68, height: 68, borderRadius: 16 }}>
            {product.image ? <img src={product.image} alt={product.name} /> : product.emoji}
          </div>
          <div>
            <h2 style={{ fontSize: 22 }}>{product.name}</h2>
            <small style={{ color: 'var(--mut)' }}>{product.category}</small>
          </div>
        </div>

        {product.prices.length > 1 && (
          <>
            <div className="lbl">Объём</div>
            <div className="opts">
              {product.prices.map((p, i) => (
                <button
                  key={SIZES[i]}
                  className={`opt-chip ${sizeIdx === i ? 'on' : ''}`}
                  onClick={() => setSizeIdx(i)}
                >
                  {SIZES[i]} · {p} ₽
                </button>
              ))}
            </div>
          </>
        )}

        <div className="lbl">Молоко</div>
        <div className="opts">
          {MILKS.map((m) => (
            <button
              key={m.name}
              className={`opt-chip ${milk.name === m.name ? 'on' : ''}`}
              onClick={() => setMilk(m)}
            >
              {m.name}
              {m.add ? ` +${m.add}` : ''}
            </button>
          ))}
        </div>

        <div className="lbl">Сироп</div>
        <div className="opts">
          {SYRUPS.map((s) => (
            <button
              key={s.name}
              className={`opt-chip ${syrup.name === s.name ? 'on' : ''}`}
              onClick={() => setSyrup(s)}
            >
              {s.name}
              {s.add ? ` +${s.add}` : ''}
            </button>
          ))}
        </div>

        <div className="lbl">Дополнительно</div>
        <div className="opts">
          {EXTRAS.map((ex) => {
            const active = extras.some((x) => x.name === ex.name);
            return (
              <button
                key={ex.name}
                className={`opt-chip ${active ? 'on' : ''}`}
                onClick={() => toggleExtra(ex)}
              >
                {ex.name}
                {ex.add > 0 ? ` +${ex.add}` : ex.add < 0 ? ` ${ex.add}` : ''}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
            Отмена
          </button>
          <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleAdd}>
            {initialItem ? 'Сохранить' : 'Добавить'} · {fmtRub(total)}
          </button>
        </div>
      </div>
    </div>
  );
}
