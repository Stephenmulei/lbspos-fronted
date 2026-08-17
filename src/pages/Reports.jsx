import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { key: 'sales', label: 'Sales' },
  { key: 'trend', label: 'Trend' },
  { key: 'pnl', label: 'P&L' },
  { key: 'products', label: 'Products' },
  { key: 'categories', label: 'Categories' },
  { key: 'cashiers', label: 'Cashiers' },
  { key: 'payments', label: 'Payments' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'movement', label: 'Stock Movement' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'vat', label: 'VAT' },
  { key: 'customers', label: 'Customers' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'refunds', label: 'Refunds' },
];

function money(n) {
  return `KES ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Reports() {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(user.branch_id || '');
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user.role === 'hq_admin') {
      api.get('/api/branches').then((res) => setBranches(res.data.branches));
    }
  }, [user.role]);

  useEffect(() => {
    if (!selectedBranchId) return;
    loadReport();
  }, [selectedBranchId, tab, from, to]);

  const endpointMap = {
    sales: '/api/reports/sales',
    trend: '/api/reports/sales-trend',
    pnl: '/api/reports/profit-loss',
    products: '/api/reports/product-sales',
    categories: '/api/reports/category-sales',
    cashiers: '/api/reports/cashier-performance',
    payments: '/api/reports/payment-methods',
    inventory: '/api/reports/stock-valuation',
    movement: '/api/reports/stock-movement',
    expenses: '/api/reports/expenses',
    vat: '/api/reports/vat',
    customers: '/api/reports/customer-purchases',
    suppliers: '/api/reports/supplier-purchases',
    refunds: '/api/reports/refunds',
  };

  async function loadReport() {
    setLoading(true);
    setError('');
    try {
      const params = { branch_id: selectedBranchId };
      if (from) params.from = from;
      if (to) params.to = to;
      const { data } = await api.get(endpointMap[tab], { params });
      setData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold font-display">Reports</h2>
        <div className="flex gap-2 items-center">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-ink-800 rounded-lg px-3 py-1.5 text-sm outline-none" />
          <span className="text-ink-500 text-sm">to</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="bg-ink-800 rounded-lg px-3 py-1.5 text-sm outline-none" />
          {user.role === 'hq_admin' && (
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="bg-ink-700 border border-ink-600 rounded-lg px-4 py-2 text-sm outline-none cursor-pointer hover:bg-ink-600"
            >
              <option value="">Select branch...</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>
      </div>

      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`text-xs px-3 py-1.5 rounded-lg whitespace-nowrap ${tab === t.key ? 'bg-marigold-600 text-white' : 'bg-ink-800 text-ink-300 hover:bg-ink-700'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
      {loading && <p className="text-ink-400 text-sm">Loading...</p>}
      {!selectedBranchId && user.role === 'hq_admin' && <p className="text-ink-500 text-sm">Select a branch.</p>}

      {!loading && data && (
        <div className="bg-ink-800 rounded-lg p-5">
          {tab === 'sales' && (
            <div className="grid grid-cols-3 gap-4">
              <Stat label="Transactions" value={data.summary.transaction_count} />
              <Stat label="Subtotal" value={money(data.summary.total_subtotal)} />
              <Stat label="VAT" value={money(data.summary.total_vat)} />
              <Stat label="Discounts" value={money(data.summary.total_discount)} />
              <Stat label="Total Sales" value={money(data.summary.total_sales)} accent="text-marigold-400" />
            </div>
          )}

          {tab === 'trend' && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#26414F" />
                <XAxis dataKey="period" tick={{ fill: '#8FA6B3', fontSize: 11 }} />
                <YAxis tick={{ fill: '#8FA6B3', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#142530', border: '1px solid #26414F' }} formatter={(v) => money(v)} />
                <Bar dataKey="total_sales" fill="#F2A93B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}

          {tab === 'pnl' && (
            <div className="grid grid-cols-3 gap-4">
              <Stat label="Revenue" value={money(data.revenue)} />
              <Stat label="Cost of Goods Sold" value={money(data.cost_of_goods_sold)} />
              <Stat label="Gross Profit" value={money(data.gross_profit)} accent="text-mpesa-400" />
              <Stat label="Expenses" value={money(data.expenses)} />
              <Stat label="Net Profit" value={money(data.net_profit)} accent={data.net_profit >= 0 ? 'text-mpesa-400' : 'text-red-400'} />
            </div>
          )}

          {tab === 'products' && (
            <Table
              headers={['Product', 'SKU', 'Units Sold', 'Revenue']}
              rows={data.products.map((p) => [p.name, p.sku, p.units_sold, money(p.revenue)])}
            />
          )}

          {tab === 'categories' && (
            <Table
              headers={['Category', 'Units Sold', 'Revenue']}
              rows={data.categories.map((c) => [c.category, c.units_sold, money(c.revenue)])}
            />
          )}

          {tab === 'cashiers' && (
            <Table
              headers={['Cashier', 'Transactions', 'Total Sales', 'Avg Sale']}
              rows={data.cashiers.map((c) => [c.name, c.transaction_count, money(c.total_sales), money(c.avg_sale_value)])}
            />
          )}

          {tab === 'payments' && (
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(data.breakdown).map(([method, v]) => (
                <div key={method} className="bg-ink-700 rounded-lg p-4">
                  <p className="text-ink-400 text-xs capitalize mb-1">{method}</p>
                  <p className="text-xl font-mono font-semibold">{money(v.amount)}</p>
                  <p className="text-ink-500 text-xs mt-1">{v.count} transactions</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'inventory' && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <Stat label="Value at Cost" value={money(data.totals.total_cost_value)} />
                <Stat label="Value at Retail" value={money(data.totals.total_retail_value)} />
                <Stat label="Potential Margin" value={money(data.totals.potential_margin)} accent="text-mpesa-400" />
              </div>
              <Table
                headers={['Product', 'Qty', 'Cost Price', 'Value at Cost']}
                rows={data.items.map((i) => [i.name, i.quantity, money(i.cost_price), money(i.value_at_cost)])}
              />
            </>
          )}

          {tab === 'movement' && (
            <Table
              headers={['Date', 'Product', 'Change', 'Reason', 'By']}
              rows={data.movements.map((m) => [
                new Date(m.created_at).toLocaleString(),
                m.name,
                <span className={m.change_qty >= 0 ? 'text-mpesa-400' : 'text-red-400'}>{m.change_qty >= 0 ? '+' : ''}{m.change_qty}</span>,
                m.reason.replace('_', ' '),
                m.created_by_name
              ])}
            />
          )}

          {tab === 'expenses' && (
            <>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {data.by_category.map((c) => (
                  <div key={c.category} className="bg-ink-700 rounded-lg p-3">
                    <p className="text-ink-400 text-xs">{c.category}</p>
                    <p className="font-mono font-semibold">{money(c.total)}</p>
                  </div>
                ))}
              </div>
              <Table
                headers={['Date', 'Category', 'Description', 'Amount', 'By']}
                rows={data.expenses.map((e) => [e.expense_date, e.category, e.description || '—', money(e.amount), e.recorded_by_name])}
              />
            </>
          )}

          {tab === 'vat' && (
            <div className="grid grid-cols-3 gap-4">
              <Stat label="Transactions" value={data.transaction_count} />
              <Stat label="Taxable Sales" value={money(data.taxable_sales)} />
              <Stat label="Output VAT" value={money(data.output_vat)} accent="text-marigold-400" />
            </div>
          )}

          {tab === 'customers' && (
            <Table
              headers={['Customer', 'Phone', 'Orders', 'Total Spent']}
              rows={data.customers.map((c) => [c.name, c.phone, c.order_count, money(c.total_spent)])}
            />
          )}

          {tab === 'suppliers' && (
            <Table
              headers={['Supplier', 'Orders', 'Total Purchased']}
              rows={data.suppliers.map((s) => [s.name, s.order_count, money(s.total_purchased)])}
            />
          )}

          {tab === 'refunds' && (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Stat label="Total Refunded" value={money(data.total_refunded)} accent="text-red-400" />
                <Stat label="Refund Count" value={data.refund_count} />
              </div>
              <Table
                headers={['Date', 'Processed By', 'Reason', 'Amount']}
                rows={data.refunds.map((r) => [new Date(r.created_at).toLocaleString(), r.processed_by_name, r.reason || '—', money(r.total_refunded)])}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="bg-ink-700 rounded-lg p-4">
      <p className="text-ink-400 text-xs mb-1">{label}</p>
      <p className={`text-xl font-mono font-semibold ${accent || ''}`}>{value}</p>
    </div>
  );
}

function Table({ headers, rows }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-ink-400 text-left">
        <tr>{headers.map((h) => <th key={h} className="py-2 pr-4">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-t border-ink-700">
            {row.map((cell, j) => <td key={j} className="py-2 pr-4 font-mono">{cell}</td>)}
          </tr>
        ))}
        {rows.length === 0 && (
          <tr><td colSpan={headers.length} className="py-8 text-center text-ink-500 font-sans">No data for this period</td></tr>
        )}
      </tbody>
    </table>
  );
}
