import React, { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, DishImage, Icon, IconBtn, StatusStrip, Stepper, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { C, F, rs } from '../theme';

const Fact = ({ icon, set, label, value }) => (
  <View style={s.fact}><Icon name={icon} set={set} size={22} color={C.brand} /><T style={s.factVal}>{value}</T><T style={s.factLabel}>{label}</T></View>
);

export default function DetailsScreen({ dish, onBack, onGoToOrder }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { addToCart, favoriteIds, toggleFavorite } = useApp();
  const { toast, dialog } = useUI();
  const [qty, setQty] = useState(1);
  const isFav = favoriteIds.includes(dish.id);

  const add = () => {
    addToCart(dish, qty);
    dialog({
      icon: 'bag-handle', tone: 'success', title: 'Added to your order', message: `${qty} × ${dish.name}`,
      actions: [{ label: 'Go to my order', icon: 'bag-handle', onPress: onGoToOrder }, { label: 'Keep browsing', onPress: onBack }]
    });
  };
  const fav = async () => { const on = await toggleFavorite(dish.id); toast(on ? 'Saved to favourites' : 'Removed from favourites', on ? 'heart' : 'heart-outline'); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
        <View>
          <DishImage id={dish.id} style={{ width: '100%', height: Math.min(width * 0.86, height * 0.46) }} />
          <LinearGradient colors={['rgba(30,8,4,0.55)', 'rgba(30,8,4,0)']} style={s.fade} />
          <View style={[s.topBtns, { top: insets.top + 10 }]}>
            <IconBtn icon="arrow-back" label="Back" onPress={onBack} bg={C.white} />
            <IconBtn icon={isFav ? 'heart' : 'heart-outline'} label={isFav ? 'Remove favourite' : 'Save favourite'} onPress={fav} bg={C.white} color={C.red} />
          </View>
        </View>
        <View style={s.sheet}>
          <T style={s.cat}>{dish.category}</T>
          <T style={s.name}>{dish.name}</T>
          <T style={s.price}>{rs(dish.price)}</T>
          <View style={s.facts}>
            <Fact icon="time-outline" value={`${dish.prep_time_mins} min`} label="Cooking" />
            <Fact set="mc" icon="chili-mild" value={dish.spice_level === 'None' ? 'Not spicy' : dish.spice_level} label="Spice" />
            <Fact set="mc" icon="pot-steam" value="Fresh" label="To order" />
          </View>
          <T style={s.h}>About this dish</T>
          <T style={s.desc}>{dish.description}</T>
          <View style={s.tip}>
            <Icon name="time" size={22} color={C.goldInk} />
            <T style={s.tipText}>Order ahead and we start cooking before you arrive.</T>
          </View>
          <T style={s.note}>Picture is a drawing, not a photo of the dish.</T>
        </View>
      </ScrollView>
      <StatusStrip />
      <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Stepper value={qty} onChange={setQty} />
        <Btn title={`Add · ${rs(dish.price * qty)}`} icon="bag-handle" onPress={add} style={{ flex: 1, paddingHorizontal: 10 }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fade: { position: 'absolute', top: 0, left: 0, right: 0, height: 120 },
  topBtns: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  sheet: { backgroundColor: C.bg, marginTop: -26, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 },
  cat: { color: C.brand, fontFamily: F.semi, fontSize: 13 },
  name: { fontFamily: F.serif, fontSize: 26, lineHeight: 35, marginTop: 2 },
  price: { fontFamily: F.bold, fontSize: 22, color: C.brand, marginTop: 6 },
  facts: { flexDirection: 'row', gap: 10, marginTop: 16 },
  fact: { flex: 1, minWidth: 0, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4 },
  factVal: { fontFamily: F.semi, fontSize: 13.5, marginTop: 6, textAlign: 'center' },
  factLabel: { color: C.sub, fontSize: 12 },
  h: { fontFamily: F.serif, fontSize: 19, lineHeight: 26, marginTop: 22 },
  desc: { color: C.sub, fontSize: 14.5, lineHeight: 23, marginTop: 6 },
  tip: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.goldSoft, borderRadius: 16, padding: 14, marginTop: 18 },
  tipText: { flex: 1, color: C.goldInk, fontSize: 13.5, lineHeight: 20, fontFamily: F.med },
  note: { color: C.mute, fontSize: 12, marginTop: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingTop: 12 }
});
