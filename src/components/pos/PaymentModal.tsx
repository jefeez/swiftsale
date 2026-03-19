import { useState, useEffect, useCallback, useMemo } from 'react';
import { usePOSStore } from '@/stores/posStore';
import type { PaymentEntry, PaymentMethod, Sale } from '@/types/pos';
import { sumCreditFromPayments } from '@/lib/credit';
import { filterCustomersSmart } from '@/lib/customerSearch';
import { CreditCard, Banknote, QrCode, Check, X, NotebookPen, Search, UserCircle2 } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess: (sale: Sale) => void;
}

const METHODS: { method: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { method: 'cash', label: 'Dinheiro', icon: <Banknote className="w-6 h-6" /> },
  { method: 'card', label: 'Cartão', icon: <CreditCard className="w-6 h-6" /> },
  { method: 'pix', label: 'PIX', icon: <QrCode className="w-6 h-6" /> },
  { method: 'credit', label: 'Fiado', icon: <NotebookPen className="w-6 h-6" /> },
];

const LIST_LIMIT = 60;

export function PaymentModal({ open, onClose, onSuccess }: Props) {
  const { getCartTotal, finalizeSale, customers, loadCustomers } = usePOSStore();
  const total = getCartTotal();
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [currentMethod, setCurrentMethod] = useState<PaymentMethod>('cash');
  const [currentAmount, setCurrentAmount] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [error, setError] = useState('');

  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const remaining = +(total - totalPaid).toFixed(2);
  const change = totalPaid > total ? +(totalPaid - total).toFixed(2) : 0;

  const customersSorted = useMemo(
    () => [...customers].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    [customers],
  );

  const filteredCustomers = useMemo(
    () => filterCustomersSmart(customersSorted, customerSearch),
    [customersSorted, customerSearch],
  );

  const customersList = useMemo(
    () => filteredCustomers.slice(0, LIST_LIMIT),
    [filteredCustomers],
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) ?? null,
    [customers, customerId],
  );

  useEffect(() => {
    if (open) {
      setPayments([]);
      setCurrentAmount('');
      setError('');
      setCurrentMethod('cash');
      setCustomerId('');
      setCustomerSearch('');
      loadCustomers();
    }
  }, [open, loadCustomers]);

  const creditInPayments = sumCreditFromPayments(payments);
  const needsCustomer = creditInPayments > 0 || currentMethod === 'credit';

  const addPayment = useCallback(() => {
    const amount = parseFloat(currentAmount.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) {
      setError('Valor inválido');
      return;
    }
    setPayments((prev) => [...prev, { method: currentMethod, amount }]);
    setCurrentAmount('');
    setError('');
  }, [currentAmount, currentMethod]);

  const payFull = useCallback(() => {
    if (remaining <= 0) return;
    setPayments((prev) => [...prev, { method: currentMethod, amount: remaining }]);
    setCurrentAmount('');
  }, [currentMethod, remaining]);

  const handleFinalize = useCallback(() => {
    const allPayments: PaymentEntry[] = payments.length > 0 ? [...payments] : [];

    const amount = parseFloat(currentAmount.replace(',', '.'));
    if (!isNaN(amount) && amount > 0) {
      allPayments.push({ method: currentMethod, amount });
    }

    if (allPayments.length === 0) {
      setError('Adicione pelo menos um pagamento');
      return;
    }

    const creditTotal = sumCreditFromPayments(allPayments);
    if (creditTotal > 0) {
      const cid = customerId.trim();
      if (!cid) {
        setError('Busque e selecione o cliente para vender no fiado');
        return;
      }
    }

    const cust = customers.find((c) => c.id === customerId.trim());
    const result = finalizeSale(allPayments, {
      customerId: customerId.trim() || undefined,
      customerName: cust?.name,
    });
    if (typeof result === 'string') {
      setError(result);
    } else {
      onSuccess(result);
    }
  }, [payments, currentAmount, currentMethod, customerId, customers, finalizeSale, onSuccess]);

  const focusCustomerFirst = needsCustomer && !customerId;

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="pos-card p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Pagamento</h2>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="bg-muted rounded-xl p-4 mb-4 text-center">
          <p className="text-sm text-muted-foreground">Total da venda</p>
          <p className="font-mono text-4xl font-extrabold text-primary">R$ {total.toFixed(2)}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
          {METHODS.map((m) => (
            <button
              key={m.method}
              type="button"
              onClick={() => setCurrentMethod(m.method)}
              className={`pos-btn flex-col gap-1 py-3 text-xs sm:text-sm ${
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

        {(needsCustomer || creditInPayments > 0) && (
          <div className="mb-4 space-y-2">
            <label className="text-sm font-medium block" htmlFor="fiado-customer-search">
              Cliente (obrigatório com fiado) *
            </label>
            <p className="text-xs text-muted-foreground -mt-1 mb-1">
              Busca inteligente: nome, apelido, telefone, e-mail ou CPF — ignora acentos e maiúsculas.
            </p>

            {selectedCustomer && (
              <div className="flex items-center gap-3 pos-card p-3 border-primary/30 bg-primary/5">
                <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">
                    {selectedCustomer.name}
                    {selectedCustomer.nickname && (
                      <span className="font-normal text-muted-foreground"> · {selectedCustomer.nickname}</span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {[selectedCustomer.phone, selectedCustomer.email].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <button
                  type="button"
                  className="pos-btn-secondary text-xs px-2 py-1.5 shrink-0"
                  onClick={() => {
                    setCustomerId('');
                    setCustomerSearch('');
                    setError('');
                  }}
                >
                  Alterar
                </button>
              </div>
            )}

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                id="fiado-customer-search"
                type="search"
                className="pos-input pl-10"
                placeholder="Ex.: Maria, silva, 11987, email..."
                value={customerSearch}
                onChange={(e) => {
                  setCustomerSearch(e.target.value);
                  setError('');
                }}
                autoFocus={focusCustomerFirst}
                autoComplete="off"
                disabled={!!selectedCustomer}
                aria-label="Buscar cliente"
              />
            </div>

            {!selectedCustomer && (
              <div className="rounded-xl border bg-card max-h-44 overflow-y-auto">
                {customersSorted.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-4 text-center">
                    Cadastre clientes na página Clientes para usar fiado.
                  </p>
                ) : customersList.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-4 text-center">
                    Nenhum cliente encontrado. Tente outro termo ou só números do telefone.
                  </p>
                ) : (
                  <ul className="divide-y" role="listbox">
                    {customersList.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={customerId === c.id}
                          className="w-full text-left px-3 py-2.5 hover:bg-muted/80 transition-colors focus:outline-none focus:bg-muted"
                          onClick={() => {
                            setCustomerId(c.id);
                            setCustomerSearch('');
                            setError('');
                          }}
                        >
                          <span className="font-medium text-sm block">
                            {c.name}
                            {c.nickname && (
                              <span className="font-normal text-muted-foreground"> · {c.nickname}</span>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground line-clamp-1">
                            {[c.phone, c.email, c.document].filter(Boolean).join(' · ') || 'Sem contato'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {filteredCustomers.length > LIST_LIMIT && (
                  <p className="text-[11px] text-muted-foreground px-3 py-2 border-t bg-muted/30">
                    Mostrando {LIST_LIMIT} de {filteredCustomers.length}. Refine a busca.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 mb-3">
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder={`Valor (restante: R$ ${Math.max(0, remaining).toFixed(2)})`}
            className="pos-input flex-1"
            value={currentAmount}
            onChange={(e) => {
              setCurrentAmount(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (payments.length === 0 && !currentAmount) payFull();
                else addPayment();
              }
            }}
            autoFocus={!focusCustomerFirst}
          />
          <button type="button" onClick={addPayment} className="pos-btn-secondary px-4">
            +
          </button>
        </div>

        <button type="button" onClick={payFull} className="pos-btn-accent w-full py-2 mb-4 text-sm">
          Pagar total restante com{' '}
          {METHODS.find((m) => m.method === currentMethod)?.label ?? currentMethod}
        </button>

        {payments.length > 0 && (
          <div className="space-y-1 mb-4 max-h-32 overflow-y-auto">
            {payments.map((p, i) => (
              <div key={i} className="flex items-center justify-between text-sm bg-muted rounded-lg px-3 py-2">
                <span>{METHODS.find((m) => m.method === p.method)?.label ?? p.method}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold">R$ {p.amount.toFixed(2)}</span>
                  <button
                    type="button"
                    onClick={() => setPayments((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-destructive hover:bg-destructive/10 rounded p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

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

        {error && <p className="text-destructive text-sm font-semibold text-center mb-2">{error}</p>}

        <button type="button" onClick={handleFinalize} className="pos-btn-primary w-full py-4 text-lg gap-2 mt-2">
          <Check className="w-6 h-6" />
          Finalizar Venda (Enter)
        </button>
      </div>
    </div>
  );
}
