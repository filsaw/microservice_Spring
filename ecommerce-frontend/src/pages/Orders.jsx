import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiPackage, FiClock, FiTruck, FiCheck, FiXCircle, FiChevronDown, FiChevronUp } from 'react-icons/fi'
import { orderAPI } from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { toast } from 'react-toastify'
import './Orders.css'

const STATUS_CONFIG = {
  EN_ATTENTE: { label: 'En attente', badge: 'badge-warning', icon: <FiClock /> },
  PAYEE: { label: 'Payée', badge: 'badge-info', icon: <FiCheck /> },
  EN_COURS: { label: 'En cours', badge: 'badge-info', icon: <FiTruck /> },
  LIVREE: { label: 'Livrée', badge: 'badge-success', icon: <FiCheck /> },
  ANNULEE: { label: 'Annulée', badge: 'badge-danger', icon: <FiXCircle /> },
}

export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedOrder, setExpandedOrder] = useState(null)

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      const { data } = await orderAPI.getUserOrders(user.userId)
      setOrders(Array.isArray(data) ? data.sort((a, b) => b.id - a.id) : [])
    } catch (err) {
      console.error('Erreur:', err)
      toast.error('Erreur lors du chargement des commandes')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (orderId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette commande ?')) return
    try {
      await orderAPI.cancel(orderId)
      toast.success('Commande annulée')
      fetchOrders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'annulation')
    }
  }

  const toggleExpand = (orderId) => {
    setExpandedOrder(expandedOrder === orderId ? null : orderId)
  }

  if (loading) return <div className="spinner" />

  return (
    <div className="orders-page">
      <div className="container">
        <h1>Mes Commandes</h1>

        {orders.length === 0 ? (
          <div className="empty-state">
            <FiPackage />
            <h3>Aucune commande</h3>
            <p>Vous n'avez pas encore passé de commande</p>
            <Link to="/products" className="btn btn-primary" style={{ marginTop: 16 }}>
              Découvrir les produits
            </Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map(order => {
              const status = STATUS_CONFIG[order.statut] || STATUS_CONFIG.EN_ATTENTE
              const isExpanded = expandedOrder === order.id

              return (
                <div key={order.id} className="order-card">
                  <div className="order-header" onClick={() => toggleExpand(order.id)}>
                    <div className="order-main-info">
                      <span className="order-id">Commande #{order.id}</span>
                      <span className={`badge ${status.badge}`}>
                        {status.icon} {status.label}
                      </span>
                    </div>
                    <div className="order-meta">
                      <span className="order-date">
                        {order.dateCommande ? new Date(order.dateCommande).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'long', year: 'numeric'
                        }) : '—'}
                      </span>
                      <span className="order-total">{order.montantTotal?.toFixed(2)} €</span>
                      {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="order-details">
                      <table className="order-items-table">
                        <thead>
                          <tr>
                            <th>Produit</th>
                            <th>Quantité</th>
                            <th>Prix unitaire</th>
                            <th>Sous-total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items?.map((line, idx) => (
                            <tr key={idx}>
                              <td>
                                <Link to={`/products/${line.productId}`} className="item-link">
                                  {line.productNom || `Produit #${line.productId}`}
                                </Link>
                              </td>
                              <td>{line.quantite}</td>
                              <td>{line.prixUnitaire?.toFixed(2)} €</td>
                              <td className="subtotal">
                                {(line.quantite * line.prixUnitaire).toFixed(2)} €
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="order-footer">
                        <div className="order-total-row">
                          <strong>Total :</strong>
                          <strong>{order.montantTotal?.toFixed(2)} €</strong>
                        </div>

                        {order.statut === 'EN_ATTENTE' && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={(e) => { e.stopPropagation(); handleCancel(order.id) }}
                          >
                            <FiXCircle /> Annuler la commande
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
