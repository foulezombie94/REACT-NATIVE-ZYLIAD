import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Keeps the auth session in the iOS Keychain / Android Keystore instead of plain-text storage.
 *
 * Some iOS versions reject values above ~2048 bytes and a session is larger than that, so it is
 * split into chunks. Chunks are written under the unused slot before the index switches to it:
 * an interrupted write leaves the previous session readable.
 */
const CHUNK_CHARS = 600; // At most 1800 bytes, even if every character takes 3 bytes in UTF-8.

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

type Index = { slot: 'a' | 'b'; count: number };

const chunkKey = (key: string, slot: Index['slot'], i: number) => `${key}.${slot}.${i}`;

async function readIndex(key: string): Promise<Index | null> {
  const raw = await SecureStore.getItemAsync(key, OPTIONS);
  const match = raw?.match(/^([ab]):(\d+)$/);
  return match ? { slot: match[1] as Index['slot'], count: Number(match[2]) } : null;
}

async function deleteChunks(key: string, index: Index | null): Promise<void> {
  if (!index) return;
  for (let i = 0; i < index.count; i += 1) {
    await SecureStore.deleteItemAsync(chunkKey(key, index.slot, i), OPTIONS);
  }
}

const nativeStorage = {
  async getItem(key: string): Promise<string | null> {
    const index = await readIndex(key);
    if (!index) return null;
    let value = '';
    for (let i = 0; i < index.count; i += 1) {
      const chunk = await SecureStore.getItemAsync(chunkKey(key, index.slot, i), OPTIONS);
      if (chunk == null) return null;
      value += chunk;
    }
    return value;
  },

  async setItem(key: string, value: string): Promise<void> {
    const previous = await readIndex(key);
    const slot = previous?.slot === 'a' ? 'b' : 'a';
    const count = Math.ceil(value.length / CHUNK_CHARS);
    for (let i = 0; i < count; i += 1) {
      const chunk = value.slice(i * CHUNK_CHARS, (i + 1) * CHUNK_CHARS);
      await SecureStore.setItemAsync(chunkKey(key, slot, i), chunk, OPTIONS);
    }
    await SecureStore.setItemAsync(key, `${slot}:${count}`, OPTIONS);
    await deleteChunks(key, previous);
  },

  async removeItem(key: string): Promise<void> {
    const index = await readIndex(key);
    await SecureStore.deleteItemAsync(key, OPTIONS);
    await deleteChunks(key, index);
  },
};

// SecureStore has no web implementation; browsers only offer localStorage.
export const secureSessionStorage = Platform.OS === 'web' ? AsyncStorage : nativeStorage;
