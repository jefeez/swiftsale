import { useState, useEffect, useCallback } from 'react';
import { usePOSStore } from '@/stores/posStore';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { Cart } from '@/components/pos/Cart';
import { PaymentModal } from '@/components/pos/PaymentModal';
import { SalesHistory } from '@/components/pos/SalesHistory';
import { SaleReceipt } from '@/components/pos/SaleReceipt';
import { ProductManager } from '@/components/pos/ProductManager';
import {
  Receipt,
  Moon,
  Sun,
  Users,
  UserCog,
  NotebookPen,
  Store,
  BarChart3,
  Package,
  Keyboard,
  LogOut,
  User,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Sale } from '@/types/pos';
import { useAuthStore } from '@/stores/authStore';
import { anyStaffHasLoginCredentials } from '@/lib/staffCredentials';
import { formatBRL } from '@/lib/money';

export default function POSPage() {
  const { loadProducts, loadSales, loadConfig, loadStaff, config, toggleDarkMode, cart, getCartTotal, staff } =
    usePOSStore();
  const sessionUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [showProducts, setShowProducts] = useState(false);

  useEffect(() => {
    loadConfig();
    loadProducts();
    loadSales();
    loadStaff();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkMode);
  }, [config.darkMode]);

  const handleKeyboard = useCallback((e: KeyboardEvent) => {
    if (showProducts) return;
    if (e.key === 'Escape') {
      if (paymentOpen) setPaymentOpen(false);
      else if (historyOpen) setHistoryOpen(false);
    }
    if (e.key === 'Enter' && !paymentOpen && !historyOpen && cart.length > 0) {
      const active = document.activeElement;
      if (active?.tagName !== 'INPUT') {
        e.preventDefault();
        setPaymentOpen(true);
      }
    }
    if (e.key === 'F2') {
      e.preventDefault();
      setHistoryOpen(true);
    }
  }, [paymentOpen, historyOpen, cart.length, showProducts]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [handleKeyboard]);

  const handleSaleSuccess = (sale: Sale) => {
    setPaymentOpen(false);
    setLastSale(sale);
  };

  if (showProducts) {
    return <ProductManager onBack={() => setShowProducts(false)} />;
  }

  const total = getCartTotal();

  const needAuth = anyStaffHasLoginCredentials(staff);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {!needAuth && (
        <div className="shrink-0 bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs sm:text-sm text-amber-950 dark:text-amber-100 flex items-center justify-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            <strong>PDV aberto:</strong> ninguém tem login cadastrado. Em <strong>Equipe</strong>, defina usuário e senha
            para passar a exigir entrada no sistema.
          </span>
        </div>
      )}
      <header className="shrink-0 bg-card/95 backdrop-blur-sm border-b border-border/80 shadow-sm px-4 py-3 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shadow-md shrink-0">
              <Store className="w-6 h-6 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-lg sm:text-xl leading-tight tracking-tight">PDV Express</h1>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                Ponto de venda — toque no produto ou busque para adicionar
              </p>
            </div>
          </div>
          <nav
            className="flex flex-wrap items-center gap-1.5 sm:gap-2 justify-start sm:justify-end"
            aria-label="Menu principal"
          >
            {needAuth && sessionUser && (
              <div className="flex items-center gap-2 mr-1 px-2 py-1 rounded-lg bg-muted/60 border border-border/60 max-w-[200px] sm:max-w-xs">
                <User className="w-4 h-4 shrink-0 text-primary" />
                <div className="min-w-0 text-left">
                  <p className="text-xs font-semibold truncate leading-tight">{sessionUser.name}</p>
                  {sessionUser.role && (
                    <p className="text-[10px] text-muted-foreground truncate">{sessionUser.role}</p>
                  )}
                </div>
              </div>
            )}
            {needAuth && sessionUser && (
              <button
                type="button"
                onClick={() => logout()}
                className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
                title="Sair"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            )}
            <Link
              to="/relatorios"
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Relatórios de vendas"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Relatórios</span>
            </Link>
            <Link
              to="/clientes"
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Clientes"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Clientes</span>
            </Link>
            <Link
              to="/contas"
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Fiado e contas"
            >
              <NotebookPen className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Contas</span>
            </Link>
            <Link
              to="/usuarios"
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Equipe"
            >
              <UserCog className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Equipe</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowProducts(true)}
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Cadastro de produtos"
            >
              <Package className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Produtos</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="pos-btn-secondary px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg"
              title="Histórico de vendas (F2)"
            >
              <Receipt className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Vendas</span>
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="pos-btn-secondary p-2 rounded-lg shrink-0"
              title="Alternar tema"
            >
              {config.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        <section className="flex-1 flex flex-col min-h-0 min-w-0 p-3 sm:p-4 lg:p-5 bg-muted/15">
          <div className="flex-1 min-h-0 rounded-2xl border border-border/60 bg-card/80 shadow-sm overflow-hidden flex flex-col p-3 sm:p-4">
            <ProductGrid />
          </div>
        </section>
        <aside className="flex flex-col min-h-[240px] lg:min-h-0 lg:w-[min(420px,40vw)] border-t lg:border-t-0 lg:border-l border-border/80 bg-card shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.12)] lg:shadow-none">
          <div className="flex-1 overflow-hidden flex flex-col min-h-0 p-3 sm:p-4 lg:p-5">
            <Cart />
          </div>
          {cart.length > 0 && (
            <div className="shrink-0 px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5 pt-0 border-t border-border/60 bg-muted/20">
              <button
                type="button"
                onClick={() => setPaymentOpen(true)}
                className="pos-btn-primary w-full py-3.5 sm:py-4 text-base sm:text-lg gap-2 rounded-xl shadow-md"
              >
                Pagar <span className="font-mono font-extrabold">{formatBRL(total)}</span>
                <span className="text-sm opacity-90 font-normal hidden sm:inline">(Enter)</span>
              </button>
            </div>
          )}
        </aside>
      </main>

      <footer className="shrink-0 bg-card border-t border-border/80 px-4 py-2 sm:px-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Keyboard className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <span className="font-medium text-foreground/80">Atalhos</span>
        </span>
        <span className="hidden sm:inline h-3 w-px bg-border" aria-hidden />
        <span>
          <kbd className="bg-muted border border-border/80 px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-mono font-semibold">
            Enter
          </kbd>{' '}
          Pagar
        </span>
        <span>
          <kbd className="bg-muted border border-border/80 px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-mono font-semibold">
            Esc
          </kbd>{' '}
          Fechar modais
        </span>
        <span>
          <kbd className="bg-muted border border-border/80 px-1.5 py-0.5 rounded-md text-[10px] sm:text-xs font-mono font-semibold">
            F2
          </kbd>{' '}
          Histórico
        </span>
      </footer>

      <PaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} onSuccess={handleSaleSuccess} />
      <SalesHistory open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <SaleReceipt sale={lastSale} onClose={() => setLastSale(null)} />
    </div>
  );
}
