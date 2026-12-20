// Real WebAuthn Platform Biometrics (Fingerprint / Face ID / Windows Hello) + Auto Re-lock View Session

const SESSION_UNLOCK_KEY = 'ticktick_note_temp_unlock';
const USER_BIO_CRED_PREFIX = 'ticktick_user_bio_cred_';

const bufferToBase64Url = (buf: ArrayBuffer): string => {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToBuffer = (base64url: string): ArrayBuffer => {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 ? '='.repeat(4 - (base64.length % 4)) : '';
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

export const isWebAuthnSupported = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false;
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

export const getUserBiometricCredId = (userId: string): string | null => {
  if (typeof window === 'undefined' || !userId) return null;
  return localStorage.getItem(`${USER_BIO_CRED_PREFIX}${userId}`);
};

export const registerUserBiometric = async (
  userId: string,
  userEmail: string,
  userName: string
): Promise<string> => {
  if (typeof window === 'undefined' || !navigator.credentials || !window.PublicKeyCredential) {
    throw new Error('Device biometrics (WebAuthn) is not supported in this browser.');
  }

  const available = await isWebAuthnSupported();
  if (!available) {
    throw new Error('No platform biometric authenticator (Fingerprint / Windows Hello / Touch ID) detected on this device.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const userIdBytes = new TextEncoder().encode(userId || userEmail);

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'TICKTICK STPMS',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes,
        name: userEmail,
        displayName: userName || userEmail,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' },   // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('Biometric registration was cancelled.');
  }

  const credId = bufferToBase64Url(credential.rawId);
  localStorage.setItem(`${USER_BIO_CRED_PREFIX}${userId}`, credId);
  return credId;
};

export const verifyUserBiometric = async (expectedCredentialId: string): Promise<boolean> => {
  if (typeof window === 'undefined' || !navigator.credentials || !window.PublicKeyCredential) {
    throw new Error('Device biometrics (WebAuthn) is not supported in this browser.');
  }
  if (!expectedCredentialId) {
    throw new Error('No original biometric credential registered for this locked note.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: base64UrlToBuffer(expectedCredentialId),
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });

  return Boolean(assertion);
};

// Temporary View Session Helpers (auto-relocks upon leaving note)
export const grantNoteViewSession = (noteId: string) => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(SESSION_UNLOCK_KEY, noteId);
};

export const hasNoteViewSession = (noteId: string): boolean => {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(SESSION_UNLOCK_KEY) === noteId;
};

export const clearNoteViewSession = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_UNLOCK_KEY);
};
