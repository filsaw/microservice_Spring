import { useState, useEffect } from 'react'
import { FiUser, FiMail, FiMapPin, FiPhone, FiEdit3, FiSave, FiX, FiShield } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { userAPI } from '../api/axios'
import { toast } from 'react-toastify'
import './Profile.css'

export default function Profile() {
  const { user, refreshProfile, isAdmin } = useAuth()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    nom: '', prenom: '', email: '',
    adresse: '', telephone: ''
  })

  useEffect(() => {
    if (user) {
      setForm({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        adresse: user.adresse || '',
        telephone: user.telephone || ''
      })
    }
  }, [user])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await userAPI.updateProfile(user.userId, form)
      await refreshProfile()
      toast.success('Profil mis à jour !')
      setEditing(false)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la mise à jour')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setForm({
      nom: user.nom || '',
      prenom: user.prenom || '',
      email: user.email || '',
      adresse: user.adresse || '',
      telephone: user.telephone || ''
    })
    setEditing(false)
  }

  return (
    <div className="profile-page">
      <div className="container">
        <h1>Mon Profil</h1>

        <div className="profile-card">
          <div className="profile-avatar">
            <div className="avatar-circle">
              {user?.prenom?.[0]}{user?.nom?.[0]}
            </div>
            <div className="avatar-info">
              <h2>{user?.prenom} {user?.nom}</h2>
              <span className={`badge ${isAdmin ? 'badge-warning' : 'badge-info'}`}>
                <FiShield /> {user?.role || 'CLIENT'}
              </span>
            </div>
          </div>

          {!editing && (
            <button className="btn btn-primary btn-sm edit-btn" onClick={() => setEditing(true)}>
              <FiEdit3 /> Modifier
            </button>
          )}
        </div>

        <div className="profile-details">
          {editing ? (
            <form onSubmit={handleSubmit} className="profile-form">
              <div className="form-row-profile">
                <div className="form-group">
                  <label><FiUser /> Nom</label>
                  <input
                    type="text" name="nom"
                    value={form.nom} onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label><FiUser /> Prénom</label>
                  <input
                    type="text" name="prenom"
                    value={form.prenom} onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label><FiMail /> Email</label>
                <input
                  type="email" name="email"
                  value={form.email} onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label><FiMapPin /> Adresse</label>
                <input
                  type="text" name="adresse"
                  value={form.adresse} onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label><FiPhone /> Téléphone</label>
                <input
                  type="tel" name="telephone"
                  value={form.telephone} onChange={handleChange}
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <FiSave /> {loading ? 'Enregistrement...' : 'Enregistrer'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                  <FiX /> Annuler
                </button>
              </div>
            </form>
          ) : (
            <div className="info-grid">
              <div className="info-item">
                <FiUser className="info-icon" />
                <div>
                  <span className="info-label">Nom complet</span>
                  <span className="info-value">{user?.prenom} {user?.nom}</span>
                </div>
              </div>
              <div className="info-item">
                <FiMail className="info-icon" />
                <div>
                  <span className="info-label">Email</span>
                  <span className="info-value">{user?.email}</span>
                </div>
              </div>
              <div className="info-item">
                <FiMapPin className="info-icon" />
                <div>
                  <span className="info-label">Adresse</span>
                  <span className="info-value">{user?.adresse || '—'}</span>
                </div>
              </div>
              <div className="info-item">
                <FiPhone className="info-icon" />
                <div>
                  <span className="info-label">Téléphone</span>
                  <span className="info-value">{user?.telephone || '—'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
