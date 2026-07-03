import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = ['', 'Created', 'Assigned', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed', 'Rescheduled'];

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  async function fetchOrders() {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/orders', { params });
      setOrders(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchOrders(); }, [statusFilter]);

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>
          {user.role === 'admin' ? 'All Orders' : user.role === 'agent' ? 'My Assigned Orders' : 'My Orders'}
        </h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 'auto' }}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s || 'All Statuses'}</option>
            ))}
          </select>
          {(user.role === 'customer' || user.role === 'admin') && (
            <Link to="/new-order">
              <button style={{ width: 'auto', padding: '8px 16px', marginTop: 0 }}>+ New Order</button>
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="card"><p className="muted">No orders found.</p></div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Pickup → Drop</th>
                <th>Type</th>
                <th>Payment</th>
                <th>Charge</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>
                    <Link to={`/orders/${o._id}`} style={{ color: '#2563eb', fontFamily: 'monospace', fontSize: 12 }}>
                      {o._id.slice(-8).toUpperCase()}
                    </Link>
                  </td>
                  <td>{o.customer?.name || '—'}</td>
                  <td style={{ fontSize: 12 }}>
                    {o.pickupZone?.name} → {o.dropZone?.name}
                  </td>
                  <td>{o.orderType}</td>
                  <td>{o.paymentType}</td>
                  <td>₹ {o.chargeBreakdown?.totalCharge}</td>
                  <td><StatusBadge status={o.currentStatus} /></td>
                  <td style={{ fontSize: 12 }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
