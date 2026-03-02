'use client';

export type Model = 'claude' | 'coding';

interface ModelSelectorProps {
  value: Model;
  onChange: (model: Model) => void;
  disabled?: boolean;
}

const MODEL_OPTIONS: { value: Model; label: string; description: string }[] = [
  { value: 'claude', label: 'Claude', description: 'claude-opus-4-5' },
  { value: 'coding', label: 'Coding Model', description: 'vLLM / Ollama' },
];

export default function ModelSelector({ value, onChange, disabled }: ModelSelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-400 font-medium">Model:</span>
      <div className="flex rounded-lg overflow-hidden border border-slate-600 bg-slate-800">
        {MODEL_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
            title={opt.description}
            className={`px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none ${
              value === opt.value
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:bg-slate-700 hover:text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
