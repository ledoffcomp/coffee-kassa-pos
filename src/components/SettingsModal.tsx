import { ChangeEvent, useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Database, Download, Printer, Receipt, Settings, Upload, X } from 'lucide-react';
import { AppSettings, AppState, DeviceConfig } from '../types';
import { getStorageStats } from '../utils/db';

interface Props {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (data: Partial<AppState>) => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onSave,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<AppSettings>(JSON.parse(JSON.stringify(settings)));
  const [activeId, setActiveId] = useState<string>('general');
  const [testMsg, setTestMsg] = useState<string>('');
  const [storageInfo, setStorageInfo] = useState<{ usedMB: string; quotaMB: string } | null>(null);

  useEffect(() => {
    getStorageStats().then(setStorageInfo);
  }, []);

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppState>;
        onImportBackup(parsed);
        onClose();
      } catch {
        setTestMsg('Ошибка: неверный формат JSON-файла');
      }
    };
    reader.readAsText(file);
  };

  const activeDevice = draft.devices.find((d) => d.id === activeId);

  const updateDevice = (patch: Partial<DeviceConfig>) => {
    setDraft((prev) => ({
      ...prev,
      devices: prev.devices.map((d) => (d.id === activeId ? { ...d, ...patch } : d)),
    }));
  };

  const deviceIcon = (type: DeviceConfig['type']) => {
    if (type === 'kkt') return <Receipt size={16} />;
    if (type === 'terminal') return <CreditCard size={16} />;
    return <Printer size={16} />;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
        <div className="hd">
          <h2>Настройки кассы и оборудования</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '230px 1fr', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              className={`btn ${activeId === 'general' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ justifyContent: 'flex-start' }}
              onClick={() => {
                setActiveId('general');
                setTestMsg('');
              }}
            >
              <Settings size={16} /> Общие настройки
            </button>
            {draft.devices.map((d) => (
              <button
                key={d.id}
                className={`btn ${activeId === d.id ? 'btn-primary' : 'btn-ghost'}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                onClick={() => {
                  setActiveId(d.id);
                  setTestMsg('');
                }}
              >
                {deviceIcon(d.type)} {d.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activeId === 'general' && (
              <>
                <div className="lbl">Название кофейни (для чеков)</div>
                <input
                  className="field"
                  value={draft.shopName}
                  onChange={(e) => setDraft({ ...draft, shopName: e.target.value })}
                />

                <div className="lbl">Кешбэк по программе лояльности, %</div>
                <input
                  className="field"
                  type="number"
                  min={0}
                  max={50}
                  value={draft.cashbackPct}
                  onChange={(e) => setDraft({ ...draft, cashbackPct: Number(e.target.value) || 0 })}
                />

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, marginTop: 4, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={draft.liveBg !== false}
                    onChange={(e) => setDraft({ ...draft, liveBg: e.target.checked })}
                  />
                  Живой анимированный фон (пар/зёрна, банкноты, чеки)
                </label>

                <div className="card-panel" style={{ padding: 14, marginTop: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="lbl" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Database size={14} color="var(--ok)" /> Локальная база IndexedDB
                    </span>
                    <span className="pill-ok" style={{ fontSize: 11, padding: '3px 8px' }}>
                      {storageInfo ? `${storageInfo.usedMB} МБ / ${storageInfo.quotaMB} МБ` : 'Активна'}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--mut)' }}>
                    Все чеки, смены, меню и фото хранятся локально в IndexedDB (без лимита 5 МБ). Вы можете сделать бэкап или перенести базу на другое устройство.
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onExportBackup}>
                      <Download size={15} /> Скачать бэкап
                    </button>
                    <label className="btn btn-ghost" style={{ flex: 1, cursor: 'pointer' }}>
                      <Upload size={15} /> Восстановить
                      <input type="file" accept="application/json" hidden onChange={handleImportFile} />
                    </label>
                    <button className="btn btn-danger" onClick={onResetDemo}>
                      Сбросить
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeDevice && (
              <>
                <div className="lbl">Модель устройства</div>
                <input
                  className="field"
                  value={activeDevice.model}
                  onChange={(e) => updateDevice({ model: e.target.value })}
                />

                <div className="lbl">Порт связи</div>
                <select
                  className="field"
                  value={activeDevice.port}
                  onChange={(e) => updateDevice({ port: e.target.value })}
                >
                  <option value="USB">USB</option>
                  <option value="COM / TCP">COM / TCP</option>
                  <option value="USB / Bluetooth">USB / Bluetooth</option>
                  <option value="Wi-Fi (LAN)">Wi-Fi (LAN)</option>
                </select>

                {activeDevice.type === 'kkt' && (
                  <>
                    <div className="lbl">Связь с ОФД</div>
                    <select
                      className="field"
                      value={activeDevice.ofdMode || 'Средствами драйвера'}
                      onChange={(e) => updateDevice({ ofdMode: e.target.value })}
                    >
                      <option value="Средствами драйвера">Средствами драйвера</option>
                      <option value="Через облачный мост (Wi-Fi)">Через облачный мост (Wi-Fi)</option>
                      <option value="Офлайн-накопление в ФН">Офлайн-накопление в ФН</option>
                    </select>
                  </>
                )}

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={!!activeDevice.printOrderNumber}
                    onChange={(e) => updateDevice({ printOrderNumber: e.target.checked })}
                  />
                  Печатать номер заказа крупно (для выдачи)
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={activeDevice.enabled}
                    onChange={(e) => updateDevice({ enabled: e.target.checked })}
                  />
                  Устройство активно
                </label>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    className="btn btn-ghost"
                    onClick={() =>
                      setTestMsg(`Тест «${activeDevice.name}» (${activeDevice.port}): готово к подключению драйвера`)
                    }
                  >
                    Проверить связь
                  </button>
                  {testMsg && (
                    <span className="pill-ok">
                      <CheckCircle2 size={14} /> {testMsg}
                    </span>
                  )}
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                Отмена
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 2 }}
                onClick={() => {
                  onSave(draft);
                  onClose();
                }}
              >
                Сохранить настройки
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
