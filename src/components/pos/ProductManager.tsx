import { useState } from 'react';
import { usePOSStore } from '@/stores/posStore';
import type { Product, SaleType } from '@/types/pos';
import { salePriceFromCost, DEFAULT_MARGIN_PERCENT } from '@/types/pos';
import { effectiveCostPrice, effectiveMarginForForm } from '@/lib/productPricing';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Package,
  ArrowLeft,
  Tag,
  Barcode,
  Percent,
  Wallet,
  Scale,
  Boxes,
  Sparkles,
} from 'lucide-react';
import { NumericFormat } from 'react-number-format';
import { MoneyTextField } from '@/components/ui/MoneyTextField';
import { formatBRL, formatForMoneyInput, roundBRL } from '@/lib/money';

interface Props {
  onBack: () => void;
}

type FormState = {
  name: string;
  /** Custo em reais; `null` = vazio */
  costReais: number | null;
  marginPercent: number;
  saleType: SaleType;
  sku: string;
  barcode: string;
  stock: number;
};

const empty: FormState = {
  name: '',
  costReais: null,
  marginPercent: DEFAULT_MARGIN_PERCENT,
  saleType: 'unit',
  sku: '',
  barcode: '',
  stock: 0,
};

export function ProductManager({ onBack }: Props) {
  const { products, addProduct, updateProduct, deleteProduct } = usePOSStore();
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const marginDecimal = Number.isFinite(form.marginPercent) ? form.marginPercent / 100 : 0;
  const costForPreview = form.costReais ?? 0;
  const salePreview = salePriceFromCost(costForPreview, marginDecimal);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.barcode && p.barcode.includes(search))
    );
  });

  const openCreate = () => {
    setForm(empty);
    setEditing(null);
    setCreating(true);
    setError('');
  };

  const openEdit = (p: Product) => {
    const cost = effectiveCostPrice(p);
    setForm({
      name: p.name,
      costReais: roundBRL(cost),
      marginPercent: effectiveMarginForForm(p),
      saleType: p.saleType,
      sku: p.sku ?? '',
      barcode: p.barcode ?? '',
      stock: p.stock ?? 0,
    });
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
    const costVal = form.costReais;
    if (costVal === null || costVal <= 0) return 'Preço de custo deve ser maior que zero';
    if (costVal > 99999) return 'Preço de custo inválido';
    if (!Number.isFinite(form.marginPercent) || form.marginPercent < 0) return 'Margem inválida';
    if (form.marginPercent > 1000) return 'Margem muito alta (máx. 1000%)';
    const salePrice = salePriceFromCost(costVal, form.marginPercent / 100);
    if (salePrice > 999999) return 'Preço de venda calculado muito alto';
    if (form.stock !== undefined && form.stock < 0) return 'Estoque não pode ser negativo';
    const skuNorm = form.sku.trim();
    if (skuNorm.length > 40) return 'SKU muito longo (máx. 40)';
    if (skuNorm) {
      const dupSku = products.find((p) => (p.sku ?? '').toLowerCase() === skuNorm.toLowerCase() && p.id !== editing?.id);
      if (dupSku) return `SKU já usado por "${dupSku.name}"`;
    }
    const bc = form.barcode.trim();
    if (bc) {
      if (bc.length > 48) return 'Código de barras muito longo (máx. 48)';
      const dup = products.find((p) => p.barcode === bc && p.id !== editing?.id);
      if (dup) return `Código de barras já usado por "${dup.name}"`;
    }
    return null;
  };

  const handleSave = () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }

    const mp = +form.marginPercent.toFixed(2);
    const costSave = form.costReais;
    if (costSave === null || costSave <= 0) {
      setError('Preço de custo inválido');
      return;
    }
    const salePrice = salePriceFromCost(costSave, mp / 100);
    const data: Product = {
      id: editing?.id || crypto.randomUUID(),
      name: form.name.trim(),
      price: salePrice,
      costPrice: roundBRL(costSave),
      marginPercent: mp,
      saleType: form.saleType as SaleType,
      sku: form.sku.trim() || undefined,
      barcode: form.barcode.trim() || undefined,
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

  const displayMargin = (p: Product) =>
    p.marginPercent !== undefined && p.marginPercent >= 0 ? `${p.marginPercent}%` : `${DEFAULT_MARGIN_PERCENT}%`;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      <header className="bg-card border-b px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="pos-btn-secondary p-2" title="Voltar ao PDV">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-lg leading-tight">Cadastro de Produtos</h1>
            <p className="text-xs text-muted-foreground">
              {products.length} produtos · preço de venda = custo × (1 + margem %)
            </p>
          </div>
        </div>
        <button type="button" onClick={openCreate} className="pos-btn-primary px-4 py-2.5 gap-2">
          <Plus className="w-5 h-5" />
          Novo Produto
        </button>
      </header>

      <div className="px-4 pt-3">
        <input
          type="text"
          placeholder="Buscar por nome, SKU ou código de barras..."
          className="pos-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-12">Nenhum produto encontrado</p>
        )}
        {filtered.map((p) => (
          <div key={p.id} className="pos-card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{p.name}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <span className="font-mono font-semibold text-primary text-sm">{formatBRL(p.price)}</span>
                {p.costPrice !== undefined && p.costPrice > 0 && (
                  <span className="font-mono">Custo {formatBRL(p.costPrice ?? 0)}</span>
                )}
                <span className="font-mono text-accent">Margem {displayMargin(p)}</span>
                <span>{p.saleType === 'weight' ? 'Por peso' : 'Unitário'}</span>
                {p.sku && <span className="font-mono">SKU {p.sku}</span>}
                {p.barcode && <span className="font-mono">EAN {p.barcode}</span>}
                {p.stock !== undefined && <span>Est: {p.stock}</span>}
              </div>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <button type="button" onClick={() => openEdit(p)} className="pos-btn-secondary p-2.5" title="Editar">
                <Pencil className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => handleDelete(p)} className="pos-btn-destructive p-2.5" title="Excluir">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {creating && (
        <div
          className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-3 sm:p-4"
          onClick={closeForm}
        >
          <div
            className="pos-card w-full max-w-2xl max-h-[92vh] flex flex-col shadow-lg border-border/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do modal */}
            <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b bg-muted/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
                  <Package className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold leading-tight">
                    {editing ? 'Editar produto' : 'Novo produto'}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Preencha os dados abaixo · o preço de venda atualiza com custo e margem
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="pos-btn-secondary p-2 rounded-lg shrink-0"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Nome */}
              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Identificação
                </p>
                <label className="sr-only" htmlFor="pm-name">
                  Nome do produto
                </label>
                <input
                  id="pm-name"
                  className="pos-input text-base font-medium"
                  placeholder="Nome completo do produto"
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoFocus
                />
              </section>

              {/* Preços */}
              <section className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" />
                  Custos e venda
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="pm-cost">
                      Preço de custo (R$) <span className="text-destructive">*</span>
                    </label>
                    <MoneyTextField
                      id="pm-cost"
                      className="w-full py-2.5"
                      placeholder="0,00"
                      value={form.costReais}
                      onValueChange={(costReais) => setForm({ ...form, costReais })}
                      aria-label="Preço de custo em reais"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5" htmlFor="pm-margin">
                      <Percent className="w-3.5 h-3.5 text-primary" />
                      Margem de lucro (%) <span className="text-destructive">*</span>
                    </label>
                    <NumericFormat
                      id="pm-margin"
                      className="pos-input font-mono"
                      allowNegative={false}
                      decimalScale={2}
                      decimalSeparator=","
                      thousandSeparator="."
                      suffix=" %"
                      placeholder="30"
                      value={Number.isFinite(form.marginPercent) ? form.marginPercent : ''}
                      isAllowed={(v) => v.floatValue === undefined || v.floatValue <= 1000}
                      onValueChange={(vs) =>
                        setForm({ ...form, marginPercent: vs.floatValue ?? 0 })
                      }
                    />
                    <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                      Ao alterar a margem, o valor de venda é recalculado na hora.
                    </p>
                  </div>
                </div>

                <div className="relative rounded-xl border-2 border-primary/25 bg-primary/5 px-4 py-4 sm:py-5">
                  <div className="absolute -top-2.5 left-3 px-2 bg-card text-[10px] font-bold uppercase tracking-wide text-primary flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Preço de venda
                  </div>
                  <p className="font-mono text-3xl sm:text-4xl font-extrabold text-primary text-center tabular-nums">
                    {formatBRL(salePreview)}
                  </p>
                  <p className="text-center text-[11px] text-muted-foreground mt-2 font-mono">
                    {form.costReais !== null && form.costReais > 0
                      ? `${formatForMoneyInput(form.costReais)} × (1 + ${Number.isFinite(form.marginPercent) ? form.marginPercent : 0}%)`
                      : 'Informe o custo para calcular'}
                  </p>
                </div>
              </section>

              {/* Códigos */}
              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Barcode className="w-3.5 h-3.5" />
                  SKU e código de barras
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="pm-sku">
                      SKU
                    </label>
                    <input
                      id="pm-sku"
                      className="pos-input font-mono text-sm"
                      placeholder="Ex.: BEB-LEITE-1L"
                      maxLength={40}
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="pm-barcode">
                      Código de barras (EAN)
                    </label>
                    <input
                      id="pm-barcode"
                      className="pos-input font-mono text-sm tracking-wide"
                      placeholder="Somente números"
                      maxLength={48}
                      inputMode="numeric"
                      value={form.barcode}
                      onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    />
                  </div>
                </div>
              </section>

              {/* Estoque e tipo */}
              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5" />
                  Estoque e tipo de venda
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5" htmlFor="pm-type">
                      <Scale className="w-3.5 h-3.5 text-muted-foreground" />
                      Tipo
                    </label>
                    <select
                      id="pm-type"
                      className="pos-input"
                      value={form.saleType}
                      onChange={(e) => setForm({ ...form, saleType: e.target.value as SaleType })}
                    >
                      <option value="unit">Unitário (por peça)</option>
                      <option value="weight">Por peso (quilograma)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1.5 block" htmlFor="pm-stock">
                      Quantidade em estoque
                    </label>
                    <NumericFormat
                      id="pm-stock"
                      className="pos-input font-mono"
                      allowNegative={false}
                      decimalScale={0}
                      thousandSeparator="."
                      decimalSeparator=","
                      placeholder="0"
                      value={form.stock}
                      onValueChange={(vs) => setForm({ ...form, stock: vs.floatValue ?? 0 })}
                    />
                  </div>
                </div>
              </section>

              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5">
                  <p className="text-destructive text-sm font-semibold text-center">{error}</p>
                </div>
              )}
            </div>

            {/* Rodapé */}
            <div className="shrink-0 flex flex-col-reverse sm:flex-row gap-3 px-5 py-4 border-t bg-muted/20">
              <button type="button" onClick={closeForm} className="pos-btn-secondary flex-1 py-3.5 text-base">
                Cancelar
              </button>
              <button type="button" onClick={handleSave} className="pos-btn-primary flex-1 py-3.5 text-base gap-2">
                <Save className="w-5 h-5" />
                {editing ? 'Salvar alterações' : 'Cadastrar produto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
