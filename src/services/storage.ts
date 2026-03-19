// Abstraction layer for persistence - ready for future API replacement
import type { Product, Sale, POSConfig } from '@/types/pos';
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

  getSales: (): Sale[] => get(KEYS.sales, []),
  setSales: (s: Sale[]) => set(KEYS.sales, s),

  getConfig: (): POSConfig => get(KEYS.config, { blockSaleWithoutStock: true, darkMode: true }),
  setConfig: (c: POSConfig) => set(KEYS.config, c),

  getCart: () => get(KEYS.cart, []),
  setCart: (c: any[]) => set(KEYS.cart, c),

  getCustomers: (): Customer[] => get(KEYS.customers, []),
  setCustomers: (c: Customer[]) => set(KEYS.customers, c),

  getStaff: (): StaffMember[] => get(KEYS.staff, []),
  setStaff: (s: StaffMember[]) => set(KEYS.staff, s),
};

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
