import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '../api/client';
import { Btn, Card, Chip, DishImage, Empty, HRow, Header, Icon, IconBtn, T, Tag } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { C, F, prettyDate, prettyStamp, rs, slotDate } from '../theme';

const TABS = [['Orders', 'receipt-outline'], ['Bookings', 'calendar-outline'], ['Rewards', 'gift-outline'], ['Favourites', 'heart-outline']];
const TIERS = [['Explorer', 0, 'leaf'], ['Regular', 200, 'star'], ['Family VIP', 500, 'ribbon'], ['Royal Member', 1000, 'diamond']];

export default function ProfileScreen({ tab, onTab, onNavigate, onOpenDish, onReserve }) {
  const { user, auth, accountPhone, reservations, loadReservations, favoriteIds } = useApp();
  const { dialog, toast } = useUI();
  const [orders, setOrders] = useState([]);
  const [loyalty, setLoyalty] = useState({ points: 0, visits_count: 0 });
  const [favs, setFavs] = useState([]);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api.getOrdersAndLoyalty(accountPhone), api.getFavorites(accountPhone)]);
    setOrders(a.orders); setLoyalty(a.loyalty); setFavs(b.items);
  }, [accountPhone]);
  useEffect(() => { load().catch(() => {}); }, [load, favoriteIds]);

  const points = loyalty.points;
  const tier = [...TIERS].reverse().find((t) => points >= t[1]);

  const logout = () => dialog({
    icon: 'log-out-outline', title: user.guest ? 'Log in or sign up?' : 'Log out?',
    message: user.guest ? 'Your guest orders stay on this phone.' : 'Your orders and bookings stay saved in your account on this phone.',
    actions: [{ label: user.guest ? 'Go to log in' : 'Log out', onPress: auth.logOut }, { label: 'Stay here' }]
  });
  const cancel = (r) => dialog({
    icon: 'calendar', tone: 'error', title: 'Cancel this booking?', message: `${prettyDate(r.date)} at ${r.slot}, ${r.guests} ${r.guests === 1 ? 'guest' : 'guests'}`,
    actions: [
      { label: 'Yes, cancel it', kind: 'danger', onPress: async () => { await api.cancelReservation(r.id); await loadReservations(); toast('Booking cancelled'); } },
      { label: 'Keep my table' }
    ]
  });

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={user.name}
        subtitle={user.guest ? 'Browsing without an account' : `${user.phone}${user.sample ? ' · Sample account' : ''}`}
        right={<IconBtn icon={user.guest ? 'log-in-outline' : 'log-out-outline'} label={user.guest ? 'Log in' : 'Log out'} onPress={logout} color={C.white} bg="rgba(255,255,255,0.14)" />}
      >
        <View style={s.stats}>
          {[[points, 'Points'], [loyalty.visits_count, 'Orders'], [tier[0], 'Level']].map(([v, l], i) => (
            <View key={l} style={[s.stat, i > 0 && s.statLine]}><T style={s.statV}>{v}</T><T style={s.statL}>{l}</T></View>
          ))}
        </View>
      </Header>
      <HRow gap={8} style={{ marginVertical: 12 }}>{TABS.map(([t, i]) => <Chip key={t} label={t} icon={i} active={tab === t} onPress={() => onTab(t)} />)}</HRow>

      <ScrollView key={tab} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        {tab === 'Orders' ? (orders.length ? orders.map((o) => (
          <Card key={o.id}>
            <View style={s.head}>
              <View style={{ flex: 1 }}><T style={s.title}>Order #{o.id}</T><T style={s.sub}>{prettyStamp(o.created_at)}</T></View>
              <Tag icon="checkmark-circle" label={o.status === 'Completed' ? 'Completed' : 'Confirmed'} color={C.green} bg={C.greenSoft} />
            </View>
            <View style={s.tags}>
              <Tag icon="restaurant-outline" label={o.order_type} />
              {o.table_slot ? <Tag icon="time-outline" label={o.table_slot} /> : null}
              {o.order_type === 'Dine-In Pre-Order' ? <Tag icon="people-outline" label={`${o.guests_count} ${o.guests_count === 1 ? 'guest' : 'guests'}`} /> : null}
            </View>
            {o.items.map((it) => (
              <View key={it.id} style={s.item}><DishImage id={it.id} style={s.itemImg} /><T style={{ flex: 1, fontSize: 13.5, lineHeight: 19 }}>{it.quantity} × {it.name}</T><T style={{ fontSize: 13.5, fontFamily: F.med }}>{rs(it.price * it.quantity)}</T></View>
            ))}
            <View style={s.foot}>
              <View style={{ flex: 1 }}><T style={s.total}>Total {rs(o.total)}</T>{o.discount ? <T style={{ color: C.green, fontSize: 12.5 }}>You saved {rs(o.discount)}</T> : null}</View>
              <Tag icon="star" label={`+${o.points_earned} points`} color={C.goldInk} bg={C.goldSoft} />
            </View>
          </Card>
        )) : <Empty icon="receipt-outline" title="No orders yet" text="Your orders will appear here." action="See the menu" onAction={() => onNavigate('Menu')} />) : null}

        {tab === 'Bookings' ? (reservations.length ? (
          <>
            {reservations.map((r) => {
              const live = r.status === 'Reserved' && slotDate(r.date, r.slot).getTime() > Date.now();
              return (
                <Card key={r.id} style={!live && { opacity: 0.75 }}>
                  <View style={s.head}>
                    <View style={s.cal}><Icon name="calendar" size={22} color={C.brand} /></View>
                    <View style={{ flex: 1 }}><T style={s.title}>{r.slot}</T><T style={s.sub}>{prettyDate(r.date)}</T></View>
                    <Tag label={live ? 'Reserved' : r.status === 'Cancelled' ? 'Cancelled' : 'Past'} color={live ? C.green : C.sub} bg={live ? C.greenSoft : C.bg} />
                  </View>
                  <View style={s.tags}>
                    <Tag icon="pricetag-outline" label={r.code} />
                    <Tag icon="people-outline" label={`${r.guests} ${r.guests === 1 ? 'guest' : 'guests'}`} />
                    {r.seating !== 'No preference' ? <Tag icon="location-outline" label={r.seating} /> : null}
                    {r.occasion ? <Tag icon="gift-outline" label={r.occasion} /> : null}
                  </View>
                  {r.notes ? <T style={[s.sub, { marginTop: 8 }]}>{r.notes}</T> : null}
                  {live ? <Btn small kind="danger" icon="close" title="Cancel booking" onPress={() => cancel(r)} style={{ marginTop: 12 }} /> : null}
                </Card>
              );
            })}
            <Btn title="Reserve another table" icon="calendar" onPress={onReserve} />
          </>
        ) : <Empty icon="calendar-outline" title="No bookings yet" text="Reserve a table and it will appear here." action="Reserve a table" onAction={onReserve} />) : null}

        {tab === 'Rewards' ? (
          <>
            <LinearGradient colors={[C.brand, C.brandDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.reward}>
              <Icon set="mc" name="crown" size={34} color={C.gold} />
              <T style={s.rewardNum}>{points}</T>
              <T style={{ color: '#F6DDD3', fontSize: 14 }}>Royal points</T>
              <View style={s.track}><View style={[s.fill, { width: `${points % 100}%` }]} /></View>
              <T style={{ color: C.white, fontFamily: F.med, fontSize: 13.5, textAlign: 'center' }}>{100 - (points % 100)} more points for a free chai or dessert</T>
            </LinearGradient>
            <Card>
              <View style={s.head}><Icon name="trophy" size={24} color={C.gold} /><View style={{ flex: 1 }}><T style={s.title}>Rewards earned: {Math.floor(points / 100)}</T><T style={s.sub}>1 point for every Rs. 50. Every 100 points is one free item.</T></View></View>
            </Card>
            <Card>
              <T style={s.h}>Your level</T>
              {TIERS.map(([n, min, icon]) => {
                const on = tier[0] === n;
                return (
                  <View key={n} style={[s.tier, on && { backgroundColor: C.goldSoft }]}>
                    <Icon name={icon} size={21} color={on ? C.goldInk : C.mute} />
                    <T style={{ flex: 1, fontFamily: on ? F.semi : F.reg }}>{n}</T>
                    <T style={s.sub}>{on ? 'You are here' : `${min} points`}</T>
                  </View>
                );
              })}
            </Card>
          </>
        ) : null}

        {tab === 'Favourites' ? (favs.length ? (
          <View style={s.grid}>
            {favs.map((d) => (
              <Pressable key={d.id} onPress={() => onOpenDish(d)} accessibilityRole="button" style={s.fav}>
                <DishImage id={d.id} style={{ width: '100%', height: 124 }} />
                <View style={{ padding: 11 }}><T style={{ fontFamily: F.semi, fontSize: 13.5, lineHeight: 19 }}>{d.name}</T><T style={{ fontFamily: F.bold, color: C.brand, marginTop: 4 }}>{rs(d.price)}</T></View>
              </Pressable>
            ))}
          </View>
        ) : <Empty icon="heart-outline" title="No favourites yet" text="Tap the heart on a dish to save it here." action="See the menu" onAction={() => onNavigate('Menu')} />) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  stats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, paddingVertical: 11, marginTop: 14 },
  stat: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  statLine: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.2)' },
  statV: { color: C.white, fontFamily: F.semi, fontSize: 16, textAlign: 'center' },
  statL: { color: '#F1CFC3', fontSize: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: F.semi, fontSize: 16 },
  sub: { color: C.sub, fontSize: 12.5, lineHeight: 18 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  itemImg: { width: 40, height: 40, borderRadius: 10 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: C.line, marginTop: 14, paddingTop: 12 },
  total: { fontFamily: F.bold, fontSize: 15.5, color: C.brand },
  cal: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  h: { fontFamily: F.serif, fontSize: 18, lineHeight: 25, marginBottom: 8 },
  reward: { borderRadius: 22, padding: 22, alignItems: 'center' },
  rewardNum: { fontFamily: F.bold, fontSize: 46, lineHeight: 58, color: C.white },
  track: { alignSelf: 'stretch', height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 14, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: C.gold },
  tier: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingHorizontal: 12, minHeight: 46 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  fav: { width: '47.5%', flexGrow: 1, maxWidth: 260, backgroundColor: C.card, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line }
});
