import type { PaymentEntry, PaymentMethod, Sale } from '@/types/pos';

export type FiadoLedgerRow =
  | { kind: 'sale'; date: string; saleId: string; amount: number; label: string }
  | {
      kind: 'payment';
      date: string;
      saleId: string;
      amount: number;
      method: string;
      settlementId: string;
      note?: string;
    };

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'cash':
      return 'Dinheiro';
    case 'card':
      return 'Cartão';
    case 'pix':
      return 'PIX';
    case 'credit':
      return 'Fiado';
    default:
      return method;
  }
}

export function paymentEntryLabel(p: PaymentEntry): string {
  return paymentMethodLabel(p.method);
}

/** Valor colocado em fiado na venda (soma das parcelas com método credit). */
export function sumCreditFromPayments(payments: PaymentEntry[]): number {
  return +payments.filter((p) => p.method === 'credit').reduce((s, p) => s + p.amount, 0).toFixed(2);
}

/** Dinheiro/cartão/PIX recebidos na hora da venda. */
export function sumImmediatePayments(payments: PaymentEntry[]): number {
  return +payments
    .filter((p) => p.method !== 'credit')
    .reduce((s, p) => s + p.amount, 0)
    .toFixed(2);
}

/** Saldo de fiado em aberto nesta venda (0 se quitado ou sem fiado). */
export function saleFiadoBalance(sale: Sale): number {
  if (sale.cancelled) return 0;
  const credit = sumCreditFromPayments(sale.payments);
  if (credit <= 0) return 0;
  const settled = +(sale.creditSettlements ?? []).reduce((s, x) => s + x.amount, 0).toFixed(2);
  return Math.max(0, +(credit - settled).toFixed(2));
}

/** Total em aberto para o cliente (todas as vendas não canceladas). */
export function customerFiadoBalance(sales: Sale[], customerId: string): number {
  return +sales
    .filter((s) => !s.cancelled && s.customerId === customerId)
    .reduce((sum, s) => sum + saleFiadoBalance(s), 0)
    .toFixed(2);
}

/** Histórico de débitos e pagamentos do cliente (mais recente primeiro). */
export function buildFiadoLedger(sales: Sale[], customerId: string): FiadoLedgerRow[] {
  const rows: FiadoLedgerRow[] = [];
  for (const s of sales) {
    if (s.cancelled || s.customerId !== customerId) continue;
    const credit = sumCreditFromPayments(s.payments);
    if (credit <= 0) continue;
    rows.push({
      kind: 'sale',
      date: s.date,
      saleId: s.id,
      amount: credit,
      label: `Venda ${s.id} — fiado registrado`,
    });
    for (const st of s.creditSettlements ?? []) {
      rows.push({
        kind: 'payment',
        date: st.date,
        saleId: s.id,
        amount: st.amount,
        method: paymentMethodLabel(st.method as PaymentMethod),
        settlementId: st.id,
        note: st.note,
      });
    }
  }
  return rows.sort((a, b) => +new Date(b.date) - +new Date(a.date));
}
