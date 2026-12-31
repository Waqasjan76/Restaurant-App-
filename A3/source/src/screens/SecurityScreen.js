import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Field, Header, Icon, T, Tag } from '../components/UI';
import { decrypt, encrypt } from '../api/aes';
import { cloudHost, cloudReady, sendSecureMessage, tryPlainHttp } from '../api/cloud';
import { C, F } from '../theme';

const SAMPLE = '2 Chicken Karahi for Table 5';

const Step = ({ icon, title, children, tone = C.brand, bg = C.brandSoft }) => (
  <View style={s.step}>
    <View style={[s.stepIcon, { backgroundColor: bg }]}><Icon name={icon} size={20} color={tone} /></View>
    <View style={{ flex: 1, minWidth: 0 }}><T style={s.stepTitle}>{title}</T>{children}</View>
  </View>
);
const Box = ({ children, color = C.ink, bg = C.bg, code }) => (
  <View style={[s.box, { backgroundColor: bg }]}><T selectable style={[s.boxText, { color }, code && s.code]}>{children}</T></View>
);

const STEPS = {
  dns: 'Find the server’s IP address', connect: 'Connect to the server (TCP)', tls: 'TLS handshake, keys agreed',
  sent: 'Encrypted message sent', reply: 'Encrypted reply received'
};
const End = ({ icon, label, ip, port }) => (
  <View style={s.end}>
    <Icon name={icon} size={22} color={C.brand} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <T style={s.endLabel}>{label}</T>
      <T selectable style={s.ip}>{ip}</T>
      <T style={s.endLabel}>Port {port}</T>
    </View>
  </View>
);

// The real connection of the last message, in the same words that Wireshark uses.
function Details({ info }) {
  const v6 = info.remoteIp.includes(':');
  const rows = [['Security', info.tls?.replace('TLSv', 'TLS ')], ['Cipher', info.cipher], ['Server certificate', info.certName], ['Checked by', info.certIssuer]];
  return (
    <Card>
      <T style={s.h}>Connection details</T>
      <View style={{ marginTop: 10 }}>
        <End icon="phone-portrait-outline" label="Source: this phone" ip={info.localIp} port={info.localPort} />
        <View style={s.arrow}><Icon name="arrow-down" size={18} color={C.green} /><T style={s.arrowText}>Encrypted</T></View>
        <End icon="server-outline" label="Destination: Firebase server" ip={info.remoteIp} port={`${info.remotePort} (HTTPS)`} />
      </View>
      {rows.filter((r) => r[1]).map(([k, v]) => <View key={k} style={s.kv}><T style={s.k}>{k}</T><T selectable style={s.v}>{v}</T></View>)}
      <T style={[s.stepTitle, { marginTop: 16 }]}>Steps</T>
      {info.steps.map((x) => (
        <View key={x.name} style={s.time}><Icon name="checkmark-circle" size={17} color={C.green} /><T style={s.timeText}>{STEPS[x.name]}</T><T style={s.ms}>{x.ms} ms</T></View>
      ))}
      <T style={[s.stepTitle, { marginTop: 16 }]}>Find it in Wireshark</T>
      <Box code>{`${v6 ? 'ipv6' : 'ip'}.addr == ${info.remoteIp} && tcp.port == ${info.localPort}`}</Box>
      <T style={s.note}>Type this in the Wireshark filter box to see the same connection.</T>
    </Card>
  );
}

// Turns the raw answer of the phone and the server into one clear line.
function explain(on, r) {
  if (on) {
    if (r.ok) return { good: true, title: 'Saved in Firebase over HTTPS', text: `The server answered ${r.status} in ${r.ms} ms.` };
    if (r.status) return { good: false, title: 'Firebase refused the message', text: `The connection was secure, but the server answered ${r.status}.` };
    return { good: false, title: 'Could not reach Firebase', text: 'Check your internet connection and try again.' };
  }
  if (/cleartext/i.test(r.reason || '')) return { good: true, title: 'Android blocked the HTTP connection', text: r.reason };
  if (r.status) return { good: false, title: 'HTTP was not blocked', text: `The server answered ${r.status}.` };
  return { good: false, title: 'HTTP connection failed', text: r.reason || 'No reason was given.' };
}

export default function SecurityScreen({ onBack }) {
  const [on, setOn] = useState(true);
  const [text, setText] = useState(SAMPLE);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(null);
  const [plain, setPlain] = useState('');
  const run = useRef(0);
  const insets = useSafeAreaInsets();

  const reset = () => { run.current += 1; setView(null); setPlain(''); setBusy(false); };
  const pick = (v) => { if (v !== on) { setOn(v); reset(); } };

  const send = async () => {
    const message = text.trim();
    if (!message) { setError('Write a message first'); return; }
    reset();
    const id = run.current;
    setBusy(true);
    try {
      const secret = on ? await encrypt(message) : null;
      if (id !== run.current) return;
      setView({ on, message, secret });
      let result = null;
      if (cloudReady) {
        const answer = await (on ? sendSecureMessage(message) : tryPlainHttp());
        result = { main: explain(on, answer), info: answer.info };
      }
      if (id === run.current) setView({ on, message, secret, result: result?.main, info: result?.info });
    } catch (e) {
      if (id === run.current) setError(e.message);
    } finally { if (id === run.current) setBusy(false); }
  };

  const open = async () => {
    const id = run.current;
    try { const t = await decrypt(view.secret); if (id === run.current) setPlain(t); } catch (e) { setError(e.message); }
  };

  const tone = on ? C.green : C.red;
  return (
    <View style={{ flex: 1 }}>
      <Header title="HTTPS Security" subtitle="How your messages stay private" onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 14 }}>
        <Card>
          <View style={s.switch}>
            {[[false, 'HTTPS OFF', 'lock-open'], [true, 'HTTPS ON', 'lock-closed']].map(([v, label, icon]) => (
              <Pressable key={label} onPress={() => pick(v)} accessibilityRole="button" accessibilityState={{ selected: on === v }} style={[s.switchBtn, on === v && { backgroundColor: v ? C.green : C.red }]}>
                <Icon name={icon} size={18} color={on === v ? C.white : C.sub} />
                <T style={[s.switchText, on === v && { color: C.white }]}>{label}</T>
              </Pressable>
            ))}
          </View>
          <View style={[s.address, { borderColor: tone }]}>
            <Icon name={on ? 'lock-closed' : 'lock-open'} size={17} color={tone} />
            <T style={s.addressText}><T style={{ color: tone, fontFamily: F.bold, fontSize: 13 }}>{on ? 'https://' : 'http://'}</T>{cloudHost || 'server address not set'}</T>
          </View>
          <Field label="Your message" icon="create-outline" value={text} onChangeText={(v) => { setText(v); setError(''); if (view || busy) reset(); }} placeholder={SAMPLE} maxLength={200} error={error} style={{ marginTop: 14 }} />
          <Btn title={on ? 'Encrypt and send' : 'Send without encryption'} icon="send" kind={on ? 'green' : 'danger'} onPress={send} loading={busy} />
        </Card>

        {view ? (
          <Card>
            <Step icon="phone-portrait-outline" title="1. You typed on your phone"><Box>{view.message}</Box></Step>
            <Step icon="eye-outline" title="2. What a hacker on the Wi-Fi sees" tone={tone} bg={on ? C.greenSoft : C.redSoft}>
              <Box code={on} color={tone} bg={on ? C.greenSoft : C.redSoft}>{view.secret ? view.secret.cipher : view.message}</Box>
              <T style={s.note}>{on ? 'Only scrambled text. It cannot be read without the key.' : 'The full message can be read and changed.'}</T>
            </Step>
            {on ? (
              <Step icon="server-outline" title="3. The server opens it with the key">
                {plain ? <Box color={C.green} bg={C.greenSoft}>{plain}</Box> : <Btn small title="Decrypt" icon="key" kind="outline" onPress={open} style={{ marginTop: 8 }} />}
              </Step>
            ) : null}
            <T style={s.note}>{on ? 'This part is a simulation with real AES-256 encryption.' : 'This part is a simulation.'} The connection below is real.</T>
          </Card>
        ) : null}

        {view ? (
          <Card>
            <View style={s.realHead}><T style={s.h}>Real connection</T><Tag icon={on ? 'lock-closed' : 'lock-open'} label={on ? 'HTTPS' : 'HTTP'} color={tone} bg={on ? C.greenSoft : C.redSoft} /></View>
            {!cloudReady ? <T style={s.body}>The Firebase address is not set in this version, so nothing was sent.</T>
              : !view.result ? <View style={s.wait}><ActivityIndicator color={C.brand} /><T style={s.body}>{on ? 'Sending to Firebase…' : 'Trying a plain HTTP connection…'}</T></View>
                : (
                  <View style={s.wait}>
                    <Icon name={view.result.good ? 'checkmark-circle' : 'alert-circle'} size={24} color={view.result.good ? C.green : C.red} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T style={s.stepTitle}>{view.result.title}</T>
                      <T selectable style={s.body}>{view.result.text}</T>
                      {!on && view.result.good ? <T style={s.body}>Your message was not sent, so Wireshark cannot show it.</T> : null}
                    </View>
                  </View>
                )}
          </Card>
        ) : null}

        {view?.info ? <Details info={view.info} /> : null}

        <Card>
          <T style={s.h}>HTTP and HTTPS</T>
          {[['lock-open-outline', C.red, 'HTTP', 'Sends plain text. Anyone on the same network can read it.'],
            ['lock-closed-outline', C.green, 'HTTPS', 'Checks the server’s certificate, then encrypts everything with a secret key.'],
            ['shield-checkmark-outline', C.brand, 'In this app', 'Orders, bookings and the message above go to Firebase over HTTPS only. Passwords never leave your phone.']].map(([icon, color, title, line]) => (
            <View key={title} style={s.fact}><Icon name={icon} size={21} color={color} /><View style={{ flex: 1 }}><T style={s.stepTitle}>{title}</T><T style={s.body}>{line}</T></View></View>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  switch: { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 16, padding: 4, gap: 4 },
  switchBtn: { flex: 1, minHeight: 48, borderRadius: 13, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  switchText: { fontFamily: F.semi, fontSize: 14, color: C.sub },
  address: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11, marginTop: 14 },
  addressText: { flex: 1, fontSize: 13, lineHeight: 19 },
  step: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  stepIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  stepTitle: { fontFamily: F.semi, fontSize: 14.5, lineHeight: 21 },
  box: { borderRadius: 12, padding: 12, marginTop: 7 },
  boxText: { fontSize: 14, lineHeight: 20, fontFamily: F.med },
  code: { fontFamily: 'monospace', fontSize: 12.5 },
  note: { color: C.sub, fontSize: 12.5, lineHeight: 18, marginTop: 6 },
  h: { fontFamily: F.serif, fontSize: 18, lineHeight: 25, flex: 1 },
  realHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  wait: { flexDirection: 'row', gap: 11, alignItems: 'flex-start' },
  body: { color: C.sub, fontSize: 13, lineHeight: 19 },
  end: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderRadius: 14, padding: 12 },
  endLabel: { color: C.sub, fontSize: 12.5, lineHeight: 18 },
  ip: { fontFamily: F.bold, fontSize: 17, lineHeight: 25 },
  arrow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 7 },
  arrowText: { color: C.green, fontFamily: F.semi, fontSize: 12.5 },
  kv: { marginTop: 11 },
  k: { color: C.sub, fontSize: 12.5, lineHeight: 18 },
  v: { fontFamily: F.semi, fontSize: 13.5, lineHeight: 20 },
  time: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 },
  timeText: { flex: 1, fontSize: 13, lineHeight: 19 },
  ms: { fontFamily: F.semi, fontSize: 12.5, color: C.sub },
  fact: { flexDirection: 'row', gap: 12, marginTop: 13 }
});
