# ⚡ Quick Start Guide - Get Running in 5 Minutes

## 🎯 The Fastest Path to Vibe Coding

### Step 1: Install Live Share (30 seconds)

```bash
code --install-extension ms-vsliveshare.vsliveshare
```

### Step 2: Configure OpenAI API Key (1 minute)

```bash
cd vibe-coder/webapp
echo "OPENAI_API_KEY=your_actual_key_here" > .env
```

Get your API key from: https://platform.openai.com/api-keys

### Step 3: Start the Web App (30 seconds)

```bash
# In the webapp directory
npm run dev
```

Leave this running! It should show:
```
✓ Ready on http://localhost:3001
```

### Step 4: Install the Extension (30 seconds)

```bash
# Open a new terminal
cd ../extension
code --install-extension vibe-coder-0.1.0.vsix
```

### Step 5: Restart VS Code & Launch (1 minute)

1. **Restart VS Code** (⌘+Shift+P → "Reload Window")
2. Look for the **purple gradient icon** in the left sidebar
3. Click it to open Vibe Coder
4. You should see the Creator Mode interface

## 🎪 Test It Out

### Test 1: Generate Code

1. Type in the prompt box: **"Create a simple React button component"**
2. Press `⌘+Enter` (or click Generate)
3. Watch code appear in your active editor
4. Preview opens automatically

### Test 2: Request Expert Help

1. Click **"🆘 Request Expert Help"**
2. A Live Share session starts
3. Copy the URL that appears
4. Send it to a friend (or open in another VS Code window)

## 🔥 You're Done!

You now have:
- ✅ AI code generation in your sidebar
- ✅ Live preview of generated code
- ✅ Expert help sessions ready to go
- ✅ All changes tracked and summarized

## 🚨 Quick Troubleshooting

### "Cannot connect to localhost:3001"
→ Make sure the webapp is running (`npm run dev` in webapp directory)

### "Extension not found"
→ Check you're in the correct directory: `vibe-coder/extension`

### "OpenAI API error"
→ Double-check your API key in `webapp/.env`

## 🎨 Customization

Want to change colors? Edit `webapp/app/globals.css`

Want to change the AI model? Edit `webapp/app/api/generate/route.ts`:
```typescript
model: openai('gpt-4o'), // Change this
```

## 📚 More Info

See the full README.md for:
- Complete architecture details
- Deployment to Vercel
- Supabase setup for production
- Advanced customization

---

**You're all set! Start building with AI. 🚀**
