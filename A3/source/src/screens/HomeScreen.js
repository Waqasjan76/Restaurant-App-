import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Chip, DayPicker, DishImage, HRow, Icon, IconBtn, Logo, Section, StatusStrip, Stepper, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { C, CATEGORY_ICONS, F, nextDays, openSlots, prettyDate, rs, shadow, slotDate } from '../theme';

export default function HomeScreen({ onNavigate, onOpenDish, onReserve, onSelectCategory, onSecurity }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { homeData, user, addToCart, setPromoCode, reservations } = useApp();
  const { toast } = useUI();
  const { restaurant, featured, offers, categories, timeSlots } = homeData;

  const days = useMemo(() => nextDays(14).filter((d) => openSlots(d.key, timeSlots).length), [timeSlots]);
  const [pickedDay, setDay] = useState('');
  const [guests, setGuests] = useState(4);
  const [slot, setSlot] = useState('');
  const day = days.some((d) => d.key === pickedDay) ? pickedDay : days[0]?.key;
  const slots = day ? openSlots(day, timeSlots) : [];

  const upcoming = reservations
    .filter((r) => r.status === 'Reserved' && slotDate(r.date, r.slot).getTime() > Date.now())
    .sort((a, b) => slotDate(a.date, a.slot) - slotDate(b.date, b.slot))[0];

  const cardW = Math.min(230, width * 0.6);
  const tile = Math.floor((Math.min(width, 700) - 32 - 20) / 3) - 1; // whole pixels, so three always fit

  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
      <View style={s.hero}>
        <DishImage id={1} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
        <LinearGradient colors={['rgba(74,17,9,0.90)', 'rgba(74,17,9,0.62)', 'rgba(74,17,9,0.95)']} style={StyleSheet.absoluteFill} />
        <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 58 }}>
          <View style={s.top}>
            <Logo size={46} />
            <View style={{ flex: 1 }}>
              <T style={s.hello} numberOfLines={1}>{user.guest ? 'Assalam o Alaikum' : `Assalam o Alaikum, ${user.name.split(' ')[0]}`}</T>
              <T style={s.name}>Royal Dir Restaurant</T>
            </View>
            <View style={s.rating}><Icon name="star" size={13} color={C.gold} /><T style={s.ratingText}>{restaurant?.rating}</T></View>
          </View>
          <T style={s.heroTitle}>Fresh karahi and BBQ, with a table waiting for you</T>
          <T style={s.heroSub}>Order ahead or book your family table in a minute.</T>
          <View style={s.heroBtns}>
            <Btn title="Order food" icon="restaurant" kind="gold" onPress={() => onNavigate('Menu')} style={{ flex: 1, paddingHorizontal: 8 }} />
            <Btn title="Book table" icon="calendar" kind="glass" onPress={() => onReserve({ date: day, slot, guests })} style={{ flex: 1, paddingHorizontal: 8 }} />
          </View>
        </View>
      </View>

      <Card style={s.reserve}>
        <View style={s.reserveHead}>
          <View style={s.reserveIcon}><Icon name="calendar" size={20} color={C.brand} /></View>
          <View style={{ flex: 1 }}>
            <T style={s.reserveTitle}>Reserve a table</T>
            <T style={s.small}>Pick a day, time and number of guests</T>
          </View>
        </View>
        <View style={s.bleed}><DayPicker days={days} value={day} onChange={(k) => { setDay(k); setSlot(''); }} /></View>
        <View style={[s.bleed, { marginTop: 10 }]}>
          <HRow gap={8}>{slots.map((t) => <Chip key={t} label={t} active={slot === t} onPress={() => setSlot(t)} />)}</HRow>
        </View>
        <View style={s.guestRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="people-outline" size={20} color={C.brand} /><T style={{ fontFamily: F.med }}>Guests</T></View>
          <Stepper value={guests} onChange={setGuests} label="guests" />
        </View>
        <Btn title={slot ? `Reserve for ${slot}` : 'Continue to reserve'} icon="checkmark-circle" onPress={() => onReserve({ date: day, slot, guests })} />
      </Card>

      {upcoming ? (
        <Pressable onPress={() => onNavigate('Profile', { accountTab: 'Bookings' })} accessibilityRole="button" style={s.upcoming}>
          <Icon name="checkmark-circle" size={26} color={C.green} />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: F.semi, fontSize: 14.5 }}>Your next table: {upcoming.slot}</T>
            <T style={s.small}>{prettyDate(upcoming.date)} · {upcoming.guests} {upcoming.guests === 1 ? 'guest' : 'guests'} · {upcoming.code}</T>
          </View>
          <Icon name="chevron-forward" size={18} color={C.sub} />
        </Pressable>
      ) : null}

      <Pressable onPress={onSecurity} accessibilityRole="button" style={s.upcoming}>
        <Icon name="shield-checkmark" size={26} color={C.green} />
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: F.semi, fontSize: 14.5 }}>HTTPS Security</T>
          <T style={s.small}>Turn HTTPS on or off and see the difference</T>
        </View>
        <Icon name="chevron-forward" size={18} color={C.sub} />
      </Pressable>

      <Section title="What are you craving?" />
      <View style={s.grid}>
        {['All', ...categories].map((c) => (
          <Pressable key={c} onPress={() => onSelectCategory(c)} accessibilityRole="button" style={({ pressed }) => [s.cat, { width: tile }, pressed && { opacity: 0.75 }]}>
            <View style={s.catIcon}><Icon set="mc" name={CATEGORY_ICONS[c] || 'food-variant'} size={26} color={C.brand} /></View>
            <T style={s.catText}>{c === 'All' ? 'Full menu' : c}</T>
          </Pressable>
        ))}
      </View>

      <Section title="Family favourites" action="See all" onAction={() => onSelectCategory('All')} />
      <HRow gap={14} padBottom={8}>
        {featured.map((item) => (
          <Pressable key={item.id} onPress={() => onOpenDish(item)} accessibilityRole="button" accessibilityLabel={`${item.name}, ${rs(item.price)}`} style={[s.dish, { width: cardW }]}>
            <DishImage id={item.id} style={{ width: '100%', height: cardW * 0.68 }} />
            <View style={{ padding: 12, flex: 1 }}>
              <T style={s.dishName} numberOfLines={2}>{item.name}</T>
              <View style={s.dishFoot}>
                <T style={s.price}>{rs(item.price)}</T>
                <IconBtn icon="add" label={`Add ${item.name}`} bg={C.brand} color={C.white} size={40} onPress={() => { addToCart(item, 1); toast(`${item.name} added`); }} />
              </View>
            </View>
          </Pressable>
        ))}
      </HRow>

      <Section title="Special offers" />
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        {offers.map((o, i) => (
          <LinearGradient key={o.id} colors={i % 2 ? ['#14624A', '#0B3A2B'] : [C.brand, C.brandDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.offer}>
            <View style={s.offerPct}><T style={s.offerNum}>{o.discount_percent}%</T><T style={s.offerOff}>OFF</T></View>
            <View style={{ flex: 1 }}>
              <T style={s.offerTitle}>{o.title}</T>
              <T style={s.offerSub}>{o.subtitle}</T>
              <T style={s.offerSub}>Minimum order {rs(o.min_order)}</T>
              <Pressable onPress={() => { setPromoCode(o.code); toast(`Code ${o.code} added to your order`); onNavigate('Order'); }} accessibilityRole="button" style={s.code}>
                <Icon name="pricetag" size={14} color={C.brandDark} /><T style={s.codeText}>Use {o.code}</T>
              </Pressable>
            </View>
          </LinearGradient>
        ))}
      </View>
    </ScrollView>
    <StatusStrip />
    </View>
  );
}

const s = StyleSheet.create({
  hero: { overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hello: { color: '#F6DDD3', fontSize: 12.5 },
  name: { color: C.white, fontFamily: F.semi, fontSize: 16 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  ratingText: { color: C.white, fontFamily: F.semi, fontSize: 13 },
  heroTitle: { fontFamily: F.serif, color: C.white, fontSize: 28, lineHeight: 37, marginTop: 24 },
  heroSub: { color: '#F6DDD3', fontSize: 14, lineHeight: 21, marginTop: 6 },
  heroBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  reserve: { marginHorizontal: 16, marginTop: -38 },
  reserveHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  reserveIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  reserveTitle: { fontFamily: F.serif, fontSize: 19, lineHeight: 26 },
  small: { color: C.sub, fontSize: 12.5 },
  bleed: { marginHorizontal: -16 },
  guestRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 14 },
  upcoming: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.greenSoft, borderRadius: 18, padding: 14, marginHorizontal: 16, marginTop: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
  cat: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  catIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: C.goldSoft, alignItems: 'center', justifyContent: 'center' },
  catText: { fontFamily: F.med, fontSize: 12.5, marginTop: 8, textAlign: 'center' },
  dish: { backgroundColor: C.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, ...shadow },
  dishName: { fontFamily: F.semi, fontSize: 14.5, lineHeight: 20, minHeight: 40 },
  dishFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  price: { fontFamily: F.bold, fontSize: 16, color: C.brand },
  offer: { borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' },
  offerPct: { width: 74, height: 74, borderRadius: 37, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  offerNum: { fontFamily: F.bold, fontSize: 21, lineHeight: 26, color: C.brandDark },
  offerOff: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: C.brandDark },
  offerTitle: { color: C.white, fontFamily: F.semi, fontSize: 15 },
  offerSub: { color: '#F2DDD5', fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  code: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: C.goldSoft, borderRadius: 12, paddingHorizontal: 12, minHeight: 40, marginTop: 10 },
  codeText: { fontFamily: F.semi, fontSize: 12.5, color: C.brandDark }
});
