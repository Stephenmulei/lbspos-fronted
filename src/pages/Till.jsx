import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Receipt from '../components/Receipt';

function newTransactionId() {
  return crypto.randomUUID();
}

export default function Till() {
  const [search, setSearch] = useState('');
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(user.branch_id || '');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customer, setCustomer] = useState(null);
  const [customerError, setCustomerError] = useState('');

  const [paymentMode, setPaymentMode] = useState('single'); // 'single' | 'split'
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [splitCash, setSplitCash] = useState(0);
  const [splitMpesa, setSplitMpesa] = useState(0);
  const [splitCard, setSplitCard] = useState(0);

  const [heldSales, setHeldSales] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/products').then((res) => setProducts(res.data.products));
    if (user.role === 'hq_admin') {
      api.get('/api/branches').then((res) => setBranches(res.data.branches));
    }
  }, [user.role]);

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { product_id: product.id, name: product.name, unit_price: Number(product.unit_price), quantity: 1 }];
    });
  }

  function updateQuantity(productId, quantity) {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.product_id !== productId));
      return;
    }
    setCart((prev) => prev.map((i) => (i.product_id === productId ? { ...i, quantity } : i)));
  }

  async function lookupCustomer() {
    setCustomerError('');
    setCustomer(null);
    if (!customerPhone) return;
    try {
      const { data } = await api.get(`/api/customers/by-phone/${encodeURIComponent(customerPhone)}`);
      setCustomer(data.customer);
    } catch (err) {
      setCustomerError('No customer found with this number');
    }
  }

  const subtotal = cart.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  const vatAmount = subtotal * 0.16;
  const total = Math.max(0, subtotal + vatAmount - Number(discount || 0));
  const splitSum = Number(splitCash || 0) + Number(splitMpesa || 0) + Number(splitCard || 0);

  function resetSaleState() {
    setCart([]);
    setDiscount(0);
    setCustomer(null);
    setCustomerPhone('');
    setPaymentMode('single');
    setSplitCash(0);
    setSplitMpesa(0);
    setSplitCard(0);
  }

  function holdSale() {
    if (cart.length === 0) return;
    setHeldSales((prev) => [...prev, { id: crypto.randomUUID(), cart, discount, customer, heldAt: new Date() }]);
    resetSaleState();
  }

  function resumeSale(held) {
    setCart(held.cart);
    setDiscount(held.discount);
    setCustomer(held.customer);
    setHeldSales((prev) => prev.filter((h) => h.id !== held.id));
  }

  function discardHeldSale(id) {
    setHeldSales((prev) => prev.filter((h) => h.id !== id));
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (!selectedBranchId) {
      setError('Please select a branch');
      return;
    }
    if (paymentMode === 'split' && Math.abs(splitSum - total) > 0.01) {
      setError(`Split amounts (${splitSum.toFixed(2)}) must add up to the total (${total.toFixed(2)})`);
      return;
    }

    setSubmitting(true);
    setError('');
    setResult(null);

    const payload = {
      id: newTransactionId(),
      branch_id: Number(selectedBranchId),
      till_id: 'WEB-TILL',
      customer_id: customer?.id,
      discount_amount: Number(discount) || 0,
      items: cart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
    };

    if (paymentMode === 'split') {
      payload.splits = [
        splitCash > 0 && { method: 'cash', amount: Number(splitCash) },
        splitMpesa > 0 && { method: 'mpesa', amount: Number(splitMpesa) },
        splitCard > 0 && { method: 'card', amount: Number(splitCard) },
      ].filter(Boolean);
    } else {
      payload.payment_method = paymentMethod;
    }

    try {
      const { data } = await api.post('/api/transactions', payload);
      setResult({ ...data, cartSnapshot: cart, customerSnapshot: customer, branchName: branches.find(b => b.id === Number(selectedBranchId))?.name });
      resetSaleState();
    } catch (err) {
      setError(err.response?.data?.error || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return <Receipt result={result} cashierName={user.name} onNewSale={() => setResult(null)} />;
  }

  return (
    <div className="p-6 grid grid-cols-3 gap-6">
      <div className="col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold font-display">Products</h2>
          <div className="flex items-center gap-2">
            {heldSales.length > 0 && (
              <div className="flex gap-1">
                {heldSales.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => resumeSale(h)}
                    className="bg-marigold-900 text-marigold-300 text-xs px-2 py-1 rounded-lg hover:bg-marigold-900/70 flex items-center gap-1"
                    title={`Held at ${h.heldAt.toLocaleTimeString()}`}
                  >
                    Resume ({h.cart.length})
                    <span
                      onClick={(e) => { e.stopPropagation(); discardHeldSale(h.id); }}
                      className="text-marigold-400 hover:text-marigold-200"
                    >
                      ✕
                    </span>
                  </button>
                ))}
              </div>
            )}
            {user.role === 'hq_admin' && (
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="bg-ink-700 border border-ink-600 rounded-lg px-4 py-2 text-sm outline-none cursor-pointer hover:bg-ink-600"
              >
                <option value="">Select branch...</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>
        <div className="mb-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const match = products.find(p => p.barcode === search.trim());
                if (match) { addToCart(match); setSearch(""); }
              }
            }}
            placeholder="Search product or scan barcode..."
            className="w-full bg-ink-800 rounded-lg px-4 py-2.5 text-sm outline-none border border-ink-700 focus:border-marigold-600"
            autoFocus
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {products.filter(p => {
            const q = search.trim().toLowerCase();
            if (!q) return true;
            return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.barcode?.toLowerCase().includes(q);
          }).map((p) => (
            <button
              key={p.id}
              onClick={() => addToCart(p)}
              className="bg-ink-800 hover:bg-ink-700 rounded-lg p-4 text-left transition"
            >
              <p className="font-medium text-sm">{p.name}</p>
              <p className="text-ink-400 text-xs mt-1 font-mono">KES {Number(p.unit_price).toFixed(2)}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-ink-800 rounded-lg p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold font-display">Cart</h2>
          {cart.length > 0 && (
            <button onClick={holdSale} className="text-xs bg-ink-700 hover:bg-ink-600 px-2 py-1 rounded-lg">
              Hold sale
            </button>
          )}
        </div>

        <div className="flex-1 space-y-2 mb-4 max-h-64 overflow-y-auto">
          {cart.length === 0 && <p className="text-ink-500 text-sm">No items yet</p>}
          {cart.map((item) => (
            <div key={item.product_id} className="flex items-center justify-between text-sm">
              <span className="flex-1">{item.name}</span>
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => updateQuantity(item.product_id, Number(e.target.value))}
                className="w-14 bg-ink-700 rounded px-2 py-1 text-center font-mono"
                min="0"
              />
              <span className="w-20 text-right font-mono">{(item.unit_price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 space-y-1 text-sm mb-4">
          <hr className="receipt-divider mb-3" />
          <div className="flex justify-between text-ink-400">
            <span>Subtotal</span><span className="font-mono">{subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-ink-400">
            <span>VAT (16%)</span><span className="font-mono">{vatAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-ink-400">
            <span>Discount</span>
            <input
              type="number"
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
              className="w-20 bg-ink-700 rounded px-2 py-1 text-right font-mono text-white"
              min="0"
            />
          </div>
          <div className="flex justify-between font-semibold text-base pt-1">
            <span>Total</span><span className="font-mono">KES {total.toFixed(2)}</span>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs text-ink-400 mb-1">Customer phone (optional)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+254..."
              className="flex-1 bg-ink-700 rounded px-2 py-1.5 text-sm outline-none"
            />
            <button onClick={lookupCustomer} className="bg-ink-700 hover:bg-ink-600 px-3 rounded text-sm">
              Find
            </button>
          </div>
          {customer && <p className="text-mpesa-400 text-xs mt-1">✓ {customer.name} ({customer.loyalty_points} pts)</p>}
          {customerError && <p className="text-amber-400 text-xs mt-1">{customerError}</p>}
        </div>

        <div className="mb-4">
          <div className="flex gap-2 mb-2">
            <button
              onClick={() => setPaymentMode('single')}
              className={`flex-1 text-xs py-1.5 rounded-lg ${paymentMode === 'single' ? 'bg-marigold-600 text-white' : 'bg-ink-700 text-ink-300'}`}
            >
              Single
            </button>
            <button
              onClick={() => setPaymentMode('split')}
              className={`flex-1 text-xs py-1.5 rounded-lg ${paymentMode === 'split' ? 'bg-marigold-600 text-white' : 'bg-ink-700 text-ink-300'}`}
            >
              Split payment
            </button>
          </div>

          {paymentMode === 'single' ? (
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full bg-ink-700 rounded px-2 py-1.5 text-sm outline-none"
            >
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
              <option value="card">Card</option>
            </select>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label className="w-16 text-xs text-ink-400">Cash</label>
                <input type="number" value={splitCash} onChange={(e) => { const val = e.target.value; setSplitCash(val); const remainder = Math.max(0, total - Number(val || 0)); setSplitMpesa(remainder.toFixed(2)); }} className="flex-1 bg-ink-700 rounded px-2 py-1 text-sm font-mono outline-none" min="0" />
              </div>
              <div className="flex items-center gap-2">
                <label className="w-16 text-xs text-mpesa-400">M-Pesa</label>
                <input type="number" value={splitMpesa} onChange={(e) => setSplitMpesa(e.target.value)} className="flex-1 bg-ink-700 rounded px-2 py-1 text-sm font-mono outline-none" min="0" />
              </div>
              <div className="flex items-center gap-2">
                <label className="w-16 text-xs text-ink-400">Card</label>
                <input type="number" value={splitCard} onChange={(e) => setSplitCard(e.target.value)} className="flex-1 bg-ink-700 rounded px-2 py-1 text-sm font-mono outline-none" min="0" />
              </div>
              <div className={`text-xs text-right font-mono ${Math.abs(splitSum - total) < 0.01 ? 'text-mpesa-400' : 'text-amber-400'}`}>
                {splitSum.toFixed(2)} / {total.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {error && <p className="text-red-400 text-sm mb-2">{error}</p>}

        <button
          onClick={handleCheckout}
          disabled={cart.length === 0 || submitting}
          className="w-full bg-marigold-600 hover:bg-marigold-500 disabled:opacity-40 rounded-lg py-2.5 font-medium transition"
        >
          {submitting ? 'Processing...' : `Charge KES ${total.toFixed(2)}`}
        </button>
      </div>
    </div>
  );
}
