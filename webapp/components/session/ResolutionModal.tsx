'use client';

import { useState } from 'react';
import type { ResolutionStatus, EndSessionData } from '@/lib/types-enhanced';

interface ResolutionModalProps {
  onSubmit: (data: EndSessionData) => void;
  onCancel: () => void;
}

export default function ResolutionModal({ onSubmit, onCancel }: ResolutionModalProps) {
  const [resolution, setResolution] = useState<ResolutionStatus>('resolved');
  const [notes, setNotes] = useState('');
  const [issues, setIssues] = useState<string[]>(['']);
  const [solutions, setSolutions] = useState<string[]>(['']);
  const [codeChanges, setCodeChanges] = useState(0);

  const handleAddIssue = () => setIssues([...issues, '']);
  const handleRemoveIssue = (index: number) => {
    setIssues(issues.filter((_, i) => i !== index));
  };
  const handleIssueChange = (index: number, value: string) => {
    const updated = [...issues];
    updated[index] = value;
    setIssues(updated);
  };

  const handleAddSolution = () => setSolutions([...solutions, '']);
  const handleRemoveSolution = (index: number) => {
    setSolutions(solutions.filter((_, i) => i !== index));
  };
  const handleSolutionChange = (index: number, value: string) => {
    const updated = [...solutions];
    updated[index] = value;
    setSolutions(updated);
  };

  const handleSubmit = () => {
    const data: EndSessionData = {
      resolution_status: resolution,
      resolution_notes: notes.trim() || undefined,
      issues_identified: issues.filter(i => i.trim()).length > 0
        ? issues.filter(i => i.trim())
        : undefined,
      solutions_provided: solutions.filter(s => s.trim()).length > 0
        ? solutions.filter(s => s.trim())
        : undefined,
      code_changes_count: codeChanges,
    };
    onSubmit(data);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-purple-600 via-blue-600 to-purple-700 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-3xl font-bold text-white mb-6">End Session & Mark Resolution</h2>

        {/* Resolution Status */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-3">Resolution Status *</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'resolved', label: '✅ Resolved', color: 'bg-green-500' },
              { value: 'unresolved', label: '❌ Unresolved', color: 'bg-red-500' },
              { value: 'partial', label: '⚠️ Partial', color: 'bg-yellow-500' },
              { value: 'no_response', label: '🤷 No Response', color: 'bg-gray-500' },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setResolution(option.value as ResolutionStatus)}
                className={`px-4 py-3 rounded-xl font-semibold transition-all ${
                  resolution === option.value
                    ? `${option.color} text-white scale-105`
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Issues Identified */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-2">Issues Identified</label>
          {issues.map((issue, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <input
                type="text"
                value={issue}
                onChange={(e) => handleIssueChange(index, e.target.value)}
                placeholder={`Issue #${index + 1}`}
                className="flex-1 px-4 py-2 bg-white/20 border-2 border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60"
              />
              <button
                onClick={() => handleRemoveIssue(index)}
                className="px-4 py-2 bg-red-500/50 hover:bg-red-500 rounded-xl text-white font-semibold"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={handleAddIssue}
            className="text-white/80 hover:text-white text-sm font-semibold"
          >
            + Add Issue
          </button>
        </div>

        {/* Solutions Provided */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-2">Solutions Provided</label>
          {solutions.map((solution, index) => (
            <div key={index} className="flex gap-2 mb-2">
              <input
                type="text"
                value={solution}
                onChange={(e) => handleSolutionChange(index, e.target.value)}
                placeholder={`Solution #${index + 1}`}
                className="flex-1 px-4 py-2 bg-white/20 border-2 border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60"
              />
              <button
                onClick={() => handleRemoveSolution(index)}
                className="px-4 py-2 bg-red-500/50 hover:bg-red-500 rounded-xl text-white font-semibold"
              >
                ✕
              </button>
            </div>
          ))}
          <button
            onClick={handleAddSolution}
            className="text-white/80 hover:text-white text-sm font-semibold"
          >
            + Add Solution
          </button>
        </div>

        {/* Code Changes Count */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-2">Code Changes Made</label>
          <input
            type="number"
            value={codeChanges}
            onChange={(e) => setCodeChanges(parseInt(e.target.value) || 0)}
            min="0"
            className="w-full px-4 py-2 bg-white/20 border-2 border-white/30 rounded-xl text-white focus:outline-none focus:border-white/60"
          />
        </div>

        {/* Resolution Notes */}
        <div className="mb-6">
          <label className="block text-white font-semibold mb-2">Resolution Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any additional notes about the resolution..."
            rows={4}
            className="w-full px-4 py-2 bg-white/20 border-2 border-white/30 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-white/60 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={handleSubmit}
            className="flex-1 bg-white text-purple-600 py-4 rounded-xl font-bold text-lg hover:bg-purple-50 transition-all hover:scale-105"
          >
            Complete Session
          </button>
          <button
            onClick={onCancel}
            className="px-8 py-4 bg-white/20 hover:bg-white/30 text-white rounded-xl font-bold transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
