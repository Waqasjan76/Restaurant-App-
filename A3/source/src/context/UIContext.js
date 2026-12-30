// In-app messages: a small toast and a designed dialog, instead of plain system alerts.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../theme';
import { Btn, Icon, T } from '../components/UI';

const UIContext = createContext(null);
export const useUI = () => useContext(UIContext);

export function UIProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toastMsg, setToastMsg] = useState(null);
  const [box, setBox] = useState(null);
  const timer = useRef(null);

  const toast = useCallback((text, icon = 'checkmark-circle') => {
    clearTimeout(timer.current);
    setToastMsg({ text, icon });
    timer.current = setTimeout(() => setToastMsg(null), 1800);
  }, []);
  const dialog = useCallback((d) => setBox(d), []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!box) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setBox(null); return true; });
    return () => sub.remove();
  }, [box]);

  const press = (a) => { setBox(null); if (a.onPress) a.onPress(); };
  const actions = box?.actions || [{ label: 'OK' }];

  return (
    <UIContext.Provider value={{ toast, dialog }}>
      <View style={{ flex: 1 }}>
        {children}
        {toastMsg ? (
          <View pointerEvents="none" style={[s.toastWrap, { top: insets.top + 12 }]}>
            <View style={s.toast} accessibilityLiveRegion="polite">
              <Icon name={toastMsg.icon} size={20} color={C.gold} />
              <T style={s.toastText}>{toastMsg.text}</T>
            </View>
          </View>
        ) : null}
        {box ? (
          <View style={[StyleSheet.absoluteFill, s.scrim, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setBox(null)} accessibilityLabel="Close message" />
            <View style={s.box} accessibilityViewIsModal>
              <ScrollView bounces={false} contentContainerStyle={{ padding: 22, alignItems: 'center' }}>
                <View style={[s.boxIcon, box.tone === 'error' && { backgroundColor: C.redSoft }, box.tone === 'success' && { backgroundColor: C.greenSoft }]}>
                  <Icon name={box.icon || 'information-circle'} size={34} color={box.tone === 'error' ? C.red : box.tone === 'success' ? C.green : C.brand} />
                </View>
                <T style={s.boxTitle}>{box.title}</T>
                {box.message ? <T style={s.boxMsg}>{box.message}</T> : null}
                {(box.rows || []).map(([k, v]) => (
                  <View key={k} style={s.boxRow}>
                    <T style={s.boxKey}>{k}</T>
                    <T style={s.boxVal}>{v}</T>
                  </View>
                ))}
                <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 18 }}>
                  {actions.map((a, i) => (
                    <Btn key={a.label} title={a.label} icon={a.icon} kind={a.kind || (i === 0 ? 'primary' : 'outline')} onPress={() => press(a)} />
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        ) : null}
      </View>
    </UIContext.Provider>
  );
}

const s = StyleSheet.create({
  toastWrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, maxWidth: '100%' },
  toastText: { color: C.white, fontFamily: F.med, fontSize: 13.5, flexShrink: 1 },
  scrim: { backgroundColor: 'rgba(30,10,5,0.6)', justifyContent: 'center', paddingHorizontal: 22 },
  box: { backgroundColor: C.card, borderRadius: 24, maxHeight: '100%', overflow: 'hidden', width: '100%', maxWidth: 420, alignSelf: 'center', flexShrink: 1 },
  boxIcon: { width: 66, height: 66, borderRadius: 33, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' },
  boxTitle: { fontFamily: F.serif, fontSize: 22, lineHeight: 30, textAlign: 'center', marginTop: 12 },
  boxMsg: { color: C.sub, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  boxRow: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', gap: 16, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  boxKey: { color: C.sub, fontSize: 13.5 },
  boxVal: { fontFamily: F.semi, fontSize: 13.5, flexShrink: 1, textAlign: 'right' }
});
