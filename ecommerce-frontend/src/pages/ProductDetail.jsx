import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FiShoppingCart, FiMinus, FiPlus, FiArrowLeft, FiPackage } from 'react-icons/fi'
import { productAPI } from '../api/axios'
import { useCart } from '../context/CartContext'
import { toast } from 'react-toastify'
import './ProductDetail.css'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await productAPI.getById(id)
        setProduct(data)
      } catch (err) {
        toast.error('Produit introuvable')
        navigate('/products')
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id])

  const handleAddToCart = () => {
    addToCart(product, quantity)
    toast.success(`${quantity}x ${product.nom} ajouté au panier`)
  }

  if (loading) return <div className="spinner" />

  if (!product) return null

  return (
    <div className="product-detail">
      <div className="container">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <FiArrowLeft /> Retour
        </button>

        <div className="detail-grid">
          <div className="detail-image">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.nom} />
            ) : (
              <div className="detail-placeholder">
                <FiPackage />
              </div>
            )}
          </div>

          <div className="detail-info">
            {product.categorieNom && (
              <span className="badge badge-info">{product.categorieNom}</span>
            )}

            <h1>{product.nom}</h1>

            <p className="detail-description">{product.description}</p>

            <div className="detail-price">{product.prix?.toFixed(2)} €</div>

            <div className="detail-stock">
              {product.disponible ? (
                <span className="stock-available">
                  ✓ En stock ({product.quantiteStock} disponibles)
                </span>
              ) : (
                <span className="stock-unavailable">✗ Rupture de stock</span>
              )}
            </div>

            {product.disponible && (
              <div className="detail-actions">
                <div className="quantity-selector">
                  <button
                    className="qty-btn"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                  >
                    <FiMinus />
                  </button>
                  <span className="qty-value">{quantity}</span>
                  <button
                    className="qty-btn"
                    onClick={() => setQuantity(Math.min(product.quantiteStock, quantity + 1))}
                    disabled={quantity >= product.quantiteStock}
                  >
                    <FiPlus />
                  </button>
                </div>

                <button className="btn btn-primary btn-lg" onClick={handleAddToCart}>
                  <FiShoppingCart /> Ajouter au panier
                </button>
              </div>
            )}

            <div className="detail-meta">
              <div className="meta-item">
                <span className="meta-label">Référence</span>
                <span className="meta-value">#{product.id}</span>
              </div>
              {product.categorieNom && (
                <div className="meta-item">
                  <span className="meta-label">Catégorie</span>
                  <span className="meta-value">{product.categorieNom}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
