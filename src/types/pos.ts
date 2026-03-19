export type SaleType = 'unit' | 'weight';
export type PaymentMethod = 'cash' | 'card' | 'pix' | 'credit';

/** Forma de quitação de fiado (pagamentos posteriores à venda). */
export type CreditSettlementMethod = 'cash' | 'card' | 'pix';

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

/** Baixa parcial ou total do fiado de uma venda. */
export interface CreditSettlement {
  id: string;
  date: string;
  amount: number;
  method: CreditSettlementMethod;
  note?: string;
}

export interface Sale {
  id: string;
  items: CartItem[];
  total: number;
  payments: PaymentEntry[];
  change: number;
  date: string;
  cancelled: boolean;
  /** Cliente vinculado quando há pagamento em fiado. */
  customerId?: string;
  /** Nome gravado na venda para exibição (ex.: se o cadastro for removido). */
  customerName?: string;
  /** Pagamentos recebidos depois para abater o fiado. */
  creditSettlements?: CreditSettlement[];
}

export interface POSConfig {
  blockSaleWithoutStock: boolean;
  darkMode: boolean;
}
