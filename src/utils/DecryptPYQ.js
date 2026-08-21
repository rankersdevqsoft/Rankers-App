import { gcm } from '@noble/ciphers/aes';
import { hexToBytes } from '@noble/ciphers/utils';

const KEY_HEX = '00f468882c881c6ff033f22177c9155414a0b785e5d227d0797e594f4aa64669';

function base64ToBytes(b64) {
  const binary = atob(b64); // Hermes supports atob natively
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function decryptPYQPayload({ payload, iv, tag }) {
  const key = hexToBytes(KEY_HEX);
  const ivBytes = base64ToBytes(iv);
  const ciphertext = base64ToBytes(payload);
  const tagBytes = base64ToBytes(tag);

  // @noble/ciphers expects ciphertext + tag concatenated for GCM
  const combined = new Uint8Array(ciphertext.length + tagBytes.length);
  combined.set(ciphertext);
  combined.set(tagBytes, ciphertext.length);

  const decrypted = gcm(key, ivBytes).decrypt(combined);
  const json = new TextDecoder().decode(decrypted);
  return JSON.parse(json);
}