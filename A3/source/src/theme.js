// One place for colours, fonts and small helpers, so every page looks the same.
export const C = {
  brand: '#7A2213', brandDark: '#4A1109', brandSoft: '#F9E9E3',
  gold: '#E9AE43', goldSoft: '#FDF1D6', goldInk: '#7A4B06',
  bg: '#FBF6F0', card: '#FFFFFF', line: '#EDE3D9',
  ink: '#2A1712', sub: '#6F5D55', mute: '#8C7A71',
  green: '#1E7B4B', greenSoft: '#E4F4EB', red: '#C2281D', redSoft: '#FCE9E6', white: '#FFFFFF'
};

export const F = {
  reg: 'Poppins_400Regular', med: 'Poppins_500Medium', semi: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold', serif: 'PlayfairDisplay_700Bold'
};

export const shadow = { shadowColor: '#4A1109', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

export const rs = (n) => `Rs. ${String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

export const CATEGORY_ICONS = {
  All: 'silverware-fork-knife', 'Karahi & Handi': 'pot-steam', 'BBQ & Grill': 'grill',
  Breakfast: 'egg-fried', 'Fast Food': 'hamburger', 'Drinks & Chai': 'tea'
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n) => String(n).padStart(2, '0');

export const dateKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

export function nextDays(count = 14) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    return { key: dateKey(d), top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[d.getDay()], num: d.getDate(), month: MONTHS[d.getMonth()] };
  });
}

export function prettyDate(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DAYS[dt.getDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

export function prettyStamp(iso) {
  const d = new Date(iso);
  const h = d.getHours();
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${two(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
}

// "7:30 PM" on "2026-12-30" -> Date
export function slotDate(key, slot) {
  const [y, m, d] = key.split('-').map(Number);
  const [, h, min, ap] = slot.match(/(\d+):(\d+) (AM|PM)/);
  return new Date(y, m - 1, d, (Number(h) % 12) + (ap === 'PM' ? 12 : 0), Number(min));
}

// Times that can still be booked on that day (at least 30 minutes from now).
export const openSlots = (key, slots) => slots.filter((s) => slotDate(key, s).getTime() > Date.now() + 30 * 60000);
