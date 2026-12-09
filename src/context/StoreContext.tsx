import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { apiFetch, setCustomerIdToken } from '../lib/api';
import { auth, googleAuthProvider } from '../lib/firebase';
import type { CartState, Product, StorefrontData } from '../types';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

interface StoreContextValue {
  storefront: StorefrontData | undefined;
  isLoadingStorefront: boolean;
  cart: CartState | undefined;
  wishlistIds: number[];
  wishlistProducts: Product[];
  addToCart: (params: {
    productId: number;
    variantId?: number;
    quantity?: number;
  }) => Promise<void>;
  updateCartQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeCartItem: (cartItemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<void>;
  refreshCartAndStorefront: () => Promise<void>;
  customerUser: User | null;
  signInCustomer: () => Promise<void>;
  signOutCustomer: () => Promise<void>;
  toast: (text: string, type?: 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [customerUser, setCustomerUser] = useState<User | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = (text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCustomerUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          setCustomerIdToken(token);
        } catch {
          setCustomerIdToken(null);
        }
      } else {
        setCustomerIdToken(null);
      }
    });
    return () => unsub();
  }, []);

  const { data: storefront, isLoading: isLoadingStorefront } = useQuery({
    queryKey: ['storefront'],
    queryFn: () => apiFetch<StorefrontData>('/api/storefront'),
    staleTime: 30_000,
  });

  // Update dynamic favicon if admin uploaded one
  useEffect(() => {
    if (storefront?.branding?.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = storefront.branding.faviconUrl;
    }
  }, [storefront?.branding?.faviconUrl]);

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: () => apiFetch<CartState>('/api/cart'),
  });

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () =>
      apiFetch<{ productIds: number[]; products: Product[] }>('/api/wishlist'),
  });

  const addCartMutation = useMutation({
    mutationFn: (payload: {
      productId: number;
      variantId?: number;
      quantity?: number;
    }) =>
      apiFetch<CartState>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart'], nextCart);
      toast('পণ্যটি কার্টে যোগ করা হয়েছে');
    },
    onError: (err: Error) => {
      toast(err.message || 'কার্টে যোগ করতে সমস্যা হয়েছে', 'error');
    },
  });

  const updateQtyMutation = useMutation({
    mutationFn: ({
      cartItemId,
      quantity,
    }: {
      cartItemId: number;
      quantity: number;
    }) =>
      apiFetch<CartState>(`/api/cart/items/${cartItemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart'], nextCart);
    },
    onError: (err: Error) => {
      toast(err.message, 'error');
    },
  });

  const removeCartMutation = useMutation({
    mutationFn: (cartItemId: number) =>
      apiFetch<CartState>(`/api/cart/items/${cartItemId}`, {
        method: 'DELETE',
      }),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart'], nextCart);
      toast('পণ্যটি কার্ট থেকে সরানো হয়েছে');
    },
  });

  const toggleWishlistMutation = useMutation({
    mutationFn: (productId: number) =>
      apiFetch<{ wishlisted: boolean; productIds: number[] }>(
        '/api/wishlist/toggle',
        {
          method: 'POST',
          body: JSON.stringify({ productId }),
        }
      ),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast(
        res.wishlisted
          ? 'পছন্দের তালিকায় যোগ করা হয়েছে'
          : 'পছন্দের তালিকা থেকে সরানো হয়েছে'
      );
    },
  });

  const signInCustomer = async () => {
    const result = await signInWithPopup(auth, googleAuthProvider);
    const token = await result.user.getIdToken();
    setCustomerIdToken(token);
    queryClient.invalidateQueries({ queryKey: ['account'] });
    toast('সফলভাবে সাইন ইন সম্পন্ন হয়েছে');
  };

  const signOutCustomer = async () => {
    await signOut(auth);
    setCustomerIdToken(null);
    queryClient.invalidateQueries({ queryKey: ['account'] });
    toast('সাইন আউট সম্পন্ন হয়েছে');
  };

  const refreshCartAndStorefront = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['cart'] }),
      queryClient.invalidateQueries({ queryKey: ['storefront'] }),
      queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
    ]);
  };

  return (
    <StoreContext.Provider
      value={{
        storefront,
        isLoadingStorefront,
        cart,
        wishlistIds: wishlistData?.productIds || [],
        wishlistProducts: wishlistData?.products || [],
        addToCart: async (params) => {
          await addCartMutation.mutateAsync(params);
        },
        updateCartQuantity: async (cartItemId, quantity) => {
          await updateQtyMutation.mutateAsync({ cartItemId, quantity });
        },
        removeCartItem: async (cartItemId) => {
          await removeCartMutation.mutateAsync(cartItemId);
        },
        toggleWishlist: async (productId) => {
          await toggleWishlistMutation.mutateAsync(productId);
        },
        refreshCartAndStorefront,
        customerUser,
        signInCustomer,
        signOutCustomer,
        toast,
      }}
    >
      {children}
      {/* Accessible Non-Blocking Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-xs w-full"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              t.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : 'bg-[#173568] text-white border-[#10264D]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
