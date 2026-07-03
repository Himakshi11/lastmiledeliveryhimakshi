import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';

const AGENT_STATUS_FLOW = ['Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed'];

export default function AgentDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [note, setNote] = useState({});
  const [msg, setMsg] = useState('');

  async function fetchOrders() {
    const res = await api.get('/orders');
    setOrders(res.data);
    setLoading(false);
  }

  useEffect(() => { fetchOrders(); }, []);

  async function handleStatusChange(orderId, newStatus) {
    setUpdating(orderId);
    setMsg('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus, note });
      setMsg(`✅ Status updated to "${newStatus}"`);
      setNote('');
      fetchOrders();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(null);
    }
  }

  if (loading) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <h2>Agent Dashboard</h2>
      {msg && <div className="card" style={{ background: '#f0fdf4', border: '1px solid #86efac' }}>{msg}</div>}
      {orders.length === 0 ? (
        <div className="card"><p className="muted">No orders assigned to you yet.</p></div>
      ) : (
        orders.map((o) => (
          <div className="card" key={o._id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Link to={`/orders/${o._id}`} style={{ color: '#2563eb', fontFamily: 'monospace' }}>
                  #{o._id.slice(-8).toUpperCase()}
                </Link>
                <p style={{ margin: '4px 0' }}>
                  {o.pickupAddress.line1}, {o.pickupAddress.city} → {o.dropAddress.line1}, {o.dropAddress.city}
                </p>
                <p className="muted" style={{ margin: 0 }}>
                  {o.orderType} · {o.paymentType} · ₹{o.chargeBreakdown?.totalCharge}
                </p>
              </div>
              <StatusBadge status={o.currentStatus} />
            </div>

            {o.currentStatus !== 'Delivered' && o.currentStatus !== 'Failed' && (
              <div style={{ marginTop: 12 }}>
                <div className="form-group">
                  <label>Note (optional)</label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Customer not available"
                  />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {AGENT_STATUS_FLOW.map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(o._id, s)}
                      disabled={updating === o._id}
                      style={{
                        width: 'auto',
                        marginTop: 0,
                        padding: '6px 12px',
                        background: s === 'Failed' ? '#dc2626' : s === 'Delivered' ? '#16a34a' : '#2563eb',
                        fontSize: 13,
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
