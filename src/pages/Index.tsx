import { useState, useEffect, useCallback } from 'react';
import { usePOSStore } from '@/stores/posStore';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { Cart } from '@/components/pos/Cart';
import { PaymentModal } from '@/components/pos/PaymentModal';
import { SalesHistory } from '@/components/pos/SalesHistory';
import { SaleReceipt } from '@/components/pos/SaleReceipt';
import { ProductManager } from '@/components/pos/ProductManager';
import { Receipt, Moon, Sun, Settings, Users, UserCog, NotebookPen } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Sale } from '@/types/pos';

export default function POSPage() {
  const { loadProducts, loadSales, loadConfig, config, toggleDarkMode, cart, getCartTotal } = usePOSStore();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const [showProducts, setShowProducts] = useState(false);

  useEffect(() => {
    loadConfig();
    loadProducts();
    loadSales();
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

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-card border-b px-4 py-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
            <Receipt className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">PDV Express</h1>
            <p className="text-xs text-muted-foreground">Sistema de Ponto de Venda</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/relatorios"
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Relatorios de vendas"
          >
            <Receipt className="w-4 h-4" />
            <span className="hidden sm:inline">Relatorios</span>
          </Link>
          <Link
            to="/clientes"
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Cadastro de clientes"
          >
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Clientes</span>
          </Link>
          <Link
            to="/contas"
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Contas e fiado"
          >
            <NotebookPen className="w-4 h-4" />
            <span className="hidden sm:inline">Contas</span>
          </Link>
          <Link
            to="/usuarios"
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Usuarios e funcionarios"
          >
            <UserCog className="w-4 h-4" />
            <span className="hidden sm:inline">Equipe</span>
          </Link>
          <button
            onClick={() => setShowProducts(true)}
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Cadastro de produtos"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Produtos</span>
          </button>
          <button
            onClick={() => setHistoryOpen(true)}
            className="pos-btn-secondary px-3 py-2 text-sm gap-1.5"
            title="Histórico (F2)"
          >
            <Receipt className="w-4 h-4" />
            <span className="hidden sm:inline">Vendas</span>
          </button>
          <button
            onClick={toggleDarkMode}
            className="pos-btn-secondary p-2"
            title="Alternar tema"
          >
            {config.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <section className="flex-1 p-3 overflow-hidden flex flex-col min-h-0">
          <ProductGrid />
        </section>
        <aside className="lg:w-[400px] border-t lg:border-t-0 lg:border-l bg-card p-3 flex flex-col overflow-hidden min-h-[250px] lg:min-h-0">
          <div className="flex-1 overflow-hidden flex flex-col">
            <Cart />
          </div>
          {cart.length > 0 && (
            <button
              onClick={() => setPaymentOpen(true)}
              className="pos-btn-primary w-full py-4 text-lg gap-2 mt-3 shrink-0"
            >
              Pagar R$ {total.toFixed(2)}
              <span className="text-sm opacity-75">(Enter)</span>
            </button>
          )}
        </aside>
      </main>

      <footer className="bg-card border-t px-4 py-1.5 text-xs text-muted-foreground flex gap-4 shrink-0">
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Enter</kbd> Pagar</span>
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">Esc</kbd> Fechar</span>
        <span><kbd className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">F2</kbd> Vendas</span>
      </footer>

      <PaymentModal open={paymentOpen} onClose={() => setPaymentOpen(false)} onSuccess={handleSaleSuccess} />
      <SalesHistory open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <SaleReceipt sale={lastSale} onClose={() => setLastSale(null)} />
    </div>
  );
}
