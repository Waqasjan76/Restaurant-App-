# Assignment 3: Royal Dir Restaurant App

Mobile Application Development, Fall 2026 · Abasyn University Islamabad Campus · Instructor: Dr. Sadaf Tanvir

**Group project by:** Roman Uddin and Waqas Jan  
**Business:** Royal Dir Restaurant, Timergara, Lower Dir

### [Download the Android APK](https://github.com/Waqasjan76/Restaurant-App-/raw/apk/Royal_Dir_Restaurant.apk) (60 MB, version 1.3)

<p>
  <img src="screenshots/1-login.png" width="23%" alt="Log in">
  <img src="screenshots/2-home.png" width="23%" alt="Home">
  <img src="screenshots/3-reserve.png" width="23%" alt="Reserve a table">
  <img src="screenshots/4-booked.png" width="23%" alt="Table booked">
</p>
<p>
  <img src="screenshots/5-menu.png" width="23%" alt="Menu">
  <img src="screenshots/6-dish.png" width="23%" alt="Dish page">
  <img src="screenshots/7-order.png" width="23%" alt="Order">
  <img src="screenshots/8-rewards.png" width="23%" alt="Rewards">
</p>

## What the app does

- Lets customers sign up, log in, use a sample account or continue as a guest
- Books a table from the home page: day, time, guests and seating, with a booking number
- Shows the menu with search, categories, cooking time and spice level
- Takes dine-in, takeaway and delivery orders, and applies discount codes
- Keeps orders, bookings, favourites and reward points for each account
- Gives the restaurant's contact details, with call and WhatsApp buttons
- Sends orders and bookings to a Firebase database over HTTPS

## HTTPS security

<p>
  <img src="screenshots/11-home-https.png" width="23%" alt="HTTPS Security button on the home page">
  <img src="screenshots/9-https-on.png" width="23%" alt="HTTPS on: encrypted, decrypted and saved in Firebase">
  <img src="screenshots/10-https-off.png" width="23%" alt="HTTPS off: plain text, and Android blocks the connection">
  <img src="screenshots/12-connection-details.png" width="23%" alt="Connection details: server IP address, TLS version, certificate and Wireshark filter">
</p>

Open **Home → HTTPS Security** in the app and use the switch:

| Switch | What happens |
|--------|--------------|
| **HTTPS ON** | The message is shown encrypted, the **Decrypt** button opens it again, and the app saves it in Firebase over HTTPS |
| **HTTPS OFF** | The message is shown as plain text. The app then tries a plain HTTP connection, and Android blocks it |

The encrypted text on the screen is a simulation made with real AES-256-GCM. The connection to Firebase is real HTTPS (TLS).

### Connection details and Wireshark

After **Encrypt and send**, the app shows the real connection it used: the phone's IP address and port, the server's IP address and port 443, the TLS version, the cipher, the server certificate and the time of each step.

To see the same connection in Wireshark:

1. Turn on **Mobile hotspot** on the laptop, connect the phone to it and turn off mobile data.
2. Start Wireshark on the hotspot connection.
3. In the app, choose **HTTPS ON** and tap **Encrypt and send**.
4. Type the filter shown in the app into Wireshark, for example `ip.addr == 35.201.97.85 && tcp.port == 55056`.

The source and destination addresses should match the app, and the message appears only as encrypted **Application Data**. The port changes with every message and the server address can change too, so use the newest filter.

### Where to find it in the code

- [`source/src/config/firebase.js`](source/src/config/firebase.js): the `https://` address of the database
- [`source/src/api/cloud.js`](source/src/api/cloud.js): sends orders, bookings and messages over HTTPS
- [`ConnectionInfoModule.kt`](source/modules/connection-info/android/src/main/java/expo/modules/connectioninfo/ConnectionInfoModule.kt): reads the IP addresses and TLS details of the connection
- [`source/src/api/aes.js`](source/src/api/aes.js): encrypt and decrypt
- [`source/src/screens/SecurityScreen.js`](source/src/screens/SecurityScreen.js): the HTTPS Security screen
- [`source/android-https/network_security_config.xml`](source/android-https/network_security_config.xml): blocks plain HTTP in the whole app
- [`source/firebase-rules.json`](source/firebase-rules.json): the app can only add new records, not read, change or delete them

## Install

1. Open the download link on an Android phone.
2. Tap the file. If Android asks, allow **Install unknown apps**.
3. Open **Royal Dir Restaurant**.

The menu is built into the app. Accounts and passwords stay on the phone. Orders and bookings are saved on the phone, and a copy goes to the project's Firebase database, with the phone number partly hidden. The restaurant does not receive them, so please use sample names and numbers.

> This is a student project made for a class assignment. It is not an official app of the restaurant and is not on any app store. All dish pictures are drawings, not photos.
