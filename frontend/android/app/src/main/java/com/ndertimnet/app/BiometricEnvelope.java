package com.ndertimnet.app;

import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import javax.crypto.spec.SecretKeySpec;

/** Envelope encryption: a fresh AES-GCM key per refresh token, wrapped by a
 * device-bound RSA public key. Decryption requires the biometric-authorized
 * private key. The identifier is authenticated as associated data. */
final class BiometricEnvelope {
    static final String RSA = "RSA/ECB/OAEPWithSHA-256AndMGF1Padding";
    static final OAEPParameterSpec OAEP = new OAEPParameterSpec(
        "SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT);
    final byte[] wrapped, nonce, ciphertext;
    BiometricEnvelope(byte[] wrapped, byte[] nonce, byte[] ciphertext) {
        this.wrapped = wrapped; this.nonce = nonce; this.ciphertext = ciphertext;
    }
    static BiometricEnvelope seal(PublicKey publicKey, String id, String token) throws Exception {
        byte[] key = new byte[32], nonce = new byte[12], plaintext = token.getBytes(StandardCharsets.UTF_8);
        SecureRandom random = new SecureRandom();
        random.nextBytes(key); random.nextBytes(nonce);
        try {
            Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
            aes.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
            aes.updateAAD(id.getBytes(StandardCharsets.UTF_8));
            // Decode into an ordinary public key; the private half stays in AndroidKeyStore.
            PublicKey publicOnly = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(publicKey.getEncoded()));
            Cipher rsa = Cipher.getInstance(RSA);
            rsa.init(Cipher.ENCRYPT_MODE, publicOnly, OAEP);
            return new BiometricEnvelope(rsa.doFinal(key), nonce, aes.doFinal(plaintext));
        } finally { Arrays.fill(key, (byte) 0); Arrays.fill(plaintext, (byte) 0); }
    }
    String open(Cipher authenticatedCipher, String id) throws Exception {
        byte[] key = authenticatedCipher.doFinal(wrapped), plaintext = null;
        try {
            if (key.length != 32 || nonce.length != 12) throw new SecurityException("Invalid envelope");
            Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
            aes.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
            aes.updateAAD(id.getBytes(StandardCharsets.UTF_8));
            plaintext = aes.doFinal(ciphertext);
            return new String(plaintext, StandardCharsets.UTF_8);
        } finally { Arrays.fill(key, (byte) 0); if (plaintext != null) Arrays.fill(plaintext, (byte) 0); }
    }
}
