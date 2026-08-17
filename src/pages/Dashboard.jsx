import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="bg-ink-800 rounded-lg p-4">
      <p className="text-ink-400 text-xs mb-1">{label}</p>
      <p className={`text-2xl font-semibold font-mono ${accent || "text-white"}`}>{value}</p>
      {sub && <p className="text-ink-500 text-xs mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(user.branch_id || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user.role === 'hq_admin') {
      api.get('/api/branches').then((res) => {
        setBranches(res.data.branches);
        if (res.data.branches.length > 0 && !selectedBranchId) {
          setSelectedBranchId(res.data.branches[0].id);
        }
      });
    }
  }, [user.role]);

  useEffect(() => {
    if (!selectedBranchId) return;
    loadDashboard();
    const interval = setInterval(loadDashboard, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [selectedBranchId]);

  async function loadDashboard() {
    setError('');
    try {
      const { data } = await api.get('/api/reports/dashboard', { params: { branch_id: selectedBranchId } });
      setData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    }
  }

  const money = (n) => `KES ${Number(n).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold font-display">Dashboard</h2>
          {data && <p className="text-ink-500 text-sm">{data.date}</p>}
        </div>
        {user.role === 'hq_admin' && (
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="bg-ink-700 border border-ink-600 rounded-lg px-4 py-2 text-sm outline-none cursor-pointer hover:bg-ink-600"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        )}
      </div>

      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

      {data && (
        <>
          {/* Top stat row */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard label="Today's Sales" value={money(data.today.total_sales)} sub={`${data.today.transaction_count} transactions`} />
            <StatCard
              label="Today's Profit"
              value={money(data.today.profit)}
              accent={data.today.profit >= 0 ? 'text-mpesa-400' : 'text-red-400'}
              sub={`Expenses: ${money(data.today.expenses)}`}
            />
            <StatCard label="Cash Collected" value={money(data.today.cash_collected)} />
            <StatCard label="M-Pesa Collected" value={money(data.today.mpesa_collected)} accent="text-mpesa-400" />
          </div>

          <div className="grid grid-cols-3 gap-6">
            {/* Sales trend chart */}
            <div className="col-span-2 bg-ink-800 rounded-lg p-5">
              <h3 className="font-semibold mb-4 text-sm">Sales — Last 7 Days</h3>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={data.sales_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { weekday: 'short' })}
                  />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                    labelStyle={{ color: '#e2e8f0' }}
                    formatter={(value) => [money(value), 'Sales']}
                  />
                  <Line type="monotone" dataKey="total_sales" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Payment breakdown */}
            <div className="bg-ink-800 rounded-lg p-5">
              <h3 className="font-semibold mb-4 text-sm">Payment Method (Today)</h3>
              <div className="space-y-3">
                {Object.entries(data.payment_breakdown).map(([method, amount]) => {
                  const total = data.today.total_sales || 1;
                  const pct = Math.round((amount / total) * 100);
                  return (
                    <div key={method}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="capitalize text-ink-300">{method}</span>
                        <span className="text-ink-400">{money(amount)}</span>
                      </div>
                      <div className="w-full bg-ink-700 rounded-full h-2">
                        <div className="bg-marigold-500 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mt-6">
            {/* Top products */}
            <div className="bg-ink-800 rounded-lg p-5">
              <h3 className="font-semibold mb-4 text-sm">Top Products (7 days)</h3>
              <div className="space-y-2">
                {data.top_products.map((p) => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="text-ink-300">{p.name}</span>
                    <span className="text-ink-400">{p.units_sold} sold</span>
                  </div>
                ))}
                {data.top_products.length === 0 && <p className="text-ink-500 text-sm">No sales yet</p>}
              </div>
            </div>

            {/* Low stock */}
            <div className="bg-ink-800 rounded-lg p-5">
              <h3 className="font-semibold mb-4 text-sm">Low Stock Alerts</h3>
              <div className="space-y-2">
                {data.low_stock.map((p) => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="text-ink-300">{p.name}</span>
                    <span className="text-amber-400">{p.quantity} left</span>
                  </div>
                ))}
                {data.low_stock.length === 0 && <p className="text-ink-500 text-sm">All stock levels healthy</p>}
              </div>
            </div>

            {/* Recent transactions */}
            <div className="bg-ink-800 rounded-lg p-5">
              <h3 className="font-semibold mb-4 text-sm">Recent Transactions</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {data.recent_transactions.map((t) => (
                  <div key={t.id} className="flex justify-between text-sm">
                    <span className="text-ink-300">{t.customer_name || 'Walk-in'}</span>
                    <span className="text-ink-400">{money(t.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {!selectedBranchId && user.role === 'hq_admin' && (
        <p className="text-ink-500 text-sm">Select a branch to view its dashboard.</p>
      )}
    </div>
  );
}
