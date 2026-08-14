const KEY_HEX =
  '00f468882c881c6ff033f22177c9155414a0b785e5d227d0797e594f4aa64669';

console.log(
  '🔑 KEY LOADED:',
  KEY_HEX,
  'LENGTH:',
  KEY_HEX?.length,
);

async function getKey() {
  if (!KEY_HEX) {
    throw new Error('PYQ decryption key is missing');
  }

  if (KEY_HEX.length !== 64) {
    throw new Error(
      `Invalid PYQ key length: ${KEY_HEX.length}. Expected 64 hex characters.`,
    );
  }

  const rawKey = Uint8Array.from(
    KEY_HEX.match(/.{2}/g).map(b =>
      parseInt(b, 16),
    ),
  );

  return crypto.subtle.importKey(
    'raw',
    rawKey,
    {
      name: 'AES-GCM',
    },
    false,
    ['decrypt'],
  );
}

function b64ToBytes(b64) {
  return Uint8Array.from(
    atob(b64),
    c => c.charCodeAt(0),
  );
}

export async function decryptPYQPayload({
  payload,
  iv,
  tag,
}) {
  try {
    const key = await getKey();

    const ivBytes = b64ToBytes(iv);

    const encryptedBytes =
      b64ToBytes(payload);

    const tagBytes =
      b64ToBytes(tag);

    const combined = new Uint8Array([
      ...encryptedBytes,
      ...tagBytes,
    ]);

    const decrypted =
      await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: ivBytes,
        },
        key,
        combined,
      );

    const decoded =
      new TextDecoder().decode(
        decrypted,
      );

    const parsed =
      JSON.parse(decoded);

    console.log(
      '✅ PYQ DECRYPTION SUCCESS',
    );

    return parsed;
  } catch (error) {
    console.log(
      '❌ PYQ DECRYPTION FAILED:',
      error,
    );

    throw error;
  }
}