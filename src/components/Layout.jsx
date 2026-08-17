import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Dashboard', roles: ['cashier', 'manager', 'accountant', 'hq_admin'] },
  { to: '/till', label: 'Till / Sale', roles: ['cashier', 'manager', 'hq_admin'] },
  { to: '/refunds', label: 'Refunds', roles: ['cashier', 'manager', 'hq_admin'] },
  { to: '/inventory', label: 'Inventory', roles: ['manager', 'hq_admin'] },
  { to: '/customers', label: 'Customers', roles: ['cashier', 'manager', 'hq_admin'] },
  { to: '/purchases', label: 'Purchases', roles: ['manager', 'hq_admin'] },
  { to: '/reports', label: 'Reports', roles: ['accountant', 'hq_admin'] },
  { to: '/branches', label: 'Branches', roles: ['hq_admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <div className="min-h-screen bg-ink-900 text-white flex">
      <aside className="w-56 bg-ink-800 flex flex-col">
        <div className="px-4 py-5 border-b border-ink-700">
          <h1 className="text-lg font-semibold font-display text-marigold-400">LBS POS</h1>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-sm transition ${
                  isActive ? 'bg-marigold-600 text-white' : 'text-ink-300 hover:bg-ink-700'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-ink-700">
          <p className="text-xs text-ink-400 mb-2">{user?.name} (@{user?.username})</p>
          <p className="text-xs text-ink-500 mb-3 capitalize">{user?.role?.replace('_', ' ')}</p>
          <button
            onClick={logout}
            className="w-full text-sm bg-ink-700 hover:bg-ink-600 px-3 py-1.5 rounded-lg transition"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
