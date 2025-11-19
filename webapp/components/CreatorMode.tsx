'use client';

import { useState } from 'react';
import { useChat } from 'ai/react';

interface CreatorModeProps {
  onRequestExpert: () => void;
}

export default function CreatorMode({ onRequestExpert }: CreatorModeProps) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, language: 'typescript' }),
      });

      if (!response.ok) throw new Error('Generation failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          fullResponse += chunk;
        }
      }

      // Extract code from <CODE_BLOCK> tags
      const codeMatch = fullResponse.match(/<CODE_BLOCK[^>]*>([\s\S]*?)<\/CODE_BLOCK>/);
      const code = codeMatch ? codeMatch[1].trim() : fullResponse;

      // Send to VS Code extension
      if (typeof window !== 'undefined' && (window as any).vscode) {
        (window as any).vscode.postMessage({
          type: 'generateCode',
          code: code,
          language: 'typescript',
        });

        // Also request preview
        (window as any).vscode.postMessage({
          type: 'preview',
          code: code,
        });
      }

      setPrompt('');
    } catch (error) {
      console.error('Generation error:', error);
      alert('Failed to generate code. Check console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      {/* Header */}
      <div className="vibe-gradient p-4">
        <h1 className="text-xl font-bold">✨ Creator Mode</h1>
        <p className="text-sm opacity-90 mt-1">Build anything with AI</p>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-4 space-y-4 overflow-auto">
        {/* Prompt Input */}
        <div className="vibe-card">
          <label className="block text-sm font-medium mb-2">What do you want to build?</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="E.g., Create a login form with Tailwind CSS..."
            className="vibe-input min-h-[120px] resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleGenerate();
              }
            }}
          />
          <div className="mt-2 text-xs text-gray-400">
            Press ⌘+Enter (Ctrl+Enter) to generate
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="vibe-button vibe-gradient flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? '⏳ Generating...' : '🚀 Generate Code'}
          </button>
        </div>

        {/* Panic Button */}
        <div className="vibe-card border-red-900 bg-red-950/20">
          <p className="text-sm mb-2 text-red-200">Stuck or need help?</p>
          <button
            onClick={onRequestExpert}
            className="vibe-button w-full bg-red-600 hover:bg-red-700 text-white"
          >
            🆘 Request Expert Help
          </button>
        </div>

        {/* Tips */}
        <div className="vibe-card bg-gray-800/50">
          <h3 className="text-sm font-semibold mb-2">💡 Tips</h3>
          <ul className="text-xs space-y-1 text-gray-300">
            <li>• Be specific about what you want</li>
            <li>• Mention the tech stack (React, Vue, etc.)</li>
            <li>• Code appears directly in your editor</li>
            <li>• Preview opens automatically</li>
          </ul>
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 text-center text-xs text-gray-500 border-t border-gray-800">
        Vibe Coder • Powered by AI
      </div>
    </div>
  );
}
