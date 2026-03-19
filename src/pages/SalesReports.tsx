import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, CreditCard, DollarSign, Package, Receipt, Wallet } from 'lucide-react';
import { usePOSStore } from '@/stores/posStore';
import type { PaymentMethod } from '@/types/pos';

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

const paymentMethodLabel: Record<PaymentMethod, string> = {
  cash: 'Dinheiro',
  card: 'Cartao',
  pix: 'PIX',
};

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
    const initial: Record<PaymentMethod, number> = { cash: 0, card: 0, pix: 0 };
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

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Relatorios de Vendas</h1>
            <p className="text-xs text-muted-foreground">Visao consolidada das vendas registradas</p>
          </div>
        </div>
        <Link to="/" className="pos-btn-secondary px-3 py-2 text-sm gap-2">
          <ArrowLeft className="w-4 h-4" />
          Voltar ao PDV
        </Link>
      </header>

      <main className="p-4 md:p-6 space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="pos-card p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Faturamento liquido</p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-extrabold">{formatCurrency(grossRevenue)}</p>
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
          </article>

          <article className="pos-card p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Vendas efetivadas</p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-extrabold">{activeSales.length}</p>
              <Receipt className="w-5 h-5 text-primary" />
            </div>
          </article>

          <article className="pos-card p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Itens vendidos</p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-extrabold">{totalItemsSold.toFixed(2)}</p>
              <Package className="w-5 h-5 text-primary" />
            </div>
          </article>

          <article className="pos-card p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Ticket medio</p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-extrabold">{formatCurrency(averageTicket)}</p>
              <Wallet className="w-5 h-5 text-primary" />
            </div>
          </article>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <article className="pos-card p-4 xl:col-span-2">
            <h2 className="font-bold mb-3">Resumo diario</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-2">Data</th>
                    <th className="text-right py-2">Vendas</th>
                    <th className="text-right py-2">Canceladas</th>
                    <th className="text-right py-2">Bruto</th>
                    <th className="text-right py-2">Liquido</th>
                  </tr>
                </thead>
                <tbody>
                  {dailySales.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground">
                        Nenhuma venda registrada.
                      </td>
                    </tr>
                  )}
                  {dailySales.map((day) => (
                    <tr key={day.dateLabel} className="border-b last:border-b-0">
                      <td className="py-2 font-medium">{day.dateLabel}</td>
                      <td className="py-2 text-right font-mono">{day.salesCount}</td>
                      <td className="py-2 text-right font-mono">{day.cancelledCount}</td>
                      <td className="py-2 text-right font-mono">{formatCurrency(day.grossTotal)}</td>
                      <td className="py-2 text-right font-mono text-primary">{formatCurrency(day.netTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="pos-card p-4">
            <h2 className="font-bold mb-3">Pagamentos</h2>
            <div className="space-y-3">
              {(Object.keys(paymentBreakdown) as PaymentMethod[]).map((method) => {
                const value = paymentBreakdown[method];
                const percentage = grossRevenue > 0 ? (value / grossRevenue) * 100 : 0;
                return (
                  <div key={method}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-muted-foreground" />
                        {paymentMethodLabel[method]}
                      </span>
                      <span className="font-mono">{formatCurrency(value)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{percentage.toFixed(1)}%</p>
                  </div>
                );
              })}
            </div>
          </article>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <article className="pos-card p-4">
            <h2 className="font-bold mb-3">Produtos mais vendidos</h2>
            <div className="space-y-2">
              {topProducts.length === 0 && (
                <p className="text-muted-foreground text-sm py-4">Sem dados de produtos vendidos.</p>
              )}
              {topProducts.map((product, index) => (
                <div key={product.productId} className="flex items-center justify-between border-b last:border-b-0 py-2">
                  <div>
                    <p className="font-medium text-sm">{index + 1}. {product.name}</p>
                    <p className="text-xs text-muted-foreground">Quantidade: {product.quantity.toFixed(2)}</p>
                  </div>
                  <p className="font-mono font-semibold text-primary">{formatCurrency(product.gross)}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="pos-card p-4">
            <h2 className="font-bold mb-3">Indicadores</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <span className="text-sm text-muted-foreground">Vendas canceladas</span>
                <span className="font-mono">{cancelledSales.length}</span>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <span className="text-sm text-muted-foreground">Valor cancelado</span>
                <span className="font-mono">{formatCurrency(cancelledRevenue)}</span>
              </div>
              <div className="flex items-center justify-between border-b pb-2">
                <span className="text-sm text-muted-foreground">Faturamento bruto</span>
                <span className="font-mono">{formatCurrency(grossRevenue + cancelledRevenue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Taxa de cancelamento</span>
                <span className="font-mono">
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
