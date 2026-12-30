// Built-in data layer: the restaurant data and the logic of the original Express +
// SQLite server (server/server.js, server/db.js) now run inside the app, so it works
// offline on any phone. Orders, loyalty points, favourites and inquiries are saved on
// the device with AsyncStorage. The api object keeps the same methods and response
// shapes as before, so the screens did not need to change.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sendBooking, sendOrder } from './cloud';

const STORAGE_KEY = 'royal-dir-local-db-v1';

const RESTAURANT = {
  id: 1,
  name: 'Royal Dir Family Kitchen',
  tagline: 'Fresh Karahi, BBQ & Morning Paratha — Pre-Order to Skip the Wait',
  address: 'Shaheed Chowk, Balambat Rd, Timergara, Lower Dir',
  phone: '+92 302 8221000',
  hours: 'Daily: 7:30 AM – 1:00 AM',
  rating: 4.7,
  review_count: 677,
  estimated_wait_note: 'Pre-order your meal or reserve a family table ahead so food is ready when you arrive.',
  whatsapp: '923028221000',
  city: 'Timergara, Lower Dir'
};

const TIME_SLOTS = [
  '7:30 AM', '8:00 AM', '8:30 AM', '12:00 PM', '1:00 PM', '1:30 PM',
  '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM',
  '9:00 PM', '9:30 PM', '10:00 PM'
];

const MENU = [
  ['Mutton Shinwari Karahi (1 Kg)', 'Karahi & Handi', 'Tender local mutton cooked in fresh tomatoes, green chilies, and traditional rock salt with zero heavy oil.', 3400, 28, 'Medium', 1, 'karahi'],
  ['Chicken Makhni Karahi (Full)', 'Karahi & Handi', 'Rich butter-finished chicken karahi simmered with ginger juliennes, crushed coriander, and cream.', 2150, 22, 'Mild', 1, 'karahi'],
  ['Peshawari Chapli Kabab Platter', 'BBQ & Grill', 'Two crispy hand-pressed beef chapli kababs served with hot naan, mint chutney, and fresh salad.', 850, 15, 'Medium', 1, 'bbq'],
  ['Chicken Malai Boti (12 Pcs)', 'BBQ & Grill', 'Charcoal-grilled boneless chicken cubes marinated in yogurt, cream, and mild aromatic spices.', 1100, 18, 'Mild', 0, 'bbq'],
  ['Seekh Kabab Family Platter', 'BBQ & Grill', 'Six juicy minced beef & chicken seekh kababs straight from the charcoal grill with raita and 3 naan.', 1450, 18, 'Spicy', 0, 'bbq'],
  ['Crispy Lachha Paratha & Omelette', 'Breakfast', 'Flaky golden paratha paired with a spiced desi omelette — pre-order so you never wait 40 minutes at breakfast!', 350, 12, 'Mild', 1, 'breakfast'],
  ['Halwa Puri Nashta Combo', 'Breakfast', 'Two hot puris, chana masala, aloo bhaji, and sweet suji halwa served fresh every morning.', 420, 10, 'Mild', 0, 'breakfast'],
  ['Royal Crunch Zinger Burger', 'Fast Food', 'Crispy fried chicken fillet with cheddar cheese, iceberg lettuce, garlic mayo, and seasoned fries.', 650, 14, 'Medium', 1, 'fastfood'],
  ['Grilled Chicken Club Sandwich', 'Fast Food', 'Triple-decker toasted sandwich layered with smoky grilled chicken, egg, cheese, and fries.', 580, 12, 'Mild', 0, 'fastfood'],
  ['Kashmiri Pink Chai (Pot for 4)', 'Drinks & Chai', 'Slow-brewed cardamom pink tea topped with crushed pistachios and almonds.', 480, 10, 'None', 1, 'chai'],
  ['Fresh Mint Margarita', 'Drinks & Chai', 'Chilled sparkling mint-lime cooler blended with crushed ice — refreshing after a long drive.', 260, 5, 'None', 0, 'drink']
].map(([name, category, description, price, prep_time_mins, spice_level, is_popular, image_key], i) => ({
  id: i + 1,
  // Keep "(1 Kg)" together on one line.
  name: name.replace(/\(.*\)/, (m) => m.replace(/ /g, '\u00a0')),
  category,
  description,
  price,
  prep_time_mins,
  spice_level,
  is_popular,
  is_available: 1,
  image_key
}));

const OFFERS = [
  { id: 1, title: 'Pre-Order Express 10% Off', subtitle: 'Book your family table or takeaway ahead and save 10%', code: 'SKIPWAIT10', discount_percent: 10, min_order: 1000, valid_until: '31 Dec 2026' },
  { id: 2, title: 'Morning Paratha Deal', subtitle: '15% off breakfast orders between 7:30 AM and 11:00 AM', code: 'MORNING15', discount_percent: 15, min_order: 500, valid_until: '31 Dec 2026' }
];

// Same sample returning customer the server seeded, so the loyalty screen has an example.
function seedState() {
  const now = new Date().toISOString();
  const samplePhone = '03001234567';
  return {
    nextOrderId: 2,
    nextInquiryId: 1,
    nextReservationId: 1001,
    reservations: [],
    orders: [
      {
        id: 1,
        customer_name: 'Hamza Khan',
        customer_phone: samplePhone,
        order_type: 'Dine-In Pre-Order',
        table_slot: '8:00 PM Today',
        guests_count: 4,
        items_json: JSON.stringify([
          { id: 1, name: 'Mutton Shinwari Karahi (1 Kg)', price: 3400, quantity: 1 },
          { id: 10, name: 'Kashmiri Pink Chai (Pot for 4)', price: 480, quantity: 1 }
        ]),
        subtotal: 3880,
        discount: 388,
        total: 3492,
        points_earned: 70,
        status: 'Completed',
        notes: 'Family hall corner table please',
        created_at: now
      }
    ],
    loyalty: {
      [samplePhone]: { phone: samplePhone, customer_name: 'Hamza Khan', points: 70, visits_count: 1, updated_at: now }
    },
    favorites: [
      { phone: samplePhone, menu_item_id: 1, created_at: now },
      { phone: samplePhone, menu_item_id: 6, created_at: now }
    ],
    inquiries: []
  };
}

let statePromise = null;

function loadState() {
  if (!statePromise) {
    statePromise = AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => (raw ? JSON.parse(raw) : seedState()))
      .catch(() => seedState());
  }
  return statePromise;
}

async function saveState(state) {
  statePromise = Promise.resolve(state);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function fail(message) {
  throw new Error(message);
}

function normalizePhone(phone) {
  return String(phone || '').replace(/[\s-]/g, '').trim();
}

const availableMenu = () => MENU.filter((m) => m.is_available === 1);

// Kept so existing imports keep working; there is no server URL any more.
export function getApiBaseUrl() {
  return 'on-device';
}

export function setApiBaseUrl() {}

export const api = {
  health: async () => ({ ok: true, service: 'royal-dir-restaurant-local', menuCount: MENU.length }),

  getHome: async () => {
    const featured = availableMenu().filter((m) => m.is_popular === 1);
    const categories = [...new Set(availableMenu().map((m) => m.category))].sort();
    return { restaurant: RESTAURANT, featured, offers: OFFERS, categories, timeSlots: TIME_SLOTS };
  },

  getMenu: async (category = 'All', q = '') => {
    let items = availableMenu();
    if (category && category !== 'All') items = items.filter((m) => m.category === category);
    const term = String(q || '').trim().toLowerCase();
    if (term) {
      items = items.filter(
        (m) => m.name.toLowerCase().replace(/\u00a0/g, ' ').includes(term) || m.description.toLowerCase().includes(term)
      );
    }
    items = [...items].sort((a, b) => b.is_popular - a.is_popular || a.id - b.id);
    return { items };
  },

  getMenuItem: async (id) => {
    const item = MENU.find((m) => m.id === Number(id));
    if (!item) fail('Menu item not found');
    return { item };
  },

  getOrdersAndLoyalty: async (phoneInput) => {
    const phone = normalizePhone(phoneInput);
    if (!phone) fail('Phone number is required');
    const state = await loadState();
    const orders = state.orders
      .filter((o) => (o.account_phone || o.customer_phone) === phone)
      .sort((a, b) => b.id - a.id)
      .map((o) => ({ ...o, items: JSON.parse(o.items_json) }));
    const loyalty = state.loyalty[phone] || { phone, customer_name: 'Guest', points: 0, visits_count: 0 };
    return { orders, loyalty };
  },

  createOrder: async (payload) => {
    const { accountPhone, customerName, customerPhone, orderType, tableSlot, guestsCount, items, promoCode, notes } = payload || {};
    const cleanName = String(customerName || '').trim();
    const cleanPhone = normalizePhone(customerPhone);
    // Orders and points belong to the signed-in account, even if another contact number is typed.
    const account = normalizePhone(accountPhone) || cleanPhone;
    const allowedTypes = ['Dine-In Pre-Order', 'Takeaway', 'Delivery'];

    if (!cleanName || !cleanPhone) fail('Customer name and phone number are required.');
    if (!allowedTypes.includes(orderType)) fail('Invalid order type.');
    if (!Array.isArray(items) || items.length === 0) fail('Please add at least one menu item.');
    if (orderType === 'Dine-In Pre-Order' && !String(tableSlot || '').trim()) {
      fail('Please select an arrival/table time slot for Dine-In Pre-Order.');
    }

    const verifiedItems = [];
    let subtotal = 0;
    for (const entry of items) {
      const qty = Math.max(1, Math.min(20, Number(entry.quantity) || 1));
      const menuItem = availableMenu().find((m) => m.id === Number(entry.id));
      if (!menuItem) fail(`Invalid menu item ID: ${entry.id}`);
      subtotal += menuItem.price * qty;
      verifiedItems.push({ id: menuItem.id, name: menuItem.name, price: menuItem.price, quantity: qty });
    }

    let discount = 0;
    let appliedPromo = null;
    if (promoCode && String(promoCode).trim()) {
      const code = String(promoCode).trim().toUpperCase();
      const offer = OFFERS.find((o) => o.code.toUpperCase() === code);
      if (offer && subtotal >= offer.min_order) {
        discount = Math.round((subtotal * offer.discount_percent) / 100);
        appliedPromo = offer.code;
      }
    }

    const total = Math.max(0, subtotal - discount);
    const pointsEarned = Math.max(5, Math.floor(total / 50));
    const now = new Date().toISOString();

    const state = await loadState();
    const order = {
      id: state.nextOrderId,
      customer_name: cleanName,
      customer_phone: cleanPhone,
      account_phone: account,
      order_type: orderType,
      table_slot: tableSlot ? String(tableSlot).trim() : null,
      guests_count: Number(guestsCount) || 1,
      items_json: JSON.stringify(verifiedItems),
      subtotal,
      discount,
      total,
      points_earned: pointsEarned,
      status: orderType === 'Dine-In Pre-Order' ? 'Table & Kitchen Reserved' : 'Confirmed',
      notes: notes ? String(notes).trim() : '',
      created_at: now
    };

    const existing = state.loyalty[account];
    const loyalty = existing
      ? { ...existing, customer_name: cleanName, points: existing.points + pointsEarned, visits_count: existing.visits_count + 1, updated_at: now }
      : { phone: account, customer_name: cleanName, points: pointsEarned, visits_count: 1, updated_at: now };

    await saveState({
      ...state,
      nextOrderId: state.nextOrderId + 1,
      orders: [...state.orders, order],
      loyalty: { ...state.loyalty, [account]: loyalty }
    });

    sendOrder(order, verifiedItems);
    return { order: { ...order, items: verifiedItems, appliedPromo }, loyalty };
  },

  getFavorites: async (phoneInput) => {
    const phone = normalizePhone(phoneInput);
    if (!phone) fail('Phone number is required');
    const state = await loadState();
    const items = state.favorites
      .filter((f) => f.phone === phone)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0))
      .map((f) => MENU.find((m) => m.id === f.menu_item_id))
      .filter(Boolean);
    return { items, favoriteIds: items.map((i) => i.id) };
  },

  toggleFavorite: async (phoneInput, menuItemIdInput) => {
    const phone = normalizePhone(phoneInput);
    const menuItemId = Number(menuItemIdInput);
    if (!phone || !menuItemId) fail('Phone and menuItemId are required');
    const state = await loadState();
    const exists = state.favorites.some((f) => f.phone === phone && f.menu_item_id === menuItemId);
    const favorites = exists
      ? state.favorites.filter((f) => !(f.phone === phone && f.menu_item_id === menuItemId))
      : [...state.favorites, { phone, menu_item_id: menuItemId, created_at: new Date().toISOString() }];
    await saveState({ ...state, favorites });
    return {
      isFavorite: !exists,
      favoriteIds: favorites.filter((f) => f.phone === phone).map((f) => f.menu_item_id)
    };
  },

  // Table reservations made from the Home page.
  createReservation: async (payload) => {
    const { accountPhone, customerName, customerPhone, date, slot, guests, seating, occasion, notes } = payload || {};
    const name = String(customerName || '').trim();
    const phone = normalizePhone(customerPhone);
    if (!name || !phone) fail('Name and phone number are required.');
    if (!date || !slot) fail('Please choose a day and time.');
    const state = await loadState();
    const list = state.reservations || [];
    const account = normalizePhone(accountPhone) || phone;
    if (list.some((r) => r.account_phone === account && r.date === date && r.slot === slot && r.status === 'Reserved')) {
      fail('You already have a table booked at this time.');
    }
    const id = state.nextReservationId || 1001;
    const reservation = {
      id,
      code: `RD-${id}`,
      account_phone: account,
      customer_name: name,
      customer_phone: phone,
      date,
      slot,
      guests: Math.max(1, Math.min(20, Number(guests) || 1)),
      seating: seating || 'No preference',
      occasion: occasion || '',
      notes: String(notes || '').trim(),
      status: 'Reserved',
      created_at: new Date().toISOString()
    };
    await saveState({ ...state, nextReservationId: id + 1, reservations: [...list, reservation] });
    sendBooking(reservation);
    return { reservation };
  },

  getReservations: async (phoneInput) => {
    const phone = normalizePhone(phoneInput);
    const state = await loadState();
    return { reservations: (state.reservations || []).filter((r) => r.account_phone === phone).sort((a, b) => b.id - a.id) };
  },

  cancelReservation: async (id) => {
    const state = await loadState();
    await saveState({ ...state, reservations: (state.reservations || []).map((r) => (r.id === id ? { ...r, status: 'Cancelled' } : r)) });
    return { ok: true };
  },

  sendInquiry: async (payload) => {
    const cleanName = String(payload?.customerName || '').trim();
    const cleanPhone = normalizePhone(payload?.customerPhone);
    const subject = String(payload?.subject || '').trim() || 'General Inquiry';
    const message = String(payload?.message || '').trim();
    if (!cleanName || !cleanPhone || !message) fail('Name, phone, and message are required.');

    const state = await loadState();
    const inquiry = {
      id: state.nextInquiryId,
      customer_name: cleanName,
      customer_phone: cleanPhone,
      subject,
      message,
      created_at: new Date().toISOString()
    };
    await saveState({ ...state, nextInquiryId: state.nextInquiryId + 1, inquiries: [...state.inquiries, inquiry] });
    return {
      inquiryId: inquiry.id,
      message: 'Your inquiry has been saved on this phone. Tap "Send on WhatsApp" to send it to the restaurant now.'
    };
  }
};
