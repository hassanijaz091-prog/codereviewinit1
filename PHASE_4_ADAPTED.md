# Phase 4: VS Code Extension - Adapted for Supabase

## Original Prompts vs Adapted Implementation

### Key Change: Firestore → Supabase

The original prompts use Firestore, but our platform uses **Supabase (PostgreSQL)**. Here's the adapted approach:

---

## Prompt 1 (Adapted): Extension Setup & Role Context

**Original:**
> "We are building a VS Code Extension using React WebViews. Create a Context provider that manages the user's Role (requester vs helper)."

**Adapted Implementation:**

### Project Structure:
```
vscode-extension/
├── package.json
├── src/
│   ├── extension.ts              # Extension entry point
│   ├── webview/                  # React WebView components
│   │   ├── App.tsx              # Main app with role routing
│   │   ├── RoleContext.tsx      # Role management context
│   │   ├── UserView.tsx         # Requester view
│   │   ├── ReviewerView.tsx     # Helper view
│   │   └── styles.css           # VS Code theme CSS
│   ├── supabase/
│   │   └── client.ts            # Supabase client (reuse from webapp)
│   └── types.ts                 # TypeScript types (reuse from webapp)
```

### Key Differences:
1. **Authentication**: Use Supabase Auth instead of Firestore Auth
2. **Real-time**: Use Supabase Realtime subscriptions instead of Firestore snapshots
3. **Transactions**: Use Supabase RPC functions or UPDATE with WHERE conditions
4. **Storage**: PostgreSQL instead of NoSQL

---

## Prompt 2 (Adapted): Requester View (The "Ask" Flow)

**Original:**
> "Listen to the user's active request in Firestore. If status === 'claimed', show input for Live Share link."

**Adapted with Supabase:**

### Input State (Same):
```typescript
const [description, setDescription] = useState('');
const [errorLocation, setErrorLocation] = useState('');
const [urgency, setUrgency] = useState<'low' | 'medium' | 'critical'>('medium');
```

### Snapshot Listener → Supabase Subscription:
```typescript
// Firestore (Original)
const unsubscribe = firestore
  .collection('requests')
  .doc(requestId)
  .onSnapshot((doc) => {
    setRequest(doc.data());
  });

// Supabase (Adapted)
const channel = supabase
  .channel(`request_${requestId}`)
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'review_requests',
    filter: `id=eq.${requestId}`,
  }, (payload) => {
    setRequest(payload.new as ReviewRequest);
  })
  .subscribe();
```

### Handshake Logic (Same concept, different syntax):
```typescript
// If status === 'claimed', show Live Share input
{request.status === 'claimed' && (
  <div>
    <input
      type="text"
      placeholder="Paste Live Share URL"
      value={liveShareUrl}
      onChange={(e) => setLiveShareUrl(e.target.value)}
    />
    <button onClick={submitLiveShareUrl}>
      Start Session
    </button>
  </div>
)}

// Update function
async function submitLiveShareUrl() {
  await supabase
    .from('review_requests')
    .update({
      live_share_url: liveShareUrl,
      status: 'live',
    })
    .eq('id', requestId);
}
```

---

## Prompt 3 (Adapted): Helper View (The "Task" Flow)

**Original:**
> "Fetch requests where status === 'pending'. Implement claimRequest using Firestore transactions."

**Adapted with Supabase:**

### Feed (Query instead of collection):
```typescript
// Firestore (Original)
const snapshot = await firestore
  .collection('requests')
  .where('status', '==', 'pending')
  .get();

// Supabase (Adapted)
const { data: requests } = await supabase
  .from('review_requests')
  .select('*')
  .eq('status', 'pending')
  .order('created_at', { ascending: true });
```

### Claiming (Transaction → Conditional Update):
```typescript
// Firestore Transaction (Original)
await firestore.runTransaction(async (transaction) => {
  const doc = await transaction.get(requestRef);
  if (doc.data().status === 'pending') {
    transaction.update(requestRef, {
      status: 'claimed',
      accepted_by: reviewerId,
    });
  }
});

// Supabase Atomic Update (Adapted)
const { error } = await supabase
  .from('review_requests')
  .update({
    status: 'claimed',
    accepted_by: reviewerId,
    reviewer_name: reviewerName,
    accepted_at: new Date().toISOString(),
  })
  .eq('id', requestId)
  .eq('status', 'pending'); // ← Atomic: Only updates if still pending

// Check error to see if claim succeeded
if (error) {
  alert('Request already claimed by another reviewer');
}
```

### Connection (Same):
```typescript
{request.live_share_url && (
  <a
    href={request.live_share_url}
    className="join-button"
  >
    🚀 Launch VS Code Live Share
  </a>
)}
```

---

## VS Code Theme Integration

### CSS Variables (Both approaches):
```css
/* Use VS Code's built-in CSS variables */
:root {
  --background: var(--vscode-editor-background);
  --foreground: var(--vscode-editor-foreground);
  --border: var(--vscode-panel-border);
  --button-bg: var(--vscode-button-background);
  --button-fg: var(--vscode-button-foreground);
  --button-hover: var(--vscode-button-hoverBackground);
  --input-bg: var(--vscode-input-background);
  --input-border: var(--vscode-input-border);
}

body {
  background-color: var(--background);
  color: var(--foreground);
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
}

.button {
  background-color: var(--button-bg);
  color: var(--button-fg);
  border: 1px solid var(--border);
}

.button:hover {
  background-color: var(--button-hover);
}
```

---

## Implementation Strategy

### Option 1: Full Standalone Extension
Create a complete VS Code extension with:
- Own React setup
- Own Supabase client
- WebView panels
- Extension commands

**Pros:**
- Fully integrated with VS Code
- Can auto-detect file context
- Native Live Share integration

**Cons:**
- Duplicate code from webapp
- Need to bundle with webpack/esbuild
- Separate deployment

### Option 2: Embedded WebView (Recommended)
Embed our existing webapp in a VS Code WebView:
- Extension loads webapp in iframe
- VS Code extension handles:
  - Authentication token passing
  - File context detection
  - Live Share automation
- Webapp handles all UI/logic

**Pros:**
- Code reuse (same webapp)
- Single source of truth
- Easier updates

**Cons:**
- Requires internet connection
- Some VS Code features limited in iframe

### Option 3: Hybrid Approach
Extension with minimal UI, deep links to webapp:
- Extension shows notifications
- Quick actions open webapp
- VS Code handles Live Share automation

**Pros:**
- Lightweight extension
- Best of both worlds

**Cons:**
- Context switching between extension and web

---

## Recommended Next Steps

### 1. **Reuse Webapp Components** ✅
We've already built:
- RequestWizard (user view)
- ReviewerDashboard (helper view)
- All Supabase integration
- Real-time subscriptions
- Atomic claim logic

### 2. **Create Extension Wrapper**
```typescript
// extension.ts
import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  // Register command to open Vibe Coder panel
  const disposable = vscode.commands.registerCommand(
    'vibe-coder.open',
    () => {
      const panel = vscode.window.createWebviewPanel(
        'vibeCoder',
        'Vibe Coder',
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
        }
      );

      // Load webapp in webview
      panel.webview.html = getWebviewContent(panel.webview);
    }
  );

  context.subscriptions.push(disposable);
}
```

### 3. **Add VS Code Integration**
- Auto-detect programming language from active file
- Capture selected code as snippet
- Auto-start Live Share and copy URL
- Show notifications for request updates

### 4. **Package Extension**
```bash
vsce package
# Creates .vsix file for distribution
```

---

## Migration Summary

| Feature | Firestore (Original) | Supabase (Our Platform) |
|---------|---------------------|-------------------------|
| Auth | Firebase Auth | Supabase Auth |
| Realtime | `onSnapshot()` | `supabase.channel().on()` |
| Queries | `.where()` | `.select().eq()` |
| Transactions | `runTransaction()` | Conditional `.update().eq()` |
| Security | Security Rules | Row Level Security (RLS) |
| Hosting | Firebase Hosting | Vercel/Netlify |

---

## Conclusion

**We can reuse 95% of our webapp code** by:
1. Creating a simple VS Code extension wrapper
2. Loading our webapp in a WebView
3. Adding VS Code-specific features (file detection, Live Share automation)
4. Using message passing between extension and webview

**No need to rebuild from scratch!** Our Supabase-based webapp already handles all the core logic. 🎉
