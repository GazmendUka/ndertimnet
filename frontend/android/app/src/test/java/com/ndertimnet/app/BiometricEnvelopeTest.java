package com.ndertimnet.app;
import static org.junit.Assert.*;
import org.junit.Test;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import javax.crypto.Cipher;

public class BiometricEnvelopeTest {
    private KeyPair keyPair() throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        return generator.generateKeyPair();
    }
    private Cipher decrypt(KeyPair pair) throws Exception {
        Cipher rsa = Cipher.getInstance(BiometricEnvelope.RSA);
        rsa.init(Cipher.DECRYPT_MODE, pair.getPrivate(), BiometricEnvelope.OAEP);
        return rsa;
    }
    @Test public void longRefreshTokenRoundTripsAndRotationUsesFreshCiphertext() throws Exception {
        KeyPair pair = keyPair();
        String refresh = "synthetic-token.".repeat(80);
        BiometricEnvelope first = BiometricEnvelope.seal(pair.getPublic(), "one", refresh);
        BiometricEnvelope rotated = BiometricEnvelope.seal(pair.getPublic(), "one", refresh);
        assertEquals(refresh, first.open(decrypt(pair), "one"));
        assertEquals(refresh, rotated.open(decrypt(pair), "one"));
        assertFalse(java.util.Arrays.equals(first.nonce, rotated.nonce));
        assertFalse(java.util.Arrays.equals(first.wrapped, rotated.wrapped));
    }
    @Test public void ciphertextTamperingFails() throws Exception {
        KeyPair pair = keyPair();
        BiometricEnvelope envelope = BiometricEnvelope.seal(pair.getPublic(), "one", "synthetic-token");
        envelope.ciphertext[0] ^= 1;
        try { envelope.open(decrypt(pair), "one"); fail("Tampered data decrypted"); }
        catch (javax.crypto.AEADBadTagException expected) {}
    }
    @Test public void wrongIdentifierFails() throws Exception {
        KeyPair pair = keyPair();
        BiometricEnvelope envelope = BiometricEnvelope.seal(pair.getPublic(), "one", "synthetic-token");
        try { envelope.open(decrypt(pair), "other"); fail("Wrong account ID decrypted"); }
        catch (javax.crypto.AEADBadTagException expected) {}
    }
    @Test public void differentDeviceKeyFails() throws Exception {
        KeyPair pair = keyPair();
        BiometricEnvelope envelope = BiometricEnvelope.seal(pair.getPublic(), "one", "synthetic-token");
        try { envelope.open(decrypt(keyPair()), "one"); fail("Wrong key decrypted"); }
        catch (javax.crypto.BadPaddingException expected) {}
    }
}
