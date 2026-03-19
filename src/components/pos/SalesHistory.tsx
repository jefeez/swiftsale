import { usePOSStore } from '@/stores/posStore';
import { paymentEntryLabel, saleFiadoBalance, sumCreditFromPayments } from '@/lib/credit';
import { X, RotateCcw, Receipt } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SalesHistory({ open, onClose }: Props) {
  const { sales, cancelSale } = usePOSStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-foreground/60 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div className="pos-card w-full max-w-2xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Histórico de Vendas
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sales.length === 0 && (
            <p className="text-center text-muted-foreground py-8">Nenhuma venda registrada</p>
          )}
          {sales.map(sale => (
            <div key={sale.id} className={`pos-card p-4 ${sale.cancelled ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="font-mono font-bold text-sm">{sale.id}</span>
                  {sale.cancelled && (
                    <span className="ml-2 bg-destructive/20 text-destructive text-xs font-bold px-2 py-0.5 rounded">
                      CANCELADA
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(sale.date).toLocaleString('pt-BR')}
                </span>
              </div>

              <div className="space-y-1 mb-2">
                {sale.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{item.product.name} × {item.quantity}</span>
                    <span className="font-mono">R$ {item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {sale.customerName && sumCreditFromPayments(sale.payments) > 0 && (
                <p className="text-xs text-muted-foreground mb-1">
                  Cliente: <span className="font-medium text-foreground">{sale.customerName}</span>
                </p>
              )}
              <div className="flex items-center justify-between pt-2 border-t">
                <div className="text-sm">
                  <span className="text-muted-foreground">Pgto: </span>
                  {sale.payments.map((p, i) => (
                    <span key={i}>
                      {paymentEntryLabel(p)} R$ {p.amount.toFixed(2)}
                      {i < sale.payments.length - 1 ? ' + ' : ''}
                    </span>
                  ))}
                  {sale.change > 0 && (
                    <span className="text-success"> (Troco: R$ {sale.change.toFixed(2)})</span>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-mono font-bold text-primary">R$ {sale.total.toFixed(2)}</span>
                  {!sale.cancelled && saleFiadoBalance(sale) > 0 && (
                    <span className="text-[10px] font-bold uppercase bg-destructive/15 text-destructive px-2 py-0.5 rounded">
                      Fiado: R$ {saleFiadoBalance(sale).toFixed(2)}
                    </span>
                  )}
                  {!sale.cancelled && (
                    <button
                      onClick={() => { if (confirm('Cancelar esta venda?')) cancelSale(sale.id); }}
                      className="pos-btn-destructive px-2 py-1 text-xs gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
