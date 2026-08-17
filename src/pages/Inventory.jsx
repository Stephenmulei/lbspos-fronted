import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Inventory() {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(user.branch_id || '');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [inventory, setInventory] = useState([]);
  const [valuation, setValuation] = useState(null);
  const [batches, setBatches] = useState([]);
  const [view, setView] = useState('stock'); // 'stock' | 'valuation' | 'expiry'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [adjusting, setAdjusting] = useState(null);

  useEffect(() => {
    if (user.role === 'hq_admin') {
      api.get('/api/branches').then((res) => setBranches(res.data.branches));
    }
    api.get('/api/categories').then((res) => setCategories(res.data.categories)).catch(() => {});
  }, [user.role]);

  useEffect(() => {
    if (!selectedBranchId) return;
    if (view === 'stock') loadInventory();
    if (view === 'valuation') loadValuation();
    if (view === 'expiry') loadBatches();
  }, [selectedBranchId, view]);

  async function loadInventory() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/api/inventory', { params: { branch_id: selectedBranchId } });
      setInventory(data.inventory);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }

  async function loadValuation() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/api/reports/stock-valuation', { params: { branch_id: selectedBranchId } });
      setValuation(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load valuation (requires view_reports permission)');
    } finally {
      setLoading(false);
    }
  }

  async function loadBatches() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/api/batches', { params: { branch_id: selectedBranchId, expiring_within_days: 90 } });
      setBatches(data.batches);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load batches');
    } finally {
      setLoading(false);
    }
  }

  async function adjustStock(productId, delta) {
    setAdjusting(productId);
    try {
      await api.patch('/api/inventory/adjust', { branch_id: Number(selectedBranchId), product_id: productId, delta });
      await loadInventory();
    } catch (err) {
      setError(err.response?.data?.error || 'Adjustment failed');
    } finally {
      setAdjusting(null);
    }
  }

  const filteredInventory = selectedCategoryId
    ? inventory.filter((i) => i.category_id === Number(selectedCategoryId))
    : inventory;

  function daysUntil(dateStr) {
    const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold font-display">Inventory</h2>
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

      <div className="flex gap-2 mb-4">
        {['stock', 'valuation', 'expiry'].map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`text-sm px-3 py-1.5 rounded-lg capitalize ${view === v ? 'bg-marigold-600 text-white' : 'bg-ink-800 text-ink-300 hover:bg-ink-700'}`}
          >
            {v === 'expiry' ? 'Expiring Stock' : v}
          </button>
        ))}
      </div>

      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
      {loading && <p className="text-ink-400 text-sm">Loading...</p>}
      {!selectedBranchId && user.role === 'hq_admin' && (
        <p className="text-ink-500 text-sm">Select a branch to view inventory.</p>
      )}

      {/* STOCK VIEW */}
      {view === 'stock' && !loading && selectedBranchId && (
        <>
          {categories.length > 0 && (
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="bg-ink-800 rounded-lg px-3 py-2 text-sm outline-none mb-4"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          <div className="bg-ink-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-ink-700 text-ink-300 text-left">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Reorder Level</th>
                  <th className="px-4 py-3">Adjust</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id} className="border-t border-ink-700">
                    <td className="px-4 py-3 text-ink-400 font-mono">{item.sku}</td>
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="px-4 py-3 font-mono">KES {Number(item.unit_price).toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono">
                      <span className={item.quantity <= item.reorder_level ? 'text-amber-400 font-medium' : ''}>{item.quantity}</span>
                      {item.quantity <= item.reorder_level && <span className="ml-2 text-xs text-amber-400">Low stock</span>}
                    </td>
                    <td className="px-4 py-3 text-ink-400 font-mono">{item.reorder_level}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => adjustStock(item.product_id, -1)} disabled={adjusting === item.product_id} className="bg-ink-700 hover:bg-ink-600 disabled:opacity-40 w-7 h-7 rounded text-sm">−</button>
                        <button onClick={() => adjustStock(item.product_id, 1)} disabled={adjusting === item.product_id} className="bg-ink-700 hover:bg-ink-600 disabled:opacity-40 w-7 h-7 rounded text-sm">+</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredInventory.length === 0 && (
                  <tr><td colSpan="6" className="px-4 py-8 text-center text-ink-500">No inventory records</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VALUATION VIEW */}
      {view === 'valuation' && !loading && valuation && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-ink-800 rounded-lg p-4">
              <p className="text-ink-400 text-xs mb-1">Total Value (at cost)</p>
              <p className="text-2xl font-mono font-semibold">KES {valuation.totals.total_cost_value.toLocaleString()}</p>
            </div>
            <div className="bg-ink-800 rounded-lg p-4">
              <p className="text-ink-400 text-xs mb-1">Total Value (at retail)</p>
              <p className="text-2xl font-mono font-semibold">KES {valuation.totals.total_retail_value.toLocaleString()}</p>
            </div>
            <div className="bg-ink-800 rounded-lg p-4">
              <p className="text-ink-400 text-xs mb-1">Potential Margin</p>
              <p className="text-2xl font-mono font-semibold text-mpesa-400">KES {valuation.totals.potential_margin.toLocaleString()}</p>
            </div>
          </div>
          <div className="bg-ink-800 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-ink-700 text-ink-300 text-left">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Cost Price</th>
                  <th className="px-4 py-3">Value at Cost</th>
                  <th className="px-4 py-3">Value at Retail</th>
                </tr>
              </thead>
              <tbody>
                {valuation.items.map((it) => (
                  <tr key={it.id} className="border-t border-ink-700">
                    <td className="px-4 py-3">{it.name}</td>
                    <td className="px-4 py-3 font-mono">{it.quantity}</td>
                    <td className="px-4 py-3 font-mono">{Number(it.cost_price).toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono">{Number(it.value_at_cost).toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono">{Number(it.value_at_retail).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* EXPIRY VIEW */}
      {view === 'expiry' && !loading && (
        <div className="bg-ink-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-700 text-ink-300 text-left">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => {
                const days = b.expiry_date ? daysUntil(b.expiry_date) : null;
                return (
                  <tr key={b.id} className="border-t border-ink-700">
                    <td className="px-4 py-3">{b.name}</td>
                    <td className="px-4 py-3 text-ink-400 font-mono">{b.batch_number || '—'}</td>
                    <td className="px-4 py-3 font-mono">{b.quantity}</td>
                    <td className="px-4 py-3 font-mono">{b.expiry_date ? new Date(b.expiry_date).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3">
                      {days !== null && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${days < 0 ? 'bg-red-900 text-red-300' : days <= 30 ? 'bg-amber-900 text-amber-300' : 'bg-mpesa-900 text-mpesa-300'}`}>
                          {days < 0 ? 'Expired' : `${days} days left`}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {batches.length === 0 && (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-ink-500">No batches expiring within 90 days</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
