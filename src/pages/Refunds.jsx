import { useState, useEffect } from 'react';
import api from '../api/client';

export default function Refunds() {
  const [txId, setTxId] = useState('');
  const [txDetail, setTxDetail] = useState(null);
  const [refundQty, setRefundQty] = useState({}); // { product_id: qty }
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [recentRefunds, setRecentRefunds] = useState([]);

  useEffect(() => {
    loadRecentRefunds();
  }, []);

  async function loadRecentRefunds() {
    const { data } = await api.get('/api/refunds');
    setRecentRefunds(data.refunds);
  }

  function alreadyRefundedFor(productId) {
    let refunded = 0;
    for (const r of txDetail.refunds) {
      // We don't have refund_items in this response directly, so we rely on total_refunded
      // being descriptive at the transaction level; per-item detail comes from the backend check itself.
    }
    return refunded;
  }

  async function lookupTransaction() {
    setError('');
    setSuccess('');
    setTxDetail(null);
    setRefundQty({});
    if (!txId) return;
    try {
      const { data } = await api.get(`/api/transactions/${txId.trim()}`);
      setTxDetail(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Transaction not found');
    }
  }

  function setQty(productId, qty, max) {
    const clamped = Math.max(0, Math.min(qty, max));
    setRefundQty((prev) => ({ ...prev, [productId]: clamped }));
  }

  async function submitRefund() {
    setError('');
    setSuccess('');
    const items = Object.entries(refundQty)
      .filter(([, qty]) => qty > 0)
      .map(([product_id, quantity]) => ({ product_id: Number(product_id), quantity }));

    if (items.length === 0) {
      setError('Select at least one item and quantity to refund');
      return;
    }

    try {
      const { data } = await api.post('/api/refunds', {
        transaction_id: txDetail.transaction.id,
        reason,
        items,
      });
      setSuccess(`Refund processed: KES ${Number(data.refund.total_refunded).toFixed(2)} — transaction is now ${data.transaction_status}`);
      setTxDetail(null);
      setTxId('');
      setRefundQty({});
      setReason('');
      loadRecentRefunds();
    } catch (err) {
      setError(err.response?.data?.error || 'Refund failed');
    }
  }

  const refundTotal = txDetail
    ? txDetail.items.reduce((sum, it) => {
        const qty = refundQty[it.product_id] || 0;
        return sum + qty * Number(it.unit_price);
      }, 0)
    : 0;

  return (
    <div className="p-6 grid grid-cols-3 gap-6">
      <div className="col-span-2">
        <h2 className="text-lg font-semibold font-display mb-4">Process Refund</h2>

        <div className="flex gap-2 mb-6">
          <input
            type="text"
            value={txId}
            onChange={(e) => setTxId(e.target.value)}
            placeholder="Paste transaction ID (from receipt)..."
            className="flex-1 bg-ink-800 rounded-lg px-4 py-2 text-sm outline-none font-mono"
          />
          <button onClick={lookupTransaction} className="bg-ink-700 hover:bg-ink-600 px-4 rounded-lg text-sm">
            Find
          </button>
        </div>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
        {success && <p className="text-mpesa-400 text-sm mb-4">{success}</p>}

        {txDetail && (
          <div className="bg-ink-800 rounded-lg p-5">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="font-mono text-xs text-ink-400">{txDetail.transaction.id}</p>
                <p className="text-sm text-ink-300 mt-1">
                  {new Date(txDetail.transaction.created_at).toLocaleString()} · {txDetail.transaction.payment_method.toUpperCase()}
                </p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                txDetail.transaction.status === 'completed' ? 'bg-mpesa-900 text-mpesa-300' :
                txDetail.transaction.status === 'voided' ? 'bg-red-900 text-red-300' : 'bg-ink-700 text-ink-300'
              }`}>
                {txDetail.transaction.status}
              </span>
            </div>

            {txDetail.transaction.status !== 'completed' && (
              <p className="text-amber-400 text-sm mb-4">
                This transaction is '{txDetail.transaction.status}' — only completed sales can be refunded.
              </p>
            )}

            {txDetail.transaction.status === 'completed' && (
              <>
                <table className="w-full text-sm mb-4">
                  <thead className="text-ink-400 text-left">
                    <tr>
                      <th className="py-2">Product</th>
                      <th className="py-2">Purchased</th>
                      <th className="py-2">Refund Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txDetail.items.map((it) => (
                      <tr key={it.id} className="border-t border-ink-700">
                        <td className="py-2">{it.name}</td>
                        <td className="py-2 font-mono">{it.quantity} @ {Number(it.unit_price).toFixed(2)}</td>
                        <td className="py-2">
                          <input
                            type="number"
                            value={refundQty[it.product_id] || 0}
                            onChange={(e) => setQty(it.product_id, Number(e.target.value), it.quantity)}
                            className="w-16 bg-ink-700 rounded px-2 py-1 text-center font-mono"
                            min="0"
                            max={it.quantity}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for refund (optional)"
                  className="w-full bg-ink-700 rounded-lg px-3 py-2 text-sm outline-none mb-4"
                />

                <div className="flex items-center justify-between">
                  <p className="text-sm text-ink-400">
                    Refund total: <span className="font-mono text-white">KES {refundTotal.toFixed(2)}</span>
                  </p>
                  <button
                    onClick={submitRefund}
                    disabled={refundTotal === 0}
                    className="bg-red-600 hover:bg-red-500 disabled:opacity-40 px-4 py-2 rounded-lg text-sm"
                  >
                    Process Refund
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="bg-ink-800 rounded-lg p-4">
        <h3 className="font-semibold mb-4 text-sm">Recent Refunds</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {recentRefunds.map((r) => (
            <div key={r.id} className="bg-ink-700 rounded-lg px-3 py-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-300">{r.processed_by_name}</span>
                <span className="font-mono text-red-400">-{Number(r.total_refunded).toFixed(2)}</span>
              </div>
              {r.reason && <p className="text-xs text-ink-500 mt-1">{r.reason}</p>}
              <p className="text-xs text-ink-500 mt-1">{new Date(r.created_at).toLocaleString()}</p>
            </div>
          ))}
          {recentRefunds.length === 0 && <p className="text-ink-500 text-sm">No refunds yet</p>}
        </div>
      </div>
    </div>
  );
}
