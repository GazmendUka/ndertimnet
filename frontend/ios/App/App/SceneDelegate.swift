import UIKit
import Capacitor
import LocalAuthentication
import Security

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = NdertimnetBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// The app stores only the refresh token. Apple's Keychain, not a JS boolean,
// enforces access using provisioned biometrics; no password or biometric data
// is stored or returned. Token rotation is scoped to the current enrollment.
final class NdertimnetBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(BiometricSessionPlugin())
    }
}

@objc(BiometricSessionPlugin)
final class BiometricSessionPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "BiometricSessionPlugin"
    let jsName = "BiometricSession"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "enroll", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "rotate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise)
    ]
    private let marker = "ndertimnet.biometric.session"
    private let service = "com.ndertimnet.app.biometric-session.v1"
    private var unlockedID: String?
    private var generation = 0

    private var baseQuery: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: "refresh"]
    }

    private func erase() {
        UserDefaults.standard.removeObject(forKey: marker)
        unlockedID = nil
        _ = SecItemDelete(baseQuery as CFDictionary)
    }

    private func write(_ token: String, id: String) -> Bool {
        guard !token.isEmpty, !id.isEmpty,
              let access = SecAccessControlCreateWithFlags(nil,
                 kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly,
                 .biometryCurrentSet, nil) else { return false }
        let deleted = SecItemDelete(baseQuery as CFDictionary)
        guard deleted == errSecSuccess || deleted == errSecItemNotFound else { return false }
        var query = baseQuery
        query[kSecValueData as String] = Data(token.utf8)
        query[kSecAttrAccessControl as String] = access
        guard SecItemAdd(query as CFDictionary, nil) == errSecSuccess else { return false }
        UserDefaults.standard.set(id, forKey: marker)
        unlockedID = id
        return true
    }

    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let context = LAContext()
            let available = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
            let id = UserDefaults.standard.string(forKey: self.marker)
            // An uninstalled/reinstalled app must not resurrect an old Keychain token.
            if id == nil { self.erase() }
            call.resolve(["available": available, "enrolled": available && id != nil,
                          "kind": context.biometryType == .faceID ? "Face ID" : "Touch ID"])
        }
    }

    @objc func enroll(_ call: CAPPluginCall) {
        guard let token = call.getString("refresh"), let id = call.getString("id") else {
            call.reject("Missing session", "invalid_session"); return
        }
        DispatchQueue.main.async {
            let context = LAContext()
            context.localizedFallbackTitle = ""
            guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else {
                call.reject("Biometrics unavailable", "unavailable"); return
            }
            self.generation += 1
            let attempt = self.generation
            self.erase()
            context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics,
                                   localizedReason: "Aktivizoni hyrjen biometrike në Ndërtimnet") { success, _ in
                DispatchQueue.main.async {
                    guard attempt == self.generation else { call.reject("Cancelled", "cancelled"); return }
                    guard success else { call.reject("Biometrics cancelled", "cancelled"); return }
                    guard self.write(token, id: id) else {
                        self.erase(); call.reject("Secure storage unavailable", "storage"); return
                    }
                    call.resolve()
                }
            }
        }
    }

    @objc func unlock(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let id = UserDefaults.standard.string(forKey: self.marker) else {
                call.reject("No saved session", "not_enrolled"); return
            }
            let attempt = self.generation
            let context = LAContext()
            context.localizedFallbackTitle = ""
            context.localizedReason = "Hyni në llogarinë tuaj Ndërtimnet"
            guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else {
                call.reject("Biometrics unavailable", "unavailable"); return
            }
            // The biometric-protected read itself is performed by Security.framework.
            var query = self.baseQuery
            query[kSecReturnData as String] = true
            query[kSecMatchLimit as String] = kSecMatchLimitOne
            query[kSecUseAuthenticationContext as String] = context
            let readQuery = query
            DispatchQueue.global(qos: .userInitiated).async {
                var result: CFTypeRef?
                let status = SecItemCopyMatching(readQuery as CFDictionary, &result)
                DispatchQueue.main.async {
                    guard attempt == self.generation,
                          UserDefaults.standard.string(forKey: self.marker) == id else {
                        call.reject("Cancelled", "cancelled"); return
                    }
                    if status == errSecItemNotFound {
                        self.erase(); call.reject("Session no longer available", "not_enrolled"); return
                    }
                    guard status == errSecSuccess, let bytes = result as? Data,
                          let token = String(data: bytes, encoding: .utf8), !token.isEmpty else {
                        call.reject("Biometric unlock failed", "cancelled"); return
                    }
                    self.unlockedID = id
                    call.resolve(["id": id, "refresh": token])
                }
            }
        }
    }

    @objc func rotate(_ call: CAPPluginCall) {
        guard let token = call.getString("refresh"), let id = call.getString("id") else {
            call.reject("Missing session", "invalid_session"); return
        }
        DispatchQueue.main.async {
            guard self.unlockedID == id, UserDefaults.standard.string(forKey: self.marker) == id else {
                call.reject("Session changed", "cancelled"); return
            }
            guard self.write(token, id: id) else {
                self.erase(); call.reject("Secure storage unavailable", "storage"); return
            }
            call.resolve()
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let expected = call.getString("id"),
               UserDefaults.standard.string(forKey: self.marker) != expected {
                call.resolve(); return
            }
            self.generation += 1
            self.erase()
            call.resolve()
        }
    }
}
