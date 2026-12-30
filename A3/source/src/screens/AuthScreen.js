import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, DishImage, Field, Icon, Logo, StatusStrip, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { isPhone } from '../auth/accounts';
import { C, F } from '../theme';

const BLANK = { name: '', phone: '', email: '', password: '', confirm: '' };

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { auth } = useApp();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState('');
  const signup = mode === 'signup';

  const set = (k) => (v) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: '', form: '' })); };
  const swap = (m) => { setMode(m); setErrors({}); setF((p) => ({ ...p, password: '', confirm: '' })); };

  const submit = async () => {
    const e = {};
    if (!isPhone(f.phone)) e.phone = 'Enter a mobile number like 0300 1234567';
    if (signup) {
      if (f.name.trim().length < 3) e.name = 'Enter your full name';
      if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'This email does not look right';
      if (f.password.length < 6) e.password = 'Use at least 6 characters';
      if (f.confirm !== f.password) e.confirm = 'The passwords do not match';
    } else if (!f.password) e.password = 'Enter your password';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy('form');
    try { await (signup ? auth.signUp(f) : auth.logIn(f)); } catch (err) { setErrors({ form: err.message }); setBusy(''); }
  };
  const quick = async (key, fn) => { setBusy(key); try { await fn(); } catch (err) { setErrors({ form: err.message }); setBusy(''); } };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingBottom: insets.bottom }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}>
        <View style={s.hero}>
          <DishImage id={2} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
          <LinearGradient colors={['rgba(74,17,9,0.72)', 'rgba(74,17,9,0.94)']} style={StyleSheet.absoluteFill} />
          <View style={{ paddingTop: insets.top + 18, alignItems: 'center', paddingHorizontal: 20, paddingBottom: 52 }}>
            <Logo size={84} />
            <T style={s.brand}>Royal Dir Restaurant</T>
            <T style={s.tagline}>Fresh karahi, BBQ and family tables in Timergara</T>
          </View>
        </View>

        <View style={s.sheet}>
          <View style={s.switch}>
            {[['login', 'Log in'], ['signup', 'Sign up']].map(([k, label]) => (
              <Pressable key={k} onPress={() => swap(k)} accessibilityRole="tab" accessibilityState={{ selected: mode === k }} style={[s.switchBtn, mode === k && s.switchOn]}>
                <T style={[s.switchText, mode === k && { color: C.white }]}>{label}</T>
              </Pressable>
            ))}
          </View>

          <T style={s.title}>{signup ? 'Create your account' : 'Welcome back'}</T>
          <T style={s.sub}>{signup ? 'Book tables, save dishes and collect points.' : 'Log in to order food and book your table.'}</T>

          {errors.form ? (
            <View style={s.error} accessibilityLiveRegion="polite"><Icon name="alert-circle" size={19} color={C.red} /><T style={s.errorText}>{errors.form}</T></View>
          ) : null}

          {signup ? <Field label="Full name" icon="person-outline" placeholder="Your name" value={f.name} onChangeText={set('name')} error={errors.name} autoComplete="name" /> : null}
          <Field label="Mobile number" icon="call-outline" placeholder="0300 1234567" value={f.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" autoComplete="tel" />
          {signup ? <Field label="Email (optional)" icon="mail-outline" placeholder="name@example.com" value={f.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" /> : null}
          <Field label="Password" icon="lock-closed-outline" placeholder={signup ? 'At least 6 characters' : 'Your password'} value={f.password} onChangeText={set('password')} error={errors.password} secure autoCapitalize="none" onSubmitEditing={signup ? undefined : submit} />
          {signup ? <Field label="Confirm password" icon="lock-closed-outline" placeholder="Type it again" value={f.confirm} onChangeText={set('confirm')} error={errors.confirm} secure autoCapitalize="none" onSubmitEditing={submit} /> : null}

          <Btn title={signup ? 'Create account' : 'Log in'} icon={signup ? 'person-add-outline' : 'log-in-outline'} onPress={submit} loading={busy === 'form'} disabled={!!busy && busy !== 'form'} style={{ marginTop: 4 }} />

          <View style={s.or}><View style={s.line} /><T style={s.orText}>or</T><View style={s.line} /></View>

          <Btn title="Use the sample account" icon="sparkles" kind="gold" onPress={() => quick('sample', auth.startSample)} loading={busy === 'sample'} disabled={!!busy && busy !== 'sample'} />
          <Btn title="Continue as guest" icon="walk-outline" kind="outline" onPress={() => quick('guest', auth.startGuest)} loading={busy === 'guest'} disabled={!!busy && busy !== 'guest'} style={{ marginTop: 10 }} />

          <T style={s.note}>Accounts are saved only on this phone. Please don’t use a password you use anywhere else.</T>
        </View>
      </ScrollView>
      <StatusStrip />
    </View>
  );
}

const s = StyleSheet.create({
  hero: { overflow: 'hidden' },
  brand: { fontFamily: F.serif, fontSize: 29, lineHeight: 38, color: C.white, textAlign: 'center', marginTop: 8 },
  tagline: { color: '#F6DDD3', fontSize: 14, textAlign: 'center', marginTop: 4 },
  sheet: { flex: 1, backgroundColor: C.bg, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  switch: { flexDirection: 'row', backgroundColor: C.brandSoft, borderRadius: 16, padding: 4 },
  switchBtn: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  switchOn: { backgroundColor: C.brand },
  switchText: { fontFamily: F.semi, fontSize: 14.5, color: C.brand },
  title: { fontFamily: F.serif, fontSize: 25, lineHeight: 34, marginTop: 20 },
  sub: { color: C.sub, fontSize: 14, marginBottom: 18, marginTop: 2 },
  error: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: C.redSoft, borderRadius: 13, padding: 12, marginBottom: 14 },
  errorText: { color: C.red, fontSize: 13.5, flex: 1 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  line: { flex: 1, height: 1, backgroundColor: C.line },
  orText: { color: C.mute, fontSize: 13 },
  note: { color: C.sub, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 18 }
});
