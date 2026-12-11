import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProductProvider } from './context/ProductContext';
import { CartProvider } from './context/CartContext';

import StorefrontHeader from './components/StorefrontHeader';
import Footer from './components/Footer';
import WhatsAppFloat from './components/WhatsAppFloat';
import ProtectedRoute from './components/ProtectedRoute';
import RouteSeoManager from './components/RouteSeoManager';

import HomePage from './pages/HomePage';
import CategoriesPage from './pages/CategoriesPage';
import CategoryDetails from './pages/CategoryDetails';
import ProductDetailPage from './pages/ProductDetailPage';
import CollectionPage from './pages/CollectionPage';
import CartPage from './pages/CartPage';
import WishlistPage from './pages/WishlistPage';
import CheckoutPage from './pages/CheckoutPage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import AuthPage from './pages/AuthPage';
import PortalLoginPage from './pages/PortalLoginPage';
import AccountDashboard from './pages/AccountDashboard';
import VendorDashboard from './pages/VendorDashboard';
import Admin from './pages/Admin';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import PolicyPage from './pages/PolicyPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ProductProvider>
          <CartProvider>
            <ScrollToTop />
            <RouteSeoManager />
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
              <StorefrontHeader />
              <div style={{ flex: 1 }}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/category/:categorySlug" element={<CategoryDetails />} />
                  <Route path="/product/:productSlug" element={<ProductDetailPage />} />
                  <Route path="/collections/bestsellers" element={<CollectionPage mode="bestsellers" />} />
                  <Route path="/collections/new-arrivals" element={<CollectionPage mode="new-arrivals" />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route
                    path="/booking-confirmation/:bookingReference"
                    element={<BookingConfirmationPage />}
                  />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/account" element={<AccountDashboard />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/terms-and-conditions" element={<PolicyPage type="terms" />} />
                  <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
                  <Route path="/cancellation-and-refund-policy" element={<PolicyPage type="refund" />} />
                  <Route path="/shipping-service-delivery-policy" element={<PolicyPage type="shipping" />} />

                  {/* Private Portal Logins (not linked in public footer) */}
                  <Route path="/vendor/login" element={<PortalLoginPage portal="vendor" />} />
                  <Route path="/admin/login" element={<PortalLoginPage portal="admin" />} />

                  {/* Strictly Vendor-Only Portal (Admin cannot open Vendor Dashboard) */}
                  <Route
                    path="/vendor"
                    element={
                      <ProtectedRoute allowedRoles={['vendor']} loginPath="/vendor/login">
                        <VendorDashboard />
                      </ProtectedRoute>
                    }
                  />

                  {/* Strictly Admin-Only Dashboard (Vendor cannot open Admin Dashboard) */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['admin']} loginPath="/admin/login">
                        <Admin />
                      </ProtectedRoute>
                    }
                  />

                  {/* Fallback */}
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </div>
              <Footer />
              <WhatsAppFloat />
            </div>
          </CartProvider>
        </ProductProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
