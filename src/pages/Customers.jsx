import { useState, useEffect } from 'react';
import api from '../api/client';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    loadCustomers();
  }, [search]);

  async function loadCustomers() {
    try {
      const { data } = await api.get('/api/customers', { params: search ? { search } : {} });
      setCustomers(data.customers);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load customers');
    }
  }

  async function viewCustomer(id) {
    try {
      const { data } = await api.get(`/api/customers/${id}`);
      setSelected(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load customer');
    }
  }

  async function createCustomer(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/customers', newCustomer);
      setNewCustomer({ name: '', phone: '', email: '' });
      setShowNewForm(false);
      loadCustomers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create customer');
    }
  }

  return (
    <div className="p-6 grid grid-cols-3 gap-6">
      <div className="col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold font-display">Customers</h2>
          <button
            onClick={() => setShowNewForm((v) => !v)}
            className="bg-marigold-600 hover:bg-marigold-500 text-sm px-3 py-1.5 rounded-lg transition"
          >
            {showNewForm ? 'Cancel' : '+ New Customer'}
          </button>
        </div>

        {showNewForm && (
          <form onSubmit={createCustomer} className="bg-ink-800 rounded-lg p-4 mb-4 space-y-3">
            <input
              type="text"
              placeholder="Name"
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
              required
            />
            <input
              type="text"
              placeholder="Phone (+254...)"
              value={newCustomer.phone}
              onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
              required
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={newCustomer.email}
              onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
              className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
            />
            <button type="submit" className="bg-marigold-600 hover:bg-marigold-500 px-4 py-2 rounded-lg text-sm">
              Create
            </button>
          </form>
        )}

        <input
          type="text"
          placeholder="Search by name or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-ink-800 rounded-lg px-4 py-2 text-sm outline-none mb-4"
        />

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        <div className="bg-ink-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-700 text-ink-300 text-left">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Loyalty Points</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => viewCustomer(c.id)}
                  className="border-t border-ink-700 hover:bg-ink-700 cursor-pointer"
                >
                  <td className="px-4 py-3">{c.name}</td>
                  <td className="px-4 py-3 text-ink-400">{c.phone}</td>
                  <td className="px-4 py-3">{c.loyalty_points}</td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr><td colSpan="3" className="px-4 py-8 text-center text-ink-500">No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-ink-800 rounded-lg p-4">
        <h3 className="font-semibold mb-4">Customer Profile</h3>
        {!selected && <p className="text-ink-500 text-sm">Select a customer to view details</p>}
        {selected && (
          <div>
            <p className="font-medium">{selected.customer.name}</p>
            <p className="text-ink-400 text-sm">{selected.customer.phone}</p>
            {selected.customer.email && <p className="text-ink-400 text-sm">{selected.customer.email}</p>}

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="bg-ink-700 rounded-lg p-3">
                <p className="text-ink-400 text-xs">Loyalty Points</p>
                <p className="text-xl font-semibold">{selected.customer.loyalty_points}</p>
              </div>
              <div className="bg-ink-700 rounded-lg p-3">
                <p className="text-ink-400 text-xs">Total Spent</p>
                <p className="text-xl font-semibold">KES {Number(selected.summary.total_spent).toFixed(0)}</p>
              </div>
            </div>

            <h4 className="text-sm font-medium mt-5 mb-2">Recent Purchases</h4>
            <div className="space-y-2">
              {selected.recent_transactions.map((t) => (
                <div key={t.id} className="flex justify-between text-sm bg-ink-700 rounded px-3 py-2">
                  <span className="text-ink-400">{t.branch_name}</span>
                  <span>KES {Number(t.total).toFixed(2)}</span>
                </div>
              ))}
              {selected.recent_transactions.length === 0 && (
                <p className="text-ink-500 text-sm">No purchases yet</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
