import { useState, useEffect } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Purchases() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState([{ product_id: '', quantity_ordered: 1, unit_cost: 0 }]);

  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [newSupplier, setNewSupplier] = useState({ name: '', contact_person: '', phone: '' });

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    const [suppliersRes, productsRes, ordersRes] = await Promise.all([
      api.get('/api/suppliers'),
      api.get('/api/products'),
      api.get('/api/purchases'),
    ]);
    setSuppliers(suppliersRes.data.suppliers);
    setProducts(productsRes.data.products);
    setOrders(ordersRes.data.purchase_orders);
  }

  async function viewOrder(id) {
    const { data } = await api.get(`/api/purchases/${id}`);
    setSelected(data);
  }

  function updateItem(index, field, value) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  }

  function addItemRow() {
    setItems((prev) => [...prev, { product_id: '', quantity_ordered: 1, unit_cost: 0 }]);
  }

  function removeItemRow(index) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function createOrder(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/purchases', {
        branch_id: user.branch_id,
        supplier_id: Number(supplierId),
        items: items.map((it) => ({
          product_id: Number(it.product_id),
          quantity_ordered: Number(it.quantity_ordered),
          unit_cost: Number(it.unit_cost),
        })),
      });
      setSupplierId('');
      setItems([{ product_id: '', quantity_ordered: 1, unit_cost: 0 }]);
      setShowForm(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create purchase order');
    }
  }

  async function createSupplier(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/suppliers', newSupplier);
      setNewSupplier({ name: '', contact_person: '', phone: '' });
      setShowSupplierForm(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create supplier');
    }
  }

  async function placeOrder(id) {
    try {
      await api.patch(`/api/purchases/${id}/place-order`);
      loadAll();
      if (selected?.purchase_order.id === id) viewOrder(id);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place order');
    }
  }

  async function receiveAll(order) {
    try {
      await api.patch(`/api/purchases/${order.purchase_order.id}/receive`, {
        items: order.items.map((it) => ({
          product_id: it.product_id,
          quantity_received: it.quantity_ordered - it.quantity_received,
        })),
      });
      loadAll();
      viewOrder(order.purchase_order.id);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to receive goods');
    }
  }

  const statusColors = {
    draft: 'bg-ink-700 text-ink-300',
    ordered: 'bg-marigold-900 text-marigold-300',
    partially_received: 'bg-amber-900 text-amber-300',
    received: 'bg-mpesa-900 text-mpesa-300',
    cancelled: 'bg-red-900 text-red-300',
  };

  return (
    <div className="p-6 grid grid-cols-3 gap-6">
      <div className="col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold font-display">Purchase Orders</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSupplierForm((v) => !v)}
              className="bg-ink-700 hover:bg-ink-600 text-sm px-3 py-1.5 rounded-lg transition"
            >
              + Supplier
            </button>
            <button
              onClick={() => setShowForm((v) => !v)}
              className="bg-marigold-600 hover:bg-marigold-500 text-sm px-3 py-1.5 rounded-lg transition"
            >
              + Purchase Order
            </button>
          </div>
        </div>

        {showSupplierForm && (
          <form onSubmit={createSupplier} className="bg-ink-800 rounded-lg p-4 mb-4 space-y-3">
            <input
              type="text" placeholder="Supplier name" value={newSupplier.name}
              onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none" required
            />
            <input
              type="text" placeholder="Contact person" value={newSupplier.contact_person}
              onChange={(e) => setNewSupplier({ ...newSupplier, contact_person: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
            />
            <input
              type="text" placeholder="Phone" value={newSupplier.phone}
              onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
            />
            <button type="submit" className="bg-marigold-600 hover:bg-marigold-500 px-4 py-2 rounded-lg text-sm">
              Create Supplier
            </button>
          </form>
        )}

        {showForm && (
          <form onSubmit={createOrder} className="bg-ink-800 rounded-lg p-4 mb-6 space-y-3">
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
              required
            >
              <option value="">Select supplier...</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            {items.map((item, i) => (
              <div key={i} className="flex gap-2">
                <select
                  value={item.product_id}
                  onChange={(e) => updateItem(i, 'product_id', e.target.value)}
                  className="flex-1 bg-ink-700 rounded px-3 py-2 text-sm outline-none"
                  required
                >
                  <option value="">Product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <input
                  type="number" placeholder="Qty" value={item.quantity_ordered}
                  onChange={(e) => updateItem(i, 'quantity_ordered', e.target.value)}
                  className="w-20 bg-ink-700 rounded px-2 py-2 text-sm outline-none" min="1" required
                />
                <input
                  type="number" placeholder="Unit cost" value={item.unit_cost}
                  onChange={(e) => updateItem(i, 'unit_cost', e.target.value)}
                  className="w-24 bg-ink-700 rounded px-2 py-2 text-sm outline-none" min="0" step="0.01" required
                />
                {items.length > 1 && (
                  <button type="button" onClick={() => removeItemRow(i)} className="text-red-400 px-2">✕</button>
                )}
              </div>
            ))}

            <button type="button" onClick={addItemRow} className="text-sm text-marigold-400 hover:text-marigold-300">
              + Add another product
            </button>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <button type="submit" className="bg-marigold-600 hover:bg-marigold-500 px-4 py-2 rounded-lg text-sm block">
              Create Purchase Order
            </button>
          </form>
        )}

        <div className="bg-ink-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-700 text-ink-300 text-left">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} onClick={() => viewOrder(o.id)} className="border-t border-ink-700 hover:bg-ink-700 cursor-pointer">
                  <td className="px-4 py-3 text-ink-400">#{o.id}</td>
                  <td className="px-4 py-3">{o.supplier_name}</td>
                  <td className="px-4 py-3">KES {Number(o.total_amount).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[o.status] || ''}`}>
                      {o.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan="4" className="px-4 py-8 text-center text-ink-500">No purchase orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-ink-800 rounded-lg p-4">
        <h3 className="font-semibold mb-4">Order Detail</h3>
        {!selected && <p className="text-ink-500 text-sm">Select an order to view details</p>}
        {selected && (
          <div>
            <p className="font-medium">#{selected.purchase_order.id}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${statusColors[selected.purchase_order.status] || ''}`}>
              {selected.purchase_order.status.replace('_', ' ')}
            </span>

            <div className="mt-4 space-y-2">
              {selected.items.map((it) => (
                <div key={it.id} className="text-sm bg-ink-700 rounded px-3 py-2">
                  <div className="flex justify-between">
                    <span>{it.name}</span>
                    <span>{it.quantity_received}/{it.quantity_ordered}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2">
              {selected.purchase_order.status === 'draft' && (
                <button
                  onClick={() => placeOrder(selected.purchase_order.id)}
                  className="w-full bg-marigold-600 hover:bg-marigold-500 rounded-lg py-2 text-sm"
                >
                  Place Order
                </button>
              )}
              {['ordered', 'partially_received'].includes(selected.purchase_order.status) && (
                <button
                  onClick={() => receiveAll(selected)}
                  className="w-full bg-mpesa-600 hover:bg-mpesa-500 rounded-lg py-2 text-sm"
                >
                  Receive All Remaining
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
