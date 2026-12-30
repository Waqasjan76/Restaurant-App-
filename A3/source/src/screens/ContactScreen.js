import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { api } from '../api/client';
import { cloudReady } from '../api/cloud';
import { Btn, Card, Field, Header, Icon, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { isPhone } from '../auth/accounts';
import { C, F } from '../theme';

const Row = ({ icon, title, text }) => (
  <View style={s.row}><View style={s.icon}><Icon name={icon} size={20} color={C.brand} /></View><View style={{ flex: 1 }}><T style={s.rowTitle}>{title}</T><T style={s.rowText}>{text}</T></View></View>
);

export default function ContactScreen({ onReserve, onSecurity }) {
  const { homeData, contactName, contactPhone } = useApp();
  const { dialog } = useUI();
  const r = homeData.restaurant;
  const [name, setName] = useState(contactName);
  const [phone, setPhone] = useState(contactPhone);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const open = (url) => Linking.openURL(url).catch(() => dialog({ icon: 'alert-circle', tone: 'error', title: 'Could not open', message: 'No app on this phone can open it.' }));
  const whatsapp = (text) => open(`https://wa.me/${r.whatsapp}?text=${encodeURIComponent(text)}`);

  const send = async () => {
    const e = {};
    if (name.trim().length < 3) e.name = 'Enter your name';
    if (!isPhone(phone)) e.phone = 'Enter a mobile number like 0300 1234567';
    if (!message.trim()) e.message = 'Write your message';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await api.sendInquiry({ customerName: name, customerPhone: phone, message });
      const text = `${message.trim()}\n\n${name.trim()}, ${phone.trim()}`;
      setMessage('');
      dialog({ icon: 'chatbubble-ellipses-outline', tone: 'success', title: 'Message saved', message: 'It is saved on this phone. Send it on WhatsApp so the restaurant receives it.', actions: [{ label: 'Send on WhatsApp', icon: 'logo-whatsapp', kind: 'green', onPress: () => whatsapp(text) }, { label: 'Not now' }] });
    } catch (err) {
      dialog({ icon: 'alert-circle', tone: 'error', title: 'Message not saved', message: err.message });
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title="Visit us" subtitle={r.city} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Card>
          <Row icon="location" title="Address" text={r.address} />
          <Row icon="time" title="Opening hours" text={r.hours} />
          <Row icon="call" title="Phone" text={r.phone} />
          <Row icon="star" title={`${r.rating} out of 5`} text={`${r.review_count} reviews on Google Maps`} />
          <View style={s.btns}>
            <Btn small title="Call" icon="call" onPress={() => open(`tel:${r.phone.replace(/\s/g, '')}`)} style={{ flex: 1 }} />
            <Btn small title="WhatsApp" icon="logo-whatsapp" kind="green" onPress={() => whatsapp('Assalam o Alaikum! I would like to ask about your menu and tables.')} style={{ flex: 1 }} />
          </View>
          <Btn small title="Reserve a table" icon="calendar" kind="outline" onPress={onReserve} style={{ marginTop: 10 }} />
        </Card>
        <Card>
          <T style={s.h}>Send a message</T>
          <Field label="Name" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" error={errors.name} />
          <Field label="Mobile number" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="0300 1234567" keyboardType="phone-pad" error={errors.phone} />
          <Field label="Message" icon="create-outline" value={message} onChangeText={setMessage} placeholder="How can we help?" multiline error={errors.message} />
          <Btn title="Send message" icon="send" onPress={send} loading={busy} />
        </Card>
        <Pressable onPress={onSecurity} accessibilityRole="button" style={({ pressed }) => [s.secure, pressed && { opacity: 0.8 }]}>
          <View style={[s.icon, { backgroundColor: C.greenSoft }]}><Icon name="shield-checkmark" size={21} color={C.green} /></View>
          <View style={{ flex: 1 }}><T style={s.rowTitle}>HTTPS Security</T><T style={s.rowText}>See how your messages are encrypted</T></View>
          <Icon name="chevron-forward" size={19} color={C.sub} />
        </Pressable>
        <View style={s.about}>
          <Icon name="information-circle" size={22} color={C.goldInk} />
          <T style={s.aboutText}>This app was made for a university assignment. Dish pictures are drawings. {cloudReady ? 'Orders and bookings are saved on this phone, and a copy goes to our Firebase database over HTTPS.' : 'Orders and bookings are saved only on this phone.'}</T>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8 },
  icon: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontFamily: F.semi, fontSize: 14.5 },
  rowText: { color: C.sub, fontSize: 13.5, lineHeight: 20 },
  btns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  h: { fontFamily: F.serif, fontSize: 18, lineHeight: 25, marginBottom: 12 },
  secure: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 14 },
  about: { flexDirection: 'row', gap: 12, backgroundColor: C.goldSoft, borderRadius: 16, padding: 14 },
  aboutText: { flex: 1, color: C.goldInk, fontSize: 13, lineHeight: 20 }
});
