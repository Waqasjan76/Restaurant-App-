import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { Btn, Card, Chip, DishImage, Empty, Field, HRow, Header, Icon, Stepper, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { isPhone } from '../auth/accounts';
import { C, F, dateKey, openSlots, prettyDate, rs } from '../theme';

const TYPES = [['Dine-In Pre-Order', 'Dine in', 'restaurant'], ['Takeaway', 'Takeaway', 'bag-handle'], ['Delivery', 'Delivery', 'bicycle-outline']];

export default function OrderScreen({ dineIn, onNavigate, onOrderSuccess }) {
  const { cart, cartSubtotal, cartCount, updateCartQuantity, clearCart, promoCode, setPromoCode, accountPhone, contactName, contactPhone, homeData } = useApp();
  const { dialog } = useUI();
  const { offers, timeSlots } = homeData;
  const todaySlots = openSlots(dateKey(new Date()), timeSlots);
  const tomorrow = todaySlots.length === 0;
  const slots = tomorrow ? timeSlots : todaySlots;

  const [type, setType] = useState('Dine-In Pre-Order');
  const [slot, setSlot] = useState('');
  const [guests, setGuests] = useState(dineIn?.guests || 2);
  const [name, setName] = useState(contactName);
  const [phone, setPhone] = useState(contactPhone);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const offer = offers.find((o) => o.code.toUpperCase() === promoCode.trim().toUpperCase());
  const discount = offer && cartSubtotal >= offer.min_order ? Math.round((cartSubtotal * offer.discount_percent) / 100) : 0;
  const total = Math.max(0, cartSubtotal - discount);
  const points = Math.max(5, Math.floor(total / 50));
  const isDine = type === 'Dine-In Pre-Order';

  const submit = async () => {
    const e = {};
    if (isDine && !dineIn && !slot) e.slot = 'Choose your arrival time';
    if (name.trim().length < 3) e.name = 'Enter your name';
    if (!isPhone(phone)) e.phone = 'Enter a mobile number like 0300 1234567';
    if (type === 'Delivery' && address.trim().length < 5) e.address = 'Enter your delivery address';
    setErrors(e);
    if (Object.keys(e).length) {
      dialog({ icon: 'alert-circle', tone: 'error', title: 'Almost there', message: Object.values(e).join('\n') });
      return;
    }
    setBusy(true);
    try {
      const tableSlot = !isDine ? null : dineIn ? `${dineIn.slot}, ${prettyDate(dineIn.date)} (${dineIn.code})` : `${slot} ${tomorrow ? 'tomorrow' : 'today'}`;
      const res = await api.createOrder({
        accountPhone, customerName: name, customerPhone: phone, orderType: type, tableSlot,
        guestsCount: isDine ? guests : 1, items: cart.map((c) => ({ id: c.id, quantity: c.quantity })), promoCode,
        notes: [type === 'Delivery' ? `Deliver to: ${address.trim()}` : '', notes.trim()].filter(Boolean).join('. ')
      });
      clearCart();
      onOrderSuccess(res);
    } catch (err) {
      setBusy(false);
      dialog({ icon: 'alert-circle', tone: 'error', title: 'Order not placed', message: err.message });
    }
  };

  if (!cart.length) {
    return (
      <View style={{ flex: 1 }}>
        <Header title="Your order" />
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <Empty icon="bag-handle-outline" title="Your order is empty" text={promoCode ? `Code ${promoCode} is ready. Add some dishes to use it.` : 'Add a karahi, some BBQ or a pot of chai to get started.'} action="See the menu" onAction={() => onNavigate('Menu')} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Header title="Your order" subtitle={`${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card style={{ paddingVertical: 6 }}>
          {cart.map((item, i) => (
            <View key={item.id} style={[s.row, i > 0 && s.rowLine]}>
              <DishImage id={item.id} style={s.thumb} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T style={s.name}>{item.name}</T>
                <View style={s.rowFoot}>
                  <T style={s.price}>{rs(item.price * item.quantity)}</T>
                  <Stepper small min={0} value={item.quantity} onChange={(v) => updateCartQuantity(item.id, v - item.quantity)} />
                </View>
              </View>
            </View>
          ))}
          <Btn small kind="light" icon="add" title="Add more dishes" onPress={() => onNavigate('Menu')} style={{ marginVertical: 8 }} />
        </Card>

        <Card>
          <T style={s.h}>How would you like it?</T>
          <View style={s.types}>
            {TYPES.map(([key, label, icon]) => {
              const on = key === type;
              return (
                <Pressable key={key} onPress={() => setType(key)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.type, on && s.typeOn]}>
                  <Icon name={icon} size={23} color={on ? C.white : C.brand} />
                  <T style={[s.typeText, on && { color: C.white }]}>{label}</T>
                </Pressable>
              );
            })}
          </View>
          {isDine && dineIn ? (
            <View style={s.linked}><Icon name="checkmark-circle" size={22} color={C.green} /><T style={s.linkedText}>For your table {dineIn.code}: {prettyDate(dineIn.date)} at {dineIn.slot}, {dineIn.guests} {dineIn.guests === 1 ? 'guest' : 'guests'}</T></View>
          ) : null}
          {isDine && !dineIn ? (
            <>
              <T style={s.label}>Arrival time {tomorrow ? 'tomorrow' : 'today'}</T>
              <View style={{ marginHorizontal: -16 }}><HRow gap={8}>{slots.map((t) => <Chip key={t} label={t} active={slot === t} onPress={() => setSlot(t)} />)}</HRow></View>
              {errors.slot ? <T style={s.err}>{errors.slot}</T> : null}
              <View style={s.guests}><T style={{ fontFamily: F.med }}>Guests</T><Stepper value={guests} onChange={setGuests} label="guests" /></View>
            </>
          ) : null}
          {type === 'Delivery' ? <Field label="Delivery address" icon="location-outline" value={address} onChangeText={setAddress} placeholder="House, street and area" error={errors.address} style={{ marginTop: 16, marginBottom: 0 }} /> : null}
        </Card>

        <Card>
          <T style={s.h}>Your details</T>
          <Field label="Name" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" error={errors.name} />
          <Field label="Mobile number" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="0300 1234567" keyboardType="phone-pad" error={errors.phone} />
          <Field label="Special request (optional)" icon="create-outline" value={notes} onChangeText={setNotes} placeholder="Extra naan, less spicy" multiline style={{ marginBottom: 0 }} />
        </Card>

        <Card>
          <Field label="Promo code" icon="pricetag-outline" value={promoCode} onChangeText={setPromoCode} placeholder="Type or choose a code" autoCapitalize="characters" style={{ marginBottom: 10 }} />
          <View style={s.wrap}>{offers.map((o) => <Chip key={o.id} label={`${o.code} (${o.discount_percent}%)`} active={offer?.id === o.id} onPress={() => setPromoCode(offer?.id === o.id ? '' : o.code)} />)}</View>
          {promoCode.trim() ? (
            <T style={[s.promo, { color: discount ? C.green : C.red }]}>
              {discount ? `You save ${rs(discount)}` : offer ? `This code needs an order of ${rs(offer.min_order)} or more` : 'This code is not valid'}
            </T>
          ) : null}
        </Card>

        <Card>
          <View style={s.sum}><T style={s.sumK}>Subtotal</T><T style={s.sumV}>{rs(cartSubtotal)}</T></View>
          {discount ? <View style={s.sum}><T style={[s.sumK, { color: C.green }]}>Discount</T><T style={[s.sumV, { color: C.green }]}>− {rs(discount)}</T></View> : null}
          <View style={[s.sum, s.total]}><T style={s.totalK}>Total</T><T style={s.totalV}>{rs(total)}</T></View>
          <View style={s.points}><Icon name="star" size={16} color={C.goldInk} /><T style={s.pointsText}>You earn {points} points with this order</T></View>
          <T style={s.pay}>Pay cash at the restaurant or on delivery.</T>
        </Card>
        <Btn title={`Place order · ${rs(total)}`} icon="checkmark-circle" onPress={submit} loading={busy} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  thumb: { width: 72, height: 72, borderRadius: 14 },
  name: { fontFamily: F.semi, fontSize: 14.5, lineHeight: 20 },
  rowFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 },
  price: { fontFamily: F.bold, color: C.brand, fontSize: 15, flexShrink: 1 },
  h: { fontFamily: F.serif, fontSize: 18, lineHeight: 25, marginBottom: 12 },
  types: { flexDirection: 'row', gap: 8 },
  type: { flex: 1, minWidth: 0, minHeight: 76, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 4 },
  typeOn: { backgroundColor: C.brand, borderColor: C.brand },
  typeText: { fontFamily: F.semi, fontSize: 12.5, textAlign: 'center' },
  linked: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: C.greenSoft, padding: 12, borderRadius: 14, marginTop: 14 },
  linkedText: { flex: 1, fontSize: 13.5, lineHeight: 20, color: C.green, fontFamily: F.med },
  label: { fontFamily: F.med, fontSize: 13, color: C.sub, marginTop: 16, marginBottom: 8 },
  err: { color: C.red, fontSize: 12.5, marginTop: 6 },
  guests: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  promo: { fontSize: 13, fontFamily: F.med, marginTop: 10 },
  sum: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  sumK: { color: C.sub, fontSize: 14 },
  sumV: { fontFamily: F.semi, fontSize: 14 },
  total: { borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 12, alignItems: 'center' },
  totalK: { fontFamily: F.serif, fontSize: 19, lineHeight: 26 },
  totalV: { fontFamily: F.bold, fontSize: 20, color: C.brand },
  points: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: C.goldSoft, borderRadius: 12, padding: 10, marginTop: 12 },
  pointsText: { color: C.goldInk, fontSize: 13, fontFamily: F.med, flex: 1 },
  pay: { color: C.sub, fontSize: 12.5, marginTop: 10 }
});
