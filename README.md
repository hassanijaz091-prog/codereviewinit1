# 🚀 Vibe Coder - AI-Powered VS Code Extension

**Vibe Coder** is a VS Code extension that brings AI code generation (Lovable-style) and expert help sessions (Uber-style) directly into your sidebar.

## ✨ Features

### 🎨 Creator Mode (Window 1)
- **AI Code Generation**: Type what you want to build, and AI generates production-ready code
- **Live Preview**: See your generated code rendered in real-time
- **Direct Editor Integration**: Code appears directly in your active file
- **Panic Button**: Instantly request expert help when stuck

### 🤝 Session Mode (Window 2)
- **Expert Collaboration**: Connect with experts via Live Share
- **AI Observer**: Automatically summarizes changes made by the expert
- **Real-time Chat**: Direct text communication with your expert
- **Live Updates**: See what's being fixed as it happens

## 📦 What's Included

```
vibe-coder/
├── webapp/              # Next.js web app (runs in sidebar)
│   ├── app/
│   │   ├── api/        # AI generation & summarization endpoints
│   │   ├── page.tsx    # Main app with mode switching
│   │   └── layout.tsx
│   └── components/
│       ├── CreatorMode.tsx    # Window 1: Build mode
│       └── SessionMode.tsx    # Window 2: Expert help mode
└── extension/           # VS Code extension
    ├── src/
    │   ├── extension.ts        # Main entry point
    │   ├── SidebarProvider.ts  # Sidebar webview
    │   └── PreviewProvider.ts  # Preview panel
    └── vibe-coder-0.1.0.vsix  # Packaged extension ✅
```

## 🚀 Quick Start

### Prerequisites

1. **VS Code** (version 1.85.0 or higher)
2. **Node.js** (version 18 or higher)
3. **Live Share Extension** (install from VS Code marketplace)
4. **OpenAI API Key** (for AI generation)

### Step 1: Install Live Share Extension

```bash
# Open VS Code and install Live Share
code --install-extension ms-vsliveshare.vsliveshare
```

### Step 2: Set Up the Web App

```bash
cd vibe-coder/webapp

# Create .env file
cp .env.example .env

# Add your OpenAI API key
echo "OPENAI_API_KEY=your_openai_key_here" > .env

# Optional: Add Supabase credentials for chat (or skip for MVP)
# echo "NEXT_PUBLIC_SUPABASE_URL=your_url" >> .env
# echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key" >> .env

# Install dependencies (if not already done)
npm install

# Start the development server
npm run dev
```

The webapp will be running at `http://localhost:3001`

### Step 3: Install the VS Code Extension

```bash
cd ../extension

# Install the .vsix file
code --install-extension vibe-coder-0.1.0.vsix
```

### Step 4: Activate Vibe Coder

1. Restart VS Code
2. Look for the **Vibe Coder** icon in the Activity Bar (left sidebar)
3. Click it to open the Vibe Coder panel

## 🎯 How to Use

### Creating Code (Lovable Style)

1. **Open Vibe Coder** in the sidebar
2. **Type your request**: "Create a login form with Tailwind CSS"
3. **Press** `⌘+Enter` (Mac) or `Ctrl+Enter` (Windows)
4. **Watch the magic**: Code appears in your editor + preview opens automatically

### Getting Expert Help (Uber Style)

1. **Hit the Panic Button**: "🆘 Request Expert Help"
2. **Session starts**: Live Share session begins automatically
3. **Share the link**: Copy and send to your expert
4. **Watch them work**: See live updates and chat in real-time

### The Expert View

When an expert joins your session:
- **Top Half**: AI-powered summary of their changes
- **Bottom Half**: Direct chat with the expert
- All changes auto-save and summarize in real-time

## 🏗️ Architecture

### The Flow

```
┌─────────────────────────────────────────────┐
│         VS Code Extension (Client)          │
│                                             │
│  ┌──────────────┐       ┌───────────────┐ │
│  │   Sidebar    │       │    Preview    │ │
│  │   (iframe)   │       │    Panel      │ │
│  │              │       │               │ │
│  │  Next.js App │◄──────┤  Rendered     │ │
│  │  localhost   │       │  Code Output  │ │
│  └──────────────┘       └───────────────┘ │
└─────────────────────────────────────────────┘
         │                        │
         │                        │
         ▼                        ▼
┌─────────────────┐      ┌─────────────────┐
│   OpenAI API    │      │   Live Share    │
│  (Code Gen &    │      │   (Expert       │
│   Summarize)    │      │    Sessions)    │
└─────────────────┘      └─────────────────┘
```

### Key Components

1. **Sidebar Webview**: Embeds the Next.js app in VS Code sidebar
2. **Preview Panel**: Shows rendered HTML/code output
3. **Live Share Integration**: Enables real-time collaboration
4. **File Watcher**: Monitors changes during expert sessions
5. **AI Endpoints**: Generate code & summarize changes

## 🔧 Configuration

### Environment Variables

Create `webapp/.env`:

```bash
# Required
OPENAI_API_KEY=sk-...

# Optional (for production chat features)
NEXT_PUBLIC_SUPABASE_URL=https://...
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### Extension Settings

The extension works out of the box, but you can modify:

- **Webapp URL**: Edit `src/SidebarProvider.ts` line 75 to change the webapp URL
- **Preview Behavior**: Edit `src/PreviewProvider.ts` for custom preview rendering

## 🚢 Deployment

### Deploy the Web App to Vercel

```bash
cd webapp

# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add environment variables in Vercel dashboard
# Then update extension/src/SidebarProvider.ts with your Vercel URL
```

### Update Extension for Production

```typescript
// extension/src/SidebarProvider.ts, line 75
const webappUrl = 'https://your-app.vercel.app';
```

Then rebuild and repackage:

```bash
cd extension
npm run compile
npm run package
```

## 📝 How It Works

### Code Generation Flow

1. User types prompt in Creator Mode
2. Webapp sends request to `/api/generate`
3. OpenAI streams response with code wrapped in `<CODE_BLOCK>` tags
4. Webapp extracts code and sends to VS Code extension
5. Extension inserts code into active editor
6. Extension opens preview panel with rendered output

### Expert Session Flow

1. User clicks "Request Expert Help"
2. Extension starts Live Share session
3. Extension sends join URL to webapp
4. Webapp switches to Session Mode
5. File watcher monitors expert changes
6. Changes are summarized by AI and displayed
7. Chat messages relay through window.postMessage

## 🎨 Customization

### Change Colors

Edit `webapp/app/globals.css`:

```css
.vibe-gradient {
  background: linear-gradient(135deg, #YOUR_COLOR_1 0%, #YOUR_COLOR_2 100%);
}
```

### Add New Commands

Edit `extension/package.json` → `contributes.commands`

### Modify AI Prompts

Edit `webapp/app/api/generate/route.ts` for code generation
Edit `webapp/app/api/summarize/route.ts` for change summaries

## 🐛 Troubleshooting

### Extension doesn't appear
- Make sure Live Share is installed
- Restart VS Code after installation
- Check VS Code version (must be 1.85.0+)

### Code generation fails
- Verify `OPENAI_API_KEY` in `.env`
- Check webapp is running (`npm run dev`)
- Open browser console in sidebar (Cmd+Shift+P → "Developer: Open Webview Developer Tools")

### Live Share doesn't start
- Install Live Share extension
- Sign in to your Microsoft account
- Check firewall settings

## 📊 Project Stats

- **Build Time**: ~2-3 hours for MVP
- **Files Created**: 20+ files
- **Dependencies**: Next.js, React, OpenAI SDK, VS Code API, Live Share
- **Distribution**: Private `.vsix` file (no marketplace needed)

## 🎯 What's Next?

### Immediate Enhancements
- [ ] Add Supabase integration for persistent chat
- [ ] Support more AI models (Claude, Gemini)
- [ ] Add code syntax highlighting in preview
- [ ] Session history and replay

### Advanced Features
- [ ] Multi-expert sessions (more than one helper)
- [ ] Voice chat integration
- [ ] Screen sharing within VS Code
- [ ] AI code review before expert handoff

## 📄 License

MIT - Do whatever you want with it!

## 🙏 Credits

Built with:
- [Next.js](https://nextjs.org/)
- [Vercel AI SDK](https://sdk.vercel.ai/)
- [OpenAI](https://openai.com/)
- [VS Code Extension API](https://code.visualstudio.com/api)
- [Live Share](https://visualstudio.microsoft.com/services/live-share/)

---

**Made with ⚡ by the Vibe Coder Team**

Need help? Open an issue or reach out!
