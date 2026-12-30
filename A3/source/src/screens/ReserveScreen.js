import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { Btn, Card, Chip, DayPicker, Field, Header, Icon, Stepper, T } from '../components/UI';
import { useApp } from '../context/AppContext';
import { useUI } from '../context/UIContext';
import { isPhone } from '../auth/accounts';
import { C, F, nextDays, openSlots, prettyDate } from '../theme';

const SEATING = [['No preference', 'silverware-fork-knife'], ['Family hall', 'account-group'], ['Quiet corner', 'sofa'], ['Near a window', 'window-open-variant']];
const OCCASIONS = [['Family meal', 'silverware-fork-knife'], ['Birthday', 'cake-variant'], ['Business', 'briefcase-outline']];

const Label = ({ icon, children }) => <View style={s.label}><Icon name={icon} size={18} color={C.brand} /><T style={s.labelText}>{children}</T></View>;

export default function ReserveScreen({ preset, onBack, onReserved }) {
  const insets = useSafeAreaInsets();
  const { homeData, accountPhone, contactName, contactPhone } = useApp();
  const { dialog } = useUI();
  const all = homeData.timeSlots;
  const days = useMemo(() => nextDays(14).filter((d) => openSlots(d.key, all).length), [all]);

  const [date, setDate] = useState(preset.date || days[0]?.key);
  const [slot, setSlot] = useState(preset.slot || '');
  const [guests, setGuests] = useState(preset.guests || 4);
  const [seating, setSeating] = useState('No preference');
  const [occasion, setOccasion] = useState('');
  const [name, setName] = useState(contactName);
  const [phone, setPhone] = useState(contactPhone);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const slots = openSlots(date, all);
  const groups = [
    ['Morning', slots.filter((t) => t.endsWith('AM'))],
    ['Afternoon', slots.filter((t) => /^(12|1|2|3|4):\d+ PM/.test(t))],
    ['Evening', slots.filter((t) => /^([5-9]|10|11):\d+ PM/.test(t))]
  ].filter(([, list]) => list.length);

  const submit = async () => {
    const e = {};
    if (!slots.includes(slot)) e.slot = 'Please choose a time';
    if (name.trim().length < 3) e.name = 'Enter your name';
    if (!isPhone(phone)) e.phone = 'Enter a mobile number like 0300 1234567';
    setErrors(e);
    if (Object.keys(e).length) {
      dialog({ icon: 'alert-circle', tone: 'error', title: 'Almost there', message: Object.values(e).join('\n') });
      return;
    }
    setBusy(true);
    try {
      const { reservation } = await api.createReservation({ accountPhone, customerName: name, customerPhone: phone, date, slot, guests, seating, occasion, notes });
      onReserved(reservation, prettyDate(date));
    } catch (err) {
      setBusy(false);
      dialog({ icon: 'alert-circle', tone: 'error', title: 'Could not book the table', message: err.message });
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title="Reserve a table" subtitle="Your seats at Royal Dir Restaurant" onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: 18, gap: 14 }}>
        <View>
          <View style={{ paddingHorizontal: 16 }}><Label icon="calendar-outline">Which day?</Label></View>
          <DayPicker days={days} value={date} onChange={(k) => { setDate(k); setSlot(''); }} />
        </View>

        <Card style={s.card}>
          <Label icon="time-outline">What time?</Label>
          {groups.map(([g, list]) => (
            <View key={g} style={{ marginBottom: 10 }}>
              <T style={s.group}>{g}</T>
              <View style={s.wrap}>{list.map((t) => <Chip key={t} label={t} active={slot === t} onPress={() => { setSlot(t); setErrors((e) => ({ ...e, slot: '' })); }} />)}</View>
            </View>
          ))}
          {errors.slot ? <T style={s.err}>{errors.slot}</T> : null}
        </Card>

        <Card style={[s.card, s.between]}>
          <View style={{ flex: 1 }}><T style={s.labelText}>How many guests?</T><T style={s.hint}>Up to 20 people</T></View>
          <Stepper value={guests} onChange={setGuests} label="guests" />
        </Card>

        <Card style={s.card}>
          <Label icon="people-outline">Where would you like to sit?</Label>
          <View style={s.wrap}>{SEATING.map(([k, i]) => <Chip key={k} label={k} set="mc" icon={i} active={seating === k} onPress={() => setSeating(k)} />)}</View>
          <View style={{ height: 16 }} />
          <Label icon="gift-outline">Occasion (optional)</Label>
          <View style={s.wrap}>{OCCASIONS.map(([k, i]) => <Chip key={k} label={k} set="mc" icon={i} active={occasion === k} onPress={() => setOccasion(occasion === k ? '' : k)} />)}</View>
        </Card>

        <Card style={s.card}>
          <Field label="Name for the booking" icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" error={errors.name} />
          <Field label="Mobile number" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="0300 1234567" keyboardType="phone-pad" error={errors.phone} />
          <Field label="Special request (optional)" icon="create-outline" value={notes} onChangeText={setNotes} placeholder="High chair, birthday cake, less spicy food" multiline style={{ marginBottom: 0 }} />
        </Card>
      </ScrollView>
      <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <T style={s.barText}>{prettyDate(date)}{slot ? ` at ${slot}` : ''} · {guests} {guests === 1 ? 'guest' : 'guests'}</T>
        <Btn title="Confirm reservation" icon="checkmark-circle" onPress={submit} loading={busy} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 16 },
  between: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  labelText: { fontFamily: F.semi, fontSize: 15.5, flexShrink: 1 },
  group: { color: C.sub, fontSize: 12.5, marginBottom: 7 },
  hint: { color: C.sub, fontSize: 12.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  err: { color: C.red, fontSize: 13 },
  bar: { backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  barText: { textAlign: 'center', color: C.sub, fontSize: 13, fontFamily: F.med }
});
