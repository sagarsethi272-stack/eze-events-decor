import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';
import { isEnquiryPrice } from '../config/businessConfig';

const CART_STORAGE_KEY = 'eze_guest_cart_v1';
const WISHLIST_STORAGE_KEY = 'eze_guest_wishlist_v1';

const CartContext = createContext(null);

function readStorage(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState(() => readStorage(CART_STORAGE_KEY, []));
  const [wishlistItems, setWishlistItems] = useState(() => readStorage(WISHLIST_STORAGE_KEY, []));

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  // Sync wishlist with Supabase when customer signs in
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user) {
      return;
    }

    let mounted = true;
    supabase
      .from('wishlists')
      .select('*')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!mounted || error || !Array.isArray(data)) return;
        const fromDb = data
          .map((row) => ({
            ...(row.product_snapshot || {}),
            id: row.product_id,
          }))
          .filter((item) => item.id);
        setWishlistItems(fromDb);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems));
      } catch {
        // ignore
      }
    }
  }, [wishlistItems, user]);

  const addToCart = useCallback((product, options = {}) => {
    if (!product) return;
    const quantity = Math.max(1, Number(options.quantity) || 1);
    setCartItems((prev) => {
      const existingIdx = prev.findIndex((item) => String(item.id) === String(product.id));
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + quantity,
          eventDate: options.eventDate || next[existingIdx].eventDate || '',
          eventTime: options.eventTime || next[existingIdx].eventTime || '',
        };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: Number(product.price) > 0 ? Number(product.price) : 0,
          image_url: product.image_url,
          category_slug: product.category_slug,
          category_name: product.category_name,
          subcategory_slug: product.subcategory_slug || '',
          subcategory_name: product.subcategory_name || '',
          quantity,
          eventDate: options.eventDate || '',
          eventTime: options.eventTime || '',
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId, deltaOrExact, isExact = false) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (String(item.id) !== String(productId)) return item;
          const nextQty = isExact ? Number(deltaOrExact) : item.quantity + Number(deltaOrExact);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCartItems((prev) => prev.filter((item) => String(item.id) !== String(productId)));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const isWishlisted = useCallback(
    (productId) => wishlistItems.some((item) => String(item.id) === String(productId)),
    [wishlistItems]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      if (!product) return;
      const exists = wishlistItems.some((item) => String(item.id) === String(product.id));

      if (exists) {
        setWishlistItems((prev) => prev.filter((item) => String(item.id) !== String(product.id)));
        if (isSupabaseConfigured && supabase && user) {
          await supabase
            .from('wishlists')
            .delete()
            .eq('customer_id', user.id)
            .eq('product_id', String(product.id));
        }
      } else {
        const snapshot = {
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: Number(product.price) > 0 ? Number(product.price) : 0,
          image_url: product.image_url,
          category_slug: product.category_slug,
          category_name: product.category_name,
          subcategory_slug: product.subcategory_slug || '',
          subcategory_name: product.subcategory_name || '',
        };
        setWishlistItems((prev) => [snapshot, ...prev]);
        if (isSupabaseConfigured && supabase && user) {
          await supabase.from('wishlists').upsert(
            {
              customer_id: user.id,
              product_id: String(product.id),
              product_snapshot: snapshot,
            },
            { onConflict: 'customer_id,product_id' }
          );
        }
      }
    },
    [wishlistItems, user]
  );

  const moveWishlistToCart = useCallback(
    (product) => {
      addToCart(product, { quantity: 1 });
      toggleWishlist(product);
    },
    [addToCart, toggleWishlist]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
    [cartItems]
  );

  const wishlistCount = wishlistItems.length;

  const subtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const p = Number(item.price) > 0 ? Number(item.price) : 0;
        return sum + p * (Number(item.quantity) || 1);
      }, 0),
    [cartItems]
  );

  const hasEnquiryItems = useMemo(
    () => cartItems.some((item) => isEnquiryPrice(item.price)),
    [cartItems]
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        wishlistItems,
        cartCount,
        wishlistCount,
        subtotal,
        total: subtotal,
        hasEnquiryItems,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        isWishlisted,
        toggleWishlist,
        moveWishlistToCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
