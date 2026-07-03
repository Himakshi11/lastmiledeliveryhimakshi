import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="navbar">
      <div>
        <Link to="/"><strong>📦 Last Mile</strong></Link>
        {user && (
          <>
            <Link to="/orders" style={{ marginLeft: 20 }}>My Orders</Link>
            {user.role === 'agent' && <Link to="/agent">My Dashboard</Link>}
            {user.role === 'customer' && <Link to="/new-order">New Order</Link>}
            {user.role === 'admin' && <Link to="/admin">Admin Panel</Link>}
          </>
        )}
      </div>
      <div>
        {user ? (
          <>
            <span style={{ marginRight: 12, fontSize: 13 }}>{user.name} ({user.role})</span>
            <button onClick={handleLogout} style={{ width: 'auto', padding: '6px 12px' }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </div>
  );
}
