import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { sendWaiting } from '../api/cloud';
import * as accounts from '../auth/accounts';

const AppContext = createContext(null);
const EMPTY_HOME = { restaurant: null, featured: [], offers: [], categories: [], timeSlots: [] };

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [cart, setCart] = useState([]);
  const [promoCode, setPromoCode] = useState('');
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [homeData, setHomeData] = useState(EMPTY_HOME);

  const accountPhone = user?.phone || 'guest';

  useEffect(() => {
    Promise.all([api.getHome().then(setHomeData), accounts.restoreSession().then(setUser)])
      .catch(() => {})
      .finally(() => { setBooting(false); sendWaiting(); });
  }, []);

  const loadReservations = useCallback(async () => {
    const res = await api.getReservations(accountPhone);
    setReservations(res.reservations);
  }, [accountPhone]);

  useEffect(() => {
    if (!user) { setFavoriteIds([]); setReservations([]); return; }
    api.getFavorites(accountPhone).then((r) => setFavoriteIds(r.favoriteIds || [])).catch(() => {});
    loadReservations().catch(() => {});
  }, [user, accountPhone, loadReservations]);

  const addToCart = (item, quantity = 1) => setCart((prev) => {
    const existing = prev.find((c) => c.id === item.id);
    if (existing) return prev.map((c) => (c.id === item.id ? { ...c, quantity: Math.min(20, c.quantity + quantity) } : c));
    return [...prev, { ...item, quantity }];
  });

  const updateCartQuantity = (itemId, delta) => setCart((prev) => prev
    .map((c) => (c.id === itemId ? { ...c, quantity: Math.min(20, c.quantity + delta) } : c))
    .filter((c) => c.quantity > 0));

  const clearCart = () => { setCart([]); setPromoCode(''); };

  const toggleFavorite = async (menuItemId) => {
    const res = await api.toggleFavorite(accountPhone, menuItemId);
    setFavoriteIds(res.favoriteIds || []);
    return res.isFavorite;
  };

  const auth = useMemo(() => ({
    logIn: async (f) => setUser(await accounts.logIn(f)),
    signUp: async (f) => setUser(await accounts.signUp(f)),
    startSample: async () => setUser(await accounts.startSample()),
    startGuest: async () => setUser(await accounts.startGuest()),
    logOut: async () => { await accounts.logOut(); setCart([]); setPromoCode(''); setUser(null); }
  }), []);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <AppContext.Provider value={{
      user, booting, auth, accountPhone,
      contactName: user && !user.guest ? user.name : '', contactPhone: user && !user.guest ? user.phone : '',
      cart, cartCount, cartSubtotal, addToCart, updateCartQuantity, clearCart, promoCode, setPromoCode,
      favoriteIds, toggleFavorite, reservations, loadReservations, homeData
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
