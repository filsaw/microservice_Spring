import { Link, useNavigate } from 'react-router-dom'
import { FiTrash2, FiMinus, FiPlus, FiShoppingBag, FiArrowRight } from 'react-icons/fi'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { orderAPI } from '../api/axios'
import { toast } from 'react-toastify'
import { useState } from 'react'
import './Cart.css'

export default function Cart() {
  const { items, totalPrice, updateQuantity, removeFromCart, clearCart } = useCart()
  const { isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [ordering, setOrdering] = useState(false)

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      toast.info('Veuillez vous connecter pour passer commande')
      navigate('/login')
      return
    }

    setOrdering(true)
    try {
      const orderData = {
        userId: user.userId,
        items: items.map(item => ({
          productId: item.productId,
          productNom: item.productNom,
          quantite: item.quantite,
          prixUnitaire: item.prixUnitaire
        }))
      }
      const { data } = await orderAPI.create(orderData)
      clearCart()
      toast.success(`Commande #${data.id} créée avec succès !`)
      navigate('/orders')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la commande')
    } finally {
      setOrdering(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="empty-state">
            <FiShoppingBag />
            <h3>Votre panier est vide</h3>
            <p>Parcourez nos produits et ajoutez vos favoris !</p>
            <Link to="/products" className="btn btn-primary" style={{ marginTop: 16 }}>
              Voir les produits
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="container">
        <h1>Mon Panier</h1>

        <div className="cart-layout">
          <div className="cart-items">
            {items.map(item => (
              <div key={item.productId} className="cart-item">
                <div className="cart-item-image">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.productNom} />
                  ) : (
                    <div className="cart-item-placeholder">📦</div>
                  )}
                </div>

                <div className="cart-item-info">
                  <Link to={`/products/${item.productId}`} className="cart-item-name">
                    {item.productNom}
                  </Link>
                  <span className="cart-item-price">{item.prixUnitaire.toFixed(2)} € / unité</span>
                </div>

                <div className="cart-item-quantity">
                  <button
                    className="qty-btn"
                    onClick={() => updateQuantity(item.productId, item.quantite - 1)}
                  >
                    <FiMinus />
                  </button>
                  <span className="qty-value">{item.quantite}</span>
                  <button
                    className="qty-btn"
                    onClick={() => updateQuantity(item.productId, item.quantite + 1)}
                    disabled={item.stock && item.quantite >= item.stock}
                  >
                    <FiPlus />
                  </button>
                </div>

                <div className="cart-item-total">
                  {(item.prixUnitaire * item.quantite).toFixed(2)} €
                </div>

                <button
                  className="cart-item-remove"
                  onClick={() => removeFromCart(item.productId)}
                  title="Supprimer"
                >
                  <FiTrash2 />
                </button>
              </div>
            ))}
          </div>

          <div className="cart-summary">
            <h3>Récapitulatif</h3>
            <div className="summary-lines">
              {items.map(item => (
                <div key={item.productId} className="summary-line">
                  <span>{item.productNom} × {item.quantite}</span>
                  <span>{(item.prixUnitaire * item.quantite).toFixed(2)} €</span>
                </div>
              ))}
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>{totalPrice.toFixed(2)} €</span>
            </div>

            <button
              className="btn btn-primary btn-lg checkout-btn"
              onClick={handleCheckout}
              disabled={ordering}
            >
              {ordering ? 'Commande en cours...' : (
                <><FiArrowRight /> Passer la commande</>
              )}
            </button>

            <button className="btn btn-secondary clear-cart-btn" onClick={clearCart}>
              Vider le panier
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
