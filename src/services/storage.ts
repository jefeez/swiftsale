// Abstraction layer for persistence - ready for future API replacement
import type { Product, Sale, POSConfig, CartItem, PaymentEntry, CreditSettlement } from '@/types/pos';
import type { Customer } from '@/types/customer';
import type { StaffMember } from '@/types/staff';

const KEYS = {
  products: 'pos_products',
  sales: 'pos_sales',
  config: 'pos_config',
  cart: 'pos_cart',
  customers: 'pos_customers',
  staff: 'pos_staff',
} as const;

function get<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function set<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export const storage = {
  getProducts: (): Product[] => get(KEYS.products, defaultProducts()),
  setProducts: (p: Product[]) => set(KEYS.products, p),

  getSales: (): Sale[] => get(KEYS.sales, defaultFiadoSales()),
  setSales: (s: Sale[]) => set(KEYS.sales, s),

  getConfig: (): POSConfig => get(KEYS.config, { blockSaleWithoutStock: true, darkMode: true }),
  setConfig: (c: POSConfig) => set(KEYS.config, c),

  getCart: () => get(KEYS.cart, []),
  setCart: (c: any[]) => set(KEYS.cart, c),

  getCustomers: (): Customer[] => get(KEYS.customers, defaultCustomers()),
  setCustomers: (c: Customer[]) => set(KEYS.customers, c),

  getStaff: (): StaffMember[] => get(KEYS.staff, []),
  setStaff: (s: StaffMember[]) => set(KEYS.staff, s),
};

/** Clientes de demonstração (usados quando não há `pos_customers` no localStorage). */
function defaultCustomers(): Customer[] {
  const base = '2025-01-15T10:00:00.000Z';
  return [
    {
      id: 'cust-demo-maria',
      name: 'Maria Silva',
      phone: '(11) 98765-4321',
      email: 'maria.silva@email.com',
      document: '123.456.789-00',
      notes: 'Cliente desde 2024',
      createdAt: base,
    },
    {
      id: 'cust-demo-jose',
      name: 'José Santos',
      phone: '(21) 99876-5432',
      email: 'jose.santos@email.com',
      document: '987.654.321-00',
      createdAt: base,
    },
    {
      id: 'cust-demo-ana',
      name: 'Ana Oliveira',
      phone: '(31) 97654-3210',
      document: '456.789.123-99',
      notes: 'Prefere retirada à tarde',
      createdAt: base,
    },
    {
      id: 'cust-demo-pedro',
      name: 'Pedro Costa',
      phone: '(41) 96543-2109',
      email: 'pedro.costa@email.com',
      createdAt: base,
    },
    {
      id: 'cust-demo-carla',
      name: 'Carla Mendes',
      phone: '(51) 95432-1098',
      document: '321.654.987-11',
      createdAt: base,
    },
    {
      id: 'cust-demo-lucas',
      name: 'Lucas Ferreira',
      phone: '(61) 94321-0987',
      email: 'lucas.f@email.com',
      createdAt: base,
    },
  ];
}

/** Vendas com fiado de demonstração (quando não há `pos_sales` salvo). */
function defaultFiadoSales(): Sale[] {
  const products = defaultProducts();
  const pr = (id: string): Product => {
    const p = products.find((x) => x.id === id);
    if (!p) throw new Error(`Produto demo ${id} não encontrado`);
    return { ...p };
  };

  const item = (productId: string, quantity: number, subtotal: number): CartItem => ({
    product: pr(productId),
    quantity,
    subtotal: +subtotal.toFixed(2),
  });

  const pay = (entries: PaymentEntry[]): PaymentEntry[] => entries.map((e) => ({ ...e, amount: +e.amount.toFixed(2) }));

  const settlements = (saleRef: string, rows: Omit<CreditSettlement, 'id'>[]): CreditSettlement[] =>
    rows.map((r, i) => ({
      ...r,
      id: `${saleRef}-PG${i + 1}`,
      amount: +r.amount.toFixed(2),
    }));

  return [
    {
      id: 'VDEMO01',
      items: [item('1', 2, 49.8), item('4', 1, 18.9), item('5', 2, 11.98)],
      total: 80.68,
      payments: pay([
        { method: 'cash', amount: 30.68 },
        { method: 'credit', amount: 50 },
      ]),
      change: 0,
      date: '2025-02-08T11:20:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-maria',
      customerName: 'Maria Silva',
      creditSettlements: [],
    },
    {
      id: 'VDEMO02',
      items: [item('2', 3, 25.47), item('7', 4, 17.16), item('6', 2, 14.98)],
      total: 57.61,
      payments: pay([
        { method: 'pix', amount: 7.61 },
        { method: 'credit', amount: 50 },
      ]),
      change: 0,
      date: '2025-02-10T16:45:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-jose',
      customerName: 'José Santos',
      creditSettlements: settlements('VDEMO02', [
        { date: '2025-02-12T09:00:00.000Z', amount: 20, method: 'pix', note: 'Parcial WhatsApp' },
      ]),
    },
    {
      id: 'VDEMO03',
      items: [item('12', 1, 39.9), item('1', 2, 49.8), item('4', 1, 18.9)],
      total: 108.6,
      payments: pay([{ method: 'credit', amount: 108.6 }]),
      change: 0,
      date: '2025-02-11T13:10:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-ana',
      customerName: 'Ana Oliveira',
      creditSettlements: [],
    },
    {
      id: 'VDEMO04',
      items: [item('1', 1, 24.9), item('2', 2, 16.98), item('5', 1, 5.99)],
      total: 47.87,
      payments: pay([{ method: 'credit', amount: 47.87 }]),
      change: 0,
      date: '2025-02-05T10:00:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-pedro',
      customerName: 'Pedro Costa',
      creditSettlements: settlements('VDEMO04', [
        { date: '2025-02-06T18:00:00.000Z', amount: 25, method: 'cash' },
        { date: '2025-02-07T12:30:00.000Z', amount: 22.87, method: 'card', note: 'Quitado' },
      ]),
    },
    {
      id: 'VDEMO05',
      items: [item('4', 2, 37.8), item('3', 1, 5.29)],
      total: 43.09,
      payments: pay([
        { method: 'cash', amount: 18.09 },
        { method: 'credit', amount: 25 },
      ]),
      change: 0,
      date: '2025-02-12T08:15:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-carla',
      customerName: 'Carla Mendes',
      creditSettlements: [],
    },
    {
      id: 'VDEMO06',
      items: [item('5', 8, 47.92), item('8', 2, 11.98)],
      total: 59.9,
      payments: pay([{ method: 'credit', amount: 59.9 }]),
      change: 0,
      date: '2025-02-14T17:00:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-carla',
      customerName: 'Carla Mendes',
      creditSettlements: settlements('VDEMO06', [
        { date: '2025-02-15T10:00:00.000Z', amount: 30, method: 'cash', note: 'Metade' },
      ]),
    },
    {
      id: 'VDEMO07',
      items: [item('9', 3, 26.97), item('10', 2, 8.98), item('11', 1, 14.9)],
      total: 50.85,
      payments: pay([
        { method: 'card', amount: 15.85 },
        { method: 'credit', amount: 35 },
      ]),
      change: 0,
      date: '2025-02-15T14:20:00.000Z',
      cancelled: false,
      customerId: 'cust-demo-lucas',
      customerName: 'Lucas Ferreira',
      creditSettlements: [],
    },
  ];
}

function defaultProducts(): Product[] {
  return [
    { id: '1', name: 'Arroz 5kg', price: 24.90, saleType: 'unit', barcode: '7891234560001', stock: 50 },
    { id: '2', name: 'Feijão 1kg', price: 8.49, saleType: 'unit', barcode: '7891234560002', stock: 40 },
    { id: '3', name: 'Açúcar 1kg', price: 5.29, saleType: 'unit', barcode: '7891234560003', stock: 60 },
    { id: '4', name: 'Café 500g', price: 18.90, saleType: 'unit', barcode: '7891234560004', stock: 30 },
    { id: '5', name: 'Leite Integral 1L', price: 5.99, saleType: 'unit', barcode: '7891234560005', stock: 80 },
    { id: '6', name: 'Óleo de Soja 900ml', price: 7.49, saleType: 'unit', barcode: '7891234560006', stock: 35 },
    { id: '7', name: 'Macarrão 500g', price: 4.29, saleType: 'unit', barcode: '7891234560007', stock: 55 },
    { id: '8', name: 'Banana (kg)', price: 5.99, saleType: 'weight', barcode: '2000000000001', stock: 100 },
    { id: '9', name: 'Tomate (kg)', price: 8.99, saleType: 'weight', barcode: '2000000000002', stock: 80 },
    { id: '10', name: 'Cebola (kg)', price: 4.49, saleType: 'weight', barcode: '2000000000003', stock: 70 },
    { id: '11', name: 'Pão Francês (kg)', price: 14.90, saleType: 'weight', stock: 30 },
    { id: '12', name: 'Queijo Mussarela (kg)', price: 39.90, saleType: 'weight', stock: 20 },
  ];
}
