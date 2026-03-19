import { usePOSStore } from '@/stores/posStore';
import { formatBRL } from '@/lib/money';
import { Trash2, Plus, Minus, ShoppingCart, Sparkles } from 'lucide-react';

export function Cart() {
  const { cart, updateCartQuantity, removeFromCart, clearCart, getCartTotal } = usePOSStore();
  const total = getCartTotal();

  if (cart.length === 0) {
    return (
      <div className="flex flex-col h-full min-h-[12rem] items-center justify-center text-center rounded-2xl border border-dashed border-border bg-muted/15 px-6 py-10">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <ShoppingCart className="w-7 h-7 text-muted-foreground/60" />
        </div>
        <p className="text-base font-semibold text-foreground">Carrinho vazio</p>
        <p className="text-sm text-muted-foreground mt-1 max-w-[240px]">
          Toque nos produtos à esquerda para montar a venda.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between gap-2 mb-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-base sm:text-lg leading-tight truncate">Carrinho</h2>
            <p className="text-[11px] text-muted-foreground">
              {cart.length} {cart.length === 1 ? 'item' : 'itens'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="pos-btn-destructive px-2.5 sm:px-3 py-2 text-xs sm:text-sm gap-1.5 rounded-lg shrink-0"
          title="Limpar carrinho"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden sm:inline">Limpar</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5 -mr-0.5">
        {cart.map((item) => (
          <div
            key={item.product.id}
            className="rounded-xl border border-border/80 bg-card p-3 flex items-center gap-2 sm:gap-3 shadow-sm"
          >
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-snug line-clamp-2">{item.product.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                <span className="font-mono">{formatBRL(item.product.price)}</span>
                {item.product.saleType === 'weight' ? '/kg' : '/un'}
              </p>
            </div>

            <div className="flex items-center gap-0.5 shrink-0 bg-muted/50 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() =>
                  updateCartQuantity(
                    item.product.id,
                    item.quantity - (item.product.saleType === 'weight' ? 0.1 : 1),
                  )
                }
                className="pos-btn-secondary w-8 h-8 p-0 rounded-md"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono font-bold text-xs sm:text-sm w-11 sm:w-12 text-center tabular-nums">
                {item.product.saleType === 'weight' ? item.quantity.toFixed(3) : item.quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateCartQuantity(
                    item.product.id,
                    item.quantity + (item.product.saleType === 'weight' ? 0.1 : 1),
                  )
                }
                className="pos-btn-secondary w-8 h-8 p-0 rounded-md"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="text-right min-w-[4.5rem] shrink-0">
              <p className="font-mono text-sm font-bold text-primary tabular-nums">{formatBRL(item.subtotal)}</p>
            </div>

            <button
              type="button"
              onClick={() => removeFromCart(item.product.id)}
              className="text-destructive hover:bg-destructive/10 rounded-lg p-2 transition-colors shrink-0"
              aria-label="Remover item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="shrink-0 mt-3 pt-3 border-t border-border/60">
        <div className="relative rounded-xl border-2 border-primary/25 bg-primary/5 px-4 py-3">
          <div className="absolute -top-2 left-3 px-2 bg-card text-[9px] font-bold uppercase tracking-wide text-primary flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            Total
          </div>
          <div className="flex items-end justify-between gap-2 pt-1">
            <span className="text-sm font-semibold text-muted-foreground">A pagar</span>
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-primary tabular-nums leading-none">
              {formatBRL(total)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
