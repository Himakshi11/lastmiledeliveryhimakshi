import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const EMPTY_ADDRESS = { line1: '', city: '', state: '', pincode: '' };

const EMPTY_FORM = {
  pickupAddress: { ...EMPTY_ADDRESS },
  dropAddress: { ...EMPTY_ADDRESS },
  dimensions: { l: '', b: '', h: '' },
  actualWeight: '',
  orderType: 'B2C',
  paymentType: 'Prepaid',
};
function AddressBlock({ label, type, form, updateAddress }) {
  const addr = form[type];

  return (
    <div className="card">
      <h4 style={{ marginTop: 0 }}>{label}</h4>

      <div className="form-group">
        <label>Address Line 1</label>
        <input
          value={addr.line1}
          onChange={(e) => updateAddress(type, "line1", e.target.value)}
        />
      </div>

      <div className="row">
        <div className="form-group">
          <label>City</label>
          <input
            value={addr.city}
            onChange={(e) => updateAddress(type, "city", e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>State</label>
          <input
            value={addr.state}
            onChange={(e) => updateAddress(type, "state", e.target.value)}
          />
        </div>
      </div>

      <div className="form-group">
        <label>Pincode</label>
        <input
          value={addr.pincode}
          onChange={(e) => updateAddress(type, "pincode", e.target.value)}
        />
      </div>
    </div>
  );
}
export default function NewOrder() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [loading, setLoading] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [error, setError] = useState('');

  function updateAddress(type, field, value) {
    setForm((f) => ({ ...f, [type]: { ...f[type], [field]: value } }));
    setQuote(null);
  }

  function updateDim(key, value) {
    setForm((f) => ({ ...f, dimensions: { ...f.dimensions, [key]: value } }));
    setQuote(null);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
    setQuote(null);
  }

  async function handleGetQuote() {
    setQuoteError('');
    setQuoteLoading(true);
    try {
      const res = await api.post('/orders/quote', {
        pickupAddress: form.pickupAddress,
        dropAddress: form.dropAddress,
        dimensions: {
          l: Number(form.dimensions.l),
          b: Number(form.dimensions.b),
          h: Number(form.dimensions.h),
        },
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      });
      setQuote(res.data);
    } catch (err) {
      setQuoteError(err.response?.data?.message || 'Could not calculate quote');
    } finally {
      setQuoteLoading(false);
    }
  }

  async function handleConfirm() {
    if (!quote) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/orders', {
        pickupAddress: form.pickupAddress,
        dropAddress: form.dropAddress,
        dimensions: {
          l: Number(form.dimensions.l),
          b: Number(form.dimensions.b),
          h: Number(form.dimensions.h),
        },
        actualWeight: Number(form.actualWeight),
        orderType: form.orderType,
        paymentType: form.paymentType,
      });
      navigate(`/orders/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  }


  return (
    <div className="container" style={{ maxWidth: 680 }}>
      <h2>Place New Order</h2>

      {/* <AddressBlock label="📍 Pickup Address" type="pickupAddress" />
      <AddressBlock label="📦 Drop Address" type="dropAddress" /> */}
      <AddressBlock
    label="📍 Pickup Address"
    type="pickupAddress"
    form={form}
    updateAddress={updateAddress}
/>

<AddressBlock
    label="📦 Drop Address"
    type="dropAddress"
    form={form}
    updateAddress={updateAddress}
/>

      <div className="card">
        <h4 style={{ marginTop: 0 }}>Package Details</h4>
        <div className="row">
          <div className="form-group">
            <label>Length (cm)</label>
            <input type="number" value={form.dimensions.l} onChange={(e) => updateDim('l', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Breadth (cm)</label>
            <input type="number" value={form.dimensions.b} onChange={(e) => updateDim('b', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Height (cm)</label>
            <input type="number" value={form.dimensions.h} onChange={(e) => updateDim('h', e.target.value)} />
          </div>
        </div>
        <div className="row">
          <div className="form-group">
            <label>Actual Weight (kg)</label>
            <input type="number" value={form.actualWeight} onChange={(e) => update('actualWeight', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Order Type</label>
            <select value={form.orderType} onChange={(e) => update('orderType', e.target.value)}>
              <option value="B2C">B2C</option>
              <option value="B2B">B2B</option>
            </select>
          </div>
          <div className="form-group">
            <label>Payment Type</label>
            <select value={form.paymentType} onChange={(e) => update('paymentType', e.target.value)}>
              <option value="Prepaid">Prepaid</option>
              <option value="COD">Cash on Delivery</option>
            </select>
          </div>
        </div>
      </div>

      {quoteError && <p className="error-text">{quoteError}</p>}

      {!quote ? (
        <button onClick={handleGetQuote} disabled={quoteLoading}>
          {quoteLoading ? 'Calculating...' : '💰 Get Quote'}
        </button>
      ) : (
        <div className="card" style={{ background: '#f0fdf4', border: '1px solid #86efac' }}>
          <h4 style={{ marginTop: 0 }}>Charge Breakdown</h4>
          <table>
            <tbody>
              <tr><td>Pickup Zone</td><td><strong>{quote.pickupZone.name}</strong></td></tr>
              <tr><td>Drop Zone</td><td><strong>{quote.dropZone.name}</strong></td></tr>
              <tr><td>Zone Relation</td><td>{quote.zoneRelation === 'intra' ? 'Intra-zone' : 'Inter-zone'}</td></tr>
              <tr><td>Actual Weight</td><td>{form.actualWeight} kg</td></tr>
              <tr><td>Volumetric Weight</td><td>{quote.volumetricWeight} kg</td></tr>
              <tr><td>Billable Weight</td><td><strong>{quote.billableWeight} kg</strong> (higher of actual vs volumetric)</td></tr>
              <tr><td>Base Charge</td><td>₹ {quote.chargeBreakdown.baseCharge}</td></tr>
              <tr><td>Weight Charge</td><td>₹ {quote.chargeBreakdown.weightCharge}</td></tr>
              {form.paymentType === 'COD' && (
                <tr><td>COD Surcharge</td><td>₹ {quote.chargeBreakdown.codSurcharge}</td></tr>
              )}
              <tr style={{ fontWeight: 700, fontSize: 15 }}>
                <td>Total Charge</td>
                <td>₹ {quote.chargeBreakdown.totalCharge}</td>
              </tr>
            </tbody>
          </table>
          {error && <p className="error-text">{error}</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <button onClick={() => setQuote(null)} className="secondary">← Recalculate</button>
            <button onClick={handleConfirm} disabled={loading}>
              {loading ? 'Placing order...' : '✅ Confirm & Place Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
