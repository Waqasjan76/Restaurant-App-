// Sends orders, bookings and messages to Firebase over HTTPS (Firebase REST API).
// Passwords are never sent, and phone numbers are partly hidden before they leave the phone.
// If there is no internet, the record waits on the phone and is sent the next time.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { requireOptionalNativeModule } from 'expo';
import { DATABASE_URL } from '../config/firebase';

// Small Android part in modules/connection-info. It reports the IP addresses and TLS details of a request.
const ConnectionInfo = requireOptionalNativeModule('ConnectionInfo');

const OUTBOX_KEY = 'royal-dir-outbox-v1';
const TIMEOUT = 15000;

export const cloudReady = /^https:\/\/[^/]+$/.test(DATABASE_URL);
export const cloudHost = DATABASE_URL.replace(/^https:\/\//, '');

// "03001234567" -> "0300****567"
export const maskPhone = (p) => { const d = String(p || ''); return d.length < 8 ? '' : `${d.slice(0, 4)}****${d.slice(-3)}`; };

// One network request. XMLHttpRequest is used because it also gives Android's own reason when a request is refused.
export function request(method, url, body) {
  return new Promise((resolve) => {
    const x = new XMLHttpRequest();
    const started = Date.now();
    const done = (r) => resolve({ url, ms: Date.now() - started, ...r });
    x.open(method, url);
    x.timeout = TIMEOUT;
    x.onload = () => done({ status: x.status, ok: x.status >= 200 && x.status < 300 });
    x.onerror = () => done({ status: 0, ok: false, reason: String(x._response || '') });
    x.ontimeout = () => done({ status: 0, ok: false, reason: 'timeout' });
    if (body) x.setRequestHeader('Content-Type', 'application/json');
    x.send(body ? JSON.stringify(body) : undefined);
  });
}

const put = (kind, id, data) => request('PUT', `${DATABASE_URL}/${kind}/${id}.json?print=silent`, data);
const newRecord = (kind, data) => ({ kind, id: Crypto.randomUUID(), data: { ...data, createdAt: new Date().toISOString() } });

async function readOutbox() {
  try { return JSON.parse(await AsyncStorage.getItem(OUTBOX_KEY)) || []; } catch (_e) { return []; }
}

let running = Promise.resolve();
const oneAtATime = (job) => { running = running.then(job, job); return running; };

// Sends everything that is waiting. A record stays in the list only while the internet or server is unavailable.
const flush = async () => {
  const waiting = await readOutbox();
  while (waiting.length) {
    const r = await put(waiting[0].kind, waiting[0].id, waiting[0].data);
    if (r.status === 0 || r.status >= 500) break;
    waiting.shift();
    await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(waiting));
  }
};

export const sendWaiting = () => (cloudReady ? oneAtATime(flush).catch(() => {}) : Promise.resolve());

function queue(kind, data) {
  if (!cloudReady) return;
  const record = newRecord(kind, data);
  oneAtATime(async () => {
    await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify([...(await readOutbox()), record]));
    await flush();
  }).catch(() => {});
}

export const sendOrder = (o, items) => queue('orders', {
  number: o.id, name: o.customer_name, phone: maskPhone(o.customer_phone), type: o.order_type,
  items: items.map((i) => `${i.quantity} x ${i.name}`).join(', '), total: o.total
});
export const sendBooking = (r) => queue('bookings', {
  code: r.code, name: r.customer_name, phone: maskPhone(r.customer_phone), date: r.date, time: r.slot, guests: r.guests
});

// Used by the HTTPS Security page.
export async function sendSecureMessage(text) {
  const r = newRecord('messages', { text });
  if (!ConnectionInfo) return put(r.kind, r.id, r.data);
  const url = `${DATABASE_URL}/${r.kind}/${r.id}.json?print=silent`;
  const started = Date.now();
  const info = await ConnectionInfo.send('PUT', url, JSON.stringify(r.data));
  return { url, ms: Date.now() - started, status: info.status, ok: info.status >= 200 && info.status < 300, reason: info.reason, info: info.remoteIp ? info : null };
}
// Carries no message: it only shows whether the phone allows a plain http:// connection.
export const tryPlainHttp = () => request('GET', `http://${cloudHost}/`);
