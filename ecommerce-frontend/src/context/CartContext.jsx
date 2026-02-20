import { createContext, useContext, useState, useEffect } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('cart')
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items))
  }, [items])

  const addToCart = (product, quantity = 1) => {
    setItems(prev => {
      const existing = prev.find(i => i.productId === product.id)
      if (existing) {
        return prev.map(i =>
          i.productId === product.id
            ? { ...i, quantite: i.quantite + quantity }
            : i
        )
      }
      return [...prev, {
        productId: product.id,
        productNom: product.nom,
        prixUnitaire: product.prix,
        quantite: quantity,
        imageUrl: product.imageUrl,
        stock: product.quantiteStock
      }]
    })
  }

  const removeFromCart = (productId) => {
    setItems(prev => prev.filter(i => i.productId !== productId))
  }

  const updateQuantity = (productId, quantite) => {
    if (quantite <= 0) {
      removeFromCart(productId)
      return
    }
    setItems(prev => prev.map(i =>
      i.productId === productId ? { ...i, quantite } : i
    ))
  }

  const clearCart = () => setItems([])

  const totalItems = items.reduce((sum, i) => sum + i.quantite, 0)
  const totalPrice = items.reduce((sum, i) => sum + i.prixUnitaire * i.quantite, 0)

  return (
    <CartContext.Provider value={{
      items, totalItems, totalPrice,
      addToCart, removeFromCart, updateQuantity, clearCart
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
