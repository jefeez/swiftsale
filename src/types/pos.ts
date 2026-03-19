import { roundBRL } from '@/lib/money';

export type SaleType = 'unit' | 'weight';
export type PaymentMethod = 'cash' | 'card' | 'pix' | 'credit';

/** Margem padrão em % quando o produto não tem `marginPercent` salvo. */
export const DEFAULT_MARGIN_PERCENT = 30;

/** Equivalente decimal da margem padrão (0,30 = 30%). Mantido para compatibilidade. */
export const PRODUCT_SALE_MARGIN = DEFAULT_MARGIN_PERCENT / 100;

/**
 * Preço de venda a partir do custo.
 * @param marginDecimal fração da margem (ex.: 0,30 para 30%; use `marginPercent / 100`).
 */
export function salePriceFromCost(cost: number, marginDecimal: number = DEFAULT_MARGIN_PERCENT / 100): number {
  if (!Number.isFinite(cost) || cost < 0) return 0;
  if (!Number.isFinite(marginDecimal) || marginDecimal < 0) marginDecimal = 0;
  return roundBRL(cost * (1 + marginDecimal));
}

/** Forma de quitação de fiado (pagamentos posteriores à venda). */
export type CreditSettlementMethod = 'cash' | 'card' | 'pix';

export interface Product {
  id: string;
  name: string;
  /** Preço de venda ao público (= custo × 1,30 com margem padrão). */
  price: number;
  saleType: SaleType;
  /** Código interno / SKU (opcional). */
  sku?: string;
  /** Preço de custo (compra). */
  costPrice?: number;
  /** Margem de lucro em % sobre o custo (ex.: 30 = preço de venda = custo × 1,30). */
  marginPercent?: number;
  /** Código de barras (EAN, etc.). */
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
