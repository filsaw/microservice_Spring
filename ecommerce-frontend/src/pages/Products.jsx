import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FiSearch, FiFilter, FiX } from 'react-icons/fi'
import { productAPI, categoryAPI } from '../api/axios'
import ProductCard from '../components/ProductCard'
import './Products.css'

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    categoryAPI.getAll()
      .then(res => setCategories(res.data))
      .catch(console.error)
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [selectedCategory])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      let res
      if (selectedCategory || priceRange.min || priceRange.max) {
        res = await productAPI.filter({
          categorieId: selectedCategory || undefined,
          prixMin: priceRange.min || undefined,
          prixMax: priceRange.max || undefined,
        })
      } else {
        res = await productAPI.getAll()
      }
      setProducts(res.data)
    } catch (err) {
      console.error('Erreur:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!search.trim()) {
      fetchProducts()
      return
    }
    setLoading(true)
    try {
      const res = await productAPI.search(search.trim())
      setProducts(res.data)
    } catch (err) {
      console.error('Erreur recherche:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterSubmit = (e) => {
    e.preventDefault()
    fetchProducts()
    setShowFilters(false)
  }

  const clearFilters = () => {
    setSelectedCategory('')
    setPriceRange({ min: '', max: '' })
    setSearch('')
    setSearchParams({})
  }

  const hasActiveFilters = selectedCategory || priceRange.min || priceRange.max || search

  return (
    <div className="products-page">
      <div className="container">
        <div className="products-header">
          <h1>Nos Produits</h1>
          <p>{products.length} produit{products.length !== 1 ? 's' : ''} trouvé{products.length !== 1 ? 's' : ''}</p>
        </div>

        {/* Search & Filter Bar */}
        <div className="search-bar">
          <form onSubmit={handleSearch} className="search-form">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">Rechercher</button>
          </form>
          <button
            className={`btn btn-secondary filter-toggle ${showFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <FiFilter /> Filtres
          </button>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <form className="filters-panel" onSubmit={handleFilterSubmit}>
            <div className="filter-group">
              <label>Catégorie</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">Toutes les catégories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.nom}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label>Prix minimum (€)</label>
              <input
                type="number" min="0" step="0.01"
                value={priceRange.min}
                onChange={(e) => setPriceRange({ ...priceRange, min: e.target.value })}
                placeholder="0"
              />
            </div>

            <div className="filter-group">
              <label>Prix maximum (€)</label>
              <input
                type="number" min="0" step="0.01"
                value={priceRange.max}
                onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value })}
                placeholder="1000"
              />
            </div>

            <div className="filter-actions">
              <button type="submit" className="btn btn-primary btn-sm">Appliquer</button>
              {hasActiveFilters && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                  <FiX /> Réinitialiser
                </button>
              )}
            </div>
          </form>
        )}

        {/* Active Filters Tags */}
        {hasActiveFilters && (
          <div className="active-filters">
            {search && (
              <span className="filter-tag">
                Recherche: "{search}" <FiX onClick={() => { setSearch(''); fetchProducts() }} />
              </span>
            )}
            {selectedCategory && (
              <span className="filter-tag">
                Catégorie: {categories.find(c => c.id == selectedCategory)?.nom}
                <FiX onClick={() => setSelectedCategory('')} />
              </span>
            )}
            {priceRange.min && (
              <span className="filter-tag">
                Min: {priceRange.min}€ <FiX onClick={() => setPriceRange({ ...priceRange, min: '' })} />
              </span>
            )}
            {priceRange.max && (
              <span className="filter-tag">
                Max: {priceRange.max}€ <FiX onClick={() => setPriceRange({ ...priceRange, max: '' })} />
              </span>
            )}
          </div>
        )}

        {/* Products Grid */}
        {loading ? (
          <div className="spinner" />
        ) : products.length > 0 ? (
          <div className="products-grid">
            {products.map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <FiSearch />
            <h3>Aucun produit trouvé</h3>
            <p>Essayez de modifier vos critères de recherche</p>
            {hasActiveFilters && (
              <button className="btn btn-primary" onClick={clearFilters} style={{ marginTop: 16 }}>
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
