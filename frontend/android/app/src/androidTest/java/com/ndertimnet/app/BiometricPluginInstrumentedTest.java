package com.ndertimnet.app;

import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginHandle;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;
import static org.junit.Assert.*;

/** Tests actual bridge wiring and fail-closed paths on a disposable device. */
@RunWith(AndroidJUnit4.class)
public class BiometricPluginInstrumentedTest {
    private static class Call extends PluginCall {
        final CountDownLatch finished = new CountDownLatch(1);
        JSObject result;
        String error;
        Call(String method, JSObject data) { super(null,"BiometricSession","test",method,data); }
        @Override public void resolve(JSObject data) { result = data; finished.countDown(); }
        @Override public void resolve() { resolve(new JSObject()); }
        @Override public void reject(String message) { error = message; finished.countDown(); }
        void await() throws Exception { assertTrue(finished.await(25, TimeUnit.SECONDS)); }
    }
    private BiometricSessionPlugin plugin(MainActivity activity) {
        PluginHandle handle = activity.getBridge().getPlugin("BiometricSession");
        assertNotNull(handle);
        try { return (BiometricSessionPlugin) handle.load(); }
        catch (Exception e) { throw new AssertionError(e); }
    }
    @Test public void actualBridgeNeverUnlocksOrRotatesWithoutEnrollment() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            Call clear = new Call("clear", new JSObject());
            scenario.onActivity(activity -> plugin(activity).clear(clear));
            clear.await(); assertNull(clear.error);
            Call status = new Call("status", new JSObject());
            scenario.onActivity(activity -> plugin(activity).status(status));
            status.await(); assertNull(status.error); assertFalse(status.result.getBool("enrolled"));
            Call unlock = new Call("unlock", new JSObject());
            scenario.onActivity(activity -> plugin(activity).unlock(unlock));
            unlock.await(); assertNotNull(unlock.error);
            JSObject args = new JSObject(); args.put("id","fake"); args.put("refresh","synthetic");
            Call rotate = new Call("rotate", args);
            scenario.onActivity(activity -> plugin(activity).rotate(rotate));
            rotate.await(); assertNotNull(rotate.error);
        }
    }
    /** Run only on an enrolled emulator. Host supplies synthetic finger events. */
    @Test public void actualBiometricEnrollmentUnlockRotationAndLogout() throws Exception {
        org.junit.Assume.assumeTrue("true".equals(androidx.test.platform.app.InstrumentationRegistry.getArguments().getString("syntheticBiometric")));
        android.content.Context context = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation().getTargetContext();
        org.junit.Assume.assumeTrue(android.os.Build.VERSION.SDK_INT >= 30);
        android.hardware.biometrics.BiometricManager manager = context.getSystemService(android.hardware.biometrics.BiometricManager.class);
        org.junit.Assume.assumeTrue(manager.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG) == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS);
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            Call clear = new Call("clear", new JSObject());
            scenario.onActivity(activity -> plugin(activity).clear(clear));
            clear.await(); assertNull(clear.error);
            JSObject args = new JSObject(); args.put("id","synthetic-enrollment"); args.put("refresh","synthetic-refresh-token." + "a".repeat(300));
            Call enroll = new Call("enroll",args);
            scenario.onActivity(activity -> plugin(activity).enroll(enroll));
            enroll.await(); assertNull(enroll.error);
            // Persist only encrypted material: the fixture plaintext must not be stored.
            android.content.SharedPreferences prefs = context.getSharedPreferences("ndertimnet_biometric_encrypted_v1", android.content.Context.MODE_PRIVATE);
            assertFalse(prefs.getAll().toString().contains("synthetic-refresh-token"));
            Call status = new Call("status",new JSObject());
            scenario.onActivity(activity -> plugin(activity).status(status));
            status.await(); assertTrue(status.result.getBool("enrolled"));
            Call unlock = new Call("unlock", new JSObject());
            scenario.onActivity(activity -> plugin(activity).unlock(unlock));
            unlock.await(); assertNull(unlock.error); assertEquals(args.getString("refresh"), unlock.result.getString("refresh"));
            JSObject rotation = new JSObject(); rotation.put("id", "synthetic-enrollment"); rotation.put("refresh","rotated-synthetic-token");
            Call rotate = new Call("rotate", rotation);
            scenario.onActivity(activity -> plugin(activity).rotate(rotate));
            rotate.await(); assertNull(rotate.error);
            Call unlockRotated = new Call("unlock", new JSObject());
            scenario.onActivity(activity -> plugin(activity).unlock(unlockRotated));
            unlockRotated.await(); assertNull(unlockRotated.error); assertEquals("rotated-synthetic-token", unlockRotated.result.getString("refresh"));
            Call logout = new Call("clear", new JSObject());
            scenario.onActivity(activity -> plugin(activity).clear(logout));
            logout.await(); assertNull(logout.error); assertTrue(prefs.getAll().isEmpty());
            Call afterLogout = new Call("unlock",new JSObject());
            scenario.onActivity(activity -> plugin(activity).unlock(afterLogout));
            afterLogout.await(); assertNotNull(afterLogout.error);
        }
    }
}
