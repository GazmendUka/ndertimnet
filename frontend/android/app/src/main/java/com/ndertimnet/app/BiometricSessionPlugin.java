package com.ndertimnet.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.PrivateKey;
import javax.crypto.Cipher;

/** Opt-in convenience on Android 11+ with enrolled Class 3 biometrics only.
 * All state transitions run on the main thread. A password and biometric data
 * are never stored. Explicit logout invalidates pending unlocks and the key. */
@CapacitorPlugin(name = "BiometricSession")
public class BiometricSessionPlugin extends Plugin {
    private static final String ALIAS = "ndertimnet.biometric.session.v1";
    private static final String STORE = "ndertimnet_biometric_encrypted_v1";
    private long epoch = 0;
    private CancellationSignal pending;
    private String authorizedId;
    private SharedPreferences prefs() { return getContext().getSharedPreferences(STORE, Context.MODE_PRIVATE); }
    private KeyStore keyStore() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); return ks;
    }
    private String storedId() { return prefs().getString("id", null); }
    private boolean matches(String id) { return id != null && id.equals(storedId()); }
    private boolean valid(String s) { return s != null && !s.isEmpty() && s.length() <= 20000; }
    private static String encode(byte[] bytes) { return Base64.encodeToString(bytes, Base64.NO_WRAP); }
    private byte[] decode(String field) { return Base64.decode(prefs().getString(field, ""), Base64.NO_WRAP); }
    private BiometricEnvelope read() { return new BiometricEnvelope(decode("wrapped"), decode("nonce"), decode("ciphertext")); }
    private boolean available() {
        if (Build.VERSION.SDK_INT < 30) return false;
        BiometricManager manager = getContext().getSystemService(BiometricManager.class);
        return manager != null && manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }
    private void erase() throws Exception {
        epoch++;
        authorizedId = null;
        if (pending != null) { pending.cancel(); pending = null; }
        // Both independently remove access; perform both even if one fails.
        boolean cleared = prefs().edit().clear().commit();
        KeyStore ks = keyStore();
        if (ks.containsAlias(ALIAS)) ks.deleteEntry(ALIAS);
        if (!cleared) throw new IllegalStateException("Vault clear failed");
    }
    private void save(String id, BiometricEnvelope envelope) throws Exception {
        if (!prefs().edit().putString("id", id).putString("wrapped", encode(envelope.wrapped))
          .putString("nonce", encode(envelope.nonce)).putString("ciphertext", encode(envelope.ciphertext)).commit())
            throw new IllegalStateException("Vault write failed");
    }
    private void reject(PluginCall call) { call.reject("Hyrja biometrike nuk është e disponueshme. Përdorni fjalëkalimin."); }
    private void run(PluginCall call, Runnable action) {
        if (getActivity() == null) { reject(call); return; }
        getActivity().runOnUiThread(() -> { try { action.run(); } catch (Exception e) { reject(call); } });
    }
    @PluginMethod public void status(PluginCall call) {
        run(call, () -> {
            boolean supported = available(), enrolled = false;
            if (supported) try { enrolled = storedId() != null && keyStore().containsAlias(ALIAS); } catch (Exception ignored) {}
            JSObject result = new JSObject(); result.put("available", supported); result.put("enrolled", enrolled);
            result.put("kind", "biometri"); call.resolve(result);
        });
    }
    @PluginMethod public void clear(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id");
            try { if (id == null || matches(id)) erase(); call.resolve(); }
            catch (Exception e) { reject(call); }
        });
    }
    @PluginMethod public void enroll(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id"), refresh = call.getString("refresh");
            if (Build.VERSION.SDK_INT < 30 || !available() || !valid(id) || id.length() > 100 || !valid(refresh) || pending != null) { reject(call); return; }
            try { enrollStrong(call, id, refresh); }
            catch (Exception e) { try { erase(); } catch (Exception ignored) {} reject(call); }
        });
    }
    @RequiresApi(30) private void enrollStrong(PluginCall call, String id, String refresh) throws Exception {
        erase();
        KeyPairGenerator generator = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, "AndroidKeyStore");
        generator.initialize(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(2048).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_OAEP)
            .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA1)
            .setUserAuthenticationRequired(true)
            .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
            .setInvalidatedByBiometricEnrollment(true).build());
        java.security.KeyPair pair = generator.generateKeyPair();
        BiometricEnvelope envelope = BiometricEnvelope.seal(pair.getPublic(), id, refresh);
        authenticate(call, id, envelope, true);
    }
    @PluginMethod public void unlock(PluginCall call) {
        run(call, () -> {
            String id = storedId();
            if (Build.VERSION.SDK_INT < 30 || !available() || id == null || pending != null) { reject(call); return; }
            try { authenticate(call, id, read(), false); }
            catch (KeyPermanentlyInvalidatedException e) { try { erase(); } catch (Exception ignored) {} reject(call); }
            catch (Exception e) { reject(call); }
        });
    }
    @RequiresApi(30) private void authenticate(PluginCall call, String id, BiometricEnvelope envelope, boolean enrollment) throws Exception {
        Cipher cipher = Cipher.getInstance(BiometricEnvelope.RSA);
        cipher.init(Cipher.DECRYPT_MODE, (PrivateKey) keyStore().getKey(ALIAS, null), BiometricEnvelope.OAEP);
        long operation = ++epoch;
        pending = new CancellationSignal();
        BiometricPrompt prompt = new BiometricPrompt.Builder(getActivity())
            .setTitle(enrollment ? "Aktivizo hyrjen biometrike" : "Hyni në Ndertimnet")
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
            .setNegativeButton("Përdor fjalëkalimin", getActivity().getMainExecutor(), (dialog, which) -> {
                // System returns the terminal authentication error to the callback.
            }).build();
        prompt.authenticate(new BiometricPrompt.CryptoObject(cipher), pending, getActivity().getMainExecutor(),
            new BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationError(int code, CharSequence error) {
                    if (operation == epoch) {
                        pending = null;
                        if (enrollment) try { erase(); } catch (Exception ignored) {}
                    }
                    reject(call);
                }
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    if (operation != epoch || (!enrollment && !matches(id))) { reject(call); return; }
                    pending = null;
                    try {
                        Cipher authenticated = result.getCryptoObject() == null ? null : result.getCryptoObject().getCipher();
                        if (authenticated == null) throw new SecurityException("No authenticated cipher");
                        String refresh = envelope.open(authenticated, id);
                        if (!valid(refresh)) throw new SecurityException("Invalid token");
                        if (enrollment) { save(id, envelope); authorizedId = id; call.resolve(); }
                        else {
                            authorizedId = id;
                            JSObject body = new JSObject(); body.put("id", id); body.put("refresh", refresh); call.resolve(body);
                        }
                    } catch (Exception e) {
                        if (enrollment) try { erase(); } catch (Exception ignored) {}
                        reject(call);
                    }
                }
            });
    }
    @PluginMethod public void rotate(PluginCall call) {
        run(call, () -> {
            String id = call.getString("id"), refresh = call.getString("refresh");
            if (!matches(id) || !id.equals(authorizedId) || !valid(refresh) || pending != null) { reject(call); return; }
            try {
                save(id, BiometricEnvelope.seal(keyStore().getCertificate(ALIAS).getPublicKey(), id, refresh));
                call.resolve();
            } catch (Exception e) { reject(call); }
        });
    }
    @Override protected void handleOnDestroy() {
        epoch++; authorizedId = null;
        if (pending != null) { pending.cancel(); pending = null; }
        super.handleOnDestroy();
    }
}
