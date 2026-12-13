import { ChangeEvent, useState } from 'react';
import { Eye, EyeOff, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES } from '../data/defaults';
import { Product } from '../types';
import { fmtRub } from '../utils/calc';

interface Props {
  products: Product[];
  onSaveProduct: (product: Product) => void;
  onToggleStock: (id: number) => void;
  onDeleteProduct: (id: number) => void;
}

export function MenuView({ products, onSaveProduct, onToggleStock, onDeleteProduct }: Props) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [catFilter, setCatFilter] = useState<string>('Все');
  const [onlyStop, setOnlyStop] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = products.filter((p) => {
    if (onlyStop && p.inStock) return false;
    if (catFilter !== 'Все' && p.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !p.name.toLowerCase().includes(q) && !(p.barcode && p.barcode.includes(q))) return false;
    return true;
  });

  const startNew = () => {
    setEditing({
      id: Date.now(),
      name: '',
      emoji: '☕',
      category: 'Кофе',
      prices: [150, 190, 230],
      hasMods: true,
      barcode: '',
      inStock: true,
    });
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEditing({ ...editing, image: String(reader.result) });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!editing || !editing.name.trim()) return;
    onSaveProduct({ ...editing, name: editing.name.trim() });
    setEditing(null);
  };

  return (
    <div className="view">
      <div className="hd" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2>Меню и стоп-лист</h2>
          <small style={{ color: 'var(--mut)' }}>
            В наличии: {products.filter((p) => p.inStock).length} из {products.length} · В стопе:{' '}
            {products.filter((p) => !p.inStock).length}
          </small>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-wrap" style={{ minWidth: 220 }}>
            <Search size={16} />
            <input
              className="search"
              placeholder="Поиск позиции…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                style={{ position: 'absolute', right: 10, color: 'var(--mut)' }}
                onClick={() => setSearch('')}
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button
            className={`btn ${onlyStop ? 'btn-danger' : 'btn-ghost'}`}
            onClick={() => setOnlyStop((v) => !v)}
          >
            <EyeOff size={16} /> Только стоп ({products.filter((p) => !p.inStock).length})
          </button>
          <button className="btn btn-primary" onClick={startNew}>
            <Plus size={17} /> Добавить позицию
          </button>
        </div>
      </div>

      <div className="cats">
        {['Все', ...CATEGORIES].map((c) => (
          <button
            key={c}
            className={`cat ${catFilter === c ? 'on' : ''}`}
            onClick={() => setCatFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
        {filtered.map((p) => (
          <div
            key={p.id}
            className="list-row"
            style={{ opacity: p.inStock ? 1 : 0.55 }}
          >
            <div
              style={{ display: 'flex', gap: 12, alignItems: 'center', flex: 1, cursor: 'pointer' }}
              onClick={() => setEditing({ ...p, prices: [...p.prices] })}
            >
              <div className="thumb">
                {p.image ? <img src={p.image} alt={p.name} /> : p.emoji}
              </div>
              <div>
                <b>{p.name}</b>
                <div style={{ fontSize: 12, color: 'var(--mut)' }}>
                  {p.category} · {p.prices.length > 1 ? `от ${fmtRub(p.prices[0])}` : fmtRub(p.prices[0])}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn ${p.inStock ? 'btn-ghost' : 'btn-danger'}`}
                style={{ padding: '8px 11px', fontSize: 12 }}
                title={p.inStock ? 'Убрать в стоп-лист' : 'Вернуть на витрину'}
                onClick={() => onToggleStock(p.id)}
              >
                {p.inStock ? <Eye size={15} /> : <EyeOff size={15} />}
                {p.inStock ? 'В наличии' : 'Стоп'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>{products.some((p) => p.id === editing.id) ? 'Редактировать позицию' : 'Новая позиция'}</h2>

            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div className="thumb" style={{ width: 72, height: 72, borderRadius: 16 }}>
                {editing.image ? <img src={editing.image} alt="" /> : editing.emoji}
              </div>
              <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
                <Upload size={16} /> Загрузить фото
                <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
              </label>
            </div>

            <div className="lbl">Название</div>
            <input
              className="field"
              value={editing.name}
              placeholder="Например, Бамбл кофе"
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <div className="lbl" style={{ marginBottom: 6 }}>Категория</div>
                <select
                  className="field"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="lbl" style={{ marginBottom: 6 }}>Штрихкод</div>
                <input
                  className="field"
                  value={editing.barcode || ''}
                  placeholder="Необязательно"
                  onChange={(e) => setEditing({ ...editing, barcode: e.target.value })}
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={editing.hasMods}
                onChange={(e) => {
                  const hasMods = e.target.checked;
                  setEditing({
                    ...editing,
                    hasMods,
                    prices: hasMods
                      ? [editing.prices[0] || 150, (editing.prices[0] || 150) + 40, (editing.prices[0] || 150) + 80]
                      : [editing.prices[0] || 120],
                  });
                }}
              />
              Напиток с выбором объёма (200 / 350 / 450 мл) и добавок
            </label>

            {editing.hasMods ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {['200 мл', '350 мл', '450 мл'].map((sz, i) => (
                  <div key={sz}>
                    <div className="lbl" style={{ marginBottom: 6 }}>{sz}</div>
                    <input
                      className="field"
                      type="number"
                      value={editing.prices[i] ?? 0}
                      onChange={(e) => {
                        const next = [...editing.prices];
                        next[i] = Number(e.target.value) || 0;
                        setEditing({ ...editing, prices: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div className="lbl" style={{ marginBottom: 6 }}>Цена, ₽</div>
                <input
                  className="field"
                  type="number"
                  value={editing.prices[0] ?? 0}
                  onChange={(e) => setEditing({ ...editing, prices: [Number(e.target.value) || 0] })}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              {products.some((p) => p.id === editing.id) && (
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    onDeleteProduct(editing.id);
                    setEditing(null);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setEditing(null)}>
                Отмена
              </button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={handleSave}>
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
