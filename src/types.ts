export interface OptionItem {
  name: string;
  add: number;
}

export interface Product {
  id: number;
  name: string;
  emoji: string;
  category: string;
  prices: number[]; // 1 price or 3 prices [200ml, 350ml, 450ml]
  hasMods: boolean;
  image?: string;
  barcode?: string;
  inStock: boolean;
}

export interface CartItem {
  uid: string;
  productId: number;
  name: string;
  emoji: string;
  image?: string;
  size: string;
  price: number;
  milk: OptionItem;
  syrup: OptionItem;
  extras: OptionItem[];
  hasMods: boolean;
  qty: number;
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  points: number;
  visits: number;
  lastItems: Omit<CartItem, 'uid' | 'qty'>[];
}

export interface Order {
  id: number;
  items: CartItem[];
  discountPct: number;
  guestId: string | null;
  pointsUsed: number;
  deferred?: boolean;
  createdAt: number;
}

export type PaymentKind = 'Наличные' | 'Карта' | 'Смешанная';

export interface Receipt {
  no: number;
  orderId: number;
  time: number;
  cashier: string;
  items: CartItem[];
  discountPct: number;
  guestId: string | null;
  guestName: string | null;
  pointsUsed: number;
  pointsEarned: number;
  total: number;
  paymentKind: PaymentKind;
  cashAmount: number;
  cardAmount: number;
  change: number;
  refunded: boolean;
  shiftId: number;
}

export interface CashOperation {
  id: string;
  time: number;
  shiftId: number;
  type: 'in' | 'out';
  amount: number;
  reason: string;
  cashier: string;
}

export interface ShiftState {
  id: number;
  openedAt: number;
  cashier: string;
  openingCash: number;
  actualCash: number | null;
  actualCard: number | null;
  checklistOpen: Record<string, boolean>;
  checklistClose: Record<string, boolean>;
  customOpenItems?: string[];
  customCloseItems?: string[];
}

export interface ClosedShift {
  id: number;
  openedAt: number;
  closedAt: number;
  cashier: string;
  receiptsCount: number;
  refundsCount: number;
  revTotal: number;
  revCash: number;
  revCard: number;
  cashIn: number;
  cashOut: number;
  openingCash: number;
  expectedCash: number;
  actualCash: number | null;
  actualCard: number | null;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  pin: string;
}

export interface DeviceConfig {
  id: string;
  type: 'kkt' | 'terminal' | 'printer';
  name: string;
  model: string;
  port: string;
  ofdMode?: string;
  printOrderNumber?: boolean;
  enabled: boolean;
}

export interface AppSettings {
  shopName: string;
  cashbackPct: number;
  theme: 'dark' | 'light';
  liveBg?: boolean;
  devices: DeviceConfig[];
}

export interface AppState {
  products: Product[];
  guests: Guest[];
  staff: StaffMember[];
  activeStaffId: string;
  orders: Order[];
  activeOrderIdx: number;
  orderSeq: number;
  receiptSeq: number;
  receipts: Receipt[];
  cashOps: CashOperation[];
  shift: ShiftState;
  closedShifts?: ClosedShift[];
  settings: AppSettings;
}
