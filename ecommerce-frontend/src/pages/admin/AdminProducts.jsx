import { useState, useEffect } from 'react'
import { FiPlus, FiEdit3, FiTrash2, FiX, FiSave, FiPackage } from 'react-icons/fi'
import { productAPI, categoryAPI } from '../../api/axios'
import { toast } from 'react-toastify'
import './Admin.css'

const emptyProduct = {
  nom: '', description: '', prix: '', quantiteStock: '',
  imageUrl: '', categorieId: '', disponible: true
}

export default function AdminProducts() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyProduct)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        productAPI.getAll(),
        categoryAPI.getAll()
      ])
      setProducts(prodRes.data)
      setCategories(catRes.data)
    } catch (err) {
      toast.error('Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyProduct)
    setShowModal(true)
  }

  const openEdit = (product) => {
    setEditingId(product.id)
    setForm({
      nom: product.nom,
      description: product.description || '',
      prix: product.prix,
      quantiteStock: product.quantiteStock,
      imageUrl: product.imageUrl || '',
      categorieId: product.categorieId || '',
      disponible: product.disponible
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        prix: parseFloat(form.prix),
        quantiteStock: parseInt(form.quantiteStock),
        categorieId: form.categorieId ? parseInt(form.categorieId) : null,
      }

      if (editingId) {
        await productAPI.update(editingId, payload)
        toast.success('Produit mis à jour')
      } else {
        await productAPI.create(payload)
        toast.success('Produit créé')
      }
      setShowModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce produit ?')) return
    try {
      await productAPI.delete(id)
      toast.success('Produit supprimé')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la suppression')
    }
  }

  if (loading) return <div className="spinner" />

  return (
    <div className="admin-page">
      <div className="container">
        <div className="admin-header">
          <h1><FiPackage /> Gérer les Produits</h1>
          <button className="btn btn-primary" onClick={openCreate}>
            <FiPlus /> Nouveau Produit
          </button>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nom</th>
                <th>Catégorie</th>
                <th>Prix</th>
                <th>Stock</th>
                <th>Dispo.</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>#{p.id}</td>
                  <td className="product-name-cell">
                    <strong>{p.nom}</strong>
                  </td>
                  <td>{p.categorieNom || '—'}</td>
                  <td>{p.prix?.toFixed(2)} €</td>
                  <td>{p.quantiteStock}</td>
                  <td>
                    <span className={`badge ${p.disponible ? 'badge-success' : 'badge-danger'}`}>
                      {p.disponible ? 'Oui' : 'Non'}
                    </span>
                  </td>
                  <td>
                    <div className="action-btns">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>
                        <FiEdit3 />
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr><td colSpan="7" className="empty-cell">Aucun produit</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editingId ? 'Modifier le Produit' : 'Nouveau Produit'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}><FiX /></button>
              </div>
              <form onSubmit={handleSubmit} className="modal-form">
                <div className="form-group">
                  <label>Nom *</label>
                  <input name="nom" value={form.nom} onChange={handleChange} required />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
                </div>
                <div className="form-row-modal">
                  <div className="form-group">
                    <label>Prix (€) *</label>
                    <input type="number" name="prix" value={form.prix} onChange={handleChange} step="0.01" min="0" required />
                  </div>
                  <div className="form-group">
                    <label>Stock *</label>
                    <input type="number" name="quantiteStock" value={form.quantiteStock} onChange={handleChange} min="0" required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Catégorie</label>
                  <select name="categorieId" value={form.categorieId} onChange={handleChange}>
                    <option value="">Aucune catégorie</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.nom}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>URL Image</label>
                  <input name="imageUrl" value={form.imageUrl} onChange={handleChange} placeholder="https://..." />
                </div>
                <div className="form-group checkbox-group">
                  <label>
                    <input type="checkbox" name="disponible" checked={form.disponible} onChange={handleChange} />
                    Disponible à la vente
                  </label>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                  <button type="submit" className="btn btn-primary"><FiSave /> Enregistrer</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
