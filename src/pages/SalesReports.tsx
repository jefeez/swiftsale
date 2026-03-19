import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CreditCard,
  DollarSign,
  Package,
  Receipt,
  Wallet,
  Banknote,
  QrCode,
  NotebookPen,
  TrendingUp,
  ListOrdered,
} from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import type { PaymentMethod } from '@/types/pos';
import { paymentMethodLabel } from '@/lib/credit';

type DailySales = {
  dateLabel: string;
  salesCount: number;
  grossTotal: number;
  cancelledCount: number;
  netTotal: number;
};

type TopProduct = {
  productId: string;
  name: string;
  quantity: number;
  gross: number;
};

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function SalesReportsPage() {
  const { sales, loadSales, config } = usePOSStore();

  useEffect(() => {
    loadSales();
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [loadSales, config.darkMode]);

  const activeSales = useMemo(() => sales.filter((sale) => !sale.cancelled), [sales]);
  const cancelledSales = useMemo(() => sales.filter((sale) => sale.cancelled), [sales]);

  const grossRevenue = useMemo(
    () => activeSales.reduce((acc, sale) => acc + sale.total, 0),
    [activeSales],
  );

  const cancelledRevenue = useMemo(
    () => cancelledSales.reduce((acc, sale) => acc + sale.total, 0),
    [cancelledSales],
  );

  const totalItemsSold = useMemo(
    () =>
      activeSales.reduce(
        (acc, sale) => acc + sale.items.reduce((sum, item) => sum + item.quantity, 0),
        0,
      ),
    [activeSales],
  );

  const averageTicket = activeSales.length > 0 ? grossRevenue / activeSales.length : 0;

  const paymentBreakdown = useMemo(() => {
    const initial: Record<PaymentMethod, number> = { cash: 0, card: 0, pix: 0, credit: 0 };
    for (const sale of activeSales) {
      for (const payment of sale.payments) {
        initial[payment.method] += payment.amount;
      }
    }
    return initial;
  }, [activeSales]);

  const dailySales = useMemo<DailySales[]>(() => {
    const map = new Map<string, DailySales>();

    for (const sale of sales) {
      const date = new Date(sale.date);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      const dateLabel = date.toLocaleDateString('pt-BR');
      const current = map.get(key) ?? {
        dateLabel,
        salesCount: 0,
        grossTotal: 0,
        cancelledCount: 0,
        netTotal: 0,
      };

      current.salesCount += 1;
      current.grossTotal += sale.total;
      if (sale.cancelled) {
        current.cancelledCount += 1;
      } else {
        current.netTotal += sale.total;
      }

      map.set(key, current);
    }

    return Array.from(map.values()).sort((a, b) => {
      const [ad, am, ay] = a.dateLabel.split('/').map(Number);
      const [bd, bm, by] = b.dateLabel.split('/').map(Number);
      return +new Date(by, bm - 1, bd) - +new Date(ay, am - 1, ad);
    });
  }, [sales]);

  const topProducts = useMemo<TopProduct[]>(() => {
    const map = new Map<string, TopProduct>();

    for (const sale of activeSales) {
      for (const item of sale.items) {
        const existing = map.get(item.product.id) ?? {
          productId: item.product.id,
          name: item.product.name,
          quantity: 0,
          gross: 0,
        };

        existing.quantity += item.quantity;
        existing.gross += item.subtotal;
        map.set(item.product.id, existing);
      }
    }

    return Array.from(map.values())
      .sort((a, b) => b.gross - a.gross)
      .slice(0, 8);
  }, [activeSales]);

  const methodIcon = (m: PaymentMethod) => {
    switch (m) {
      case 'cash':
        return <Banknote className="w-4 h-4 text-primary shrink-0" />;
      case 'card':
        return <CreditCard className="w-4 h-4 text-primary shrink-0" />;
      case 'pix':
        return <QrCode className="w-4 h-4 text-primary shrink-0" />;
      case 'credit':
        return <NotebookPen className="w-4 h-4 text-primary shrink-0" />;
      default:
        return <Wallet className="w-4 h-4 text-primary shrink-0" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-primary rounded-xl flex items-center justify-center shadow-sm">
            <BarChart3 className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Relatórios de vendas</h1>
            <p className="text-xs text-muted-foreground">Visão consolidada das vendas registradas</p>
          </div>
        </div>
        <Link to="/" className="pos-btn-secondary px-3 py-2 text-sm gap-2">
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Voltar ao PDV</span>
        </Link>
      </header>

      <main className="flex-1 p-4 md:p-6 space-y-6 max-w-7xl mx-auto w-full">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="pos-card p-5 border-border/80 shadow-sm overflow-hidden">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Faturamento líquido
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-primary">
                {formatCurrency(grossRevenue)}
              </p>
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
            </div>
          </article>

          <article className="pos-card p-5 border-border/80 shadow-sm overflow-hidden">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Vendas efetivadas
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{activeSales.length}</p>
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5 text-primary" />
              </div>
            </div>
          </article>

          <article className="pos-card p-5 border-border/80 shadow-sm overflow-hidden">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Itens vendidos
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                {totalItemsSold.toFixed(2)}
              </p>
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Package className="w-5 h-5 text-primary" />
              </div>
            </div>
          </article>

          <article className="pos-card p-5 border-border/80 shadow-sm overflow-hidden">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Ticket médio
            </p>
            <div className="flex items-end justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-foreground">
                {formatCurrency(averageTicket)}
              </p>
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
            </div>
          </article>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <article className="pos-card overflow-hidden border-border/80 shadow-sm xl:col-span-2 flex flex-col">
            <div className="px-5 pt-5 pb-3 border-b bg-muted/30">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5" />
                Resumo diário
              </h2>
            </div>
            <div className="overflow-x-auto p-4 sm:p-5">
              <div className="rounded-xl border border-border/80 overflow-hidden min-w-[520px]">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px] uppercase tracking-wide">
                      <th className="text-left py-3 px-3 font-bold">Data</th>
                      <th className="text-right py-3 px-3 font-bold">Vendas</th>
                      <th className="text-right py-3 px-3 font-bold">Cancel.</th>
                      <th className="text-right py-3 px-3 font-bold">Bruto</th>
                      <th className="text-right py-3 px-3 font-bold">Líquido</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySales.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-muted-foreground">
                          Nenhuma venda registrada.
                        </td>
                      </tr>
                    )}
                    {dailySales.map((day) => (
                      <tr key={day.dateLabel} className="border-b border-border/60 last:border-0 hover:bg-muted/20">
                        <td className="py-2.5 px-3 font-medium">{day.dateLabel}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{day.salesCount}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{day.cancelledCount}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatCurrency(day.grossTotal)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-primary tabular-nums">
                          {formatCurrency(day.netTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </article>

          <article className="pos-card overflow-hidden border-border/80 shadow-sm flex flex-col">
            <div className="px-5 pt-5 pb-3 border-b bg-muted/30">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" />
                Por forma de pagamento
              </h2>
            </div>
            <div className="p-5 space-y-4 flex-1">
              {(Object.keys(paymentBreakdown) as PaymentMethod[]).map((method) => {
                const value = paymentBreakdown[method];
                const percentage = grossRevenue > 0 ? (value / grossRevenue) * 100 : 0;
                return (
                  <div key={method}>
                    <div className="flex items-center justify-between text-sm mb-1.5 gap-2">
                      <span className="flex items-center gap-2 min-w-0 font-medium">
                        {methodIcon(method)}
                        <span className="truncate">{paymentMethodLabel(method)}</span>
                      </span>
                      <span className="font-mono font-semibold shrink-0 tabular-nums">{formatCurrency(value)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">{percentage.toFixed(1)}% do faturamento líquido</p>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <article className="pos-card overflow-hidden border-border/80 shadow-sm flex flex-col">
            <div className="px-5 pt-5 pb-3 border-b bg-muted/30">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Produtos mais vendidos
              </h2>
            </div>
            <div className="p-5 space-y-1">
              {topProducts.length === 0 && (
                <p className="text-muted-foreground text-sm py-6 text-center">Sem dados de produtos vendidos.</p>
              )}
              {topProducts.map((product, index) => (
                <div
                  key={product.productId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/10 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">
                      <span className="text-muted-foreground font-mono text-xs mr-1.5">{index + 1}.</span>
                      {product.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Qtd. {product.quantity.toFixed(2)}
                    </p>
                  </div>
                  <p className="font-mono font-bold text-primary shrink-0 tabular-nums">{formatCurrency(product.gross)}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="pos-card overflow-hidden border-border/80 shadow-sm flex flex-col">
            <div className="px-5 pt-5 pb-3 border-b bg-muted/30">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" />
                Indicadores
              </h2>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-sm text-muted-foreground">Vendas canceladas</span>
                <span className="font-mono font-semibold">{cancelledSales.length}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-sm text-muted-foreground">Valor cancelado</span>
                <span className="font-mono font-semibold tabular-nums">{formatCurrency(cancelledRevenue)}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border/60">
                <span className="text-sm text-muted-foreground">Faturamento bruto</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(grossRevenue + cancelledRevenue)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Taxa de cancelamento</span>
                <span className="font-mono font-semibold">
                  {sales.length > 0 ? ((cancelledSales.length / sales.length) * 100).toFixed(1) : '0.0'}%
                </span>
              </div>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
