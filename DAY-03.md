# Day 3 · Sign in and protect a row

**Next up · [Block 2](#block-2--react-authentication-and-sessions).** Google is enabled on the development project. You will connect the React screens and verify the full sign-in flow.

| Block | Time | What you will be able to demonstrate |
| --- | --- | --- |
| 1A · Project and client | 20 min | The SDK is installed, the client type-checks and local configuration stays out of Git. |
| 1B · Google OAuth settings | 20 min | Google and Supabase each have the right return address. |
| 2 · React and sessions | 60 min | Sign in, refresh, sign out and switch accounts without showing the previous account's library. |
| 3 · Private settings | 80 min | A versioned migration protects each account's time zone. Use the trusted account creation timestamp for the signup day. |
| 4 · Verify privacy | 70 min | Account A can read and change its own settings. Account B and a signed-out browser cannot read or change A's settings through the API. |

We will store account settings today. Saving problems and review schedules across refreshes belongs to Day 4.

## Follow a sign-in

Today [main.tsx](src/main.tsx) renders [App.tsx](src/App.tsx) immediately. We will put the session check above App. The existing [React tests](src/App.test.tsx) can still render the tracker on its own without a network connection.

1. You click **Sign in with Google**. The Supabase client starts an OAuth request. Your browser goes to Google, where you choose an account and approve access if prompted.
2. Google redirects your browser to **Supabase's callback** with an authorization code. Supabase exchanges that code with Google and identifies your Supabase account. [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
3. Supabase redirects your browser to **SolveSideUp** with a second, short-lived code. The client combines it with a verifier it saved when sign-in began. The SDK exchanges them for a Supabase session. Complete the flow in the same browser on the same origin. [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
4. React receives the session and displays the tracker. The session's user ID identifies the account. Later, the SDK sends the access token with requests and Postgres checks which rows that account may access. [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange) · [Grants and row policies](https://supabase.com/docs/guides/api/securing-your-api)

**Predict before continuing.** If two people load the same JavaScript bundle, can the publishable key tell us whose settings to load?

Both browsers receive the same key. It identifies the application to Supabase. Each signed-in browser has its own session. The database checks the verified user's ID against the row owner. Hiding a button only changes the UI. [Supabase API keys](https://supabase.com/docs/guides/api/api-keys)

## Block 1A · Project and client

**Completed and verified.** The setup below is a reference. Keep the existing [client](src/lib/supabase.ts). No reinstall is needed.

### 1. Choose a project

Use a dedicated SolveSideUp development project in the [Supabase dashboard](https://supabase.com/dashboard). If you already created one for this app, use it. Otherwise choose **New project**, your development organization, the name `solvesideup-dev` and a region near you. Stay within your free allocation. If the dashboard asks for payment, stop before confirming and tell me what it says.

Save the database password in your password manager. The React client never needs it. Once the project is ready, open **Connect** for the Project URL. Find the **Publishable key** under the project's API Keys settings. It starts with `sb_publishable_`. [React setup](https://supabase.com/docs/guides/getting-started/tutorials/with-react)

### 2. Install the browser client

Run this in the folder containing [package.json](package.json).

```powershell
npm.cmd install --save-exact @supabase/supabase-js@2
```

This SDK handles sign-in, session changes and later database requests. The deployed app uses it, so it belongs in `dependencies`. `@2` selects the major version used in this lesson. `--save-exact` records the resolved version in `package.json`. Keep the matching lockfile change.

### 3. Add two files beside package.json

Create `.env.example` with these two blank values so another developer knows what to provide.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Create `.env.local` with the same names and replace the placeholders with your project's values. Use the project base URL, without `/auth/v1/callback`.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

[.gitignore](.gitignore) already ignores `.env.local` and allows `.env.example`. Restart Vite after changing local values. Any `VITE_` value used by the app is visible in the browser. Keep the database password, Google client secret and Supabase secret or service-role keys out of these files and out of chat. [Vite environment variables](https://vite.dev/guide/env-and-mode.html)

### 4. Create one shared client

Create the folder `src/lib` and a file inside it named `supabase.ts`. Type this entire file.

```ts
import { createClient } from "@supabase/supabase-js";

const projectUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!projectUrl || !publishableKey) {
    throw new Error("Missing Supabase settings. Check .env.local and restart Vite.");
}

if (!publishableKey.startsWith("sb_publishable_")) {
    throw new Error("Use the Supabase publishable key for the browser.");
}

export const supabase = createClient(projectUrl, publishableKey, {
    auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
    },
});
```

- `src/lib` holds connections to external services. Keep [library.ts](src/domain/library.ts) free of network setup so it can run independently.
- The checks give a clear error when the module loads. The prefix check only catches a configuration mistake. Anything already bundled is visible.
- Creating the client at module scope lets every importer share one instance across React renders.
- `flowType` selects the code exchange described above. `detectSessionInUrl` lets the SDK handle the return automatically. We do not need a separate React route for this browser-only setup. [Automatic code exchange](https://supabase.com/docs/guides/auth/sessions/pkce-flow)

### First checkpoint

Save the files. Run these from the project root.

```powershell
npm.cmd ls @supabase/supabase-js --depth=0
git check-ignore .env.local
git status --short --untracked-files=all
npm.cmd run build
```

Expect one installed 2.x version, `.env.local` from the ignore check, and a successful build. Git status should show the example and client files, with no `.env.local`. The build checks types in `src`. The app does not import the client yet, so a passing build cannot prove the URL, key or login works. We will verify those by signing in.

**Review findings** · The dashboard's Next.js example used `NEXT_PUBLIC_`. This app reads `VITE_`, so the two names in `.env.local` now match the client. The SDK is pinned to `2.121.0`. Our React app runs in the browser, so we removed the unused server-rendering helper.

Supabase's declaration files conflicted with the WebAuthn and Node types in this project. [`skipLibCheck`](https://www.typescriptlang.org/tsconfig/skipLibCheck.html) skips checking declarations internally, which can hide mismatches between libraries. TypeScript still checks our own source and tests in strict mode. Revisit this setting after SDK or TypeScript upgrades.

Vite loaded the client with PKCE and automatic callback detection. A fresh session was signed out. The hosted Auth settings request succeeded, and the build and 17 existing tests passed. Google sign-in still needs configuration and a browser test.

## Block 1B · Google OAuth settings

**Your turn in the dashboards.** Keep `App.tsx`, `main.tsx` and `.env.local` unchanged. If Vite was running during the environment fix, stop it with Ctrl+C and restart it using this command. Keep the same local address throughout the lesson.

```powershell
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

`--strictPort` stops Vite if the port is occupied. This prevents it silently picking a different address from the one you registered.

| Setting | Value |
| --- | --- |
| Supabase → Authentication → URL Configuration → Site URL on the development project | `http://localhost:5173/` |
| Supabase → Authentication → URL Configuration → Redirect URLs | Add `http://localhost:5173/` |
| Google Auth Platform → Clients → Authorized JavaScript origins | `http://localhost:5173` |
| Google Auth Platform → Clients → Authorized redirect URIs | Copy the exact callback URL from Supabase → Authentication → Sign In / Providers → Google. It looks like `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`. |

1. In Supabase, save both URL settings above. Open the Google provider panel and copy its callback URL. Only Vite runs locally. Supabase Auth runs on the hosted project, so use its HTTPS callback. [Allowed redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
2. In [Google Cloud](https://console.cloud.google.com/), select or create a project for SolveSideUp. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview). If prompted, choose **Get started**, enter **SolveSideUp Dev**, provide support and contact emails, and choose **External** for personal Google accounts. Stay in **Testing** for development. Google's basic identity scopes below are exempt from the test-user list requirement. [Google consent settings](https://developers.google.com/workspace/guides/configure-oauth-consent) · [Testing exceptions](https://support.google.com/cloud/answer/15549945?hl=en)
3. Under **Data Access**, check the three identity scopes. Add `openid` if missing and keep `https://www.googleapis.com/auth/userinfo.email` and `https://www.googleapis.com/auth/userinfo.profile`. No other Google API permissions are needed. SolveSideUp will leave out profile pictures. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
4. In [Clients](https://console.cloud.google.com/auth/clients), choose **Create client → Web application** and name it **SolveSideUp Dev Web**. Enter the origin and redirect URI from the table, then create the client. Copy the client ID and secret when Google displays them. [Google web client setup](https://developers.google.com/identity/protocols/oauth2/web-server)
5. Return to Supabase's Google provider panel. Enable Google, enter the client ID and secret, and save. Leave the two Vite variables from Block 1A unchanged. No additional React package is needed.

**Block 1B checkpoint** · Confirmed the provider is enabled and Supabase directs sign-in to Google. Verify the return to localhost in Block 2.

**Predict the failure.** What happens if you enter the Vite address as Google's authorized redirect URI? Google can reject the request with `redirect_uri_mismatch` because Supabase asks Google to send the browser to its hosted callback. Compare the exact callback in both dashboards, including the path.

## Block 2 · React authentication and sessions

**You type this part.** No installs. Create one component, switch the root component and add a few styles. Leave [App.tsx](src/App.tsx), [supabase.ts](src/lib/supabase.ts) and the Day 2 tests unchanged.

### What we verified in Block 1B

The development project reported Google enabled (HTTP 200). A PKCE sign-in request with `http://localhost:5173/` as its return address got a 302 redirect to Google with the correct hosted Supabase callback. We stopped before signing in. Only a real login can confirm that Google accepts the callback, the credentials work and Supabase returns the browser to the app.

### 2A · Decide which screen to show

Right now [main.tsx](src/main.tsx) mounts `App` immediately. Put `AuthGate` above the tracker so React waits for Supabase to restore a session. A **session** lets the browser stay signed in across requests. The SDK handles its tokens. Our component only needs the user.

| Value of `user` | Meaning | What React renders |
| --- | --- | --- |
| `undefined` | Supabase is checking for a session. | A loading message |
| `null` | The check finished and no one is signed in. | The Google button |
| A `User` object | A session exists. | Account controls and the tracker |

**Predict first.** If we started at `null`, what might a signed-in user see for a split second after refreshing? The sign-in button could flash before the session is restored. Starting at `undefined` gives the loading screen its own state.

Create **`src/AuthGate.tsx`** alongside `App.tsx`. Type the following from line one. The editor will flag `AuthButton` until you add it in 2B.

```tsx
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import App from "./App";
import { supabase } from "./lib/supabase";

export default function AuthGate() {
    const [user, setUser] = useState<User | null | undefined>(undefined);

    useEffect(() => {
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => data.subscription.unsubscribe();
    }, []);

    if (user === undefined) {
        return <main><p role="status">Checking your session…</p></main>;
    }

    if (user === null) {
        return (
            <main>
                <h1>SolveSideUp</h1>
                <p>Sign in to start practicing.</p>
                <AuthButton action="sign-in" />
            </main>
        );
    }

    return (
        <>
            <header className="account-bar">
                <span>{user.email ?? "Signed in"}</span>
                <AuthButton action="sign-out" />
            </header>
            <App key={user.id} />
        </>
    );
}
```

**Why it works**

- `User | null | undefined` makes TypeScript check each possible state. After the two early returns, TypeScript knows the remaining value is a user.
- `useEffect` connects the mounted component to Supabase. The empty dependency list works because the shared client is imported once. Cleanup removes the listener when the component unmounts. [React effects](https://react.dev/reference/react/useEffect)
- `onAuthStateChange` reports the initial session and later sign-in, token refresh and sign-out events. We use the session from every event, so the unused event name is prefixed with `_`. Keep this callback synchronous. A second startup call to `getSession()` would duplicate work here. [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange)
- `session?.user ?? null` reads the user when a session exists. On sign-out we deliberately store `null` so the UI cannot confuse a completed check with loading.
- `key={user.id}` tells React which account owns the tracker on screen. A token refresh for A keeps the same key, so the draft survives. If A changes directly to B, React creates a fresh `App` with empty entries, filters and form fields. [React state and keys](https://react.dev/learn/preserving-and-resetting-state)

### 2B · Start Google sign-in and sign out

Append this **below the closing brace of `AuthGate`**, in the same `src/AuthGate.tsx` file. One reusable button handles both actions. The parent chooses which action is available. The button owns the temporary state of its request.

```tsx
type AuthButtonProps = {
    action: "sign-in" | "sign-out";
};

function AuthButton({ action }: AuthButtonProps) {
    const signingIn = action === "sign-in";
    const [isPending, setIsPending] = useState(false);
    const [failed, setFailed] = useState(() => {
        const { search, hash } = window.location;
        return signingIn && (
            new URLSearchParams(search).has("error") ||
            new URLSearchParams(hash.slice(1)).has("error")
        );
    });

    async function handleClick() {
        setFailed(false);
        setIsPending(true);

        try {
            const { error } = signingIn
                ? await supabase.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: new URL("/", window.location.origin).href },
                })
                : await supabase.auth.signOut({ scope: "local" });

            if (error) throw error;
        } catch {
            setFailed(true);
        } finally {
            setIsPending(false);
        }
    }

    return (
        <div>
            <button type="button" disabled={isPending} onClick={handleClick}>
                {signingIn ? "Sign in with Google" : "Sign out"}
            </button>
            {failed && (
                <p role="alert">
                    {signingIn
                        ? "Sign-in didn't finish. Please try again."
                        : "Sign-out failed. Please try again."}
                </p>
            )}
        </div>
    );
}
```

**Trace a click.** The button disables while the SDK starts the request. The browser leaves the page to visit Google. After Google returns to Supabase, Supabase redirects to the app with a temporary code. The client from Block 1A exchanges that code automatically. The auth listener receives a session and React renders `App`. A click alone never marks anyone signed in. [OAuth request](https://supabase.com/docs/reference/javascript/auth-signinwithoauth) · [PKCE exchange](https://supabase.com/docs/guides/auth/sessions/pkce-flow)

- `new URL("/", window.location.origin).href` gives `http://localhost:5173/` when running on the registered development origin. Use `localhost` throughout the login.
- OAuth leaves this page. The original `try/catch` can handle a failed start, while the `useState` initializer notices a returned `error` parameter in the query or fragment after navigation. The UI shows a fixed message. Avoid logging tokens, entire sessions or callback URLs.
- `scope: "local"` signs out this Supabase session. Other devices keep their own sessions. Google itself may still remember the account. [Sign-out scopes](https://supabase.com/docs/guides/auth/signout)
- The development button uses a plain text label. Keep user photos out of SolveSideUp. Before public release, follow the [Google button guidelines](https://developers.google.com/identity/branding-guidelines) for a non-personalized button.

### 2C · Connect the root and style the account controls

In [src/main.tsx](src/main.tsx), change the import from `App` to `AuthGate` and the component in the last line. This is the complete file after the two edits.

```tsx
import { createRoot } from "react-dom/client";
import AuthGate from "./AuthGate";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
    throw new Error("Missing #root element in index.html");
}

createRoot(rootElement).render(<AuthGate />);
```

In [src/styles.css](src/styles.css), append these rules at the bottom. The header lines up with the tracker's existing `38rem` width. The email and sign-out button can wrap on narrow screens.

```css
.account-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    max-width: 38rem;
    margin: 1rem auto;
    padding-inline: 1rem;
    overflow-wrap: anywhere;
}

.account-bar button {
    margin-top: 0;
}
```

### 2D · Verify the whole flow

Save all three files. From the project root run the first three commands. Start Vite with the last command if it isn't already running at this address.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run test:library
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

Expect a successful build and the same 17 tests. The Day 2 tests render `App` directly. They only cover the tracker, so check these sign-in steps separately at [localhost:5173](http://localhost:5173/).

| Try this | Expected result |
| --- | --- |
| Open in a fresh private window. | You see the Google button. No library or problem form appears. The loading message can be very brief. |
| Sign in with Google account A. | You return to `http://localhost:5173/` and see A's email, Sign out and the tracker. |
| Save a bookmark. Refresh the whole page. | You remain signed in. The bookmark disappears because Day 2 entries are still held in memory. |
| Save a second bookmark and type an unsaved title. Click Sign out. | The tracker disappears. The button returns. Refresh and confirm you stay signed out. |
| Sign in with a different Google account B. | B's email appears with an empty form and library. |

**Two different refreshes.** A token refresh updates the existing session while React stays mounted. A page reload restarts the app and rebuilds React state. Supabase can restore the session, while problem persistence comes in Day 4.

**What this proves.** The screen responds to account changes. The next blocks protect the actual database rows and verify access from a second account. Hiding the tracker cannot secure data on its own.

**Review point** · Tell me which of the browser checks passed, especially whether you returned to localhost and stayed signed in after refreshing. Keep your account email, tokens, authorization code and full callback URL private.
