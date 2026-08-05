import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { encrypt, decrypt, hashData, generateSecureToken, generateApiKey } from '../lib/security/encryption';

describe('Encryption Utility', () => {
  const testSecret = 'test-secret-key-12345';

  it('should encrypt and decrypt text correctly', () => {
    const plaintext = 'Hello, World!';
    const encrypted = encrypt(plaintext, testSecret);
    expect(encrypted).not.toBe(plaintext);
    const decrypted = decrypt(encrypted, testSecret);
    expect(decrypted).toBe(plaintext);
  });

  it('should produce different ciphertext for same plaintext', () => {
    const plaintext = 'Same message';
    const enc1 = encrypt(plaintext, testSecret);
    const enc2 = encrypt(plaintext, testSecret);
    expect(enc1).not.toBe(enc2);
    expect(decrypt(enc1, testSecret)).toBe(plaintext);
    expect(decrypt(enc2, testSecret)).toBe(plaintext);
  });

  it('should throw on wrong decryption key', () => {
    const encrypted = encrypt('secret', testSecret);
    expect(() => decrypt(encrypted, 'wrong-key')).toThrow();
  });

  it('should throw on invalid ciphertext format', () => {
    expect(() => decrypt('invalid', testSecret)).toThrow();
  });

  it('should hash data consistently', () => {
    const hash1 = hashData('test');
    const hash2 = hashData('test');
    expect(hash1).toBe(hash2);
  });

  it('should generate secure tokens of correct length', () => {
    const token = generateSecureToken(32);
    expect(token).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(token)).toBe(true);
  });

  it('should generate unique API keys', () => {
    const key1 = generateApiKey();
    const key2 = generateApiKey();
    expect(key1).not.toBe(key2);
    expect(key1).toMatch(/^sk_/);
  });
});
