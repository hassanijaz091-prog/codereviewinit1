# 🏗️ Vibe Coder Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER'S VS CODE                           │
│                                                                  │
│  ┌──────────────┐  ┌─────────────────┐  ┌──────────────────┐  │
│  │  Activity    │  │  Main Editor    │  │  Preview Panel   │  │
│  │    Bar       │  │                 │  │                  │  │
│  │ ┌─────────┐  │  │  function() {   │  │  ┌────────────┐ │  │
│  │ │ Vibe 💜 │  │  │    return ...   │  │  │ [Button]   │ │  │
│  │ └─────────┘  │  │  }              │  │  │ Click me!  │ │  │
│  └──────────────┘  └─────────────────┘  └──────────────────┘  │
│         │                   ▲                      ▲            │
│         │                   │                      │            │
│         ▼                   │                      │            │
│  ┌──────────────────────────┴──────────────────────┴─────────┐ │
│  │              SIDEBAR (WebView Container)                  │ │
│  │  ┌────────────────────────────────────────────────────┐  │ │
│  │  │         Next.js App (localhost:3001)               │  │ │
│  │  │                                                     │  │ │
│  │  │  STATE: isSessionActive = false                    │  │ │
│  │  │  ┌──────────────────────────────────────────────┐ │  │ │
│  │  │  │         CREATOR MODE (Window 1)              │ │  │ │
│  │  │  │                                              │ │  │ │
│  │  │  │  ┌────────────────────────────────────────┐ │ │  │ │
│  │  │  │  │ What do you want to build?             │ │ │  │ │
│  │  │  │  │ [Create a login form...]               │ │ │  │ │
│  │  │  │  └────────────────────────────────────────┘ │ │  │ │
│  │  │  │                                              │ │  │ │
│  │  │  │  [ 🚀 Generate Code ]                       │ │  │ │
│  │  │  │                                              │ │  │ │
│  │  │  │  ┌────────────────────────────────────────┐ │ │  │ │
│  │  │  │  │  Stuck?                                │ │ │  │ │
│  │  │  │  │  [ 🆘 Request Expert Help ]           │ │ │  │ │
│  │  │  │  └────────────────────────────────────────┘ │ │  │ │
│  │  │  └──────────────────────────────────────────────┘ │  │ │
│  │  └─────────────────────────────────────────────────────┘  │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                            │
                            │ postMessage({type: 'generateCode'})
                            ▼
                  ┌──────────────────┐
                  │  Extension.ts    │
                  │  Message Handler │
                  └──────────────────┘
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
        ┌──────────────┐        ┌─────────────┐
        │ Insert Code  │        │ Open Preview│
        │ into Editor  │        │   Panel     │
        └──────────────┘        └─────────────┘
```

---

## Component Interaction Flow

### 1. Code Generation Flow

```
┌──────────┐
│  User    │
│  Types   │
│ Prompt   │
└────┬─────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  CreatorMode.tsx                            │
│  ┌───────────────────────────────────────┐ │
│  │ const handleGenerate = async () => {  │ │
│  │   fetch('/api/generate', {...})       │ │
│  │ }                                      │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  /api/generate/route.ts                     │
│  ┌───────────────────────────────────────┐ │
│  │ streamText({                          │ │
│  │   model: openai('gpt-4o'),            │ │
│  │   prompt: ...                         │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────┐
│  OpenAI API         │
│  ┌───────────────┐  │
│  │  GPT-4o       │  │
│  │  Streams      │  │
│  │  Response     │  │
│  └───────────────┘  │
└────┬────────────────┘
     │ Stream: <CODE_BLOCK>...</CODE_BLOCK>
     ▼
┌─────────────────────────────────────────────┐
│  CreatorMode.tsx (receives stream)          │
│  ┌───────────────────────────────────────┐ │
│  │ Extract code from <CODE_BLOCK> tags   │ │
│  │ window.vscode.postMessage({           │ │
│  │   type: 'generateCode',               │ │
│  │   code: extractedCode                 │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  SidebarProvider.ts                         │
│  ┌───────────────────────────────────────┐ │
│  │ onDidReceiveMessage((data) => {       │ │
│  │   if (data.type === 'generateCode') { │ │
│  │     handleGenerateCode(data.code)     │ │
│  │   }                                   │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  extension.ts                               │
│  ┌───────────────────────────────────────┐ │
│  │ editor.edit((editBuilder) => {        │ │
│  │   editBuilder.insert(               │ │
│  │     editor.selection.active,         │ │
│  │     code                             │ │
│  │   )                                  │ │
│  │ })                                   │ │
│  │ editor.document.save()               │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  Preview Panel Opens                        │
│  ┌───────────────────────────────────────┐ │
│  │ PreviewProvider.show(code)            │ │
│  │ Renders HTML in WebView               │ │
│  └───────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

---

### 2. Expert Session Flow

```
┌──────────┐
│  User    │
│  Clicks  │
│  "Help"  │
└────┬─────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  CreatorMode.tsx                            │
│  ┌───────────────────────────────────────┐ │
│  │ onRequestExpert()                     │ │
│  │ window.vscode.postMessage({           │ │
│  │   type: 'requestExpert'               │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  extension.ts                               │
│  ┌───────────────────────────────────────┐ │
│  │ startExpertSession()                  │ │
│  │   ↓                                   │ │
│  │ getVSLSApi()                          │ │
│  │   ↓                                   │ │
│  │ vsls.share()                          │ │
│  │   ↓                                   │ │
│  │ liveShareUrl = session.toString()     │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  Live Share Extension                       │
│  ┌───────────────────────────────────────┐ │
│  │  Creates collaboration session        │ │
│  │  Generates join URL                   │ │
│  │  Returns to our extension             │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  SidebarProvider.ts                         │
│  ┌───────────────────────────────────────┐ │
│  │ sendMessage({                         │ │
│  │   type: 'sessionStarted',             │ │
│  │   sessionId: ...,                     │ │
│  │   liveShareUrl: ...                   │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  page.tsx                                   │
│  ┌───────────────────────────────────────┐ │
│  │ useEffect(() => {                     │ │
│  │   if (msg.type === 'sessionStarted'){ │ │
│  │     setIsSessionActive(true)          │ │
│  │     setLiveShareUrl(msg.url)          │ │
│  │   }                                   │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  UI SWITCHES TO SESSION MODE                │
│  ┌──────────────────────────────────────┐  │
│  │  SessionMode.tsx                     │  │
│  │  ┌────────────────────────────────┐  │  │
│  │  │  Live Updates (Top Half)       │  │  │
│  │  │  • Expert changes appear here  │  │  │
│  │  │  • AI summarizes each change   │  │  │
│  │  └────────────────────────────────┘  │  │
│  │  ┌────────────────────────────────┐  │  │
│  │  │  Chat (Bottom Half)            │  │  │
│  │  │  • Direct messaging            │  │  │
│  │  │  • User ↔ Expert              │  │  │
│  │  └────────────────────────────────┘  │  │
│  └──────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

---

### 3. File Watcher (AI Observer) Flow

```
┌─────────────────────┐
│  Expert joins       │
│  Makes changes      │
│  Saves file         │
└────┬────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  extension.ts                               │
│  ┌───────────────────────────────────────┐ │
│  │ onDidSaveTextDocument((doc) => {      │ │
│  │   if (!currentSession.isActive)       │ │
│  │     return;                           │ │
│  │                                       │ │
│  │   // Check if it's a guest edit      │ │
│  │   if (isGuestEdit) {                 │ │
│  │     summarizeCodeChange(doc)         │ │
│  │   }                                  │ │
│  │ })                                   │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  /api/summarize/route.ts                    │
│  ┌───────────────────────────────────────┐ │
│  │ generateText({                        │ │
│  │   model: openai('gpt-4o-mini'),       │ │
│  │   prompt: "Summarize: " + diff        │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────┐
│  OpenAI API         │
│  Returns:           │
│  "Fixed alignment   │
│   in login-button"  │
└────┬────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  SidebarProvider.ts                         │
│  ┌───────────────────────────────────────┐ │
│  │ sendMessage({                         │ │
│  │   type: 'codeUpdate',                 │ │
│  │   summary: "Fixed alignment...",      │ │
│  │   filePath: "login.tsx"               │ │
│  │ })                                    │ │
│  └───────────────────────────────────────┘ │
└────┬────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────┐
│  SessionMode.tsx                            │
│  ┌───────────────────────────────────────┐ │
│  │ setUpdates(prev => [{               │ │
│  │   summary: msg.summary,              │ │
│  │   timestamp: new Date()              │ │
│  │ }, ...prev])                         │ │
│  │                                       │ │
│  │ // Appears in UI immediately         │ │
│  └───────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
```

---

## Message Passing Architecture

### VS Code ↔ Web App Communication

```
┌─────────────────────────────────────────────────────────┐
│                   VS Code Process                       │
│                                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │  Extension Host                                   │ │
│  │  ┌─────────────────────────────────────────────┐ │ │
│  │  │  extension.ts                               │ │ │
│  │  │  ┌─────────────────────────────────────┐   │ │ │
│  │  │  │ Commands:                           │   │ │ │
│  │  │  │ • vibe-coder.openPreview           │   │ │ │
│  │  │  │ • vibe-coder.startLiveShare        │   │ │ │
│  │  │  └─────────────────────────────────────┘   │ │ │
│  │  │                                             │ │ │
│  │  │  ┌─────────────────────────────────────┐   │ │ │
│  │  │  │ File Watcher:                       │   │ │ │
│  │  │  │ • onDidSaveTextDocument             │   │ │ │
│  │  │  └─────────────────────────────────────┘   │ │ │
│  │  └─────────────────────────────────────────────┘ │ │
│  │                      ▲                           │ │
│  │                      │ postMessage()             │ │
│  │                      ▼                           │ │
│  │  ┌─────────────────────────────────────────────┐ │ │
│  │  │  SidebarProvider.ts                         │ │ │
│  │  │  ┌─────────────────────────────────────┐   │ │ │
│  │  │  │ webview.onDidReceiveMessage()       │   │ │ │
│  │  │  │ webview.postMessage()               │   │ │ │
│  │  │  └─────────────────────────────────────┘   │ │ │
│  │  └─────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────┘ │
│                      ▲                                 │
│                      │ window.postMessage()            │
│                      ▼                                 │
│  ┌───────────────────────────────────────────────────┐ │
│  │  WebView (Iframe)                                 │ │
│  │  ┌─────────────────────────────────────────────┐ │ │
│  │  │  Next.js App (localhost:3001)               │ │ │
│  │  │  ┌─────────────────────────────────────┐   │ │ │
│  │  │  │ window.vscode.postMessage({         │   │ │ │
│  │  │  │   type: 'generateCode',             │   │ │ │
│  │  │  │   code: ...                         │   │ │ │
│  │  │  │ })                                  │   │ │ │
│  │  │  └─────────────────────────────────────┘   │ │ │
│  │  │                                             │ │ │
│  │  │  ┌─────────────────────────────────────┐   │ │ │
│  │  │  │ window.addEventListener('message')  │   │ │ │
│  │  │  └─────────────────────────────────────┘   │ │ │
│  │  └─────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Message Types

**From WebApp → Extension**:
```typescript
{ type: 'generateCode', code: string, language: string }
{ type: 'preview', code: string }
{ type: 'requestExpert' }
{ type: 'endSession', sessionId: string }
{ type: 'sendChatMessage', message: string }
```

**From Extension → WebApp**:
```typescript
{ type: 'sessionStarted', sessionId: string, liveShareUrl: string }
{ type: 'sessionEnded' }
{ type: 'codeUpdate', summary: string, filePath: string }
{ type: 'chatMessage', role: 'expert', content: string }
```

---

## State Management

### Extension State (extension.ts)

```typescript
let currentSession: {
  id: string;
  isActive: boolean;
  liveShareUrl?: string;
} | null = null;
```

### WebApp State (page.tsx)

```typescript
const [isSessionActive, setIsSessionActive] = useState(false);
const [sessionId, setSessionId] = useState<string>('');
const [liveShareUrl, setLiveShareUrl] = useState<string>('');
```

**State Transitions**:
```
Initial State:
  isSessionActive = false

User clicks "Request Expert":
  Extension: currentSession.isActive = true
  WebApp: isSessionActive = true
  UI: Switches from CreatorMode → SessionMode

User clicks "End Session":
  Extension: currentSession = null
  WebApp: isSessionActive = false
  UI: Switches from SessionMode → CreatorMode
```

---

## API Routes

### POST /api/generate

**Input**:
```json
{
  "prompt": "Create a login form",
  "language": "typescript"
}
```

**Process**:
1. Receives prompt
2. Calls OpenAI streamText()
3. Streams response
4. Wraps code in `<CODE_BLOCK>` tags

**Output** (streaming):
```
<CODE_BLOCK language="typescript">
export function LoginForm() {
  return <div>...</div>
}
</CODE_BLOCK>
```

### POST /api/summarize

**Input**:
```json
{
  "oldCode": "const x = 1;",
  "newCode": "const x = 2;",
  "filePath": "app.tsx"
}
```

**Process**:
1. Receives code diff
2. Calls OpenAI generateText()
3. Returns 1-sentence summary

**Output**:
```json
{
  "summary": "Updated variable x value in app.tsx"
}
```

---

## Technology Stack

### WebApp (Next.js)
- **Framework**: Next.js 16 (App Router)
- **UI**: React 19 + Tailwind CSS 3
- **AI**: Vercel AI SDK + OpenAI SDK
- **Database**: Supabase (optional)
- **Deployment**: Vercel

### Extension (TypeScript)
- **Runtime**: Node.js (VS Code Extension Host)
- **Language**: TypeScript 5
- **APIs**: VS Code Extension API + Live Share API
- **Build**: TypeScript Compiler (tsc)
- **Package**: @vscode/vsce

---

## Security Considerations

### Current Implementation

1. **No Auth**: Web app accessible to anyone with localhost access
2. **API Keys**: Stored in .env (not committed to git)
3. **Live Share**: Microsoft handles authentication
4. **No Secrets**: Extension doesn't store sensitive data

### For Production

1. **Add Auth**: Protect API routes with authentication
2. **Rate Limiting**: Prevent API abuse
3. **Validate Inputs**: Sanitize all user inputs
4. **HTTPS Only**: Enforce SSL for all connections
5. **Token Refresh**: Implement token rotation

---

## Performance Considerations

### Current Implementation

- **Streaming**: Code generation streams for faster UX
- **No Persistence**: All state in memory (fast)
- **Local Dev**: No network latency (localhost)

### Optimizations

1. **Cache Responses**: Cache common prompts
2. **Lazy Load**: Load Session Mode only when needed
3. **Debounce**: Debounce file watcher events
4. **Bundle Split**: Code split Next.js app

---

## Deployment Architecture

### Development (Current)

```
┌──────────────┐     ┌──────────────┐
│  VS Code     │ ←── │ localhost:   │
│  Extension   │     │   3001       │
└──────────────┘     └──────────────┘
```

### Production (Recommended)

```
┌──────────────┐     ┌──────────────┐
│  VS Code     │ ←── │   Vercel     │
│  Extension   │     │   (CDN)      │
└──────────────┘     └──────────────┘
```

**Benefits**:
- No local server required
- Auto-updates without extension repackage
- Global CDN for fast loading
- Automatic SSL

---

## Extension Lifecycle

```
1. VS Code starts
   ↓
2. Extension activates (onStartupFinished)
   ↓
3. Registers sidebar webview
   ↓
4. Loads Next.js app in iframe
   ↓
5. Listens for messages
   ↓
6. User interacts
   ↓
7. Extension deactivates on quit
```

---

This architecture is built for:
- **Speed**: Lightning fast iteration
- **Privacy**: No external data sharing
- **Flexibility**: Easy to extend and customize
- **Reliability**: Built on proven technologies

Ready to customize? Start with the components you want to change! 🚀
