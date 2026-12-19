import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';

const Admin = () => {
  const { user, loading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => adminAPI.overview().then(setData).catch(err => setError(err.message));
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  if (loading) return null;
  if (user?.role !== 'admin') return <Navigate to="/home" replace />;

  const change = (id, changes) => adminAPI.updateUser(id, changes).then(load).catch(err => setError(err.message));

  return (
    <section className="max-w-5xl mx-auto px-5 py-10 space-y-8">
      <h1 className="text-3xl font-bold text-blue-600">Admin Dashboard</h1>
      {error && <p className="text-red-600">{error}</p>}
      {data && (
        <>
          <div>
            <h2 className="text-xl font-semibold mb-2">Reports by type</h2>
            {data.byType.length === 0 && <p>No reports yet.</p>}
            <ul>{data.byType.map(row => <li key={row._id}>{row._id}: {row.count}</li>)}</ul>
          </div>
          <div className="overflow-x-auto">
            <h2 className="text-xl font-semibold mb-2">Users</h2>
            <table className="w-full text-left">
              <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Active</th></tr></thead>
              <tbody>
                {data.users.map(u => (
                  <tr key={u._id} className="border-t">
                    <td className="py-2">{u.username}</td>
                    <td>{u.email}</td>
                    <td>
                      <select aria-label={`Role of ${u.username}`} value={u.role} disabled={u._id === user._id}
                        onChange={e => change(u._id, { role: e.target.value })}>
                        <option value="user">user</option>
                        <option value="moderator">moderator</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>
                      <input type="checkbox" aria-label={`${u.username} is active`} checked={u.isActive} disabled={u._id === user._id}
                        onChange={e => change(u._id, { isActive: e.target.checked })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};

export default Admin;
