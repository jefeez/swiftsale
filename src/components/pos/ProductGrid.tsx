import { useState, useRef, useEffect } from 'react';
import { usePOSStore } from '@/stores/posStore';
import { Search, Barcode, Scale, Package } from 'lucide-react';
import type { Product } from '@/types/pos';

export function ProductGrid() {
  const { products, addToCart, config } = usePOSStore();
  const [search, setSearch] = useState('');
  const [weightModal, setWeightModal] = useState<Product | null>(null);
  const [weightValue, setWeightValue] = useState('');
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
      setWeightValue('');
      return;
    }
    const err = addToCart(product);
    showFeedback(err, product.name);
  };

  const handleWeightConfirm = () => {
    if (!weightModal) return;
    const qty = parseFloat(weightValue);
    if (isNaN(qty) || qty <= 0) {
      showFeedback('Peso inválido', '');
      return;
    }
    const err = addToCart(weightModal, qty);
    showFeedback(err, weightModal.name);
    setWeightModal(null);
  };

  const showFeedback = (err: string | null, name: string) => {
    if (err) {
      setFeedback({ msg: err, type: 'error' });
    } else {
      setFeedback({ msg: `${name} adicionado`, type: 'success' });
    }
    setTimeout(() => setFeedback(null), 1500);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <input
          ref={searchRef}
          type="text"
          placeholder="Nome, SKU ou código de barras..."
          className="pos-input pl-11"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && filtered.length === 1) {
              handleAdd(filtered[0]);
              setSearch('');
            }
          }}
        />
      </div>

      {/* Feedback */}
      {feedback && (
        <div className={`mb-2 px-3 py-2 rounded-lg text-sm font-semibold text-center transition-all ${
          feedback.type === 'success' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
        }`}>
          {feedback.msg}
        </div>
      )}

      {/* Product grid */}
      <div className="flex-1 overflow-y-auto grid grid-cols-2 lg:grid-cols-3 gap-2">
        {filtered.map(product => (
          <button
            key={product.id}
            onClick={() => handleAdd(product)}
            className="pos-card p-3 text-left hover:ring-2 hover:ring-primary transition-all active:scale-[0.97] flex flex-col gap-1"
          >
            <div className="flex items-center gap-1.5">
              {product.saleType === 'weight' ? (
                <Scale className="w-4 h-4 text-accent shrink-0" />
              ) : (
                <Package className="w-4 h-4 text-primary shrink-0" />
              )}
              <span className="font-semibold text-sm truncate">{product.name}</span>
            </div>
            <span className="font-mono text-lg font-bold text-primary">
              R$ {product.price.toFixed(2)}
            </span>
            <div className="flex items-center justify-between text-xs text-muted-foreground gap-1">
              <span className="flex items-center gap-1 min-w-0 truncate">
                {product.sku && <span className="font-mono truncate">{product.sku}</span>}
                {product.barcode && (
                  <span className="flex items-center gap-1 shrink-0">
                    <Barcode className="w-3 h-3" />
                    {product.barcode.length > 8 ? product.barcode.slice(-8) : product.barcode}
                  </span>
                )}
              </span>
              {product.stock !== undefined && (
                <span className={product.stock <= 5 ? 'text-destructive font-semibold' : ''}>
                  Est: {product.stock}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Weight modal */}
      {weightModal && (
        <div className="fixed inset-0 bg-foreground/50 flex items-center justify-center z-50" onClick={() => setWeightModal(null)}>
          <div className="pos-card p-6 w-80 max-w-[90vw]" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-1">{weightModal.name}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              R$ {weightModal.price.toFixed(2)}/kg
            </p>
            <input
              type="number"
              step="0.001"
              min="0.001"
              placeholder="Peso em kg"
              className="pos-input mb-4"
              value={weightValue}
              onChange={e => setWeightValue(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleWeightConfirm()}
              autoFocus
            />
            <div className="flex gap-2">
              <button className="pos-btn-secondary flex-1 py-3" onClick={() => setWeightModal(null)}>
                Cancelar
              </button>
              <button className="pos-btn-primary flex-1 py-3" onClick={handleWeightConfirm}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
