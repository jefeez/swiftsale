import { useState } from 'react';
import { usePOSStore } from '@/stores/posStore';
import type { Product, SaleType } from '@/types/pos';
import { Plus, Pencil, Trash2, X, Save, Package, ArrowLeft } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const empty: Omit<Product, 'id'> = { name: '', price: 0, saleType: 'unit', barcode: '', stock: 0 };

export function ProductManager({ onBack }: Props) {
  const { products, addProduct, updateProduct, deleteProduct } = usePOSStore();
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => {
    setForm(empty);
    setEditing(null);
    setCreating(true);
    setError('');
  };

  const openEdit = (p: Product) => {
    setForm({ name: p.name, price: p.price, saleType: p.saleType, barcode: p.barcode || '', stock: p.stock ?? 0 });
    setEditing(p);
    setCreating(true);
    setError('');
  };

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
    setError('');
  };

  const validate = (): string | null => {
    const name = form.name.trim();
    if (!name) return 'Nome é obrigatório';
    if (name.length > 100) return 'Nome deve ter no máximo 100 caracteres';
    if (form.price <= 0) return 'Preço deve ser maior que zero';
    if (form.price > 99999) return 'Preço inválido';
    if (form.stock !== undefined && form.stock < 0) return 'Estoque não pode ser negativo';
    if (form.barcode) {
      if (form.barcode.length > 30) return 'Código de barras muito longo';
      const dup = products.find(p => p.barcode === form.barcode && p.id !== editing?.id);
      if (dup) return `Código de barras já usado por "${dup.name}"`;
    }
    return null;
  };

  const handleSave = () => {
    const err = validate();
    if (err) { setError(err); return; }

    const data: Product = {
      id: editing?.id || crypto.randomUUID(),
      name: form.name.trim(),
      price: +form.price,
      saleType: form.saleType as SaleType,
      barcode: form.barcode || undefined,
      stock: form.stock ?? undefined,
    };

    if (editing) {
      updateProduct(data);
    } else {
      addProduct(data);
    }
    closeForm();
  };

  const handleDelete = (p: Product) => {
    if (confirm(`Excluir "${p.name}"?`)) {
      deleteProduct(p.id);
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="bg-card border-b px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="pos-btn-secondary p-2" title="Voltar ao PDV">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-lg leading-tight">Cadastro de Produtos</h1>
            <p className="text-xs text-muted-foreground">{products.length} produtos</p>
          </div>
        </div>
        <button onClick={openCreate} className="pos-btn-primary px-4 py-2.5 gap-2">
          <Plus className="w-5 h-5" />
          Novo Produto
        </button>
      </header>

      {/* Search */}
      <div className="px-4 pt-3">
        <input
          type="text"
          placeholder="Buscar produto..."
          className="pos-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Product list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-12">Nenhum produto encontrado</p>
        )}
        {filtered.map(p => (
          <div key={p.id} className="pos-card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{p.name}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-mono font-semibold text-primary text-sm">R$ {p.price.toFixed(2)}</span>
                <span>{p.saleType === 'weight' ? 'Por peso' : 'Unitário'}</span>
                {p.barcode && <span>Cód: {p.barcode}</span>}
                {p.stock !== undefined && <span>Est: {p.stock}</span>}
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button onClick={() => openEdit(p)} className="pos-btn-secondary p-2.5" title="Editar">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(p)} className="pos-btn-destructive p-2.5" title="Excluir">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit modal */}
      {creating && (
        <div className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-4" onClick={closeForm}>
          <div className="pos-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">{editing ? 'Editar Produto' : 'Novo Produto'}</h2>
              <button onClick={closeForm} className="text-muted-foreground hover:text-foreground p-1">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Nome *</label>
                <input
                  className="pos-input"
                  placeholder="Nome do produto"
                  maxLength={100}
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Preço (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="pos-input"
                    placeholder="0.00"
                    value={form.price || ''}
                    onChange={e => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Tipo de venda</label>
                  <select
                    className="pos-input"
                    value={form.saleType}
                    onChange={e => setForm({ ...form, saleType: e.target.value as SaleType })}
                  >
                    <option value="unit">Unitário</option>
                    <option value="weight">Por peso (kg)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Código de barras</label>
                  <input
                    className="pos-input"
                    placeholder="Opcional"
                    maxLength={30}
                    value={form.barcode}
                    onChange={e => setForm({ ...form, barcode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Estoque</label>
                  <input
                    type="number"
                    min="0"
                    className="pos-input"
                    placeholder="0"
                    value={form.stock ?? ''}
                    onChange={e => setForm({ ...form, stock: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="text-destructive text-sm font-semibold mt-3">{error}</p>
            )}

            <div className="flex gap-2 mt-5">
              <button onClick={closeForm} className="pos-btn-secondary flex-1 py-3">
                Cancelar
              </button>
              <button onClick={handleSave} className="pos-btn-primary flex-1 py-3 gap-2">
                <Save className="w-4 h-4" />
                {editing ? 'Salvar' : 'Criar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
