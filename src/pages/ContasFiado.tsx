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
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="pos-card p-4">
                <h2 className="font-bold text-lg">{selectedName}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Total em aberto:{' '}
                  <span className="font-mono font-extrabold text-destructive text-lg">{formatBRL(totalSelected)}</span>
                </p>
              </div>

              <section className="pos-card p-5">
                <h3 className="font-bold flex items-center gap-2 mb-3">
                  <Wallet className="w-5 h-5 text-primary" />
                  Registrar pagamento
                </h3>
                {openSales.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma venda com saldo de fiado.</p>
                ) : (
                  <form onSubmit={handleRegisterPayment} className="space-y-3">
                    <div>
                      <label className="text-sm font-medium mb-1 block" htmlFor="pay-sale">
                        Venda *
                      </label>
                      <select
                        id="pay-sale"
                        className="pos-input"
                        value={paySaleId}
                        onChange={(e) => setPaySaleId(e.target.value)}
                        required
                      >
                        {openSales.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.id} — {new Date(s.date).toLocaleDateString('pt-BR')} — em aberto{' '}
                            {formatBRL(saleFiadoBalance(s))}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block" htmlFor="pay-amt">
                        Valor *
                      </label>
                      <input
                        id="pay-amt"
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="pos-input"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        required
                      />
                      <p className="text-xs text-muted-foreground mt-1">Pode ser parcial ou total do saldo da venda.</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium mb-2 block">Forma de recebimento</span>
                      <div className="grid grid-cols-3 gap-2">
                        {SETTLEMENT_METHODS.map((m) => (
                          <button
                            key={m.value}
                            type="button"
                            onClick={() => setPayMethod(m.value)}
                            className={`pos-btn flex-col gap-1 py-2 text-xs ${
                              payMethod === m.value
                                ? 'bg-primary text-primary-foreground ring-2 ring-primary'
                                : 'bg-secondary text-secondary-foreground'
                            }`}
                          >
                            {m.icon}
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block" htmlFor="pay-note">
                        Observação
                      </label>
                      <input
                        id="pay-note"
                        className="pos-input"
                        placeholder="Opcional"
                        maxLength={200}
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                      />
                    </div>
                    {payError && <p className="text-destructive text-sm font-semibold">{payError}</p>}
                    <button type="submit" className="pos-btn-primary w-full py-3">
                      Confirmar recebimento
                    </button>
                  </form>
                )}
              </section>

              <section className="pos-card p-5">
                <h3 className="font-bold flex items-center gap-2 mb-3">
                  <History className="w-5 h-5 text-primary" />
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

              <section className="pos-card p-5">
                <h3 className="font-bold mb-3">Vendas com saldo</h3>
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
