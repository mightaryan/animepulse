import { ExternalLink, Play } from 'lucide-react';
import { PLATFORM_STYLES } from '../../services/streamingLocator';
import type { StreamingSource } from '../../types/anime';

interface PlatformPillsProps {
  sources: StreamingSource[];
  size?: 'sm' | 'md';
}

export function PlatformPills({ sources, size = 'md' }: PlatformPillsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {sources.map((src) => {
        const style = PLATFORM_STYLES[src.platform];
        return (
          <a
            key={src.platform}
            href={src.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-xl border font-medium transition-all hover:scale-[1.02] ${
              size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-sm'
            } ${style.badgeClass}`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{src.platform}</span>
            {src.verifiedDirect && (
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono-tech uppercase">
                Direct
              </span>
            )}
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>
        );
      })}
    </div>
  );
}
