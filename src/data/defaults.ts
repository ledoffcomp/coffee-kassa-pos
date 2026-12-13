import { AppState, OptionItem, Product } from '../types';

export const SIZES = ['200 мл', '350 мл', '450 мл'] as const;

export const MILKS: OptionItem[] = [
  { name: 'Обычное', add: 0 },
  { name: 'Овсяное', add: 60 },
  { name: 'Кокосовое', add: 60 },
  { name: 'Миндальное', add: 70 },
  { name: 'Соевое', add: 50 },
];

export const SYRUPS: OptionItem[] = [
  { name: 'Без сиропа', add: 0 },
  { name: 'Ваниль', add: 30 },
  { name: 'Карамель', add: 30 },
  { name: 'Солёная карамель', add: 35 },
  { name: 'Лесной орех', add: 30 },
  { name: 'Кокос', add: 30 },
  { name: 'Мята', add: 30 },
  { name: 'Шоколад', add: 30 },
];

export const EXTRAS: OptionItem[] = [
  { name: 'Двойной эспрессо', add: 50 },
  { name: 'Декаф', add: 20 },
  { name: 'Корица', add: 0 },
  { name: 'В свой стакан', add: -20 },
  { name: 'Лёд', add: 0 },
];

export const CATEGORIES = ['Кофе', 'Чай', 'Выпечка', 'Десерты', 'Напитки', 'Допы'];

export const OPEN_CHECKLIST = [
  'Включить кофемашину и проверить помол',
  'Проверить наличие молока, сиропов и стаканов',
  'Сверить размен в денежном ящике',
  'Проверить ленту в принтере чеков',
];

export const CLOSE_CHECKLIST = [
  'Промыть кофемашину и стимер',
  'Списать остатки выпечки',
  'Выполнить сверку итогов по банковскому терминалу',
  'Пересчитать наличные и выполнить инкассацию',
];

export const DEFAULT_PRODUCTS: Product[] = [
  // Кофе
  { id: 1, name: 'Капучино', emoji: '☕', category: 'Кофе', prices: [150, 190, 230], hasMods: true, image: '/img/p1.jpg', barcode: '4600001', inStock: true },
  { id: 2, name: 'Латте', emoji: '🥛', category: 'Кофе', prices: [160, 200, 240], hasMods: true, image: '/img/p2.jpg', barcode: '4600002', inStock: true },
  { id: 3, name: 'Американо', emoji: '☕', category: 'Кофе', prices: [110, 140, 170], hasMods: true, image: '/img/p3.jpg', barcode: '4600003', inStock: true },
  { id: 4, name: 'Флэт уайт', emoji: '☕', category: 'Кофе', prices: [170, 210, 250], hasMods: true, image: '/img/p4.jpg', barcode: '4600004', inStock: true },
  { id: 5, name: 'Эспрессо', emoji: '☕', category: 'Кофе', prices: [90, 120, 150], hasMods: true, image: '/img/p5.jpg', barcode: '4600005', inStock: true },
  { id: 6, name: 'Раф', emoji: '🍯', category: 'Кофе', prices: [190, 240, 290], hasMods: true, image: '/img/p6.jpg', barcode: '4600006', inStock: true },
  { id: 18, name: 'Айс Латте', emoji: '🧊', category: 'Кофе', prices: [180, 220, 260], hasMods: true, image: '/img/p18.jpg', barcode: '4600018', inStock: true },
  { id: 19, name: 'Бамбл кофе', emoji: '🍊', category: 'Кофе', prices: [210, 260, 310], hasMods: true, image: '/img/p19.jpg', barcode: '4600019', inStock: true },
  { id: 20, name: 'Моккачино', emoji: '🍫', category: 'Кофе', prices: [180, 230, 270], hasMods: true, image: '/img/p20.jpg', barcode: '4600020', inStock: true },

  // Чай
  { id: 8, name: 'Чай чёрный', emoji: '🫖', category: 'Чай', prices: [100, 130, 160], hasMods: true, image: '/img/p8.jpg', barcode: '4600008', inStock: true },
  { id: 9, name: 'Матча латте', emoji: '🍵', category: 'Чай', prices: [200, 250, 300], hasMods: true, image: '/img/p9.jpg', barcode: '4600009', inStock: true },
  { id: 21, name: 'Чай зелёный сенча', emoji: '🍃', category: 'Чай', prices: [110, 140, 170], hasMods: true, image: '/img/p21.jpg', barcode: '4600021', inStock: true },
  { id: 22, name: 'Облепиховый чай', emoji: '🧡', category: 'Чай', prices: [170, 220, 260], hasMods: true, image: '/img/p22.jpg', barcode: '4600022', inStock: true },
  { id: 23, name: 'Имбирно-лимонный чай', emoji: '🍋', category: 'Чай', prices: [160, 210, 250], hasMods: true, image: '/img/p23.jpg', barcode: '4600023', inStock: true },
  { id: 24, name: 'Ягодный каркаде', emoji: '🫐', category: 'Чай', prices: [150, 190, 230], hasMods: true, image: '/img/p24.jpg', barcode: '4600024', inStock: true },

  // Выпечка
  { id: 10, name: 'Круассан классический', emoji: '🥐', category: 'Выпечка', prices: [130], hasMods: false, image: '/img/p10.jpg', barcode: '4600010', inStock: true },
  { id: 11, name: 'Сэндвич с курицей', emoji: '🥪', category: 'Выпечка', prices: [240], hasMods: false, image: '/img/p11.jpg', barcode: '4600011', inStock: true },
  { id: 25, name: 'Круассан миндальный', emoji: '🥐', category: 'Выпечка', prices: [175], hasMods: false, image: '/img/p25.jpg', barcode: '4600025', inStock: true },
  { id: 26, name: 'Сэндвич с лососем', emoji: '🥖', category: 'Выпечка', prices: [310], hasMods: false, image: '/img/p26.jpg', barcode: '4600026', inStock: true },
  { id: 27, name: 'Улитка с корицей', emoji: '🌀', category: 'Выпечка', prices: [150], hasMods: false, image: '/img/p27.jpg', barcode: '4600027', inStock: true },
  { id: 28, name: 'Киш с курицей и грибами', emoji: '🥧', category: 'Выпечка', prices: [230], hasMods: false, image: '/img/p28.jpg', barcode: '4600028', inStock: true },

  // Десерты
  { id: 12, name: 'Чизкейк Нью-Йорк', emoji: '🍰', category: 'Десерты', prices: [220], hasMods: false, image: '/img/p12.jpg', barcode: '4600012', inStock: true },
  { id: 13, name: 'Пончик шоколад', emoji: '🍩', category: 'Десерты', prices: [110], hasMods: false, image: '/img/p13.jpg', barcode: '4600013', inStock: true },
  { id: 29, name: 'Тирамису', emoji: '🍮', category: 'Десерты', prices: [260], hasMods: false, image: '/img/p29.jpg', barcode: '4600029', inStock: true },
  { id: 30, name: 'Макаронс (3 шт.)', emoji: '🍬', category: 'Десерты', prices: [240], hasMods: false, image: '/img/p30.jpg', barcode: '4600030', inStock: true },
  { id: 31, name: 'Брауни шоколадный', emoji: '🍫', category: 'Десерты', prices: [190], hasMods: false, image: '/img/p31.jpg', barcode: '4600031', inStock: true },
  { id: 32, name: 'Эклер ванильный', emoji: '🧁', category: 'Десерты', prices: [165], hasMods: false, image: '/img/p32.jpg', barcode: '4600032', inStock: true },

  // Напитки
  { id: 7, name: 'Какао', emoji: '🍫', category: 'Напитки', prices: [150, 190, 230], hasMods: true, image: '/img/p7.jpg', barcode: '4600007', inStock: true },
  { id: 14, name: 'Вода 0.5 л', emoji: '💧', category: 'Напитки', prices: [70], hasMods: false, image: '/img/p14.jpg', barcode: '4600014', inStock: true },
  { id: 33, name: 'Лимонад маракуйя', emoji: '🍹', category: 'Напитки', prices: [190, 240, 280], hasMods: false, image: '/img/p33.jpg', barcode: '4600033', inStock: true },
  { id: 34, name: 'Апельсиновый фреш', emoji: '🍊', category: 'Напитки', prices: [230], hasMods: false, image: '/img/p34.jpg', barcode: '4600034', inStock: true },
  { id: 35, name: 'Смузи ягодный', emoji: '🍓', category: 'Напитки', prices: [250], hasMods: false, image: '/img/p35.jpg', barcode: '4600035', inStock: true },
  { id: 36, name: 'Молочный коктейль', emoji: '🥤', category: 'Напитки', prices: [220], hasMods: false, image: '/img/p36.jpg', barcode: '4600036', inStock: true },

  // Допы
  { id: 15, name: 'Сироп (доп. порция)', emoji: '🍯', category: 'Допы', prices: [30], hasMods: false, image: '/img/p15.jpg', barcode: '4600015', inStock: true },
  { id: 16, name: 'Альтернативное молоко', emoji: '🥥', category: 'Допы', prices: [60], hasMods: false, image: '/img/p16.jpg', barcode: '4600016', inStock: true },
  { id: 17, name: 'Доп. шот эспрессо', emoji: '⚡', category: 'Допы', prices: [50], hasMods: false, image: '/img/p17.jpg', barcode: '4600017', inStock: true },
  { id: 37, name: 'Взбитые сливки', emoji: '🍦', category: 'Допы', prices: [40], hasMods: false, image: '/img/p37.jpg', barcode: '4600037', inStock: true },
  { id: 38, name: 'Маршмеллоу', emoji: '☁️', category: 'Допы', prices: [35], hasMods: false, image: '/img/p38.jpg', barcode: '4600038', inStock: true },
  { id: 39, name: 'Мёд / Лимон', emoji: '🍋', category: 'Допы', prices: [30], hasMods: false, image: '/img/p39.jpg', barcode: '4600039', inStock: true },
];

export const DEFAULT_STATE: AppState = {
  products: DEFAULT_PRODUCTS,
  guests: [
    {
      id: 'g1',
      name: 'Наташа',
      phone: '+7 (900) 123-45-67',
      points: 125,
      visits: 14,
      lastItems: [
        {
          productId: 1,
          name: 'Капучино',
          emoji: '☕',
          image: '/img/p1.jpg',
          size: '350 мл',
          price: 190,
          milk: MILKS[2],
          syrup: SYRUPS[1],
          extras: [],
          hasMods: true,
        },
        {
          productId: 10,
          name: 'Круассан',
          emoji: '🥐',
          image: '/img/p10.jpg',
          size: '',
          price: 130,
          milk: MILKS[0],
          syrup: SYRUPS[0],
          extras: [],
          hasMods: false,
        },
      ],
    },
    {
      id: 'g2',
      name: 'Алексей',
      phone: '+7 (916) 555-88-99',
      points: 55,
      visits: 5,
      lastItems: [
        {
          productId: 4,
          name: 'Флэт уайт',
          emoji: '☕',
          image: '/img/p4.jpg',
          size: '200 мл',
          price: 170,
          milk: MILKS[1],
          syrup: SYRUPS[0],
          extras: [],
          hasMods: true,
        },
      ],
    },
  ],
  staff: [
    { id: 's1', name: 'Андрей', role: 'Старший бариста', pin: '1111' },
    { id: 's2', name: 'Настя', role: 'Бариста', pin: '2222' },
  ],
  activeStaffId: 's1',
  orders: [
    {
      id: 1,
      items: [],
      discountPct: 0,
      guestId: null,
      pointsUsed: 0,
      createdAt: Date.now(),
    },
  ],
  activeOrderIdx: 0,
  orderSeq: 1,
  receiptSeq: 1,
  receipts: [],
  cashOps: [],
  closedShifts: [],
  shift: {
    id: 1,
    openedAt: Date.now(),
    cashier: 'Андрей',
    openingCash: 2500,
    actualCash: null,
    actualCard: null,
    checklistOpen: {},
    checklistClose: {},
  },
  settings: {
    shopName: 'Кофейня на вынос',
    cashbackPct: 10,
    theme: 'dark',
    liveBg: true,
    devices: [
      {
        id: 'd1',
        type: 'kkt',
        name: 'Касса: АТОЛ',
        model: 'АТОЛ 30Ф (54-ФЗ)',
        port: 'USB',
        ofdMode: 'Средствами драйвера',
        printOrderNumber: true,
        enabled: true,
      },
      {
        id: 'd2',
        type: 'terminal',
        name: 'Эквайринг: Сбербанк',
        model: 'Verifone / PAX (Windows)',
        port: 'COM / TCP',
        enabled: true,
      },
      {
        id: 'd3',
        type: 'printer',
        name: 'Принтер чеков',
        model: 'ESC/POS 80mm',
        port: 'USB / Bluetooth',
        printOrderNumber: true,
        enabled: true,
      },
    ],
  },
};
