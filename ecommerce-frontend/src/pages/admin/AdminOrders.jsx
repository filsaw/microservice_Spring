import { useState, useEffect } from 'react'
import { FiList, FiClock, FiTruck, FiCheck, FiXCircle, FiChevronDown, FiChevronUp, FiFileText, FiUser, FiMail, FiPhone } from 'react-icons/fi'
import { orderAPI, userAPI } from '../../api/axios'
import { toast } from 'react-toastify'
import './Admin.css'

const STATUS_CONFIG = {
  EN_ATTENTE: { label: 'En attente', badge: 'badge-warning', icon: <FiClock /> },
  PAYEE: { label: 'Payée', badge: 'badge-info', icon: <FiCheck /> },
  EN_COURS: { label: 'En cours', badge: 'badge-info', icon: <FiTruck /> },
  LIVREE: { label: 'Livrée', badge: 'badge-success', icon: <FiCheck /> },
  ANNULEE: { label: 'Annulée', badge: 'badge-danger', icon: <FiXCircle /> },
}

const STATUS_OPTIONS = ['EN_ATTENTE', 'PAYEE', 'EN_COURS', 'LIVREE', 'ANNULEE']

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState({})
  const [loading, setLoading] = useState(true)
  const [expandedOrder, setExpandedOrder] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [ordersRes, usersRes] = await Promise.all([
        orderAPI.getAll(),
        userAPI.getAllUsers()
      ])
      setOrders(Array.isArray(ordersRes.data) ? ordersRes.data.sort((a, b) => b.id - a.id) : [])
      // Build a map of userId -> user for quick lookup
      const usersMap = {}
      if (Array.isArray(usersRes.data)) {
        usersRes.data.forEach(u => { usersMap[u.id] = u })
      }
      setUsers(usersMap)
    } catch (err) {
      toast.error('Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await orderAPI.updateStatus(orderId, newStatus)
      toast.success(`Statut mis à jour: ${STATUS_CONFIG[newStatus].label}`)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  const handleGenerateReport = async () => {
    try {
      await orderAPI.generateReport()
      toast.success('Rapport de revenus généré (Spring Batch)')
    } catch (err) {
      toast.error('Erreur lors de la génération du rapport')
    }
  }

  const filteredOrders = statusFilter
    ? orders.filter(o => o.statut === statusFilter)
    : orders

  if (loading) return <div className="spinner" />

  return (
    <div className="admin-page">
      <div className="container">
        <div className="admin-header">
          <h1><FiList /> Toutes les Commandes</h1>
          <button className="btn btn-success" onClick={handleGenerateReport}>
            <FiFileText /> Rapport Revenus
          </button>
        </div>

        {/* Stats */}
        <div className="admin-stats">
          <div className="stat-card" onClick={() => setStatusFilter('')}>
            <span className="stat-number">{orders.length}</span>
            <span className="stat-label">Total</span>
          </div>
          {STATUS_OPTIONS.map(s => (
            <div
              key={s}
              className={`stat-card ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(statusFilter === s ? '' : s)}
            >
              <span className="stat-number">
                {orders.filter(o => o.statut === s).length}
              </span>
              <span className="stat-label">{STATUS_CONFIG[s].label}</span>
            </div>
          ))}
        </div>

        {/* Orders */}
        <div className="orders-admin-list">
          {filteredOrders.map(order => {
            const status = STATUS_CONFIG[order.statut] || STATUS_CONFIG.EN_ATTENTE
            const isExpanded = expandedOrder === order.id
            const orderUser = users[order.userId]

            return (
              <div key={order.id} className="order-admin-card">
                <div className="order-admin-header" onClick={() => setExpandedOrder(isExpanded ? null : order.id)}>
                  <div className="order-admin-main">
                    <span className="order-admin-id">#{order.id}</span>
                    <span className={`badge ${status.badge}`}>
                      {status.icon} {status.label}
                    </span>
                    <span className="order-admin-user">
                      <FiUser /> {orderUser ? `${orderUser.prenom} ${orderUser.nom}` : `User #${order.userId}`}
                    </span>
                  </div>
                  <div className="order-admin-meta">
                    <span className="order-admin-date">
                      {order.dateCommande ? new Date(order.dateCommande).toLocaleDateString('fr-FR') : '—'}
                    </span>
                    <span className="order-admin-amount">{order.montantTotal?.toFixed(2)} €</span>
                    {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="order-admin-details">
                    {orderUser && (
                      <div className="order-user-info" style={{ display: 'flex', gap: '1.5rem', padding: '0.75rem 0', marginBottom: '0.75rem', borderBottom: '1px solid #eee', flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <FiUser /> {orderUser.prenom} {orderUser.nom}
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <FiMail /> {orderUser.email}
                        </span>
                        {orderUser.telephone && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <FiPhone /> {orderUser.telephone}
                          </span>
                        )}
                      </div>
                    )}
                    <table className="admin-table compact">
                      <thead>
                        <tr>
                          <th>Produit</th>
                          <th>Qté</th>
                          <th>Prix Unit.</th>
                          <th>Sous-total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items?.map((line, idx) => (
                          <tr key={idx}>
                            <td>{line.productNom || `Produit #${line.productId}`}</td>
                            <td>{line.quantite}</td>
                            <td>{line.prixUnitaire?.toFixed(2)} €</td>
                            <td><strong>{(line.quantite * line.prixUnitaire).toFixed(2)} €</strong></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="order-admin-actions">
                      <label>Changer le statut :</label>
                      <select
                        value={order.statut}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        {STATUS_OPTIONS.map(s => (
                          <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {filteredOrders.length === 0 && (
            <div className="empty-state">
              <FiList />
              <h3>Aucune commande</h3>
              <p>{statusFilter ? 'Aucune commande avec ce statut' : 'Aucune commande enregistrée'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
