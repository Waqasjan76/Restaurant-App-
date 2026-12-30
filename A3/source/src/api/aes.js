// AES-256-GCM, one of the ciphers that HTTPS (TLS) itself uses.
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';

export async function encrypt(text) {
  const key = await AESEncryptionKey.generate();
  const sealed = await aesEncryptAsync(new TextEncoder().encode(text), key);
  return { key, cipher: await sealed.combined('base64') };
}

export async function decrypt({ key, cipher }) {
  return new TextDecoder().decode(await aesDecryptAsync(AESSealedData.fromCombined(cipher), key));
}
