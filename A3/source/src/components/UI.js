import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, shadow } from '../theme';

// Text that follows the phone's font size, but never so large that it breaks a button.
export const T = ({ style, ...p }) => <Text maxFontSizeMultiplier={1.25} {...p} style={[s.text, style]} />;

export const Icon = ({ name, size = 20, color = C.ink, set }) =>
  set === 'mc' ? <MaterialCommunityIcons name={name} size={size} color={color} /> : <Ionicons name={name} size={size} color={color} />;

export function Btn({ title, icon, onPress, kind = 'primary', loading, disabled, small, style }) {
  const look = { primary: [C.brand, C.white], gold: [C.gold, C.brandDark], outline: [C.card, C.brand], light: [C.brandSoft, C.brand], green: [C.green, C.white], danger: [C.redSoft, C.red], glass: ['rgba(255,255,255,0.14)', C.white] }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: look[0] }, kind === 'outline' && s.btnOutline, kind === 'glass' && s.btnGlass, pressed && { opacity: 0.8 }, disabled && { opacity: 0.45 }, style]}
    >
      {loading ? <ActivityIndicator color={look[1]} /> : (
        <>
          {icon ? <Icon name={icon} size={small ? 17 : 20} color={look[1]} /> : null}
          <T style={[s.btnText, small && { fontSize: 13 }, { color: look[1] }]}>{title}</T>
        </>
      )}
    </Pressable>
  );
}

export const IconBtn = ({ icon, onPress, label, color = C.brand, bg = C.brandSoft, size = 44, iconSize = 21, style }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
    style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }, style]}>
    <Icon name={icon} size={iconSize} color={color} />
  </Pressable>
);

export const Chip = ({ label, active, onPress, icon, set, style }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
    style={({ pressed }) => [s.chip, active && s.chipOn, pressed && { opacity: 0.8 }, style]}>
    {icon ? <Icon name={icon} set={set} size={17} color={active ? C.white : C.brand} /> : null}
    <T style={[s.chipText, active && { color: C.white }]}>{label}</T>
  </Pressable>
);

export function Field({ label, icon, error, secure, multiline, style, ...input }) {
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      <T style={s.fieldLabel}>{label}</T>
      <View style={[s.field, multiline && { alignItems: 'flex-start' }, focus && { borderColor: C.brand }, error && { borderColor: C.red }]}>
        {icon ? <View style={multiline && { marginTop: 13 }}><Icon name={icon} size={19} color={focus ? C.brand : C.mute} /></View> : null}
        <TextInput
          maxFontSizeMultiplier={1.25}
          placeholderTextColor={C.mute}
          accessibilityLabel={label}
          {...input}
          multiline={multiline}
          secureTextEntry={!!secure && !show}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={[s.input, multiline && { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 }]}
        />
        {secure ? (
          <Pressable onPress={() => setShow(!show)} hitSlop={12} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'}>
            <Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.mute} />
          </Pressable>
        ) : null}
      </View>
      {error ? <T style={s.fieldError}>{error}</T> : null}
    </View>
  );
}

export const Card = ({ style, children }) => <View style={[s.card, style]}>{children}</View>;

export const Section = ({ title, action, onAction, style }) => (
  <View style={[s.section, style]}>
    <T style={s.sectionTitle}>{title}</T>
    {action ? (
      <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" style={s.sectionBtn}>
        <T style={s.sectionAction}>{action}</T>
        <Icon name="chevron-forward" size={15} color={C.brand} />
      </Pressable>
    ) : null}
  </View>
);

export const Tag = ({ icon, set, label, color = C.sub, bg = C.bg }) => (
  <View style={[s.tag, { backgroundColor: bg }]}>
    {icon ? <Icon name={icon} set={set} size={13} color={color} /> : null}
    <T style={{ fontSize: 11.5, fontFamily: F.med, color, flexShrink: 1 }}>{label}</T>
  </View>
);

export const Stepper = ({ value, onChange, min = 1, max = 20, small, label = 'quantity' }) => (
  <View style={s.stepper}>
    <IconBtn icon="remove" label={`Less ${label}`} size={small ? 34 : 42} iconSize={18} bg={C.card} color={value <= min ? C.mute : C.brand} onPress={() => value > min && onChange(value - 1)} />
    <T style={[s.stepVal, small && { minWidth: 26, fontSize: 15 }]}>{value}</T>
    <IconBtn icon="add" label={`More ${label}`} size={small ? 34 : 42} iconSize={18} bg={C.brand} color={C.white} onPress={() => value < max && onChange(value + 1)} />
  </View>
);

const DISHES = {
  1: require('../../assets/dishes/1.jpg'), 2: require('../../assets/dishes/2.jpg'), 3: require('../../assets/dishes/3.jpg'),
  4: require('../../assets/dishes/4.jpg'), 5: require('../../assets/dishes/5.jpg'), 6: require('../../assets/dishes/6.jpg'),
  7: require('../../assets/dishes/7.jpg'), 8: require('../../assets/dishes/8.jpg'), 9: require('../../assets/dishes/9.jpg'),
  10: require('../../assets/dishes/10.jpg'), 11: require('../../assets/dishes/11.jpg')
};
export const DishImage = ({ id, style }) => <Image source={DISHES[id] || DISHES[1]} style={style} resizeMode="cover" accessible={false} />;

export const Logo = ({ size = 48 }) => <Image source={require('../../assets/logo.png')} style={{ width: size, height: size }} accessible={false} />;

// Solid strip behind the clock and battery icons, so page content never shows through them.
export function StatusStrip() {
  const insets = useSafeAreaInsets();
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: C.brandDark }} />;
}

// Coloured page header that leaves room for the phone's status bar.
export function Header({ title, subtitle, onBack, right, children }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[C.brand, C.brandDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.header, { paddingTop: insets.top + 12 }]}>
      <View style={s.headerRow}>
        {onBack ? <IconBtn icon="arrow-back" label="Back" onPress={onBack} color={C.white} bg="rgba(255,255,255,0.14)" /> : null}
        <View style={{ flex: 1 }}>
          <T style={s.headerTitle}>{title}</T>
          {subtitle ? <T style={s.headerSub}>{subtitle}</T> : null}
        </View>
        {right}
      </View>
      {children}
    </LinearGradient>
  );
}

export const Empty = ({ icon, title, text, action, onAction }) => (
  <View style={s.empty}>
    <View style={s.emptyIcon}><Icon name={icon} size={38} color={C.brand} /></View>
    <T style={s.emptyTitle}>{title}</T>
    <T style={s.emptyText}>{text}</T>
    {action ? <Btn title={action} onPress={onAction} style={{ marginTop: 16, alignSelf: 'center', paddingHorizontal: 28 }} /> : null}
  </View>
);

// Sideways list that runs to both screen edges.
export const HRow = ({ children, gap = 10, pad = 16, padBottom = 0, style }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={[{ flexGrow: 0, flexShrink: 0 }, style]} contentContainerStyle={{ gap, paddingHorizontal: pad, paddingBottom: padBottom }}>
    {children}
  </ScrollView>
);

export const DayPicker = ({ days, value, onChange, pad = 16 }) => (
  <HRow pad={pad}>
    {days.map((d) => {
      const on = d.key === value;
      return (
        <Pressable key={d.key} onPress={() => onChange(d.key)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${d.top} ${d.num} ${d.month}`} style={[s.day, on && s.chipOn]}>
          <T style={[s.dayTop, on && { color: '#F4D9CF' }]}>{d.top}</T>
          <T style={[s.dayNum, on && { color: C.white }]}>{d.num}</T>
          <T style={[s.dayTop, on && { color: '#F4D9CF' }]}>{d.month}</T>
        </Pressable>
      );
    })}
  </HRow>
);

const s = StyleSheet.create({
  text: { fontFamily: F.reg, color: C.ink, includeFontPadding: false },
  btn: { minHeight: 52, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 44, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 8 },
  btnOutline: { borderWidth: 1.5, borderColor: C.brand },
  btnGlass: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  btnText: { fontFamily: F.semi, fontSize: 15, flexShrink: 1, textAlign: 'center' },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.brand, borderColor: C.brand },
  chipText: { fontFamily: F.med, fontSize: 13.5 },
  fieldLabel: { fontFamily: F.med, fontSize: 13, color: C.sub, marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, minHeight: 50, fontFamily: F.reg, fontSize: 15, color: C.ink, paddingVertical: 8, outlineStyle: 'none' },
  fieldError: { color: C.red, fontSize: 12.5, marginTop: 5 },
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line, ...shadow },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingHorizontal: 16, marginTop: 26, marginBottom: 12 },
  sectionTitle: { fontFamily: F.serif, fontSize: 20, lineHeight: 28, flexShrink: 1 },
  sectionBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionAction: { fontFamily: F.semi, fontSize: 13, color: C.brand },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, flexShrink: 1 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.brandSoft, borderRadius: 26, padding: 3, alignSelf: 'flex-start' },
  stepVal: { fontFamily: F.bold, fontSize: 17, minWidth: 38, textAlign: 'center' },
  header: { paddingHorizontal: 16, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontFamily: F.serif, fontSize: 24, lineHeight: 32, color: C.white },
  headerSub: { fontSize: 13, color: '#F1CFC3', marginTop: 1 },
  empty: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 24 },
  emptyIcon: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontFamily: F.serif, fontSize: 20, lineHeight: 28, textAlign: 'center' },
  emptyText: { color: C.sub, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 4 },
  day: { width: 78, borderRadius: 16, paddingVertical: 9, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  dayTop: { fontSize: 11.5, color: C.sub, fontFamily: F.med },
  dayNum: { fontFamily: F.bold, fontSize: 19, lineHeight: 26 }
});
