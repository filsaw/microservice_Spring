import { Link } from 'react-router-dom'
import { FiGithub } from 'react-icons/fi'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-left">
          <span className="footer-brand">E-Shop</span>
          <span className="footer-copy">© 2026 — Plateforme E-Commerce Microservices</span>
        </div>
        <div className="footer-links">
          <Link to="/products">Produits</Link>
          <Link to="/orders">Commandes</Link>
          <a href="http://localhost:8761" target="_blank" rel="noopener noreferrer">Eureka</a>
          <a href="http://localhost:15672" target="_blank" rel="noopener noreferrer">RabbitMQ</a>
        </div>
      </div>
    </footer>
  )
}
