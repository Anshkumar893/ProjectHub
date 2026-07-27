import React from 'react';
import { Sparkle } from '@phosphor-icons/react';
import { Button } from './ui/button';

export const RoadmapSection = ({ suggestions, loading, onGenerate }) => (
  <section>
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-xl font-bold flex items-center gap-2">
        <Sparkle size={20} className="text-[#FF007F]" />
        AI Roadmap
      </h3>
      <Button
        size="sm"
        onClick={onGenerate}
        disabled={loading}
        data-testid="generate-roadmap-btn"
        className="bg-[#FF007F] hover:bg-[#E0006F] text-white"
      >
        {loading ? 'Generating...' : 'Generate'}
      </Button>
    </div>

    {suggestions.length > 0 ? (
      <div className="bg-[#FF007F]/10 border border-[#FF007F]/20 p-4 rounded-sm space-y-2">
        {suggestions.map((suggestion) => (
          <div key={suggestion} className="text-sm text-white/80 leading-relaxed">
            {suggestion}
          </div>
        ))}
      </div>
    ) : (
      <p className="text-white/60 text-sm">Generate AI suggestions for next steps</p>
    )}
  </section>
);

export default RoadmapSection;
