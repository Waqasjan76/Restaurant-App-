import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';

import { AppProvider, useApp } from './src/context/AppContext';
import { UIProvider, useUI } from './src/context/UIContext';
import { Icon, T } from './src/components/UI';
import { C, F, rs } from './src/theme';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import MenuScreen from './src/screens/MenuScreen';
import OrderScreen from './src/screens/OrderScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ContactScreen from './src/screens/ContactScreen';
import DetailsScreen from './src/screens/DetailsScreen';
import ReserveScreen from './src/screens/ReserveScreen';
import SecurityScreen from './src/screens/SecurityScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

const TABS = [
  { key: 'Home', label: 'Home', icon: 'home' },
  { key: 'Menu', label: 'Menu', icon: 'restaurant' },
  { key: 'Order', label: 'Order', icon: 'bag-handle' },
  { key: 'Profile', label: 'Account', icon: 'person' },
  { key: 'Contact', label: 'Info', icon: 'information-circle' }
];

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return open;
}

function TabBar({ active, onChange, badge }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((t) => {
        const on = active === t.key;
        return (
          <Pressable key={t.key} style={s.tab} onPress={() => onChange(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.key === 'Order' && badge ? `Order, ${badge} items` : t.label}>
            <View key={on ? 'on' : 'off'} style={[s.tabIcon, on && s.tabIconOn]}>
              <Icon name={on ? t.icon : `${t.icon}-outline`} size={22} color={on ? C.white : C.sub} />
              {t.key === 'Order' && badge ? <View style={s.badge}><T style={s.badgeText} maxFontSizeMultiplier={1}>{badge}</T></View> : null}
            </View>
            <T style={[s.tabLabel, on && s.tabLabelOn]} numberOfLines={1} maxFontSizeMultiplier={1.1}>{t.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

function Shell() {
  const { user, booting, cartCount, loadReservations } = useApp();
  const { dialog } = useUI();
  const keyboardOpen = useKeyboardOpen();
  const [tab, setTab] = useState('Home');
  const [category, setCategory] = useState('All');
  const [dish, setDish] = useState(null);
  const [reserve, setReserve] = useState(null);
  const [security, setSecurity] = useState(false);
  const [accountTab, setAccountTab] = useState('Orders');
  const [dineIn, setDineIn] = useState(null);

  const go = useCallback((next, opts = {}) => {
    setDish(null);
    setReserve(null);
    setSecurity(false);
    if (opts.accountTab) setAccountTab(opts.accountTab);
    setTab(next);
  }, []);

  // After logging out and in again, always start on Home.
  useEffect(() => { go('Home', { accountTab: 'Orders' }); setCategory('All'); setDineIn(null); }, [user?.phone, go]);

  // The phone's Back button: close the open page, then return to Home, then leave the app.
  useEffect(() => {
    if (!user) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dish) { setDish(null); return true; }
      if (reserve) { setReserve(null); return true; }
      if (security) { setSecurity(false); return true; }
      if (tab !== 'Home') { setTab('Home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [user, dish, reserve, security, tab]);

  if (booting) return null;
  if (!user) return <AuthScreen />;

  const onReserved = (r, dateText) => {
    loadReservations();
    go('Home');
    dialog({
      icon: 'checkmark-circle', tone: 'success', title: 'Your table is booked',
      message: 'Saved in your account. Please also call or message the restaurant to confirm.',
      rows: [['Booking', r.code], ['Day', dateText], ['Time', r.slot], ['Guests', String(r.guests)], ['Seating', r.seating]],
      actions: [
        { label: 'Order food ahead', icon: 'restaurant', onPress: () => { setDineIn({ slot: r.slot, date: r.date, guests: r.guests, code: r.code }); go('Menu'); } },
        { label: 'See my bookings', onPress: () => go('Profile', { accountTab: 'Bookings' }) }
      ]
    });
  };

  const onOrdered = (res) => {
    setDineIn(null);
    go('Profile', { accountTab: 'Orders' });
    dialog({
      icon: 'checkmark-circle', tone: 'success', title: 'Order confirmed',
      message: 'Thank you! Your order is saved in your account.',
      rows: [
        ['Order', `#${res.order.id}`], ['Type', res.order.order_type],
        ...(res.order.table_slot ? [['Time', res.order.table_slot]] : []),
        ['Total', rs(res.order.total)], ['Points earned', `+${res.order.points_earned}`]
      ],
      actions: [{ label: 'View my orders' }]
    });
  };

  let page;
  if (dish) page = <DetailsScreen dish={dish} onBack={() => setDish(null)} onGoToOrder={() => go('Order')} />;
  else if (reserve) page = <ReserveScreen preset={reserve} onBack={() => setReserve(null)} onReserved={onReserved} />;
  else if (security) page = <SecurityScreen onBack={() => setSecurity(false)} />;
  else if (tab === 'Home') page = <HomeScreen onNavigate={go} onOpenDish={setDish} onReserve={(p) => setReserve(p || {})} onSecurity={() => setSecurity(true)} onSelectCategory={(c) => { setCategory(c); go('Menu'); }} />;
  else if (tab === 'Menu') page = <MenuScreen category={category} onChangeCategory={setCategory} onOpenDish={setDish} onNavigate={go} />;
  else if (tab === 'Order') page = <OrderScreen dineIn={dineIn} onNavigate={go} onOrderSuccess={onOrdered} />;
  else if (tab === 'Profile') page = <ProfileScreen tab={accountTab} onTab={setAccountTab} onNavigate={go} onOpenDish={setDish} onReserve={() => setReserve({})} />;
  else page = <ContactScreen onReserve={() => setReserve({})} onSecurity={() => setSecurity(true)} />;

  return (
    <View style={s.root}>
      <View style={{ flex: 1 }}>{page}</View>
      {dish || reserve || security || keyboardOpen ? null : <TabBar active={tab} onChange={go} badge={cartCount} />}
    </View>
  );
}

export default function App() {
  const [loaded, error] = useFonts({
    Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, PlayfairDisplay_700Bold,
    ...Ionicons.font, ...MaterialCommunityIcons.font
  });
  const ready = loaded || !!error;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={s.root} behavior="padding">
        <AppProvider>
          <UIProvider><Shell /></UIProvider>
        </AppProvider>
      </KeyboardAvoidingView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  tabBar: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8, paddingHorizontal: 4 },
  tab: { flex: 1, alignItems: 'center', minHeight: 50, minWidth: 0 },
  tabIcon: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: C.brand },
  tabLabel: { fontSize: 11.5, fontFamily: F.med, color: C.sub, marginTop: 3 },
  tabLabelOn: { color: C.brand, fontFamily: F.semi },
  badge: { position: 'absolute', top: -4, right: 2, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.card },
  badgeText: { fontSize: 10, lineHeight: 14, fontFamily: F.bold, color: C.brandDark }
});
