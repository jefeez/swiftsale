import { DEFAULT_MARGIN_PERCENT, salePriceFromCost } from '@/types/pos';
import type { Product } from '@/types/pos';

export { DEFAULT_MARGIN_PERCENT, salePriceFromCost };
/** @deprecated use DEFAULT_MARGIN_PERCENT */
export { PRODUCT_SALE_MARGIN } from '@/types/pos';

/** Custo inferido a partir do preço de venda e da margem (decimal). */
export function inferCostFromSalePrice(price: number, marginDecimal: number = DEFAULT_MARGIN_PERCENT / 100): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  const m = 1 + marginDecimal;
  if (m <= 0) return 0;
  return +(price / m).toFixed(2);
}

/** Margem efetiva do produto (%). */
export function effectiveMarginPercent(p: Product): number {
  if (p.marginPercent !== undefined && p.marginPercent > 0) return p.marginPercent;
  return DEFAULT_MARGIN_PERCENT;
}

/** Margem exibida no formulário: salva, ou derivada de preço/custo, ou padrão. */
export function effectiveMarginForForm(p: Product): number {
  if (p.marginPercent !== undefined && p.marginPercent > 0) return p.marginPercent;
  if (p.costPrice && p.costPrice > 0 && p.price > 0) {
    const m = (p.price / p.costPrice - 1) * 100;
    if (Number.isFinite(m) && m >= 0) return +m.toFixed(2);
  }
  return DEFAULT_MARGIN_PERCENT;
}

/** Custo para edição: salvo ou inferido com a margem efetiva. */
export function effectiveCostPrice(p: Product): number {
  if (p.costPrice !== undefined && p.costPrice > 0) return p.costPrice;
  return inferCostFromSalePrice(p.price, effectiveMarginPercent(p) / 100);
}
