import { useState, useRef, useEffect } from 'react';
import { usePOSStore } from '@/stores/posStore';
import {
  Search,
  Barcode,
  Scale,
  Package,
  LayoutGrid,
  X,
  Sparkles,
  Check,
} from 'lucide-react';
import type { Product } from '@/types/pos';
import { NumericFormat } from 'react-number-format';
import { formatBRL, mulPriceByQty } from '@/lib/money';

/** Atalhos comuns de peso (kg) para balança. */
const WEIGHT_PRESETS: { kg: number; label: string }[] = [
  { kg: 0.1, label: '100 g' },
  { kg: 0.25, label: '250 g' },
  { kg: 0.5, label: '500 g' },
  { kg: 1, label: '1 kg' },
];

export function ProductGrid() {
  const { products, addToCart } = usePOSStore();
  const [search, setSearch] = useState('');
  const [weightModal, setWeightModal] = useState<Product | null>(null);
  const [weightKg, setWeightKg] = useState<number | undefined>(undefined);
  const [feedback, setFeedback] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const filtered = products.filter((p) => {
    const q = search.toLowerCase().trim();
    const qRaw = search.trim();
    if (!q) return true;
    if (p.name.toLowerCase().includes(q)) return true;
    if (p.barcode && p.barcode.includes(qRaw)) return true;
    if (p.sku && p.sku.toLowerCase().includes(q)) return true;
    return false;
  });

  const handleAdd = (product: Product) => {
    if (product.saleType === 'weight') {
      setWeightModal(product);
      setWeightKg(undefined);
      return;
    }
    const err = addToCart(product);
    showFeedback(err, product.name);
  };

  const handleWeightConfirm = () => {
    if (!weightModal) return;
    const qty = weightKg;
    if (qty === undefined || qty <= 0 || !Number.isFinite(qty)) {
      showFeedback('Peso inválido', '');
      return;
    }
    const err = addToCart(weightModal, qty);
    showFeedback(err, weightModal.name);
    setWeightModal(null);
  };

  const weightKgParsed =
    weightModal && weightKg !== undefined && weightKg > 0 && Number.isFinite(weightKg) ? weightKg : NaN;
  const weightSubtotalPreview =
    weightModal && !isNaN(weightKgParsed) && weightKgParsed > 0
      ? mulPriceByQty(weightModal.price, weightKgParsed)
      : null;

  const showFeedback = (err: string | null, name: string) => {
    if (err) {
      setFeedback({ msg: err, type: 'error' });
    } else {
      setFeedback({ msg: `${name} adicionado`, type: 'success' });
    }
    setTimeout(() => setFeedback(null), 1500);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 mb-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5 text-primary" />
            Catálogo
          </p>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'item' : 'itens'}
          </span>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            ref={searchRef}
            type="search"
            placeholder="Nome, SKU ou código de barras…"
            className="pos-input pl-10 py-2.5 text-sm rounded-xl border-border/80"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length === 1) {
                handleAdd(filtered[0]);
                setSearch('');
              }
            }}
            aria-label="Buscar produtos"
          />
        </div>
      </div>

      {feedback && (
        <div
          className={`shrink-0 mb-3 px-3 py-2 rounded-xl text-sm font-semibold text-center border transition-all ${
            feedback.type === 'success'
              ? 'bg-success/10 text-success border-success/25'
              : 'bg-destructive/10 text-destructive border-destructive/25'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 -mr-0.5">
        {filtered.length === 0 ? (
          <div className="h-full min-h-[12rem] flex flex-col items-center justify-center text-center text-muted-foreground border border-dashed border-border rounded-2xl bg-muted/20 p-8">
            <Package className="w-12 h-12 opacity-25 mb-3" />
            <p className="font-medium text-foreground">Nenhum produto encontrado</p>
            <p className="text-sm mt-1 max-w-xs">Ajuste a busca ou cadastre itens em Produtos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 pb-1">
            {filtered.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => handleAdd(product)}
                className="group text-left rounded-xl border border-border/80 bg-card p-3 sm:p-3.5 shadow-sm hover:border-primary/40 hover:shadow-md hover:bg-primary/[0.03] transition-all active:scale-[0.98] flex flex-col gap-2 min-h-[5.5rem]"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      product.saleType === 'weight' ? 'bg-accent/15 text-accent' : 'bg-primary/10 text-primary'
                    }`}
                  >
                    {product.saleType === 'weight' ? (
                      <Scale className="w-4 h-4" />
                    ) : (
                      <Package className="w-4 h-4" />
                    )}
                  </div>
                  <span className="font-semibold text-sm leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors">
                    {product.name}
                  </span>
                </div>
                <span className="font-mono text-base sm:text-lg font-extrabold text-primary tabular-nums">
                  {formatBRL(product.price)}
                  {product.saleType === 'weight' && (
                    <span className="text-xs font-sans font-medium text-muted-foreground">/kg</span>
                  )}
                </span>
                <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground mt-auto pt-0.5 border-t border-border/40">
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    {product.sku && <span className="font-mono truncate">{product.sku}</span>}
                    {product.barcode && (
                      <span className="flex items-center gap-0.5 shrink-0 font-mono">
                        <Barcode className="w-3 h-3 opacity-70" />
                        {product.barcode.length > 8 ? product.barcode.slice(-8) : product.barcode}
                      </span>
                    )}
                  </span>
                  {product.stock !== undefined && (
                    <span
                      className={`shrink-0 tabular-nums ${product.stock <= 5 ? 'text-destructive font-bold' : 'font-medium'}`}
                    >
                      Est. {product.stock}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {weightModal && (
        <div
          className="fixed inset-0 bg-foreground/60 flex items-center justify-center z-50 p-3 sm:p-5"
          onClick={() => setWeightModal(null)}
          role="presentation"
        >
          <div
            className="pos-card w-full max-w-lg overflow-hidden shadow-xl border-border/80 flex flex-col max-h-[min(90vh,640px)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b bg-gradient-to-br from-accent/10 via-muted/40 to-transparent">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-accent/20 border border-accent/25 flex items-center justify-center shrink-0 shadow-sm">
                  <Scale className="w-7 h-7 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-accent mb-1">
                    Venda por quilo
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold leading-tight text-foreground line-clamp-2">
                    {weightModal.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Informe o peso da balança em quilogramas (use vírgula ou ponto).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWeightModal(null)}
                className="pos-btn-secondary p-2 rounded-xl shrink-0"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-4 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-primary flex items-center justify-center gap-1.5">
                    <span className="opacity-80">Preço</span> / kg
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-primary tabular-nums mt-2 leading-none">
                    {formatBRL(weightModal.price)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-muted/30 px-4 py-4 flex flex-col justify-center">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground text-center mb-2">
                    Peso na balança
                  </p>
                  <div className="relative">
                    <label className="sr-only" htmlFor="weight-kg-input">
                      Peso em quilogramas
                    </label>
                    <NumericFormat
                      id="weight-kg-input"
                      className="pos-input pr-14 font-mono text-xl text-center py-3 rounded-xl"
                      allowNegative={false}
                      decimalScale={3}
                      decimalSeparator=","
                      thousandSeparator="."
                      placeholder="0,000"
                      value={weightKg === undefined ? '' : weightKg}
                      onValueChange={(vs) => setWeightKg(vs.floatValue)}
                      onKeyDown={(e) => e.key === 'Enter' && handleWeightConfirm()}
                      autoFocus
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground tabular-nums">
                      kg
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
                  Atalhos (toque para preencher)
                </p>
                <div className="flex flex-wrap gap-2">
                  {WEIGHT_PRESETS.map(({ kg, label }) => (
                    <button
                      key={kg}
                      type="button"
                      onClick={() => setWeightKg(kg)}
                      className="pos-btn-secondary px-3 py-2 rounded-xl text-sm font-semibold border-border/80 hover:border-accent/40 hover:bg-accent/5"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {weightSubtotalPreview !== null && (
                <div className="relative rounded-2xl border-2 border-accent/30 bg-accent/5 px-4 py-5">
                  <div className="absolute -top-2.5 left-4 px-2 bg-card text-[10px] font-bold uppercase tracking-wide text-accent flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Subtotal no carrinho
                  </div>
                  <p className="text-center font-mono text-3xl sm:text-4xl font-extrabold text-accent tabular-nums pt-1">
                    {formatBRL(weightSubtotalPreview)}
                  </p>
                  <p className="text-center text-[11px] text-muted-foreground mt-2 font-mono tabular-nums">
                    {new Intl.NumberFormat('pt-BR', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 3,
                    }).format(weightKgParsed)}{' '}
                    kg × {formatBRL(weightModal.price)}
                  </p>
                </div>
              )}
            </div>

            <div className="shrink-0 flex flex-col-reverse sm:flex-row gap-3 px-5 py-4 border-t bg-muted/25">
              <button
                type="button"
                className="pos-btn-secondary flex-1 py-3.5 rounded-xl text-base"
                onClick={() => setWeightModal(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="pos-btn-primary flex-1 py-3.5 rounded-xl text-base gap-2"
                onClick={handleWeightConfirm}
              >
                <Check className="w-5 h-5" />
                Adicionar ao carrinho
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
