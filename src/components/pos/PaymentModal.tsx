import { useState, useEffect, useCallback, useMemo } from 'react';
import { usePOSStore } from '@/stores/posStore';
import type { PaymentEntry, PaymentMethod, Sale } from '@/types/pos';
import { sumCreditFromPayments } from '@/lib/credit';
import { breakDownChangeBRL, sumCashReceived, summarizeChangeBreakdown } from '@/lib/cashChange';
import { filterCustomersSmart } from '@/lib/customerSearch';
import {
  CreditCard,
  Banknote,
  QrCode,
  Check,
  X,
  NotebookPen,
  Search,
  UserCircle2,
  CircleDollarSign,
  Wallet,
  Sparkles,
  Users,
  Plus,
  Trash2,
  ListOrdered,
  Coins,
} from 'lucide-react';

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

  const draftAmount = useMemo(() => {
    const n = parseFloat(currentAmount.replace(',', '.'));
    if (isNaN(n) || n <= 0) return 0;
    return +n.toFixed(2);
  }, [currentAmount]);

  /** Inclui o valor digitado no campo (igual à finalização). */
  const grandTotal = +(totalPaid + draftAmount).toFixed(2);
  const remaining = +(total - totalPaid).toFixed(2);
  const remainingPreview = grandTotal < total ? +(total - grandTotal).toFixed(2) : 0;
  const changePreview = grandTotal > total ? +(grandTotal - total).toFixed(2) : 0;

  const cashReceived = useMemo(
    () => sumCashReceived(payments, currentMethod, draftAmount),
    [payments, currentMethod, draftAmount],
  );
  const showTrocoEmDinheiro = changePreview > 0 && cashReceived > 0;
  const changeBreakdown = useMemo(
    () => (showTrocoEmDinheiro ? breakDownChangeBRL(changePreview) : []),
    [showTrocoEmDinheiro, changePreview],
  );
  const changeSummary = useMemo(
    () => (changeBreakdown.length > 0 ? summarizeChangeBreakdown(changeBreakdown) : null),
    [changeBreakdown],
  );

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
    <div
      className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-3 sm:p-5 md:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="pos-card w-full max-w-6xl max-h-[min(94vh,56rem)] flex flex-col shadow-xl border-border/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6 sm:py-4 border-b bg-muted/30">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
              <CircleDollarSign className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold leading-tight tracking-tight">Pagamento da venda</h2>
              <p className="text-xs text-muted-foreground mt-0.5 hidden sm:block truncate">
                Formas de pagamento, fiado e conferência do total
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

        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="px-5 py-4 sm:px-6 sm:py-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(300px,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(340px,26rem)] gap-5 lg:gap-6 xl:gap-8 items-start">
            <div className="space-y-4 sm:space-y-5 min-w-0">
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,13rem)_1fr] gap-4 md:gap-5 xl:gap-6 items-stretch">
                <div className="relative rounded-2xl border-2 border-primary/25 bg-primary/5 px-4 py-5 flex flex-col justify-center items-center text-center shadow-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1.5 mb-2">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Total da venda
                  </span>
                  <p className="font-mono text-2xl sm:text-3xl xl:text-4xl font-extrabold text-primary tabular-nums leading-none">
                    R$ {total.toFixed(2)}
                  </p>
                </div>
                <div className="flex-1 min-w-0 rounded-2xl border border-border/80 bg-muted/15 p-4 sm:p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                    <Wallet className="w-4 h-4 shrink-0 text-primary" />
                    Forma de pagamento (atual)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                    {METHODS.map((m) => (
                      <button
                        key={m.method}
                        type="button"
                        onClick={() => setCurrentMethod(m.method)}
                        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 py-3.5 px-2 text-xs sm:text-sm font-semibold transition-all ${
                          currentMethod === m.method
                            ? 'border-primary bg-primary/10 text-primary shadow-md ring-1 ring-primary/20'
                            : 'border-border/70 bg-card text-foreground hover:bg-muted/60 hover:border-border'
                        }`}
                      >
                        <span className={currentMethod === m.method ? 'text-primary' : 'text-muted-foreground'}>
                          {m.icon}
                        </span>
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

          {(needsCustomer || creditInPayments > 0) && (
            <section className="rounded-2xl border border-border/80 bg-muted/20 p-4 sm:p-5 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary shrink-0" />
                Cliente (obrigatório com fiado)
              </p>
              <p className="text-sm text-muted-foreground">
                Busca inteligente: nome, apelido, telefone, e-mail ou CPF — ignora acentos e maiúsculas.
              </p>

              {selectedCustomer && (
                <div className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                    <UserCircle2 className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate text-sm">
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
                    className="pos-btn-secondary text-xs px-2.5 py-1.5 shrink-0"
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
                <div className="rounded-xl border border-border bg-card max-h-48 md:max-h-52 overflow-y-auto">
                  {customersSorted.length === 0 ? (
                    <p className="text-sm text-muted-foreground p-4 text-center">
                      Cadastre clientes na página Clientes para usar fiado.
                    </p>
                  ) : customersList.length === 0 ? (
                    <p className="text-sm text-muted-foreground p-4 text-center">
                      Nenhum cliente encontrado. Tente outro termo ou só números do telefone.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border/60" role="listbox">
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
                    <p className="text-[11px] text-muted-foreground px-3 py-2 border-t border-border/60 bg-muted/30">
                      Mostrando {LIST_LIMIT} de {filteredCustomers.length}. Refine a busca.
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

              <section className="rounded-2xl border border-border/80 bg-muted/20 p-4 sm:p-5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <CircleDollarSign className="w-4 h-4 shrink-0 text-primary" />
                  Valor nesta forma
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1 min-w-0">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">
                      R$
                    </span>
                    <label className="sr-only" htmlFor="pay-current-amount">
                      Valor do pagamento
                    </label>
                    <input
                      id="pay-current-amount"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={`Restante: ${Math.max(0, remaining).toFixed(2)}`}
                      className="pos-input pl-11 py-3 font-mono text-base flex-1 w-full"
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
                  </div>
                  <button
                    type="button"
                    onClick={addPayment}
                    className="pos-btn-secondary px-5 py-3 gap-2 shrink-0 justify-center text-sm font-semibold sm:min-w-[8.5rem]"
                  >
                    <Plus className="w-5 h-5" />
                    Adicionar
                  </button>
                </div>
                <button
                  type="button"
                  onClick={payFull}
                  disabled={remaining <= 0}
                  className="pos-btn-accent w-full py-3 text-sm rounded-xl disabled:opacity-50 disabled:pointer-events-none"
                >
                  Pagar restante com {METHODS.find((m) => m.method === currentMethod)?.label ?? currentMethod} —{' '}
                  <span className="font-mono font-semibold">R$ {Math.max(0, remaining).toFixed(2)}</span>
                </button>
              </section>

              {payments.length > 0 && (
                <section className="rounded-2xl border border-dashed border-border/70 bg-card/50 p-4 sm:p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                    <ListOrdered className="w-4 h-4 shrink-0 text-primary" />
                    Pagamentos adicionados
                  </p>
                  <ul className="space-y-2 max-h-36 md:max-h-44 overflow-y-auto pr-1">
                    {payments.map((p, i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3 py-2.5 text-sm"
                      >
                        <span className="font-medium text-foreground truncate">
                          {METHODS.find((m) => m.method === p.method)?.label ?? p.method}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono font-semibold tabular-nums">R$ {p.amount.toFixed(2)}</span>
                          <button
                            type="button"
                            onClick={() => setPayments((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5"
                            aria-label="Remover pagamento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="space-y-4 min-w-0 lg:sticky lg:top-1 self-start w-full">
              <div className="flex items-center gap-2 px-0.5">
                <span className="h-px flex-1 bg-border/60 max-w-8 hidden lg:block" aria-hidden />
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                  Resumo financeiro
                </p>
                <span className="h-px flex-1 bg-border/60 hidden lg:block" aria-hidden />
              </div>
              <section className="rounded-2xl border border-border/80 bg-muted/35 px-4 py-4 sm:px-5 sm:py-5 space-y-2 shadow-sm">
            {totalPaid > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Na lista</span>
                <span className="font-mono tabular-nums">R$ {totalPaid.toFixed(2)}</span>
              </div>
            )}
            {draftAmount > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span className="truncate pr-2">
                  No campo ({METHODS.find((m) => m.method === currentMethod)?.label ?? currentMethod})
                </span>
                <span className="font-mono tabular-nums shrink-0">R$ {draftAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base pt-2 border-t border-border/50">
              <span className="font-semibold text-foreground">Total recebido</span>
              <span className="font-mono font-bold tabular-nums text-foreground">R$ {grandTotal.toFixed(2)}</span>
            </div>
            {remainingPreview > 0 && (
              <div className="flex justify-between text-sm text-destructive">
                <span className="font-medium">Falta pagar</span>
                <span className="font-mono font-bold tabular-nums">R$ {remainingPreview.toFixed(2)}</span>
              </div>
            )}
            {changePreview > 0 && (
              <div className="pt-3 border-t border-border/60 space-y-3">
                <div className="flex justify-between text-base text-success font-bold">
                  <span>Troco</span>
                  <span className="font-mono tabular-nums">R$ {changePreview.toFixed(2)}</span>
                </div>
                {showTrocoEmDinheiro && changeSummary && changeSummary.totalPieces > 0 && (
                  <div className="rounded-xl border border-success/30 bg-success/5 overflow-hidden">
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 border-b border-success/25 bg-success/10">
                      <Coins className="w-4 h-4 shrink-0 text-success" />
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-success">
                          Troco otimizado
                        </p>
                        <span className="hidden sm:inline text-success/50">·</span>
                        <span className="text-[10px] sm:text-[11px] font-semibold text-foreground/90 tabular-nums">
                          {changeSummary.totalPieces}{' '}
                          {changeSummary.totalPieces === 1 ? 'peça' : 'peças'} no total
                          {changeSummary.piecesNotes > 0 && changeSummary.piecesCoins > 0 && (
                            <span className="text-muted-foreground font-normal">
                              {' '}
                              ({changeSummary.piecesNotes} céd. · {changeSummary.piecesCoins} moed.)
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 sm:divide-x divide-border/50 max-h-56 overflow-y-auto">
                      <div className="p-3 sm:p-3.5 min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-primary mb-2 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          Cédulas
                          {changeSummary.piecesNotes > 0 && (
                            <span className="ml-auto text-muted-foreground font-mono font-semibold normal-case">
                              {changeSummary.piecesNotes}×
                            </span>
                          )}
                        </p>
                        {changeSummary.notes.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-2">Nenhuma</p>
                        ) : (
                          <ul className="space-y-0">
                            {changeSummary.notes.map((row, idx) => (
                              <li
                                key={`n-${row.label}-${idx}`}
                                className="grid grid-cols-[1.75rem_0.5rem_1fr_auto] gap-x-0.5 items-center py-1.5 border-b border-border/30 last:border-0 text-xs sm:text-sm"
                              >
                                <span className="text-right font-mono font-bold tabular-nums text-foreground">
                                  {row.count}
                                </span>
                                <span className="text-muted-foreground text-center">×</span>
                                <span className="font-medium text-foreground truncate min-w-0">{row.label}</span>
                                <span className="text-right font-mono font-semibold tabular-nums text-foreground shrink-0 pl-1">
                                  R$ {(row.value * row.count).toFixed(2)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="p-3 sm:p-3.5 min-w-0 border-t sm:border-t-0 border-border/50">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 shrink-0" />
                          Moedas
                          {changeSummary.piecesCoins > 0 && (
                            <span className="ml-auto font-mono font-semibold normal-case">
                              {changeSummary.piecesCoins}×
                            </span>
                          )}
                        </p>
                        {changeSummary.coins.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-2">Nenhuma</p>
                        ) : (
                          <ul className="space-y-0">
                            {changeSummary.coins.map((row, idx) => (
                              <li
                                key={`c-${row.label}-${idx}`}
                                className="grid grid-cols-[1.75rem_0.5rem_1fr_auto] gap-x-0.5 items-center py-1.5 border-b border-border/30 last:border-0 text-xs sm:text-sm"
                              >
                                <span className="text-right font-mono font-bold tabular-nums text-foreground">
                                  {row.count}
                                </span>
                                <span className="text-muted-foreground text-center">×</span>
                                <span className="font-medium text-foreground truncate min-w-0">{row.label}</span>
                                <span className="text-right font-mono font-semibold tabular-nums text-foreground shrink-0 pl-1">
                                  R$ {(row.value * row.count).toFixed(2)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-success/20 bg-success/[0.06] text-[10px] sm:text-[11px]">
                      <span className="text-muted-foreground">
                        Combinação com <strong className="text-foreground">menos peças</strong> (Real).
                      </span>
                      {Math.abs(changeSummary.sumReais - changePreview) < 0.02 && (
                        <span className="font-mono font-semibold text-success tabular-nums shrink-0">
                          ✓ R$ {changeSummary.sumReais.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {changePreview > 0 && !showTrocoEmDinheiro && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Troco será devolvido em dinheiro no caixa (não há valor em dinheiro na composição para sugerir
                    cédulas).
                  </p>
                )}
              </div>
            )}
              </section>

              {error && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3">
                  <p className="text-destructive text-sm font-semibold text-center leading-snug">{error}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 px-5 py-3.5 sm:px-6 sm:py-4 border-t bg-muted/25">
          <button
            type="button"
            onClick={handleFinalize}
            className="pos-btn-primary w-full py-3.5 sm:py-4 text-base sm:text-lg gap-2 rounded-xl"
          >
            <Check className="w-5 h-5 sm:w-6 sm:h-6" />
            Finalizar venda
            <span className="text-sm opacity-90 font-normal hidden sm:inline">(Enter)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
