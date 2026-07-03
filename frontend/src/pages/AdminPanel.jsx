import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AdminPanel() {
  const [tab, setTab] = useState('zones');
  const [zones, setZones] = useState([]);
  const [areas, setAreas] = useState([]);
  const [rateCards, setRateCards] = useState([]);
  const [codConfigs, setCodConfigs] = useState([]);
  const [agents, setAgents] = useState([]);
  const [msg, setMsg] = useState('');

  // Forms
  const [zoneName, setZoneName] = useState('');
  const [area, setArea] = useState({ pincode: '', areaName: '', zone: '' });
  const [rc, setRc] = useState({ orderType: 'B2C', zoneRelation: 'intra', baseCharge: '', ratePerKg: '' });
  const [cod, setCod] = useState({ orderType: 'B2C', surchargeType: 'flat', surchargeValue: '' });

  async function load() {
    try{
    const [z, a, r, c, ag] = await Promise.all([
      api.get('/admin/zones'),
      api.get('/admin/areas'),
      api.get('/admin/rate-cards'),
      api.get('/admin/cod-config'),
      api.get('/admin/agents'),
    ]);
    setZones(z.data);
    setAreas(a.data);
    setRateCards(r.data);
    setCodConfigs(c.data);
    setAgents(ag.data);
  }
  catch(error){
 console.error('Failed to load admin data:', error);
  }
}

  useEffect(() => { load(); }, []);

  function flash(m) {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  }

  async function saveZone() {
    await api.post('/admin/zones', { name: zoneName });
    setZoneName('');
    flash('Zone created!');
    load();
  }

  async function saveArea() {
    await api.post('/admin/areas', area);
    setArea({ pincode: '', areaName: '', zone: '' });
    flash('Area mapped!');
    load();
  }

  async function saveRateCard() {
    await api.post('/admin/rate-cards', { ...rc, baseCharge: Number(rc.baseCharge), ratePerKg: Number(rc.ratePerKg) });
    flash('Rate card saved!');
    load();
  }

  async function saveCOD() {
    await api.post('/admin/cod-config', { ...cod, surchargeValue: Number(cod.surchargeValue) });
    flash('COD config saved!');
    load();
  }

  async function toggleAgentAvailability(agent) {
    await api.patch(`/admin/agents/${agent._id}`, { isAvailable: !agent.isAvailable });
    flash('Agent updated!');
    load();
  }

  async function assignAgentZone(agentId, zoneId) {
    await api.patch(`/admin/agents/${agentId}`, { assignedZone: zoneId });
    flash('Agent zone updated!');
    load();
  }

  const tabs = [
    { key: 'zones', label: '🗺️ Zones & Areas' },
    { key: 'rates', label: '💰 Rate Cards' },
    { key: 'cod', label: '💵 COD Config' },
    { key: 'agents', label: '🧑‍🤝‍🧑 Agents' },
  ];

  return (
    <div className="container">
      <h2>Admin Panel</h2>

      {msg && (
        <div className="card" style={{ background: '#f0fdf4', border: '1px solid #86efac', padding: 12, marginBottom: 12 }}>
          {msg}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              width: 'auto', padding: '8px 16px', marginTop: 0,
              background: tab === t.key ? '#1f2937' : '#e5e7eb',
              color: tab === t.key ? 'white' : '#1a1a1a',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Zones & Areas */}
      {tab === 'zones' && (
        <>
          <div className="card">
            <h4 style={{ marginTop: 0 }}>Create Zone</h4>
            <div className="row">
              <div className="form-group">
                <label>Zone Name</label>
                <input value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder="e.g. Zone A" />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button onClick={saveZone} style={{ marginBottom: 14 }}>Add Zone</button>
              </div>
            </div>
            <table>
              <thead><tr><th>Zone Name</th><th>ID</th></tr></thead>
              <tbody>
                {zones.map((z) => (
                  <tr key={z._id}><td>{z.name}</td><td className="muted" style={{ fontFamily: 'monospace', fontSize: 11 }}>{z._id}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h4 style={{ marginTop: 0 }}>Map Pincode → Zone</h4>
            <div className="row">
              <div className="form-group">
                <label>Pincode</label>
                <input value={area.pincode} onChange={(e) => setArea({ ...area, pincode: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Area Name</label>
                <input value={area.areaName} onChange={(e) => setArea({ ...area, areaName: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Zone</label>
                <select value={area.zone} onChange={(e) => setArea({ ...area, zone: e.target.value })}>
                  <option value="">Select zone...</option>
                  {zones.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
                </select>
              </div>
            </div>
            <button onClick={saveArea}>Map Area</button>

            <table style={{ marginTop: 12 }}>
              <thead><tr><th>Pincode</th><th>Area</th><th>Zone</th></tr></thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a._id}>
                    <td>{a.pincode}</td>
                    <td>{a.areaName}</td>
                    <td>{a.zone?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Rate Cards */}
      {tab === 'rates' && (
        <div className="card">
          <h4 style={{ marginTop: 0 }}>Configure Rate Card</h4>
          <p className="muted">Each combination of Order Type + Zone Relation has its own rate. Saving overwrites existing config.</p>
          <div className="row">
            <div className="form-group">
              <label>Order Type</label>
              <select value={rc.orderType} onChange={(e) => setRc({ ...rc, orderType: e.target.value })}>
                <option>B2C</option>
                <option>B2B</option>
              </select>
            </div>
            <div className="form-group">
              <label>Zone Relation</label>
              <select value={rc.zoneRelation} onChange={(e) => setRc({ ...rc, zoneRelation: e.target.value })}>
                <option value="intra">Intra-zone</option>
                <option value="inter">Inter-zone</option>
              </select>
            </div>
            <div className="form-group">
              <label>Base Charge (₹)</label>
              <input type="number" value={rc.baseCharge} onChange={(e) => setRc({ ...rc, baseCharge: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Rate per kg (₹)</label>
              <input type="number" value={rc.ratePerKg} onChange={(e) => setRc({ ...rc, ratePerKg: e.target.value })} />
            </div>
          </div>
          <button onClick={saveRateCard}>Save Rate Card</button>

          <table style={{ marginTop: 16 }}>
            <thead>
              <tr><th>Order Type</th><th>Zone Relation</th><th>Base Charge</th><th>Rate/kg</th></tr>
            </thead>
            <tbody>
              {rateCards.map((r) => (
                <tr key={r._id}>
                  <td>{r.orderType}</td>
                  <td>{r.zoneRelation}</td>
                  <td>₹ {r.baseCharge}</td>
                  <td>₹ {r.ratePerKg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COD Config */}
      {tab === 'cod' && (
        <div className="card">
          <h4 style={{ marginTop: 0 }}>COD Surcharge Configuration</h4>
          <div className="row">
            <div className="form-group">
              <label>Order Type</label>
              <select value={cod.orderType} onChange={(e) => setCod({ ...cod, orderType: e.target.value })}>
                <option>B2C</option>
                <option>B2B</option>
              </select>
            </div>
            <div className="form-group">
              <label>Surcharge Type</label>
              <select value={cod.surchargeType} onChange={(e) => setCod({ ...cod, surchargeType: e.target.value })}>
                <option value="flat">Flat (₹)</option>
                <option value="percent">Percent (%)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Surcharge Value</label>
              <input type="number" value={cod.surchargeValue} onChange={(e) => setCod({ ...cod, surchargeValue: e.target.value })} />
            </div>
          </div>
          <button onClick={saveCOD}>Save COD Config</button>

          <table style={{ marginTop: 16 }}>
            <thead><tr><th>Order Type</th><th>Type</th><th>Value</th></tr></thead>
            <tbody>
              {codConfigs.map((c) => (
                <tr key={c._id}>
                  <td>{c.orderType}</td>
                  <td>{c.surchargeType}</td>
                  <td>{c.surchargeType === 'flat' ? `₹ ${c.surchargeValue}` : `${c.surchargeValue}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Agents */}
      {tab === 'agents' && (
        <div className="card">
          <h4 style={{ marginTop: 0 }}>Delivery Agents</h4>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Zone</th>
                <th>Available</th>
                <th>Change Zone</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((ag) => (
                <tr key={ag._id}>
                  <td>{ag.user?.name}</td>
                  <td>{ag.user?.email}</td>
                  <td>{ag.assignedZone?.name || '—'}</td>
                  <td>
                    <button
                      onClick={() => toggleAgentAvailability(ag)}
                      style={{
                        width: 'auto', padding: '4px 10px', marginTop: 0, fontSize: 12,
                        background: ag.isAvailable ? '#16a34a' : '#dc2626',
                      }}
                    >
                      {ag.isAvailable ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td>
                    <select
                      value={ag.assignedZone?._id || ''}
                      onChange={(e) => assignAgentZone(ag._id, e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <option value="">Unassigned</option>
                      {zones.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
