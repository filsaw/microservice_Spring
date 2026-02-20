import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowRight, FiShoppingBag, FiTruck, FiShield, FiHeadphones } from 'react-icons/fi'
import { productAPI, categoryAPI } from '../api/axios'
import ProductCard from '../components/ProductCard'
import './Home.css'

export default function Home() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, catRes] = await Promise.all([
          productAPI.getAll(),
          categoryAPI.getAll()
        ])
        setProducts(prodRes.data.slice(0, 8))
        setCategories(catRes.data)
      } catch (err) {
        console.error('Erreur chargement:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1>Bienvenue sur <span className="text-accent">E-Shop</span></h1>
          <p>Découvrez notre sélection de produits de qualité aux meilleurs prix. Livraison rapide et service client exceptionnel.</p>
          <div className="hero-actions">
            <Link to="/products" className="btn btn-primary btn-lg">
              <FiShoppingBag /> Voir les produits
            </Link>
            <Link to="/register" className="btn btn-secondary btn-lg">
              Créer un compte <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features">
        <div className="container">
          <div className="features-grid">
            <div className="feature-card">
              <FiTruck className="feature-icon" />
              <h3>Livraison rapide</h3>
              <p>Livraison en 24-48h partout en France</p>
            </div>
            <div className="feature-card">
              <FiShield className="feature-icon" />
              <h3>Paiement sécurisé</h3>
              <p>Transactions 100% sécurisées</p>
            </div>
            <div className="feature-card">
              <FiHeadphones className="feature-icon" />
              <h3>Support 24/7</h3>
              <p>Notre équipe est là pour vous aider</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header">
              <h2>Catégories</h2>
              <Link to="/products" className="see-all">Voir tout <FiArrowRight /></Link>
            </div>
            <div className="categories-grid">
              {categories.map(cat => (
                <Link
                  key={cat.id}
                  to={`/products?category=${cat.id}`}
                  className="category-card"
                >
                  <div className="category-icon">📦</div>
                  <h3>{cat.nom}</h3>
                  {cat.description && <p>{cat.description}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="section section-gray">
        <div className="container">
          <div className="section-header">
            <h2>Produits populaires</h2>
            <Link to="/products" className="see-all">Voir tout <FiArrowRight /></Link>
          </div>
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
              <FiShoppingBag />
              <h3>Aucun produit disponible</h3>
              <p>Revenez bientôt !</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
