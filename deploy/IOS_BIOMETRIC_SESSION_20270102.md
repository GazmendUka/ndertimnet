# Optional Face ID / Touch ID login on iOS

The existing password and email-reset paths remain available. On a successful password
login the user may opt into biometric login on this installation, and Apple prompts
for authentication. No password or biometric data is saved by our app. The refresh
token is protected by Keychain access control (when a passcode is set, device-only,
current biometric enrollment). The associated session ID is nonsecret. Access and
refresh tokens and user details for a biometric session are held in JS memory only.
On returning to the login form after app termination, tap "Hyni me Face ID"; the
protected token is unlocked, rotated by the server, and /accounts/me determines role.
Normal log out removes the saved token; switching accounts replaces it. Existing
ordinary Remember Me behaviour and web/Android login remain unchanged. Expired
authorization or a changed biometric enrollment falls back to password login.
This is convenient login, not a new account credential or continuous app-lock.
Current session lifetime/rotation/authorization are unchanged on the backend.

Before external release verify physical iPhone: a clean install with Face ID available;
first password login with opt-in; aborting the biometric prompt must still allow normal
password login; force close/reopen, tap Face ID and enter correct account; cancel unlock
without logging in; verify expired token and changed biometric enrollment require
password; verify explicit logout and switching account cannot restore prior account;
disable device biometrics or deny permission and confirm password still works.
Test both company and private customer accounts; verify ordinary password reset and
notifications are unchanged. No production credentials are used by automated tests.
