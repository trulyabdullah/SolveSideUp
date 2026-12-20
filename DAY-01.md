# Day 1 · From a date rule to a working form

**Goal** · At the end of this session you can log a problem locally, point to its first due date and explain each render. You write every app file below. Start at block 1. If you want feedback before continuing, save your attempt and tell me which check surprised you.

## 1 · Make the decision in plain TypeScript · 25 minutes

A **pure function** makes a decision from its arguments. If it reads the system clock internally, the same test might pass at 11 PM and fail after midnight. Pass in today explicitly so you can replay any day.

Open PowerShell in `C:\D drive\SolveSideUp`. Create only what is missing. The `domain` directory holds practice rules we can run outside a browser.

```powershell
New-Item -ItemType Directory -Path src/domain -Force
New-Item -ItemType File -Path src/domain/practiceDay.ts
```

In that file, write this signature and replace the comment with your own decision.

```ts
export function canLogYesterday(signupDay: string, today: string): boolean {
  // Return whether Yesterday is allowed.
}
```

- `export` lets another file import this function by name. The two `string` annotations describe the inputs. `boolean` means every path must return true or false.
- Assume real, zero-padded local dates like `2026-05-31`. Year, month, then day sort in calendar order. Try comparing `'2026-02-10'` and `'2026-10-02'`. What would losing the leading zero do?
- Yesterday is allowed only if it is on or after signup. If both inputs are whole calendar days, can you answer with one comparison of the inputs? No clock or arithmetic required.

Run this from the project root.

```powershell
node --test checks/yesterday.mjs
```

The checks give the function concrete inputs and compare its return value to the expected boolean. An import error means the file path or named export needs attention. An assertion error means you reached the rule. Read the first failing case before editing.

**Your test** · Add a sixth row to [the cases](checks/yesterday.mjs) for a signup on February 29, 2024 and today on March 1. Predict it first. Run again. Explain why a June 1 signup differs from a May 31 signup on June 1.

[Node 24 can run this TypeScript directly](https://nodejs.org/docs/latest-v24.x/api/typescript.html). It removes the annotations to execute the code. The compiler we add next will check those types.

## 2 · Assemble the app yourself · 45–60 minutes

Start this block after the rule works. Work in the same root so there is one project. A [manual Vite setup](https://vite.dev/guide/#manual-installation) lets you trace the entry point and keeps the existing PDF and tests intact.

Keep the existing `/tmp` line in `.gitignore`. Append `node_modules/`, `dist/`, `.env`, `.env.*` and `!.env.example` on separate lines. Generated dependencies, build output and local credentials stay out of Git. Commit the lockfile when you commit the app.

Run each group yourself. `npm.cmd` invokes npm directly in Windows PowerShell.

```powershell
npm.cmd init -y
npm.cmd pkg set type=module
npm.cmd pkg set private=true --json
```

Open `package.json`. This is the project manifest. Module mode gives us `import` and `export`. Private prevents accidental package publication.

```powershell
npm.cmd install react react-dom
npm.cmd install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom
```

| Package | Job |
| --- | --- |
| `react` | Components and state |
| `react-dom` | Mount the component tree in the browser |
| `vite` | Local development server and production build |
| `@vitejs/plugin-react` | React integration and Fast Refresh during development |
| `typescript` | Check types across files before building |
| `@types/react` and `@types/react-dom` | Tell TypeScript which props, hooks and browser render calls are valid |

`-D` records development tools separately. Replace the generated `scripts` section with these commands using npm.

```powershell
npm.cmd pkg set "scripts.dev=vite" "scripts.test=node --test checks/yesterday.mjs" "scripts.build=tsc --noEmit && vite build"
```

Create these files yourself. Work from the outside in.

| File | What to write and why |
| --- | --- |
| `tsconfig.json` | Set `compilerOptions` to the options below. Include `src` so the compiler checks our code. |
| `vite.config.ts` | Import `defineConfig` from `vite` and default-import `react` from `@vitejs/plugin-react`. Default-export `defineConfig({ plugins: [react()] })`. |
| `index.html` | Write a document with language, UTF-8, viewport and title SolveSideUp. In the body, add a div with ID `root` and a module script pointing to `/src/main.tsx`. |
| `src/App.tsx` | Default-export a component named `App`. First render a `main` with the heading “Log a solve”. |
| `src/main.tsx` | Import `createRoot` from `react-dom/client` and `App` from `./App`. Find the div by ID. Throw if missing so TypeScript knows it exists afterwards. Call `createRoot(element).render(<App />)` using your variable name. |
| `src/styles.css` | Import this file from `main.tsx`. Start with a readable system font, visible focus and a single column that fits a phone. |

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

Strict mode makes you handle a missing DOM element. JSX lets you describe a UI in TypeScript. Bundler resolution follows Vite’s import style. Vite produces the browser files, so TypeScript only checks them.

Run `npm.cmd run dev`. Open the local address it prints. In the browser Network panel, find the HTML and `main.tsx` requests. In a second terminal, run `npm.cmd test` and `npm.cmd run build`.

## 3 · Let the user choose a day · 60 minutes

A **controlled input** displays a value from React state. When the browser reports a change, the handler updates state. React runs the component again with that value. Try the pattern on one field, then write the others yourself.

```tsx
const [title, setTitle] = useState('')
// Inside the returned form
<label>Problem title
  <input required value={title} onChange={event => setTitle(event.target.value)} />
</label>
```

1. Import `useState` from `react`. Create `src/LogSolveForm.tsx`. Have `App` render it with two string props, `signupDay` and `today`. Start with `2026-05-31` and `2026-06-01`. These are fixtures you control.
2. Add a required URL field, editable title, a fieldset with a legend and two radio buttons, and a submit button labeled **Mark solved**. Start on Today. Choose a state type that allows only `'today'` or `'yesterday'`.
3. Import your rule from `./domain/practiceDay`. Derive the Yesterday radio’s disabled value during render. Guard the same rule at submit. Keep the form usable by keyboard.
4. Reload with both props set to June 1. Verify Yesterday is disabled. Put the May 31 fixture back. Explain why a second `useState` for `yesterdayAllowed` might get out of sync.

## 4 · Turn input into a library entry · 85–110 minutes

**Dates** · A day such as May 31 answers “When did I practice?” A timestamp answers “When did I tell the app?” A May 31 solve submitted on June 1 needs both. Never use the submission time to calculate the first due date.

- In `practiceDay.ts` write `shiftDay(day: string, offset: number): string`. For these already-chosen date labels, create a UTC midnight with `new Date(day + 'T00:00:00Z')`. Combine `getUTCDate` and `setUTCDate` to move by the offset, then return the date portion of `toISOString()`. UTC here is a tool for calendar arithmetic. The input day has already been chosen locally. Using `new Date().toISOString()` to choose local today can give you a different day.
- Add checks for June 1 minus one, May 31 plus one, and February 28 plus one in a leap year. Use `assert.equal` like the first checks. Import your new function too.
- In `App` keep an initially empty array of typed entries. Define the shape yourself with `id`, `url`, `title`, `practiceDay`, `loggedAt` and `dueDay`. Use `crypto.randomUUID()` for a local stable key.
- Pass a callback to the form. On submit, prevent the browser reload, trim the title, allow only HTTP(S) links, and reject blank titles. Compute the selected day and first due day one calendar day later. Pass the new entry up. Preserve input on errors.
- Update the array immutably using the previous state. Render entries with `map` and stable keys. Derive Today with `filter` on due dates at or before today. Save each entry in one place.

**Sketch before styling** · Put the form above an empty library on mobile. Give Mark solved one strong accent. Show dates in text and keep the original link easy to open. Use typography and geometry only. No living imagery, human or animal features, or profile photos.

## 5 · Prove it · 25–40 minutes

- [ ] With June 1 signup and June 1 today, only Today is available. Submit a test link. Its first review is June 2.
- [ ] With May 31 signup and June 1 today, submit Yesterday. One library row also appears in Today, due June 1.
- [ ] Submit an invalid URL. The title survives. Tab through the form and see focus at every step.
- [ ] Refresh. The data disappears as expected for in-memory state. Explain why no save request appeared in Network.
- [ ] Run `npm.cmd test` and `npm.cmd run build`. Update [the checklist and session log](ROADMAP.md).

**Review prompt** · “Day 1, block __. I expected __ and saw __. Review my files and give hints first.” The files are shared, so there’s no need to paste them into chat.
