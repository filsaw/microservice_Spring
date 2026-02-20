import { useState, useEffect } from 'react'
import { FiPlus, FiTrash2, FiX, FiSave, FiGrid } from 'react-icons/fi'
import { categoryAPI } from '../../api/axios'
import { toast } from 'react-toastify'
import './Admin.css'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ nom: '', description: '' })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const { data } = await categoryAPI.getAll()
      setCategories(data)
    } catch (err) {
      toast.error('Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await categoryAPI.create(form)
      toast.success('Catégorie créée')
      setShowModal(false)
      setForm({ nom: '', description: '' })
      fetchCategories()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette catégorie ? Les produits associés seront détachés.')) return
    try {
      await categoryAPI.delete(id)
      toast.success('Catégorie supprimée')
      fetchCategories()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la suppression')
    }
  }

  if (loading) return <div className="spinner" />

  return (
    <div className="admin-page">
      <div className="container">
        <div className="admin-header">
          <h1><FiGrid /> Gérer les Catégories</h1>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus /> Nouvelle Catégorie
          </button>
        </div>

        {categories.length === 0 ? (
          <div className="empty-state">
            <FiGrid />
            <h3>Aucune catégorie</h3>
            <p>Créez votre première catégorie de produits</p>
          </div>
        ) : (
          <div className="categories-admin-grid">
            {categories.map(cat => (
              <div key={cat.id} className="category-admin-card">
                <div className="category-admin-info">
                  <h3>{cat.nom}</h3>
                  {cat.description && <p>{cat.description}</p>}
                  <span className="category-id">ID: #{cat.id}</span>
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)}>
                  <FiTrash2 />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content modal-small" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Nouvelle Catégorie</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><FiX /></button>
              </div>
              <form onSubmit={handleSubmit} className="modal-form">
                <div className="form-group">
                  <label>Nom *</label>
                  <input
                    value={form.nom}
                    onChange={(e) => setForm({ ...form, nom: e.target.value })}
                    placeholder="Nom de la catégorie"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Description optionnelle"
                    rows={3}
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                  <button type="submit" className="btn btn-primary"><FiSave /> Créer</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
