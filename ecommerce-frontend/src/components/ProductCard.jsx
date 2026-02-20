import { Link } from 'react-router-dom'
import { FiShoppingCart } from 'react-icons/fi'
import { useCart } from '../context/CartContext'
import { toast } from 'react-toastify'
import './ProductCard.css'

export default function ProductCard({ product }) {
  const { addToCart } = useCart()

  const handleAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addToCart(product, 1)
    toast.success(`${product.nom} ajouté au panier`)
  }

  return (
    <Link to={`/products/${product.id}`} className="product-card">
      <div className="product-image">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.nom} />
        ) : (
          <div className="product-placeholder">📦</div>
        )}
        {!product.disponible && <span className="out-of-stock">Rupture</span>}
      </div>
      <div className="product-info">
        {product.categorieNom && (
          <span className="product-category">{product.categorieNom}</span>
        )}
        <h3 className="product-name">{product.nom}</h3>
        <p className="product-desc">{product.description}</p>
        <div className="product-footer">
          <span className="product-price">{product.prix?.toFixed(2)} €</span>
          <button
            className="add-to-cart-btn"
            onClick={handleAdd}
            disabled={!product.disponible}
          >
            <FiShoppingCart />
          </button>
        </div>
      </div>
    </Link>
  )
}
