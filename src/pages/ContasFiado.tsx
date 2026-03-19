import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  NotebookPen,
  Search,
  UserCircle2,
  Wallet,
  History,
  CreditCard,
  Banknote,
  QrCode,
  Receipt,
  FileText,
  CircleDollarSign,
  Sparkles,
} from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import { buildFiadoLedger, customerFiadoBalance, saleFiadoBalance } from '@/lib/credit';
import type { CreditSettlementMethod } from '@/types/pos';

const SETTLEMENT_METHODS: { value: CreditSettlementMethod; label: string; icon: React.ReactNode }[] = [
  { value: 'cash', label: 'Dinheiro', icon: <Banknote className="w-4 h-4" /> },
  { value: 'card', label: 'Cartão', icon: <CreditCard className="w-4 h-4" /> },
  { value: 'pix', label: 'PIX', icon: <QrCode className="w-4 h-4" /> },
];

function formatBRL(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function ContasFiadoPage() {
  const {
    sales,
    customers,
    config,
    loadConfig,
    loadSales,
    loadCustomers,
    registerCreditPayment,
  } = usePOSStore();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paySaleId, setPaySaleId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<CreditSettlementMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState('');

  useEffect(() => {
    loadConfig();
    loadSales();
    loadCustomers();
  }, [loadConfig, loadSales, loadCustomers]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [config.darkMode]);

  const debtors = useMemo(() => {
    const ids = new Set(
      sales
        .filter((s) => !s.cancelled && s.customerId && saleFiadoBalance(s) > 0)
        .map((s) => s.customerId as string),
    );
    const rows = Array.from(ids).map((id) => {
      const name =
        customers.find((c) => c.id === id)?.name ??
        sales.find((s) => s.customerId === id)?.customerName ??
        'Cliente';
      const balance = customerFiadoBalance(sales, id);
      return { id, name, balance };
    });
    return rows.filter((r) => r.balance > 0).sort((a, b) => b.balance - a.balance);
  }, [sales, customers]);

  const filteredDebtors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return debtors;
    return debtors.filter((d) => d.name.toLowerCase().includes(q));
  }, [debtors, search]);

  const openSales = useMemo(() => {
    if (!selectedId) return [];
    return sales
      .filter((s) => !s.cancelled && s.customerId === selectedId && saleFiadoBalance(s) > 0)
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [sales, selectedId]);

  const ledger = useMemo(
    () => (selectedId ? buildFiadoLedger(sales, selectedId) : []),
    [sales, selectedId],
  );

  const selectedName = selectedId
    ? customers.find((c) => c.id === selectedId)?.name ??
      sales.find((s) => s.customerId === selectedId)?.customerName ??
      'Cliente'
    : '';

  const totalSelected = selectedId ? customerFiadoBalance(sales, selectedId) : 0;

  const selectedSaleBalance = useMemo(() => {
    if (!paySaleId) return 0;
    const s = sales.find((x) => x.id === paySaleId);
    return s ? saleFiadoBalance(s) : 0;
  }, [paySaleId, sales]);

  useEffect(() => {
    if (!selectedId) {
      setPaySaleId('');
      return;
    }
    if (openSales.length === 0) {
      setPaySaleId('');
      return;
    }
    setPaySaleId((cur) => {
      if (cur && openSales.some((s) => s.id === cur)) return cur;
      return openSales[0].id;
    });
  }, [selectedId, openSales]);

  useEffect(() => {
    if (!paySaleId) {
      setPayAmount('');
      return;
    }
    const s = sales.find((x) => x.id === paySaleId);
    if (s) setPayAmount(saleFiadoBalance(s).toFixed(2));
  }, [paySaleId, sales]);

  const handleRegisterPayment = (e: FormEvent) => {
    e.preventDefault();
    setPayError('');
    const amt = parseFloat(payAmount.replace(',', '.'));
    const err = registerCreditPayment(paySaleId, amt, payMethod, payNote);
    if (err) {
      setPayError(err);
      return;
    }
    setPayNote('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <NotebookPen className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Contas / Fiado</h1>
            <p className="text-xs text-muted-foreground">
              {debtors.length} {debtors.length === 1 ? 'cliente em débito' : 'clientes em débito'}
            </p>
          </div>
        </div>
        <Link to="/" className="pos-btn-secondary px-3 py-2 text-sm gap-2" title="Voltar ao PDV">
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Voltar ao PDV</span>
        </Link>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <aside className="lg:w-[340px] border-b lg:border-b-0 lg:border-r bg-card/50 flex flex-col shrink-0 max-h-[45vh] lg:max-h-none">
          <div className="p-3 border-b shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                className="pos-input pl-10 text-sm"
                placeholder="Buscar cliente..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar cliente em débito"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredDebtors.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-8 px-2">
                {debtors.length === 0 ? 'Nenhum cliente com fiado em aberto.' : 'Nenhum resultado.'}
              </p>
            )}
            {filteredDebtors.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedId(d.id);
                  setPayError('');
                }}
                className={`w-full text-left pos-card p-3 flex items-center gap-3 transition-colors ${
                  selectedId === d.id ? 'ring-2 ring-primary bg-primary/5' : 'hover:bg-muted/50'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <UserCircle2 className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate text-sm">{d.name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Wallet className="w-3 h-3" />
                    <span className="font-mono text-destructive font-bold">{formatBRL(d.balance)}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-4 min-h-0">
          {!selectedId ? (
            <div className="pos-card p-10 text-center text-muted-foreground max-w-md mx-auto mt-8">
              Selecione um cliente à esquerda para ver vendas em aberto, histórico e registrar pagamentos.
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-6 pb-6">
              <div className="pos-card overflow-hidden border-border/80 shadow-sm">
                <div className="flex items-center gap-3 px-5 py-4 border-b bg-muted/30">
                  <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
                    <UserCircle2 className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-lg leading-tight truncate">{selectedName}</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">Resumo do fiado deste cliente</p>
                  </div>
                </div>
                <div className="px-5 py-4">
                  <div className="relative rounded-xl border-2 border-destructive/25 bg-destructive/5 px-4 py-4">
                    <div className="absolute -top-2.5 left-3 px-2 bg-card text-[10px] font-bold uppercase tracking-wide text-destructive flex items-center gap-1">
                      <Wallet className="w-3 h-3" />
                      Total em aberto
                    </div>
                    <p className="font-mono text-2xl sm:text-3xl font-extrabold text-destructive text-center tabular-nums pt-1">
                      {formatBRL(totalSelected)}
                    </p>
                  </div>
                </div>
              </div>

              <section className="pos-card overflow-hidden border-border/80 shadow-sm flex flex-col">
                <div className="shrink-0 flex items-center gap-3 px-5 pt-5 pb-4 border-b bg-muted/30">
                  <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
                    <CircleDollarSign className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold leading-tight">Registro de pagamentos</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Quite parcial ou totalmente o saldo da venda selecionada
                    </p>
                  </div>
                </div>

                {openSales.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-sm text-muted-foreground">Nenhuma venda com saldo de fiado.</p>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterPayment} className="flex flex-col">
                    <div className="flex-1 px-5 py-4 space-y-5">
                      <section>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <Receipt className="w-3.5 h-3.5" />
                          Venda
                        </p>
                        <label className="sr-only" htmlFor="pay-sale">
                          Selecionar venda com saldo
                        </label>
                        <select
                          id="pay-sale"
                          className="pos-input font-mono text-sm"
                          value={paySaleId}
                          onChange={(e) => setPaySaleId(e.target.value)}
                          required
                        >
                          {openSales.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.id} — {new Date(s.date).toLocaleDateString('pt-BR')} — aberto{' '}
                              {formatBRL(saleFiadoBalance(s))}
                            </option>
                          ))}
                        </select>
                        {paySaleId && (
                          <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-primary shrink-0" />
                            Saldo desta venda:{' '}
                            <span className="font-mono font-semibold text-foreground">{formatBRL(selectedSaleBalance)}</span>
                          </p>
                        )}
                      </section>

                      <section className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <Wallet className="w-3.5 h-3.5" />
                          Valor do recebimento
                        </p>
                        <div>
                          <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="pay-amt">
                            Valor (R$) <span className="text-destructive">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono">
                              R$
                            </span>
                            <input
                              id="pay-amt"
                              type="number"
                              step="0.01"
                              min="0.01"
                              className="pos-input pl-10 font-mono text-base"
                              placeholder="0,00"
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              required
                            />
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                            Pode ser parcial ou total do saldo da venda selecionada.
                          </p>
                        </div>
                      </section>

                      <section>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5" />
                          Forma de recebimento
                        </p>
                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
                          {SETTLEMENT_METHODS.map((m) => (
                            <button
                              key={m.value}
                              type="button"
                              onClick={() => setPayMethod(m.value)}
                              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 py-3 px-2 text-xs font-semibold transition-all ${
                                payMethod === m.value
                                  ? 'border-primary bg-primary/10 text-primary shadow-sm ring-0'
                                  : 'border-border/70 bg-card text-foreground hover:bg-muted/50 hover:border-border'
                              }`}
                            >
                              <span className={payMethod === m.value ? 'text-primary' : 'text-muted-foreground'}>
                                {m.icon}
                              </span>
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </section>

                      <section>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          Observação
                        </p>
                        <label className="sr-only" htmlFor="pay-note">
                          Observação do pagamento
                        </label>
                        <input
                          id="pay-note"
                          className="pos-input text-sm"
                          placeholder="Recibo, referência PIX, parcelas… (opcional)"
                          maxLength={200}
                          value={payNote}
                          onChange={(e) => setPayNote(e.target.value)}
                        />
                        <p className="text-[11px] text-muted-foreground mt-1.5 text-right">{payNote.length}/200</p>
                      </section>

                      {payError && (
                        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5">
                          <p className="text-destructive text-sm font-semibold text-center">{payError}</p>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 px-5 py-4 border-t bg-muted/20">
                      <button type="submit" className="pos-btn-primary w-full py-3.5 text-base gap-2">
                        <CircleDollarSign className="w-5 h-5" />
                        Confirmar recebimento
                      </button>
                    </div>
                  </form>
                )}
              </section>

              <section className="pos-card overflow-hidden border-border/80 shadow-sm p-5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  Histórico de débitos e pagamentos
                </h3>
                {ledger.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sem movimentações de fiado.</p>
                ) : (
                  <ul className="space-y-2">
                    {ledger.map((row) => (
                      <li
                        key={row.kind === 'sale' ? `sale-${row.saleId}` : `pay-${row.settlementId}`}
                        className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-2 last:border-0"
                      >
                        <div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(row.date).toLocaleString('pt-BR')}
                          </p>
                          <p className="text-sm font-medium">
                            {row.kind === 'sale' ? (
                              <span className="text-destructive">{row.label}</span>
                            ) : (
                              <>
                                Pagamento na venda <span className="font-mono">{row.saleId}</span> —{' '}
                                {row.method}
                                {row.note ? ` — ${row.note}` : ''}
                              </>
                            )}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold shrink-0 ${
                            row.kind === 'sale' ? 'text-destructive' : 'text-primary'
                          }`}
                        >
                          {row.kind === 'sale' ? '+' : '-'}
                          {formatBRL(row.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="pos-card overflow-hidden border-border/80 shadow-sm p-5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5" />
                  Vendas com saldo
                </h3>
                {openSales.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Tudo quitado.</p>
                ) : (
                  <ul className="space-y-2">
                    {openSales.map((s) => (
                      <li
                        key={s.id}
                        className="flex justify-between items-center text-sm border-b border-border/60 pb-2 last:border-0"
                      >
                        <span className="font-mono">{s.id}</span>
                        <span className="text-muted-foreground text-xs">
                          {new Date(s.date).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="font-mono font-semibold text-destructive">
                          {formatBRL(saleFiadoBalance(s))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
