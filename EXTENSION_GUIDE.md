# VS Code Extension Implementation Guide

## Phase 4: Complete Implementation Strategy

### Key Insight: Reuse Our Webapp! ✅

We've already built a full-featured webapp with all the logic:
- User authentication
- Request wizard
- Reviewer radar
- Peek modal
- Join flow
- Real-time updates
- Supabase integration

**Instead of rebuilding in the extension, we'll wrap it!**

---

## Implementation Plan

### Option A: Embedded Webapp (Recommended) ⭐

**Concept**: Load our webapp in a VS Code WebView

```typescript
// extension.ts
import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  const provider = new VibeCoder Panel Provider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      'vibe-coder.sidebarView',
      provider
    )
  );
}

class VibeCoderPanelProvider implements vscode.WebviewViewProvider {
  resolveWebviewView(webviewView: vscode.WebviewView) {
    webviewView.webview.options = {
      enableScripts: true,
    };

    // Load our webapp
    webviewView.webview.html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body, html, iframe {
              margin: 0;
              padding: 0;
              width: 100%;
              height: 100%;
              border: none;
              overflow: hidden;
            }
          </style>
        </head>
        <body>
          <iframe src="http://localhost:3000"
                  allow="clipboard-read; clipboard-write"
                  sandbox="allow-same-origin allow-scripts allow-forms">
          </iframe>
        </body>
      </html>
    `;
  }
}
```

**Pros:**
- ✅ Zero code duplication
- ✅ Instant updates (just refresh)
- ✅ All features work immediately
- ✅ Easy maintenance

**Cons:**
- ❌ Requires internet (or local server)
- ❌ Some VS Code APIs not accessible from iframe

---

### Option B: VS Code-Specific Features

Add thin wrapper around webapp for:

#### 1. Auto-Detect File Context
```typescript
// Detect language from active editor
const editor = vscode.window.activeTextEditor;
if (editor) {
  const language = editor.document.languageId; // "typescript", "python", etc.
  const selectedText = editor.document.getText(editor.selection);

  // Send to webview
  webviewView.webview.postMessage({
    type: 'context-detected',
    language,
    code: selectedText
  });
}
```

#### 2. Auto-Start Live Share
```typescript
// When user accepts request, auto-start Live Share
async function startLiveShareAndCopyUrl() {
  // Start Live Share session
  const liveShareExtension = vscode.extensions.getExtension('ms-vsliveshare.vsliveshare');

  if (!liveShareExtension) {
    vscode.window.showErrorMessage('Live Share extension not installed');
    return;
  }

  await liveShareExtension.activate();

  // Execute Live Share command
  const sessionUrl = await vscode.commands.executeCommand('liveshare.start');

  // Copy to clipboard
  await vscode.env.clipboard.writeText(sessionUrl);

  // Send to webapp
  webviewView.webview.postMessage({
    type: 'live-share-url-ready',
    url: sessionUrl
  });
}
```

#### 3. Show Notifications
```typescript
// When request accepted
vscode.window.showInformationMessage(
  'A reviewer has accepted your request!',
  'Start Live Share'
).then(selection => {
  if (selection === 'Start Live Share') {
    startLiveShareAndCopyUrl();
  }
});
```

---

## File Structure

```
vibe-coder/
├── extension/                    # VS Code extension
│   ├── package.json             # Extension manifest
│   ├── tsconfig.json            # TypeScript config
│   ├── src/
│   │   ├── extension.ts         # Main entry point
│   │   ├── provider.ts          # WebView provider
│   │   ├── liveShareHelper.ts   # Live Share automation
│   │   └── contextDetector.ts   # File context detection
│   └── media/
│       └── icon.svg             # Extension icon
│
└── webapp/                       # Our existing Next.js app
    ├── (all existing files)     # Already built! ✅
    └── app/
        └── extension/           # Extension-optimized route (optional)
            └── page.tsx         # Compact layout for sidebar
```

---

## Quick Start Implementation

### Step 1: Initialize Extension
```bash
cd /Users/hassan/vibe-coder/extension
npm init -y
npm install -D @types/vscode @types/node typescript
npm install @supabase/supabase-js
```

### Step 2: Create package.json
```json
{
  "name": "vibe-coder",
  "displayName": "Vibe Coder",
  "main": "./out/extension.js",
  "activationEvents": ["onStartupFinished"],
  "contributes": {
    "viewsContainers": {
      "activitybar": [{
        "id": "vibe-coder",
        "title": "Vibe Coder",
        "icon": "media/icon.svg"
      }]
    },
    "views": {
      "vibe-coder": [{
        "type": "webview",
        "id": "vibe-coder.sidebar",
        "name": "Vibe Coder"
      }]
    }
  }
}
```

### Step 3: Create extension.ts (Minimal)
```typescript
import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  // Register sidebar webview
  const provider = {
    resolveWebviewView(webviewView: vscode.WebviewView) {
      webviewView.webview.options = { enableScripts: true };
      webviewView.webview.html = `
        <!DOCTYPE html>
        <html>
          <body>
            <iframe src="http://localhost:3000"
                    style="width:100%;height:100vh;border:none">
            </iframe>
          </body>
        </html>
      `;
    }
  };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('vibe-coder.sidebar', provider)
  );
}
```

### Step 4: Compile and Test
```bash
tsc -p ./
code --extensionDevelopmentHost=.
```

---

## Message Passing (Extension ↔ Webapp)

### From Extension to Webapp:
```typescript
// Send detected context to webapp
webviewView.webview.postMessage({
  type: 'context',
  language: 'typescript',
  code: '// selected code...'
});
```

### From Webapp to Extension:
```typescript
// In webapp: Listen for context
window.addEventListener('message', (event) => {
  if (event.data.type === 'context') {
    setLanguage(event.data.language);
    setCodeSnippet(event.data.code);
  }
});

// In webapp: Request Live Share URL
window.parent.postMessage({
  type: 'request-live-share'
}, '*');
```

---

## Production Deployment

### 1. Webapp Deployment
```bash
cd webapp
vercel deploy --prod
# Gets URL: https://vibe-coder.vercel.app
```

### 2. Update Extension Config
```typescript
// Point to production
const webappUrl = 'https://vibe-coder.vercel.app';
```

### 3. Package Extension
```bash
cd extension
npm install -g @vscode/vsce
vsce package
# Creates: vibe-coder-0.1.0.vsix
```

### 4. Publish to Marketplace
```bash
vsce publish
```

---

## Testing Checklist

- [ ] Extension loads in VS Code sidebar
- [ ] Webapp renders in WebView
- [ ] Can log in through WebView
- [ ] Can submit request as user
- [ ] Can browse requests as reviewer
- [ ] Peek modal opens correctly
- [ ] Can accept request
- [ ] Context detection works (language, code)
- [ ] Live Share auto-start works
- [ ] Notifications appear
- [ ] Both dark and light themes work

---

## Conclusion

**We can ship a working extension in ~2 hours by:**
1. Creating minimal extension wrapper (30 min)
2. Loading our existing webapp in iframe (10 min)
3. Adding context detection (30 min)
4. Adding Live Share automation (30 min)
5. Testing and polish (20 min)

**No need to rebuild the UI or logic!** Our webapp already handles everything. The extension is just a thin wrapper that adds VS Code-specific features. 🚀
