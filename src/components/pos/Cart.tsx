import { usePOSStore } from '@/stores/posStore';
import { Trash2, Plus, Minus, ShoppingCart } from 'lucide-react';

export function Cart() {
  const { cart, updateCartQuantity, removeFromCart, clearCart, getCartTotal } = usePOSStore();
  const total = getCartTotal();

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
        <ShoppingCart className="w-16 h-16 opacity-30" />
        <p className="text-lg font-medium">Carrinho vazio</p>
        <p className="text-sm">Adicione produtos para iniciar a venda</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-lg">Carrinho ({cart.length})</h2>
        <button
          onClick={clearCart}
          className="pos-btn-destructive px-3 py-1.5 text-sm gap-1.5"
          title="Limpar carrinho (Esc)"
        >
          <Trash2 className="w-4 h-4" />
          Limpar
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {cart.map(item => (
          <div key={item.product.id} className="pos-card p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{item.product.name}</p>
              <p className="text-xs text-muted-foreground">
                R$ {item.product.price.toFixed(2)} {item.product.saleType === 'weight' ? '/kg' : '/un'}
              </p>
            </div>
            
            <div className="flex items-center gap-1">
              <button
                onClick={() => updateCartQuantity(item.product.id, item.quantity - (item.product.saleType === 'weight' ? 0.1 : 1))}
                className="pos-btn-secondary w-8 h-8 text-lg"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono font-bold text-sm w-12 text-center">
                {item.product.saleType === 'weight' ? `${item.quantity.toFixed(3)}` : item.quantity}
              </span>
              <button
                onClick={() => updateCartQuantity(item.product.id, item.quantity + (item.product.saleType === 'weight' ? 0.1 : 1))}
                className="pos-btn-secondary w-8 h-8 text-lg"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="text-right min-w-[70px]">
              <p className="font-mono font-bold text-primary">R$ {item.subtotal.toFixed(2)}</p>
            </div>

            <button
              onClick={() => removeFromCart(item.product.id)}
              className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="mt-3 pt-3 border-t-2 border-primary/30">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold">TOTAL</span>
          <span className="font-mono text-3xl font-extrabold text-primary">
            R$ {total.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
