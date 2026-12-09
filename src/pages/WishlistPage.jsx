import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPriceINR } from '../config/businessConfig';

export default function WishlistPage() {
  const { wishlistItems, toggleWishlist, moveWishlistToCart } = useCart();

  return (
    <div className="section-block">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">Saved Wishlist</span>
            <h1 className="section-title">Your Favourite Decorations ({wishlistItems.length})</h1>
          </div>
          <Link to="/categories" className="btn btn-secondary btn-sm">
            Browse More Themes
          </Link>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="card-panel" style={{ textAlign: 'center', padding: 48, maxWidth: 620, margin: '0 auto' }}>
            <Heart size={42} color="#E11D74" style={{ margin: '0 auto 12px' }} />
            <h2 style={{ margin: '0 0 8px' }}>No Saved Decorations Yet</h2>
            <p style={{ color: 'var(--eze-muted)', marginBottom: 20 }}>
              Tap the heart icon on any decoration card to save it here for quick comparison and
              booking.
            </p>
            <Link to="/categories" className="btn btn-primary">
              Explore All 20 Categories
            </Link>
          </div>
        ) : (
          <div className="grid-4">
            {wishlistItems.map((item) => (
              <article key={item.id} className="product-card">
                <Link to={`/product/${item.slug}`} className="product-card__media">
                  <img src={item.image_url} alt={item.name} loading="lazy" />
                </Link>
                <div className="product-card__body">
                  <div className="product-card__crumb">
                    {item.category_name}
                    {item.subcategory_name ? ` • ${item.subcategory_name}` : ''}
                  </div>
                  <Link to={`/product/${item.slug}`}>
                    <h3 className="product-card__title">{item.name}</h3>
                  </Link>
                  <div className="product-card__price">{formatPriceINR(item.price)}</div>
                  <div className="product-card__actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => moveWishlistToCart(item)}
                    >
                      <ShoppingBag size={14} />
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleWishlist(item)}
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
