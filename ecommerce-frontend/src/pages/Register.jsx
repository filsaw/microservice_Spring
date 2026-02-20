import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FiUserPlus, FiUser, FiMail, FiLock, FiMapPin, FiPhone } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { toast } from 'react-toastify'
import './Auth.css'

export default function Register() {
  const [form, setForm] = useState({
    nom: '', prenom: '', email: '',
    motDePasse: '', adresse: '', telephone: ''
  })
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      toast.success('Compte créé avec succès !')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'inscription')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <FiUserPlus className="auth-icon" />
          <h2>Créer un compte</h2>
          <p>Rejoignez notre boutique en ligne</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-row">
            <div className="form-group">
              <label><FiUser /> Nom</label>
              <input
                type="text" name="nom"
                value={form.nom} onChange={handleChange}
                placeholder="Votre nom" required
              />
            </div>
            <div className="form-group">
              <label><FiUser /> Prénom</label>
              <input
                type="text" name="prenom"
                value={form.prenom} onChange={handleChange}
                placeholder="Votre prénom" required
              />
            </div>
          </div>

          <div className="form-group">
            <label><FiMail /> Email</label>
            <input
              type="email" name="email"
              value={form.email} onChange={handleChange}
              placeholder="votre@email.com" required
            />
          </div>

          <div className="form-group">
            <label><FiLock /> Mot de passe</label>
            <input
              type="password" name="motDePasse"
              value={form.motDePasse} onChange={handleChange}
              placeholder="Minimum 6 caractères" required minLength={6}
            />
          </div>

          <div className="form-group">
            <label><FiMapPin /> Adresse</label>
            <input
              type="text" name="adresse"
              value={form.adresse} onChange={handleChange}
              placeholder="Votre adresse complète"
            />
          </div>

          <div className="form-group">
            <label><FiPhone /> Téléphone</label>
            <input
              type="tel" name="telephone"
              value={form.telephone} onChange={handleChange}
              placeholder="06 12 34 56 78"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg auth-btn" disabled={loading}>
            {loading ? 'Création...' : 'Créer mon compte'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Déjà un compte ? <Link to="/login">Se connecter</Link></p>
        </div>
      </div>
    </div>
  )
}
