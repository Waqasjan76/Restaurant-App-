import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { api } from '../api/client';
import { Btn, Chip, DishImage, Empty, HRow, Header, Icon, IconBtn, T, Tag } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { C, CATEGORY_ICONS, F, rs, shadow } from '../theme';

export default function MenuScreen({ category, onChangeCategory, onOpenDish, onNavigate }) {
  const { homeData, addToCart, favoriteIds, toggleFavorite, cartCount, cartSubtotal } = useApp();
  const { toast } = useUI();
  const [search, setSearch] = useState('');
  const [items, setItems] = useState(null);
  const list = useRef(null);

  useEffect(() => {
    let live = true;
    api.getMenu(category, search).then((r) => { if (live) setItems(r.items); }).catch(() => { if (live) setItems([]); });
    return () => { live = false; };
  }, [category, search]);
  useEffect(() => { list.current?.scrollToOffset({ offset: 0, animated: false }); }, [category]);

  const fav = async (item) => { const on = await toggleFavorite(item.id); toast(on ? 'Saved to favourites' : 'Removed from favourites', on ? 'heart' : 'heart-outline'); };

  const renderItem = ({ item }) => {
    const isFav = favoriteIds.includes(item.id);
    return (
      <Pressable style={s.card} onPress={() => onOpenDish(item)} accessibilityRole="button" accessibilityLabel={`${item.name}, ${rs(item.price)}`}>
        <View style={s.photo}>
          <DishImage id={item.id} style={s.photoImg} />
          <IconBtn icon={isFav ? 'heart' : 'heart-outline'} label={isFav ? 'Remove favourite' : 'Save favourite'} onPress={() => fav(item)} color={C.red} bg={C.white} size={36} iconSize={19} style={s.heart} />
        </View>
        <View style={s.info}>
          <T style={s.name}>{item.name}</T>
          <T style={s.desc} numberOfLines={2}>{item.description}</T>
          <View style={s.tags}>
            <Tag icon="time-outline" label={`${item.prep_time_mins} min`} />
            {item.spice_level !== 'None' ? <Tag set="mc" icon="chili-mild" label={item.spice_level} color={C.red} bg={C.redSoft} /> : null}
          </View>
          <View style={s.foot}>
            <T style={s.price}>{rs(item.price)}</T>
            <Btn small title="Add" icon="add" onPress={() => { addToCart(item, 1); toast(`${item.name} added`); }} style={{ paddingHorizontal: 14 }} />
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title="Our menu" subtitle="Cooked fresh for every order">
        <View style={s.search}>
          <Icon name="search" size={19} color={C.mute} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search karahi, kabab, chai" placeholderTextColor={C.mute} accessibilityLabel="Search the menu" maxFontSizeMultiplier={1.25} style={s.searchInput} returnKeyType="search" />
          {search ? <IconBtn icon="close-circle" label="Clear search" onPress={() => setSearch('')} size={32} bg="transparent" color={C.mute} /> : null}
        </View>
      </Header>
      <HRow gap={8} style={{ marginVertical: 12 }}>
        {['All', ...homeData.categories].map((c) => <Chip key={c} label={c} set="mc" icon={CATEGORY_ICONS[c]} active={category === c} onPress={() => onChangeCategory(c)} />)}
      </HRow>
      {items ? (
        <FlatList
          ref={list}
          data={items}
          keyExtractor={(i) => String(i.id)}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20, gap: 12 }}
          ListEmptyComponent={<Empty icon="search" title="Nothing found" text="Try another word, or look at the full menu." action="Show full menu" onAction={() => { setSearch(''); onChangeCategory('All'); }} />}
        />
      ) : <View style={{ flex: 1 }} />}
      {cartCount ? (
        <Pressable onPress={() => onNavigate('Order')} accessibilityRole="button" style={s.cart}>
          <View style={s.cartNum}><T style={{ fontFamily: F.bold, color: C.brandDark, fontSize: 13 }}>{cartCount}</T></View>
          <T style={s.cartText}>View order</T>
          <T style={s.cartTotal}>{rs(cartSubtotal)}</T>
          <Icon name="chevron-forward" size={18} color={C.white} />
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14, marginTop: 14 },
  searchInput: { flex: 1, minWidth: 0, minHeight: 48, fontFamily: F.reg, fontSize: 14.5, color: C.ink, paddingVertical: 6, outlineStyle: 'none' },
  card: { flexDirection: 'row', backgroundColor: C.card, borderRadius: 20, padding: 10, gap: 12, borderWidth: 1, borderColor: C.line, ...shadow },
  photo: { width: 112, minHeight: 134, borderRadius: 14, overflow: 'hidden' },
  photoImg: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  heart: { position: 'absolute', top: 6, left: 6 },
  info: { flex: 1, minWidth: 0 },
  name: { fontFamily: F.semi, fontSize: 15, lineHeight: 21 },
  desc: { color: C.sub, fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 8 },
  price: { fontFamily: F.bold, fontSize: 16, color: C.brand, flexShrink: 1 },
  cart: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.brand, marginHorizontal: 16, marginVertical: 10, borderRadius: 18, paddingHorizontal: 14, minHeight: 54 },
  cartNum: { minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 6, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  cartText: { color: C.white, fontFamily: F.semi, fontSize: 15, flex: 1 },
  cartTotal: { color: C.white, fontFamily: F.bold, fontSize: 15 }
});
