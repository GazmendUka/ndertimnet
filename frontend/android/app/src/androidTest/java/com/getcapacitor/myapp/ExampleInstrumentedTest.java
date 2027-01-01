package com.getcapacitor.myapp;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Instrumented test, which will execute on an Android device.
 *
 * @see <a href="http://d.android.com/tools/testing">Testing documentation</a>
 */
@RunWith(AndroidJUnit4.class)
public class ExampleInstrumentedTest {

    @Test
    public void useAppContext() throws Exception {
        // Context of the app under test.
        Context appContext = InstrumentationRegistry.getInstrumentation().getTargetContext();

        assertEquals("com.ndertimnet.app", appContext.getPackageName());
    }

    @Test
    public void appLinksResolveToNdertimnetActivity() {
        Context appContext = InstrumentationRegistry.getInstrumentation().getTargetContext();
        String[] urls = {
            "https://ndertimnet.com/diaspora",
            "ndertimnet://customer/jobrequests"
        };
        // Explicit package tests the installed manifest, not web domain verification.
        for (String url : urls) {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            intent.setPackage(appContext.getPackageName());
            ResolveInfo info = appContext.getPackageManager()
                .resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);
            assertNotNull(url, info);
            assertEquals("com.ndertimnet.app.MainActivity", info.activityInfo.name);
        }
    }

    @Test
    public void wwwAliasRemainsWebOnly() {
        Context appContext = InstrumentationRegistry.getInstrumentation().getTargetContext();
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.ndertimnet.com/diaspora"));
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        intent.setPackage(appContext.getPackageName());
        assertNull(appContext.getPackageManager()
            .resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY));
    }
}
