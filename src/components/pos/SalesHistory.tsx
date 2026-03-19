import { usePOSStore } from '@/stores/posStore';
import { paymentEntryLabel, saleFiadoBalance, sumCreditFromPayments } from '@/lib/credit';
import { formatBRL } from '@/lib/money';
import { X, RotateCcw, Receipt, User, Package, CalendarClock } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SalesHistory({ open, onClose }: Props) {
  const { sales, cancelSale } = usePOSStore();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 bg-foreground/60 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="pos-card w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[88vh] flex flex-col shadow-lg border-border/80 overflow-hidden rounded-t-2xl sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b bg-muted/30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
              <Receipt className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold leading-tight">Histórico de vendas</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {sales.length} {sales.length === 1 ? 'registro' : 'registros'} — mais recentes primeiro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pos-btn-secondary p-2 rounded-lg shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {sales.length === 0 && (
            <div className="pos-card p-10 text-center text-muted-foreground text-sm rounded-xl border-dashed">
              Nenhuma venda registrada ainda.
            </div>
          )}
          {sales.map((sale) => (
            <article
              key={sale.id}
              className={`rounded-xl border border-border/80 bg-card overflow-hidden shadow-sm ${
                sale.cancelled ? 'opacity-65' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 border-b border-border/60 bg-muted/25">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs sm:text-sm font-bold text-foreground truncate max-w-[200px] sm:max-w-none">
                      {sale.id}
                    </span>
                    {sale.cancelled && (
                      <span className="bg-destructive/15 text-destructive text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md">
                        Cancelada
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1.5">
                    <CalendarClock className="w-3 h-3 shrink-0" />
                    {new Date(sale.date).toLocaleString('pt-BR')}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total</p>
                  <p className="font-mono text-lg font-extrabold text-primary tabular-nums">
                    {formatBRL(sale.total)}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-2">
                  <Package className="w-3 h-3" />
                  Itens
                </p>
                {sale.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex justify-between gap-3 text-sm py-1.5 border-b border-border/40 last:border-0"
                  >
                    <span className="text-foreground min-w-0">
                      {item.product.name}{' '}
                      <span className="text-muted-foreground font-medium">× {item.quantity}</span>
                    </span>
                    <span className="font-mono font-semibold text-foreground shrink-0 tabular-nums">
                      {formatBRL(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              {sale.customerName && sumCreditFromPayments(sale.payments) > 0 && (
                <div className="px-4 py-2 mx-3 mb-1 rounded-lg bg-muted/40 border border-border/50 flex items-center gap-2 text-xs">
                  <User className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-muted-foreground">Cliente:</span>
                  <span className="font-semibold text-foreground truncate">{sale.customerName}</span>
                </div>
              )}

              <div className="px-4 py-3 border-t border-border/60 bg-muted/15 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div className="text-xs sm:text-sm min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Pagamentos
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    {sale.payments.map((p, i) => (
                      <span key={i}>
                        {paymentEntryLabel(p)} R$ {p.amount.toFixed(2)}
                        {i < sale.payments.length - 1 ? ' + ' : ''}
                      </span>
                    ))}
                    {sale.change > 0 && (
                      <span className="text-success font-medium"> (Troco: {formatBRL(sale.change)})</span>
                    )}
                  </p>
                </div>
                <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                  {!sale.cancelled && saleFiadoBalance(sale) > 0 && (
                    <span className="text-[10px] font-bold uppercase text-center sm:text-right bg-destructive/15 text-destructive px-2.5 py-1 rounded-lg border border-destructive/20">
                      Fiado em aberto: {formatBRL(saleFiadoBalance(sale))}
                    </span>
                  )}
                  {!sale.cancelled && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Cancelar esta venda?')) cancelSale(sale.id);
                      }}
                      className="pos-btn-destructive px-3 py-2 text-xs gap-1.5 justify-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Cancelar venda
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
