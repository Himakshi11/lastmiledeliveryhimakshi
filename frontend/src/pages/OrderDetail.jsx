import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleMsg, setRescheduleMsg] = useState('');
  const [adminStatus, setAdminStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  async function fetchOrder() {
    try {
      const res = await api.get(`/orders/${id}`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchOrder(); }, [id]);

  async function handleReschedule() {
    try {
      await api.post(`/orders/${id}/reschedule`, { newDate: rescheduleDate });
      setRescheduleMsg('✅ Rescheduled successfully!');
      fetchOrder();
    } catch (err) {
      setRescheduleMsg(err.response?.data?.message || 'Reschedule failed');
    }
  }

  async function handleAutoAssign() {
    try {
      await api.post(`/orders/${id}/auto-assign`, {});
      setActionMsg('✅ Agent auto-assigned');
      fetchOrder();
    } catch (err) {
      setActionMsg(err.response?.data?.message || 'Auto-assign failed');
    }
  }

  async function handleStatusOverride() {
    try {
      await api.patch(`/orders/${id}/status`, { status: adminStatus, note: adminNote });
      setActionMsg('✅ Status updated');
      fetchOrder();
    } catch (err) {
      setActionMsg(err.response?.data?.message || 'Status update failed');
    }
  }

  if (loading) return <div className="container">Loading...</div>;
  if (!data) return <div className="container"><p>Order not found.</p></div>;

  const { order, history } = data;

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <h2>Order Detail</h2>

      {/* Summary */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="muted">Order ID: </span>
            <code style={{ fontSize: 13 }}>{order._id}</code>
          </div>
          <StatusBadge status={order.currentStatus} />
        </div>

        <div className="row" style={{ marginTop: 16 }}>
          <div>
            <p className="muted" style={{ margin: '4px 0' }}>📍 Pickup</p>
            <p style={{ margin: 0 }}>{order.pickupAddress.line1}, {order.pickupAddress.city} - {order.pickupAddress.pincode}</p>
            <p className="muted" style={{ margin: 0 }}>Zone: {order.pickupZone?.name}</p>
          </div>
          <div>
            <p className="muted" style={{ margin: '4px 0' }}>📦 Drop</p>
            <p style={{ margin: 0 }}>{order.dropAddress.line1}, {order.dropAddress.city} - {order.dropAddress.pincode}</p>
            <p className="muted" style={{ margin: 0 }}>Zone: {order.dropZone?.name}</p>
          </div>
        </div>

        <hr style={{ margin: '16px 0', borderColor: '#f3f4f6' }} />

        <div className="row">
          <div>
            <p className="muted" style={{ margin: 0 }}>Type</p>
            <strong>{order.orderType}</strong>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Payment</p>
            <strong>{order.paymentType}</strong>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Dimensions</p>
            <strong>{order.dimensions.l}×{order.dimensions.b}×{order.dimensions.h} cm</strong>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Billable Weight</p>
            <strong>{order.billableWeight} kg</strong>
          </div>
        </div>

        <hr style={{ margin: '16px 0', borderColor: '#f3f4f6' }} />

        <div className="row">
          <div>
            <p className="muted" style={{ margin: 0 }}>Base Charge</p>
            <span>₹ {order.chargeBreakdown?.baseCharge}</span>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Weight Charge</p>
            <span>₹ {order.chargeBreakdown?.weightCharge}</span>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>COD Surcharge</p>
            <span>₹ {order.chargeBreakdown?.codSurcharge}</span>
          </div>
          <div>
            <p className="muted" style={{ margin: 0 }}>Total</p>
            <strong style={{ color: '#2563eb', fontSize: 16 }}>₹ {order.chargeBreakdown?.totalCharge}</strong>
          </div>
        </div>

        {order.agent && (
          <>
            <hr style={{ margin: '16px 0', borderColor: '#f3f4f6' }} />
            <p className="muted" style={{ margin: 0 }}>Assigned Agent</p>
            <strong>{order.agent?.user?.name}</strong> ({order.agent?.user?.email})
          </>
        )}
        {order.rescheduleDate && (
          <p style={{ marginTop: 8 }} className="muted">
            Rescheduled for: <strong>{new Date(order.rescheduleDate).toDateString()}</strong>
          </p>
        )}
      </div>

      {/* Tracking Timeline */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>📋 Tracking Timeline</h3>
        {history.length === 0 ? (
          <p className="muted">No history yet.</p>
        ) : (
          history.map((h, i) => (
            <div key={h._id} className="timeline-item">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <StatusBadge status={h.status} />
                <span className="muted">{new Date(h.timestamp).toLocaleString()}</span>
              </div>
              {h.note && <p className="muted" style={{ margin: '4px 0 0' }}>{h.note}</p>}
              <span className="muted">by {h.actor?.name || 'System'} ({h.actorRole})</span>
            </div>
          ))
        )}
      </div>

      {user.role === 'customer' && order.currentStatus === 'Failed' && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>📅 Reschedule Delivery</h3>
          <div className="form-group">
            <label>New Delivery Date</label>
            <input type="date" value={rescheduleDate} min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setRescheduleDate(e.target.value)} />
          </div>
          <button onClick={handleReschedule} disabled={!rescheduleDate}>Reschedule</button>
          {rescheduleMsg && <p style={{ marginTop: 8 }}>{rescheduleMsg}</p>}
        </div>
      )}

      {user.role === 'admin' && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>⚙️ Admin Actions</h3>
          <button onClick={handleAutoAssign} style={{ marginBottom: 12 }}>
            🔄 Trigger Auto-Assignment
          </button>
          <div className="row">
            <div className="form-group">
              <label>Override Status</label>
              <select value={adminStatus} onChange={(e) => setAdminStatus(e.target.value)}>
                <option value="">Select status...</option>
                {['Created','Assigned','Picked Up','In Transit','Out for Delivery','Delivered','Failed','Rescheduled'].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Note</label>
              <input value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Optional note" />
            </div>
          </div>
          <button onClick={handleStatusOverride} disabled={!adminStatus}>Update Status</button>
          {actionMsg && <p style={{ marginTop: 8 }}>{actionMsg}</p>}
        </div>
      )}
    </div>
  );
}
