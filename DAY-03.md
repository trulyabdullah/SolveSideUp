# Day 3 · Sign in and protect a row

**Day 3 complete.** See [Block 4](#block-4--verify-privacy) for the live privacy checks and [Day 4](DAY-04.md) for persistence. Earlier examples below capture the app at each stage. The current app keeps saved bookmarks and solves across reloads.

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

**2A–2C completed.** The snippets below show the reviewed [AuthGate](src/AuthGate.tsx). The build and 17 existing tests passed. A separate in-memory check simulated sign-in, token refresh, sign-out, failures and account changes. Use 2D to check real Google accounts.

### What we verified in Block 1B

The development project reported Google enabled (HTTP 200). A PKCE sign-in request with `http://localhost:5173/` as its return address got a 302 redirect to Google with the correct hosted Supabase callback. We stopped before signing in. Only a real login can confirm that Google accepts the callback, the credentials work and Supabase returns the browser to the app.

### 2A · Decide which screen to show

[main.tsx](src/main.tsx) mounts `AuthGate` above the tracker so React waits for Supabase to restore a session. A **session** lets the browser stay signed in across requests. The SDK handles its tokens. Our component only needs the user.

| Value of `user` | Meaning | What React renders |
| --- | --- | --- |
| `undefined` | Supabase is checking for a session. | A loading message |
| `null` | The check finished and no one is signed in. | The Google button |
| A `User` object | A session exists. | Account controls and the tracker |

**Predict first.** If we started at `null`, what might a signed-in user see for a split second after refreshing? The sign-in button could flash before the session is restored. Starting at `undefined` gives the loading screen its own state.

The first component in `src/AuthGate.tsx` controls which screen appears.

```tsx
import type { User } from "@supabase/supabase-js";
import { Fragment, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import App from "./App";

export default function AuthGate() {
    const [user, setUser] = useState<User | null | undefined>(undefined);

    useEffect(() => {
        const { data: authListener } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setUser(session?.user ?? null);
            },
        );

        return () => authListener.subscription.unsubscribe();
    }, []);

    if (user === undefined) {
        return (
            <main>
                <p role="status">Checking your session…</p>
            </main>
        );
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
        <Fragment key={user.id}>
            <header className="account-bar">
                <span>{user.email ?? "Signed in"}</span>
                <AuthButton action="sign-out" />
            </header>
            <App />
        </Fragment>
    );
}
```

**Why it works**

- `User | null | undefined` makes TypeScript check each possible state. After the two early returns, TypeScript knows the remaining value is a user.
- `useEffect` connects the mounted component to Supabase. The empty dependency list works because the shared client is imported once. Cleanup removes the listener when the component unmounts. [React effects](https://react.dev/reference/react/useEffect)
- `onAuthStateChange` reports the initial session and later sign-in, token refresh and sign-out events. We use the session from every event, so the unused event name is prefixed with `_`. Keep this callback synchronous. A second startup call to `getSession()` would duplicate work here. [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange)
- `session?.user ?? null` reads the user when a session exists. On sign-out we deliberately store `null` so the UI cannot confuse a completed check with loading.
- `<Fragment key={user.id}>` groups the header and tracker without adding a DOM element. A token refresh keeps the same user ID, so the draft survives. A different user ID resets both the header and tracker. This also clears any sign-out error left by the previous account. [React state and keys](https://react.dev/learn/preserving-and-resetting-state)

### 2B · Start Google sign-in and sign out

Keep `AuthButton` **outside the closing brace of `AuthGate`**. Defining it inside the parent would create a different component on every render, which could drop its pending or error state during a token refresh. [React component identity](https://react.dev/reference/eslint-plugin-react-hooks/lints/static-components)

The `select_account` prompt asks Google to show the account chooser when you start sign-in. This helps you switch from A to B after signing out locally. [Google sign-in prompts](https://developers.google.com/identity/openid-connect/openid-connect)

```tsx
type AuthButtonProps = {
    action: "sign-in" | "sign-out";
};

function AuthButton({ action }: AuthButtonProps) {
    const isSignIn = action === "sign-in";
    const [isPending, setIsPending] = useState(false);
    const [hasError, setHasError] = useState(() => {
        const { search, hash } = window.location;
        return (
            isSignIn &&
            (new URLSearchParams(search).has("error") ||
                new URLSearchParams(hash.slice(1)).has("error"))
        );
    });

    async function handleClick() {
        setHasError(false);
        setIsPending(true);

        try {
            const { error } = isSignIn
                ? await supabase.auth.signInWithOAuth({
                        provider: "google",
                        options: {
                            redirectTo: new URL("/", window.location.origin).href,
                            queryParams: { prompt: "select_account" },
                        },
                    })
                : await supabase.auth.signOut({ scope: "local" });

            if (error) throw error;
        } catch {
            setHasError(true);
        } finally {
            setIsPending(false);
        }
    }

    return (
        <div>
            <button
                type="button"
                disabled={isPending}
                onClick={handleClick}
            >
                {isSignIn ? "Sign in with Google" : "Sign out"}
            </button>
            {hasError && (
                <p role="alert">
                    {isSignIn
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

**Block 2D passed.** The second account returned to localhost with an empty library, blank draft and default filters. A reload kept the second account signed in. This proves the UI switched accounts. Database isolation still needs a separate test.

## Block 3 · Private account settings and RLS

**Setup reference.** The development project already has this migration. Use 3A–3B to review how it was created and applied.

### What are we protecting?

Block 2 proved that the browser resets its state when a different account signs in. In Block 3, both accounts will use the same API endpoint. PostgreSQL must enforce ownership even if a request skips React entirely.

One row stores one choice, the time zone used for practice dates. Both test accounts already exist in Supabase Auth. Each creates a settings row on its first save. This also works for future users without a signup trigger. We keep the original account creation timestamp in Auth. Creating settings next week must never move a user's signup date forward.

| Layer | Question it answers |
| --- | --- |
| Supabase Auth | Which account does the verified access token represent? |
| PostgreSQL grants | Can this role read these columns or write this field? |
| Row Level Security (RLS) | Which existing rows can the role see or target, and what may a new row contain? |
| React | What does the user see while settings load, save or fail? |

**Predict first.** If account B asks for A's settings directly, should hiding the settings screen be enough? A request can come from outside the app. RLS compares the verified account with the owner of each row, even when the browser supplies a different ID. [Supabase API security](https://supabase.com/docs/guides/api/securing-your-api)

### 3A · Create the migration

Use a second PowerShell terminal at the project root. Leave Vite running. This exercise uses your hosted development project. You can do it without Docker.

```powershell
npm.cmd install --save-dev --save-exact supabase@3.8.0
npx.cmd supabase --version
npx.cmd supabase init
npx.cmd supabase migration new create_account_settings
```

The `supabase` CLI manages migrations during development. The existing `@supabase/supabase-js` SDK still runs the browser app. The pinned CLI version matches the commands below. Run `init` only once per repository. Optional editor setup can be skipped. The generated `supabase/config.jsonc` describes local development. Running `init` leaves the hosted database unchanged.

Open the **new file ending in `_create_account_settings.sql`** inside `supabase/migrations/`. A migration is a versioned set of database changes. The CLI supplies the timestamp so every environment can apply migrations in order. Type this whole file there. Keep the SQL out of the dashboard editor so we have one migration history.

```sql
create table public.account_settings (
    user_id uuid primary key references auth.users(id) on delete cascade,
    time_zone text not null
);

alter table public.account_settings enable row level security;

revoke all on table public.account_settings from public, anon, authenticated;

grant select (user_id, time_zone),
      insert (user_id, time_zone),
      update (time_zone)
on table public.account_settings to authenticated;

create policy "Read my settings"
on public.account_settings for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Create my settings"
on public.account_settings for insert
to authenticated
with check (
    user_id = (select auth.uid())
    and time_zone in (select name from pg_catalog.pg_timezone_names)
);

create policy "Change my time zone"
on public.account_settings for update
to authenticated
using (user_id = (select auth.uid()))
with check (
    user_id = (select auth.uid())
    and time_zone in (select name from pg_catalog.pg_timezone_names)
);
```

**Read the table rules**

- `user_id` is both the primary key and a reference to `auth.users(id)`. That gives one settings row per existing account. Deleting an Auth account removes its settings. There is no separate settings ID, email, signup date or duplicate index. [Managing user data](https://supabase.com/docs/guides/auth/managing-user-data)
- `time_zone` holds a time-zone name such as `Asia/Kolkata`. A fixed offset can become wrong when daylight saving changes.
- `enable row level security` records our intent even if automatic RLS is enabled in the dashboard. `revoke` clears default API access on this one table. `authenticated` gets only the named columns and actions. No delete grant is needed. [Column privileges](https://supabase.com/docs/guides/database/postgres/column-level-security)
- `auth.uid()` comes from the verified request. The ID in the request body is a claim to check. Putting `auth.uid()` inside a scalar `select` lets PostgreSQL evaluate the identity once per statement. [Row security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- `pg_catalog.pg_timezone_names` supplies names PostgreSQL understands. We check them on both paths that write data. [PostgreSQL time zones](https://www.postgresql.org/docs/17/view-pg-timezone-names.html)

| Operation | `USING` checks an existing row | `WITH CHECK` checks the proposed row |
| --- | --- | --- |
| Read | I own it | — |
| Insert | — | I own it and the zone exists |
| Update | I own the old row | I still own it and the zone exists |

**Why two checks on update?** The first controls which row can be targeted. The second checks what the edited row would contain. The column grant also prevents changing `user_id`. An update needs a matching select policy to see the row.

#### Preview before applying

In the same terminal, log in with the Supabase developer account that owns `solvesideup-dev`. This is separate from signing in to the tracker as A or B. Follow the browser prompt privately. If a project password is required, enter it only in the CLI prompt.

```powershell
npx.cmd supabase login
$projectRef = (Read-Host "Project reference for solvesideup-dev").Trim()
npx.cmd supabase db push --remote=$projectRef --dry-run --skip-vault
```

Paste the project reference from Supabase project settings when PowerShell asks. It is the first part of `https://PROJECT_REF.supabase.co`. `--remote` selects the hosted development project. CLI v3 otherwise targets a local database. `--skip-vault` leaves secrets alone. [CLI v3 targets](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3)

**Stop here for review.** Expect only the new settings migration in the preview. The dry run lists pending files. It cannot prove SQL correctness or account isolation. If the target or file list differs, leave the database unchanged. Tell me **“3A ready, review the migration”**. I can read the saved file. Keep passwords, login links and access tokens private.

### 3B · Apply the reviewed migration

After reviewing the preview, use the same terminal with `$projectRef` still set. Confirm the project and file when the CLI prompts.

```powershell
npx.cmd supabase db push --remote=$projectRef --skip-vault
npx.cmd supabase migration list --remote=$projectRef
```

Expect matching local and remote versions and a new empty `public.account_settings` table. The two Auth accounts should still exist. Later changes to an applied migration belong in a new migration. Seeing a table in the dashboard is insufficient proof of RLS because the dashboard can have elevated privileges. We will test with actual account sessions in Block 4.

### 3C · Load and save one account

Create **`src/lib/accountSettings.ts`** alongside [supabase.ts](src/lib/supabase.ts). This file owns the requests. Keep them out of the auth listener.

```ts
import { supabase } from "./supabase";

export type AccountSettings = {
    createdAt: string;
    timeZone: string | null;
};

export async function loadSettings(userId: string): Promise<AccountSettings> {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (auth.user?.id !== userId) throw new Error("Account changed.");

    const { data, error } = await supabase
        .from("account_settings")
        .select("time_zone")
        .eq("user_id", userId)
        .maybeSingle();

    if (error) throw error;
    return {
        createdAt: auth.user.created_at,
        timeZone: data?.time_zone ?? null,
    };
}

export async function saveTimeZone(
    userId: string,
    timeZone: string,
    isFirstSave: boolean,
): Promise<string> {
    const table = supabase.from("account_settings");
    const write = isFirstSave
        ? table.insert({ user_id: userId, time_zone: timeZone })
        : table.update({ time_zone: timeZone }).eq("user_id", userId);

    const { data, error } = await write.select("time_zone").single();
    if (error) throw error;
    return data.time_zone;
}
```

1. [`getUser()`](https://supabase.com/docs/reference/javascript/auth-getuser) asks Supabase Auth for the current account. Use the Auth server's `created_at` for the signup instant. The ID comparison catches an account change while loading. The browser never queries `auth.users` directly.
2. `.eq(...)` identifies the requested record. RLS separately authorizes it. `.maybeSingle()` accepts zero rows because an account may have never saved settings.
3. First save inserts the owner ID and zone. Later saves update only the zone. This keeps the update grant narrow. A simultaneous first save in another tab can produce a duplicate-key error. Reload before retrying.
4. `.select("time_zone").single()` requires the database to return exactly one saved row. A filtered update can affect zero rows. Only display success after receiving the saved value.

### 3D · Use the account's calendar

Append this function to [src/domain/practiceDay.ts](src/domain/practiceDay.ts). Keep `canLogYesterday` and `shiftDay` unchanged.

```ts
export function dayInZone(instant: Date, timeZone: string): string {
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
    const parts = formatter.formatToParts(instant);
    const { year, month, day } = Object.fromEntries(
        parts.map((part) => [part.type, part.value]),
    );
    return [year, month, day].join("-");
}
```

An instant is a point in time. Which date contains that instant depends on the zone. `formatToParts` lets us read the numeric year, month and day individually and assemble the same zero-padded `YYYY-MM-DD` used by `canLogYesterday`. Run this quick check from PowerShell.

```powershell
node --input-type=module -e "import { dayInZone } from './src/domain/practiceDay.ts'; const joined = new Date('2026-05-31T22:30:00Z'); console.log(dayInZone(joined, 'UTC'), dayInZone(joined, 'Asia/Kolkata'))"
```

Expect `2026-05-31 2026-06-01`. If the account uses Kolkata time and today there is June 1, Yesterday must be disabled. Slicing the UTC timestamp would incorrectly allow May 31. The device clock supplies today's display. Day 4's save must independently check the date on the backend using the trusted Auth timestamp, saved zone and server clock.

### 3E · Connect the settings screen

Create **`src/AccountTracker.tsx`** beside [AuthGate.tsx](src/AuthGate.tsx). `AuthGate` already decides who is signed in. This component waits for the account's settings, lets the owner edit the zone and gives the tracker its two dates.

```tsx
import { useEffect, useState } from "react";
import App from "./App";
import { dayInZone } from "./domain/practiceDay";
import {
    loadSettings,
    saveTimeZone,
    type AccountSettings,
} from "./lib/accountSettings";

const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const zones = new Set(["UTC", deviceZone, ...Intl.supportedValuesOf("timeZone")]);

export default function AccountTracker({ userId }: { userId: string }) {
    const [settings, setSettings] = useState<AccountSettings | null>(null);
    const [selectedZone, setSelectedZone] = useState(deviceZone);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        let active = true;

        loadSettings(userId)
            .then((account) => {
                if (!active) return;
                setSettings(account);
                setSelectedZone(account.timeZone ?? deviceZone);
            })
            .catch(() => {
                if (active) setErrorMessage("Could not load settings. Reload to retry.");
            });

        return () => { active = false; };
    }, [userId]);

    useEffect(() => {
        const refreshClock = () => setNow(new Date());
        const timer = window.setInterval(refreshClock, 60_000);
        window.addEventListener("focus", refreshClock);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", refreshClock);
        };
    }, []);

    if (!settings) {
        return errorMessage
            ? <main><p role="alert">{errorMessage}</p></main>
            : <main><p role="status">Loading account settings…</p></main>;
    }

    const { createdAt, timeZone } = settings;
    const zoneOptions = new Set(zones);
    if (timeZone) zoneOptions.add(timeZone);

    let dates: { signUpDay: string; today: string } | undefined;
    if (timeZone) {
        try {
            dates = {
                signUpDay: dayInZone(new Date(createdAt), timeZone),
                today: dayInZone(now, timeZone),
            };
        } catch {
            // Another browser may have saved a time zone this device cannot use.
        }
    }

    async function handleSave() {
        setIsSaving(true);
        setErrorMessage("");
        try {
            const saved = await saveTimeZone(userId, selectedZone, timeZone === null);
            setSettings({ createdAt, timeZone: saved });
            setNow(new Date());
        } catch (error) {
            const duplicate = error instanceof Error && "code" in error && error.code === "23505";
            setErrorMessage(duplicate
                ? "Settings already exist. Reload to use them."
                : "Could not save the time zone. Try again.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <>
            <section className="zone-settings" aria-label="Account settings">
                <label htmlFor="zone">Practice time zone</label>
                <select
                    id="zone"
                    value={selectedZone}
                    disabled={isSaving}
                    onChange={(event) => setSelectedZone(event.currentTarget.value)}
                >
                    {Array.from(zoneOptions, (zone) => (
                        <option key={zone} value={zone}>{zone}</option>
                    ))}
                </select>
                <button
                    type="button"
                    disabled={isSaving || selectedZone === timeZone}
                    onClick={handleSave}
                >
                    {isSaving ? "Saving…" : "Save time zone"}
                </button>
                {errorMessage && <p role="alert">{errorMessage}</p>}
            </section>
            {dates ? <App {...dates} /> : (
                <main>
                    <p>{timeZone
                        ? "Choose a time zone supported by this browser."
                        : "Save your time zone to start practicing."}</p>
                </main>
            )}
        </>
    );
}
```

- `selectedZone` is the draft. `settings.timeZone` is the last saved value. Selecting a different option leaves the practice dates alone until the write succeeds.
- The first visit suggests the browser zone and asks the user to save it. On later visits the saved zone wins, including when traveling.
- The `active` flag prevents a late response from updating an old component. The existing keyed fragment in `AuthGate` mounts a fresh settings screen on account change.
- The clock updates every minute and when the window regains focus. Cleanup removes both listeners. The tracker stays mounted when settings change, preserving the in-memory library.

**Edit these existing files together.** The new component now supplies the dates that used to be constants.

1. In [src/App.tsx](src/App.tsx), replace the fixed-date comment and both date constants above `EntryListProps` with this type.

```ts
type AppProps = {
    signUpDay: string;
    today: string;
};
```

2. Replace only the line `export default function App() {` with this one. Leave its function body and existing `LogSolveForm` props in place.

```tsx
export default function App({ signUpDay, today }: AppProps) {
```

3. Replace the complete practice demo paragraph under the tagline in `App.tsx`.

```tsx
<p>Today is {today}. Refreshing clears practice entries.</p>
```

4. In [src/AuthGate.tsx](src/AuthGate.tsx), replace the `App` import with this import.

```tsx
import AccountTracker from "./AccountTracker";
```

Inside the existing `<Fragment key={user.id}>` replace `<App />` with this child. Keep the header and its sign-out button available even if settings fail to load.

```tsx
<AccountTracker userId={user.id} />
```

5. In [src/App.test.tsx](src/App.test.tsx), replace `render(<App />);` in `setup()`. Only the test now owns the fixed demo dates. Its expected due dates stay deterministic.

```tsx
render(<App signUpDay="2026-05-31" today="2026-06-01" />);
```

6. In [src/styles.css](src/styles.css), change the existing `main {` selector to the two selectors below. Keep the entire existing body of that rule. This aligns the settings form with the tracker.

```css
main,
.zone-settings {
```

### 3F · Verify as the owner

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run test:library
```

Expect the build and 17 existing tests to pass. They still exercise the local tracker and date rules. They do not test database policies.

1. In account B, choose the time zone you want to practice in and save. Check that the tracker opens with the correct date.
2. Refresh the page. Confirm the saved zone returns. Select a different zone without saving and check that Today stays put. Save, refresh, then restore your preferred zone.
3. Check Yesterday against the signup instant in the saved time zone. An account created today in that zone cannot log yesterday.
4. Explain why a saved time zone survives reload while a bookmark still disappears. Settings now come from Postgres. Entries still live in React until Day 4.

## Block 4 · Verify privacy

We created a temporary UTC settings row under account A's authenticated database role and verified the owner's update. An empty result for B is meaningful only after we know that A's row exists.

**Predict before testing.** If B removes `.eq("user_id", userId)` from a settings read, which rows should come back? Explain what the request filter does and where Postgres checks ownership.

| Live browser request | Observed result |
| --- | --- |
| B reads settings without a user ID filter | Only B's settings came back. |
| B requests another account's settings or tries to update A's UTC row | Zero rows returned or changed. Postgres confirmed A was still on UTC. |
| B reads other owners' library rows, history or schedules | Zero rows returned. |
| An isolated browser client without a session reads or updates settings, loads the library or calls the save RPC | HTTP 401 on all four requests. |

React decides which controls to show. A caller can send a request without clicking a button. The request's filter narrows the query. [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) checks the authenticated identity inside Postgres even if the caller removes the filter. An update can succeed while affecting zero visible rows. Check the returned rows and verify the owner's value afterward.

The temporary rows were removed. B's existing zone was preserved. [Repeatable database checks](checks/practice.sql) run inside a transaction and roll their changes back.

**Project follow-up.** Supabase flagged execute permissions on the separate `public.rls_auto_enable()` event trigger function for [anonymous](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) and [authenticated](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) roles. Review those permissions separately from the settings policies. [Leaked password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) is off. The current app uses Google sign-in.
