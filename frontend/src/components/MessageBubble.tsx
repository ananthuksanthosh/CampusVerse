import { formatDistanceToNow } from 'date-fns';
import type { Message } from '@/types';
import { Avatar } from './Avatar';
import { cn } from '@/utils/cn';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

const OWN_BUBBLE =
  'bg-gradient-to-r from-purple-600 to-blue-600 text-white ml-auto rounded-2xl rounded-tr-none';
const OTHER_BUBBLE =
  'bg-slate-800 text-slate-200 border border-slate-700 mr-auto rounded-2xl rounded-tl-none';

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  const time = formatDistanceToNow(new Date(message.created_at), {
    addSuffix: true,
  });

  const sender = message.sender;

  return (
    <div
      className={`flex items-end gap-2 my-2 ${
        isOwn ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isOwn && sender?.character && (
        <Avatar
          character={sender.character}
          size="sm"
          className="mt-1"
        />
      )}
      <div className={cn('chat-bubble p-3', isOwn ? OWN_BUBBLE : OTHER_BUBBLE)}>
        {message.reply_to_id && (
          <div className="mb-2 text-xs text-slate-400/70 italic mb-1">
            Replying…
          </div>
        )}
        <p className="text-sm leading-relaxed">{message.content}</p>
        {message.edited && <span className="text-[10px] text-slate-500 ml-1">edited</span>}
        <span className={`text-[10px] block mt-1 ${
          isOwn ? 'text-white/70 text-right' : 'text-slate-500'
        }`}>
          {time}
        </span>
      </div>
      {isOwn && sender?.character && (
        <Avatar
          character={sender.character}
          size="sm"
          className="mt-1"
        />
      )}
    </div>
  );
}