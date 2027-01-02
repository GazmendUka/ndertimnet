package com.ndertimnet.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BiometricSessionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
