import { create } from 'zustand';
import type {
  Product,
  CartItem,
  Sale,
  PaymentEntry,
  POSConfig,
  CreditSettlement,
  CreditSettlementMethod,
} from '@/types/pos';
import { sumCreditFromPayments, saleFiadoBalance } from '@/lib/credit';
import type { Customer } from '@/types/customer';
import type { StaffMember } from '@/types/staff';
import { storage } from '@/services/storage';
import { formatBRL, gtMoney, gteMoney, mulPriceByQty, roundBRL, subBRL, sumBRL } from '@/lib/money';

interface POSState {
  products: Product[];
  cart: CartItem[];
  sales: Sale[];
  customers: Customer[];
  staff: StaffMember[];
  config: POSConfig;
  
  // Product actions
  loadProducts: () => void;
  addProduct: (p: Product) => void;
  updateProduct: (p: Product) => void;
  deleteProduct: (id: string) => void;
  
  // Cart actions
  addToCart: (product: Product, quantity?: number) => string | null;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  
  // Sale actions
  finalizeSale: (
    payments: PaymentEntry[],
    opts?: { customerId?: string; customerName?: string },
  ) => Sale | string;
  cancelSale: (saleId: string) => void;
  loadSales: () => void;
  /** Registra pagamento parcial ou total contra o fiado de uma venda. */
  registerCreditPayment: (
    saleId: string,
    amount: number,
    method: CreditSettlementMethod,
    note?: string,
  ) => string | null;

  // Customers
  loadCustomers: () => void;
  addCustomer: (c: Customer) => void;
  updateCustomer: (c: Customer) => void;
  deleteCustomer: (id: string) => void;

  // Staff (usuários / funcionários)
  loadStaff: () => void;
  addStaffMember: (s: StaffMember) => void;
  updateStaffMember: (s: StaffMember) => void;
  deleteStaffMember: (id: string) => void;
  
  // Config
  toggleDarkMode: () => void;
  toggleStockBlock: () => void;
  loadConfig: () => void;
}

export const usePOSStore = create<POSState>((set, get) => ({
  products: [],
  cart: [],
  sales: [],
  customers: [],
  staff: [],
  config: { blockSaleWithoutStock: true, darkMode: true },
  
  loadProducts: () => {
    const products = storage.getProducts();
    set({ products });
  },
  
  addProduct: (p) => {
    const products = [...get().products, p];
    storage.setProducts(products);
    set({ products });
  },
  
  updateProduct: (p) => {
    const products = get().products.map(pr => pr.id === p.id ? p : pr);
    storage.setProducts(products);
    set({ products });
  },
  
  deleteProduct: (id) => {
    const products = get().products.filter(p => p.id !== id);
    storage.setProducts(products);
    set({ products });
  },
  
  addToCart: (product, quantity = 1) => {
    const { config, cart } = get();
    
    if (config.blockSaleWithoutStock && product.stock !== undefined && product.stock <= 0) {
      return 'Produto sem estoque';
    }
    
    const existing = cart.find(i => i.product.id === product.id);
    let newCart: CartItem[];
    
    if (existing) {
      const newQty = existing.quantity + quantity;
      if (config.blockSaleWithoutStock && product.stock !== undefined && newQty > product.stock) {
        return `Estoque insuficiente (disponível: ${product.stock})`;
      }
      newCart = cart.map(i =>
        i.product.id === product.id
          ? { ...i, quantity: newQty, subtotal: mulPriceByQty(product.price, newQty) }
          : i
      );
    } else {
      if (config.blockSaleWithoutStock && product.stock !== undefined && quantity > product.stock) {
        return `Estoque insuficiente (disponível: ${product.stock})`;
      }
      newCart = [...cart, { product, quantity, subtotal: mulPriceByQty(product.price, quantity) }];
    }
    
    storage.setCart(newCart);
    set({ cart: newCart });
    return null;
  },
  
  updateCartQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    const newCart = get().cart.map(i =>
      i.product.id === productId
        ? { ...i, quantity, subtotal: mulPriceByQty(i.product.price, quantity) }
        : i
    );
    storage.setCart(newCart);
    set({ cart: newCart });
  },
  
  removeFromCart: (productId) => {
    const newCart = get().cart.filter(i => i.product.id !== productId);
    storage.setCart(newCart);
    set({ cart: newCart });
  },
  
  clearCart: () => {
    storage.setCart([]);
    set({ cart: [] });
  },
  
  getCartTotal: () => {
    return sumBRL(...get().cart.map((i) => i.subtotal));
  },
  
  finalizeSale: (payments, opts) => {
    const { cart, sales, products } = get();
    
    if (cart.length === 0) return 'Carrinho vazio';
    
    const total = get().getCartTotal();
    const totalPaid = sumBRL(...payments.map((p) => p.amount));

    if (!gteMoney(totalPaid, total)) return 'Pagamento insuficiente';

    const change = subBRL(totalPaid, total);

    const creditTotal = sumCreditFromPayments(payments);
    let fiadoCustomerId: string | undefined;
    let fiadoCustomerName: string | undefined;
    if (creditTotal > 0) {
      const cid = opts?.customerId?.trim();
      if (!cid) return 'Selecione o cliente para vendas com fiado';
      fiadoCustomerId = cid;
      fiadoCustomerName = opts?.customerName?.trim() || undefined;
    }

    const sale: Sale = {
      id: `V${Date.now().toString(36).toUpperCase()}`,
      items: [...cart],
      total,
      payments,
      change,
      date: new Date().toISOString(),
      cancelled: false,
      ...(creditTotal > 0
        ? {
            customerId: fiadoCustomerId,
            customerName: fiadoCustomerName,
            creditSettlements: [] as CreditSettlement[],
          }
        : {}),
    };
    
    // Reduce stock
    const updatedProducts = products.map(p => {
      const cartItem = cart.find(i => i.product.id === p.id);
      if (cartItem && p.stock !== undefined) {
        return { ...p, stock: Math.max(0, p.stock - cartItem.quantity) };
      }
      return p;
    });
    
    const newSales = [sale, ...sales];
    storage.setSales(newSales);
    storage.setProducts(updatedProducts);
    storage.setCart([]);
    
    set({ sales: newSales, products: updatedProducts, cart: [] });
    return sale;
  },
  
  cancelSale: (saleId) => {
    const { sales, products } = get();
    const sale = sales.find(s => s.id === saleId);
    if (!sale || sale.cancelled) return;
    
    // Revert stock
    const updatedProducts = products.map(p => {
      const item = sale.items.find(i => i.product.id === p.id);
      if (item && p.stock !== undefined) {
        return { ...p, stock: p.stock + item.quantity };
      }
      return p;
    });
    
    const newSales = sales.map(s => s.id === saleId ? { ...s, cancelled: true } : s);
    storage.setSales(newSales);
    storage.setProducts(updatedProducts);
    set({ sales: newSales, products: updatedProducts });
  },
  
  loadSales: () => {
    set({ sales: storage.getSales() });
  },

  registerCreditPayment: (saleId, amount, method, note) => {
    const amt = roundBRL(Number(amount));
    if (!Number.isFinite(amt) || amt <= 0) return 'Valor inválido';
    const sales = get().sales;
    const sale = sales.find((s) => s.id === saleId);
    if (!sale || sale.cancelled) return 'Venda não encontrada';
    const balance = saleFiadoBalance(sale);
    if (balance <= 0) return 'Não há saldo em fiado nesta venda';
    if (gtMoney(amt, balance)) return `Valor acima do saldo (máx. ${formatBRL(balance)})`;
    const settlement: CreditSettlement = {
      id: `F${Date.now().toString(36).toUpperCase()}`,
      date: new Date().toISOString(),
      amount: amt,
      method,
      note: note?.trim() || undefined,
    };
    const creditSettlements = [...(sale.creditSettlements ?? []), settlement];
    const newSales = sales.map((s) => (s.id === saleId ? { ...s, creditSettlements } : s));
    storage.setSales(newSales);
    set({ sales: newSales });
    return null;
  },

  loadCustomers: () => {
    set({ customers: storage.getCustomers() });
  },

  addCustomer: (c) => {
    const customers = [...get().customers, c];
    storage.setCustomers(customers);
    set({ customers });
  },

  updateCustomer: (c) => {
    const customers = get().customers.map((x) => (x.id === c.id ? c : x));
    storage.setCustomers(customers);
    set({ customers });
  },

  deleteCustomer: (id) => {
    const customers = get().customers.filter((x) => x.id !== id);
    storage.setCustomers(customers);
    set({ customers });
  },

  loadStaff: () => {
    set({ staff: storage.getStaff() });
  },

  addStaffMember: (s) => {
    const staff = [...get().staff, s];
    storage.setStaff(staff);
    set({ staff });
  },

  updateStaffMember: (s) => {
    const staff = get().staff.map((x) => (x.id === s.id ? s : x));
    storage.setStaff(staff);
    set({ staff });
  },

  deleteStaffMember: (id) => {
    const staff = get().staff.filter((x) => x.id !== id);
    storage.setStaff(staff);
    set({ staff });
  },
  
  toggleDarkMode: () => {
    const config = { ...get().config, darkMode: !get().config.darkMode };
    storage.setConfig(config);
    set({ config });
  },
  
  toggleStockBlock: () => {
    const config = { ...get().config, blockSaleWithoutStock: !get().config.blockSaleWithoutStock };
    storage.setConfig(config);
    set({ config });
  },
  
  loadConfig: () => {
    const config = storage.getConfig();
    set({ config });
    const cart = storage.getCart();
    set({ cart });
  },
}));
