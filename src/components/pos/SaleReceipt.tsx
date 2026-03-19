import type { Sale } from '@/types/pos';
import { paymentEntryLabel, saleFiadoBalance } from '@/lib/credit';
import { formatBRL } from '@/lib/money';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface Props {
  sale: Sale | null;
  onClose: () => void;
}

export function SaleReceipt({ sale, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  if (!sale) return null;

  const fiadoOpen = saleFiadoBalance(sale);
  const receiptText = [
    `===== CUPOM =====`,
    `Venda: ${sale.id}`,
    `Data: ${new Date(sale.date).toLocaleString('pt-BR')}`,
    sale.customerName ? `Cliente: ${sale.customerName}` : '',
    ``,
    ...sale.items.map(i => `${i.product.name} x${i.quantity} = ${formatBRL(i.subtotal)}`),
    ``,
    `TOTAL: ${formatBRL(sale.total)}`,
    ...sale.payments.map(p => `${paymentEntryLabel(p)}: ${formatBRL(p.amount)}`),
    sale.change > 0 ? `Troco: ${formatBRL(sale.change)}` : '',
    fiadoOpen > 0 ? `Fiado em aberto: ${formatBRL(fiadoOpen)}` : '',
    `=================`,
  ].filter(Boolean).join('\n');

  const copyReceipt = () => {
    navigator.clipboard.writeText(receiptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="pos-card p-6 w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
        <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-2xl font-bold mb-1">Venda Finalizada!</h2>
        <p className="font-mono text-sm text-muted-foreground mb-4">{sale.id}</p>

        <div className="bg-muted rounded-xl p-4 mb-4 text-left font-mono text-sm whitespace-pre-line">
          {receiptText}
        </div>

        <div className="flex gap-2">
          <button onClick={copyReceipt} className="pos-btn-secondary flex-1 py-3 gap-2">
            <Copy className="w-4 h-4" />
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
          <button onClick={onClose} className="pos-btn-primary flex-1 py-3">
            Nova Venda
          </button>
        </div>
      </div>
    </div>
  );
}
