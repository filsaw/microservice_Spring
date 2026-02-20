import { Link, useNavigate } from 'react-router-dom'
import { FiShoppingCart, FiUser, FiLogOut, FiMenu, FiX, FiPackage, FiGrid, FiList } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useState } from 'react'
import './Navbar.css'

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { totalItems } = useCart()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <FiShoppingCart className="brand-icon" />
          <span>E-Shop</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'active' : ''}`}>
          <Link to="/products" className="nav-link" onClick={() => setMenuOpen(false)}>
            <FiPackage /> Produits
          </Link>

          {isAdmin && (
            <div className="nav-dropdown">
              <span className="nav-link"><FiGrid /> Admin</span>
              <div className="dropdown-menu">
                <Link to="/admin/products" onClick={() => setMenuOpen(false)}>Gérer Produits</Link>
                <Link to="/admin/categories" onClick={() => setMenuOpen(false)}>Gérer Catégories</Link>
                <Link to="/admin/orders" onClick={() => setMenuOpen(false)}>Toutes les Commandes</Link>
              </div>
            </div>
          )}

          {isAuthenticated && (
            <>
              <Link to="/orders" className="nav-link" onClick={() => setMenuOpen(false)}>
                <FiList /> Commandes
              </Link>
              <Link to="/profile" className="nav-link" onClick={() => setMenuOpen(false)}>
                <FiUser /> Profil
              </Link>
            </>
          )}
        </div>

        <div className="navbar-actions">
          <Link to="/cart" className="cart-btn">
            <FiShoppingCart />
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </Link>

          {isAuthenticated ? (
            <div className="user-menu">
              <span className="user-name">{user?.prenom}</span>
              <button className="btn-icon" onClick={handleLogout} title="Déconnexion">
                <FiLogOut />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Connexion</Link>
          )}

          <button className="mobile-toggle" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
    </nav>
  )
}
