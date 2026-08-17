import { useState, useEffect } from 'react';
import api from '../api/client';

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newBranch, setNewBranch] = useState({ code: '', name: '', location: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    loadBranches();
  }, []);

  async function loadBranches() {
    const { data } = await api.get('/api/branches');
    setBranches(data.branches);
  }

  async function createBranch(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/branches', newBranch);
      setNewBranch({ code: '', name: '', location: '' });
      setShowForm(false);
      loadBranches();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create branch');
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold font-display">Branches</h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="bg-marigold-600 hover:bg-marigold-500 text-sm px-3 py-1.5 rounded-lg transition"
        >
          {showForm ? 'Cancel' : '+ New Branch'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createBranch} className="bg-ink-800 rounded-lg p-4 mb-6 space-y-3 max-w-md">
          <input
            type="text"
            placeholder="Branch code (e.g. NRB02)"
            value={newBranch.code}
            onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value })}
            className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
            required
          />
          <input
            type="text"
            placeholder="Branch name"
            value={newBranch.name}
            onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
            className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
            required
          />
          <input
            type="text"
            placeholder="Location"
            value={newBranch.location}
            onChange={(e) => setNewBranch({ ...newBranch, location: e.target.value })}
            className="w-full bg-ink-700 rounded px-3 py-2 text-sm outline-none"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button type="submit" className="bg-marigold-600 hover:bg-marigold-500 px-4 py-2 rounded-lg text-sm">
            Create
          </button>
        </form>
      )}

      <div className="bg-ink-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-700 text-ink-300 text-left">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {branches.map((b) => (
              <tr key={b.id} className="border-t border-ink-700">
                <td className="px-4 py-3 text-ink-400">{b.code}</td>
                <td className="px-4 py-3">{b.name}</td>
                <td className="px-4 py-3 text-ink-400">{b.location}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${b.status === 'active' ? 'bg-mpesa-900 text-mpesa-300' : 'bg-ink-700 text-ink-400'}`}>
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
