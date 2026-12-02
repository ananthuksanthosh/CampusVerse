import { cn } from '@/utils/cn';
import type { Character } from '@/types';

interface AvatarProps {
  character: Character | { name: string; display_name?: string; avatar_url?: string };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({
  character,
  size = 'md',
  className,
}: AvatarProps) {
  const initials = character.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className={cn(
        'rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-semibold shadow-lg overflow-hidden border-2 border-slate-800',
        SIZE_CLASSES[size],
        className
      )}
      aria-label={character.display_name || character.name}
    >
      {initials}
    </div>
  );
}
