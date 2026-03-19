export type SaleType = 'unit' | 'weight';
export type PaymentMethod = 'cash' | 'card' | 'pix';

export interface Product {
  id: string;
  name: string;
  price: number;
  saleType: SaleType;
  barcode?: string;
  stock?: number;
}

export interface CartItem {
  product: Product;
  quantity: number; // units or kg
  subtotal: number;
}

export interface PaymentEntry {
  method: PaymentMethod;
  amount: number;
}

export interface Sale {
  id: string;
  items: CartItem[];
  total: number;
  payments: PaymentEntry[];
  change: number;
  date: string;
  cancelled: boolean;
}

export interface POSConfig {
  blockSaleWithoutStock: boolean;
  darkMode: boolean;
}
