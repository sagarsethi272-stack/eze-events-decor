import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, CalendarCheck2, Eye } from 'lucide-react';
import { formatPriceINR } from '../config/businessConfig';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist, addToCart } = useCart();
  const navigate = useNavigate();

  if (!product) return null;
  const wishlisted = isWishlisted(product.id);

  const handleBookNow = () => {
    addToCart(product, { quantity: 1 });
    navigate('/checkout');
  };

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              if (e.currentTarget.dataset.fallbackApplied) return;
              e.currentTarget.dataset.fallbackApplied = '1';
              e.currentTarget.src =
                product.fallback_image_url || '/images/hero-royal-celebration.jpg';
            }}
          />
        </Link>

        {product.badge && <span className="product-card__badge">{product.badge}</span>}

        <button
          type="button"
          className={`product-card__wish ${wishlisted ? 'active' : ''}`}
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          title={wishlisted ? 'Saved in wishlist' : 'Save to wishlist'}
        >
          <Heart size={18} fill={wishlisted ? '#E11D74' : 'none'} />
        </button>
      </div>

      <div className="product-card__body">
        <div className="product-card__crumb">
          {product.category_name}
          {product.subcategory_name ? ` • ${product.subcategory_name}` : ''}
        </div>

        <Link to={`/product/${product.slug}`}>
          <h3 className="product-card__title">{product.name}</h3>
        </Link>

        <div className="product-card__price">{formatPriceINR(product.price)}</div>

        <div className="product-card__actions">
          <Link to={`/product/${product.slug}`} className="btn btn-secondary btn-sm">
            <Eye size={14} />
            View Details
          </Link>
          <button type="button" onClick={handleBookNow} className="btn btn-primary btn-sm">
            <CalendarCheck2 size={14} />
            Book Now
          </button>
        </div>
      </div>
    </article>
  );
}
