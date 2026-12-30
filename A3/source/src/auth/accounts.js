// Login and sign-up. Accounts live only on this phone: there is no server.
// Passwords are never stored as typed, only as a salted hash.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const ACCOUNTS_KEY = 'royal-dir-accounts-v1';
const SESSION_KEY = 'royal-dir-session-v1';

export const SAMPLE_USER = { name: 'Hamza Khan', phone: '03001234567', sample: true };
export const GUEST_USER = { name: 'Guest', phone: 'guest', guest: true };

export function cleanPhone(input) {
  let p = String(input || '').replace(/[^\d+]/g, '');
  if (p.startsWith('+92')) p = `0${p.slice(3)}`;
  else if (p.startsWith('0092')) p = `0${p.slice(4)}`;
  else if (p.startsWith('92') && p.length === 12) p = `0${p.slice(2)}`;
  return p;
}
export const isPhone = (p) => /^03\d{9}$/.test(cleanPhone(p));

async function hash(password, salt) {
  let out = `${salt}:${password}`;
  for (let i = 0; i < 50; i += 1) out = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${out}`);
  return out;
}

async function readAccounts() {
  try { return JSON.parse(await AsyncStorage.getItem(ACCOUNTS_KEY)) || {}; } catch (_e) { return {}; }
}
const publicUser = (a) => ({ name: a.name, phone: a.phone, email: a.email || '' });

export async function signUp({ name, phone, email, password }) {
  const p = cleanPhone(phone);
  const accounts = await readAccounts();
  if (accounts[p] || p === SAMPLE_USER.phone) throw new Error('This number already has an account. Please log in.');
  const salt = Crypto.randomUUID();
  accounts[p] = { name: name.trim(), phone: p, email: (email || '').trim(), salt, hash: await hash(password, salt), created_at: new Date().toISOString() };
  await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  await AsyncStorage.setItem(SESSION_KEY, p);
  return publicUser(accounts[p]);
}

export async function logIn({ phone, password }) {
  const p = cleanPhone(phone);
  const account = (await readAccounts())[p];
  if (!account || (await hash(password, account.salt)) !== account.hash) throw new Error('Wrong phone number or password.');
  await AsyncStorage.setItem(SESSION_KEY, p);
  return publicUser(account);
}

export async function startSample() { await AsyncStorage.setItem(SESSION_KEY, 'demo'); return SAMPLE_USER; }
export async function startGuest() { await AsyncStorage.setItem(SESSION_KEY, 'guest'); return GUEST_USER; }
export async function logOut() { await AsyncStorage.removeItem(SESSION_KEY); }

export async function restoreSession() {
  try {
    const s = await AsyncStorage.getItem(SESSION_KEY);
    if (!s) return null;
    if (s === 'demo') return SAMPLE_USER;
    if (s === 'guest') return GUEST_USER;
    const a = (await readAccounts())[s];
    return a ? publicUser(a) : null;
  } catch (_e) { return null; }
}
