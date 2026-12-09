import React from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductContext';
import ProductCard from '../components/ProductCard';

export default function CollectionPage({ mode = 'bestsellers' }) {
  const { availableProducts } = useProducts();

  const isNew = mode === 'new-arrivals';
  const items = isNew
    ? availableProducts.filter((p) => p.is_new_arrival)
    : availableProducts.filter((p) => p.is_bestseller);

  return (
    <div className="section-block">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="section-eyebrow">{isNew ? 'New Arrivals' : 'Bestsellers'}</span>
            <h1 className="section-title">
              {isNew ? 'Latest Indian Celebration Setups' : 'Bestselling Decorations'}
            </h1>
            <p className="section-subtitle">
              {isNew
                ? 'Freshly crafted birthday, proposal, engagement, and festive balloon installations.'
                : 'Our most-requested setups across Berhampur, Odisha, and Kolkata.'}
            </p>
          </div>
          <Link to="/categories" className="btn btn-secondary btn-sm">
            Browse All 20 Categories
          </Link>
        </div>

        <div className="grid-4">
          {items.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>
    </div>
  );
}
