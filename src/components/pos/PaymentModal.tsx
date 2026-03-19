import { useState, useEffect, useCallback } from 'react';
import { usePOSStore } from '@/stores/posStore';
import type { PaymentEntry, PaymentMethod, Sale } from '@/types/pos';
import { CreditCard, Banknote, QrCode, Check, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: (sale: Sale) => void;
}

const METHODS: { method: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { method: 'cash', label: 'Dinheiro', icon: <Banknote className="w-6 h-6" /> },
  { method: 'card', label: 'Cartão', icon: <CreditCard className="w-6 h-6" /> },
  { method: 'pix', label: 'PIX', icon: <QrCode className="w-6 h-6" /> },
];

export function PaymentModal({ open, onClose, onSuccess }: Props) {
  const { getCartTotal, finalizeSale } = usePOSStore();
  const total = getCartTotal();
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [currentMethod, setCurrentMethod] = useState<PaymentMethod>('cash');
  const [currentAmount, setCurrentAmount] = useState('');
  const [error, setError] = useState('');

  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const remaining = +(total - totalPaid).toFixed(2);
  const change = totalPaid > total ? +(totalPaid - total).toFixed(2) : 0;

  useEffect(() => {
    if (open) {
      setPayments([]);
      setCurrentAmount('');
      setError('');
      setCurrentMethod('cash');
    }
  }, [open]);

  const addPayment = useCallback(() => {
    const amount = parseFloat(currentAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Valor inválido');
      return;
    }
    setPayments(prev => [...prev, { method: currentMethod, amount }]);
    setCurrentAmount('');
    setError('');
  }, [currentAmount, currentMethod]);

  const payFull = useCallback(() => {
    if (remaining <= 0) return;
    setPayments(prev => [...prev, { method: currentMethod, amount: remaining }]);
    setCurrentAmount('');
  }, [currentMethod, remaining]);

  const handleFinalize = useCallback(() => {
    const allPayments = payments.length > 0 ? payments : [];
    
    // If there's a current amount typed, add it
    const amount = parseFloat(currentAmount);
    if (!isNaN(amount) && amount > 0) {
      allPayments.push({ method: currentMethod, amount });
    }
    
    if (allPayments.length === 0) {
      setError('Adicione pelo menos um pagamento');
      return;
    }

    const result = finalizeSale(allPayments);
    if (typeof result === 'string') {
      setError(result);
    } else {
      onSuccess(result);
    }
  }, [payments, currentAmount, currentMethod, finalizeSale, onSuccess]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="pos-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Pagamento</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Total */}
        <div className="bg-muted rounded-xl p-4 mb-4 text-center">
          <p className="text-sm text-muted-foreground">Total da venda</p>
          <p className="font-mono text-4xl font-extrabold text-primary">R$ {total.toFixed(2)}</p>
        </div>

        {/* Payment method selector */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {METHODS.map(m => (
            <button
              key={m.method}
              onClick={() => setCurrentMethod(m.method)}
              className={`pos-btn flex-col gap-1 py-3 text-sm ${
                currentMethod === m.method
                  ? 'bg-primary text-primary-foreground ring-2 ring-primary'
                  : 'bg-secondary text-secondary-foreground'
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>

        {/* Amount input */}
        <div className="flex gap-2 mb-3">
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder={`Valor (restante: R$ ${Math.max(0, remaining).toFixed(2)})`}
            className="pos-input flex-1"
            value={currentAmount}
            onChange={e => { setCurrentAmount(e.target.value); setError(''); }}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (payments.length === 0 && !currentAmount) payFull();
                else addPayment();
              }
            }}
            autoFocus
          />
          <button onClick={addPayment} className="pos-btn-secondary px-4">
            +
          </button>
        </div>

        <button onClick={payFull} className="pos-btn-accent w-full py-2 mb-4 text-sm">
          Pagar total restante ({currentMethod === 'cash' ? 'Dinheiro' : currentMethod === 'card' ? 'Cartão' : 'PIX'})
        </button>

        {/* Payments list */}
        {payments.length > 0 && (
          <div className="space-y-1 mb-4 max-h-32 overflow-y-auto">
            {payments.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm bg-muted rounded-lg px-3 py-2">
                <span className="capitalize">{p.method === 'cash' ? 'Dinheiro' : p.method === 'card' ? 'Cartão' : 'PIX'}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold">R$ {p.amount.toFixed(2)}</span>
                  <button
                    onClick={() => setPayments(prev => prev.filter((_, idx) => idx !== i))}
                    className="text-destructive hover:bg-destructive/10 rounded p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Status */}
        <div className="flex justify-between text-sm mb-2">
          <span>Pago:</span>
          <span className="font-mono font-semibold">R$ {totalPaid.toFixed(2)}</span>
        </div>
        {remaining > 0 && (
          <div className="flex justify-between text-sm mb-2 text-destructive">
            <span>Restante:</span>
            <span className="font-mono font-semibold">R$ {remaining.toFixed(2)}</span>
          </div>
        )}
        {change > 0 && (
          <div className="flex justify-between text-sm mb-2 text-success font-bold">
            <span>Troco:</span>
            <span className="font-mono">R$ {change.toFixed(2)}</span>
          </div>
        )}

        {error && (
          <p className="text-destructive text-sm font-semibold text-center mb-2">{error}</p>
        )}

        {/* Finalize */}
        <button
          onClick={handleFinalize}
          className="pos-btn-primary w-full py-4 text-lg gap-2 mt-2"
        >
          <Check className="w-6 h-6" />
          Finalizar Venda (Enter)
        </button>
      </div>
    </div>
  );
}
