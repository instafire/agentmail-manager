import React, { useState } from 'react';
import {
  Star,
  Paperclip,
  CheckSquare,
  Square,
  MinusSquare,
  Trash2,
  Mail,
  MailOpen,
  Inbox as InboxIcon,
  AlertOctagon,
  X,
  Flame
} from 'lucide-react';
import { Message } from '../types';
import { formatRelativeTime } from '../utils/format';

interface MessageListProps {
  messages: Message[];
  selectedMessageId: string | null;
  onSelectMessage: (id: string) => void;
  onToggleStar: (id: string, e: React.MouseEvent) => void;
  onDeleteMessage: (id: string, e: React.MouseEvent) => void;
  starredIds: string[];
  readIds: string[];
  isUnified: boolean;
  isLoading: boolean;
  currentFolder: string;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAllVisible: () => void;
  onSelectAllAcrossAllInboxes: () => void;
  onClearSelection: () => void;
  onBatchDelete: (permanent: boolean) => Promise<void>;
  onBatchMarkRead: (isRead: boolean) => void;
  onEmptyTrash: () => Promise<void>;
  mobileHidden?: boolean;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  selectedMessageId,
  onSelectMessage,
  onToggleStar,
  onDeleteMessage,
  starredIds,
  readIds,
  isUnified,
  isLoading,
  currentFolder,
  selectedIds,
  onToggleSelect,
  onSelectAllVisible,
  onSelectAllAcrossAllInboxes,
  onClearSelection,
  onBatchDelete,
  onBatchMarkRead,
  onEmptyTrash,
  mobileHidden
}) => {
  const [filter, setFilter] = useState<'all' | 'unread' | 'starred' | 'attachments'>('all');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEmptyingTrash, setIsEmptyingTrash] = useState(false);
  const [showEmptyTrashConfirm, setShowEmptyTrashConfirm] = useState(false);
  const [showBatchDeleteConfirm, setShowBatchDeleteConfirm] = useState(false);

  const filteredMessages = messages.filter((msg) => {
    const isRead = readIds.includes(msg.message_id) || !(msg.labels?.includes('unread') ?? false);
    const isStarred = starredIds.includes(msg.message_id) || (msg.labels?.includes('starred') ?? false);
    const hasAttachments = (msg.attachments && msg.attachments.length > 0);

    if (filter === 'unread') return !isRead;
    if (filter === 'starred') return isStarred;
    if (filter === 'attachments') return hasAttachments;
    return true;
  });

  const allVisibleSelected = filteredMessages.length > 0 && filteredMessages.every(m => selectedIds.includes(m.message_id));
  const someVisibleSelected = filteredMessages.some(m => selectedIds.includes(m.message_id));

  const handleMasterCheckboxToggle = () => {
    if (allVisibleSelected) {
      onClearSelection();
    } else {
      onSelectAllVisible();
    }
  };

  const handleConfirmBatchDelete = async (permanent: boolean) => {
    setIsDeleting(true);
    try {
      await onBatchDelete(permanent);
      setShowBatchDeleteConfirm(false);
    } catch (e: any) {
      alert(`Error deleting messages: ${e.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmEmptyTrash = async () => {
    setIsEmptyingTrash(true);
    try {
      await onEmptyTrash();
      setShowEmptyTrashConfirm(false);
    } catch (e: any) {
      alert(`Error emptying trash: ${e.message}`);
    } finally {
      setIsEmptyingTrash(false);
    }
  };

  return (
    <div
      className={`w-full lg:w-80 xl:w-96 border-r border-white/5 bg-[#0b0d13] flex-col h-[calc(100vh-3.5rem)] select-none shrink-0 relative ${
        mobileHidden ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {/* Top Header Bar: Selection, Filters & Empty Trash */}
      <div className="px-3 py-2 border-b border-white/5 bg-[#0e1017]">
        {/* Mass Selection Active Bar */}
        {selectedIds.length > 0 ? (
          <div className="flex items-center justify-between gap-2 py-0.5">
            <div className="flex items-center gap-2">
              <button
                onClick={handleMasterCheckboxToggle}
                className="text-emerald-400 hover:text-emerald-300"
                title={allVisibleSelected ? "Deselect all" : "Select all visible"}
              >
                {allVisibleSelected ? (
                  <CheckSquare className="w-4 h-4" />
                ) : someVisibleSelected ? (
                  <MinusSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
              </button>
              <span className="text-xs font-semibold text-white font-mono">
                {selectedIds.length} selected
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onBatchMarkRead(true)}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10"
                title="Mark as Read"
              >
                <MailOpen className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onBatchMarkRead(false)}
                className="p-1 rounded text-slate-300 hover:text-white hover:bg-white/10"
                title="Mark as Unread"
              >
                <Mail className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowBatchDeleteConfirm(true)}
                className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 flex items-center gap-1 text-xs font-medium"
                title={currentFolder === 'trash' ? "Permanently Delete Selected" : "Move Selected to Trash"}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="text-[11px] font-semibold">Delete</span>
              </button>
              <button
                onClick={onClearSelection}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 ml-1"
                title="Cancel selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Standard Filter Bar */
          <div className="flex items-center justify-between gap-1 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleMasterCheckboxToggle}
                className="p-0.5 text-slate-400 hover:text-white"
                title="Select all"
              >
                <Square className="w-3.5 h-3.5" />
              </button>

              {(['all', 'unread', 'starred', 'attachments'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors capitalize ${
                    filter === tab
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* If in Trash folder, show Empty Trash button */}
            {currentFolder === 'trash' ? (
              <button
                onClick={() => setShowEmptyTrashConfirm(true)}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-[11px] font-semibold transition-colors"
                title="Permanently empty all items in trash across all inboxes"
              >
                <Flame className="w-3 h-3" />
                <span>Empty Trash</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 font-mono">
                {filteredMessages.length}
              </span>
            )}
          </div>
        )}

        {/* Option to Select All across all inboxes banner */}
        {selectedIds.length > 0 && selectedIds.length === filteredMessages.length && (
          <div className="mt-1.5 pt-1.5 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-300">
            <span>All {filteredMessages.length} visible emails selected.</span>
            <button
              onClick={onSelectAllAcrossAllInboxes}
              className="text-emerald-400 hover:text-emerald-300 font-semibold underline underline-offset-2 ml-1"
            >
              Select all emails across all inboxes
            </button>
          </div>
        )}
      </div>

      {/* Trash Folder Announcement Banner with Empty Trash action */}
      {currentFolder === 'trash' && messages.length > 0 && (
        <div className="p-2.5 bg-red-500/[0.07] border-b border-red-500/20 flex items-center justify-between gap-2 text-xs text-red-300">
          <div className="flex items-center gap-2 truncate">
            <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span className="text-[11px] truncate">Messages in Trash are queued for purge.</span>
          </div>
          <button
            onClick={() => setShowEmptyTrashConfirm(true)}
            className="px-2 py-0.5 bg-red-500 hover:bg-red-400 text-slate-950 font-bold rounded text-[10px] uppercase tracking-wider shrink-0 transition-colors shadow-sm"
          >
            Empty Trash
          </button>
        </div>
      )}

      {/* Messages Scroll List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/[0.03]">
        {isLoading && messages.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
            <span>Loading emails...</span>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-400">
              <InboxIcon className="w-6 h-6" />
            </div>
            <div>
              <p className="font-medium text-slate-400">No messages in this view</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {currentFolder === 'trash' ? 'Your trash is completely empty!' : 'Incoming emails will stream here'}
              </p>
            </div>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isSelectedCard = selectedMessageId === msg.message_id;
            const isChecked = selectedIds.includes(msg.message_id);
            const isRead = readIds.includes(msg.message_id) || !msg.labels?.includes('unread');
            const isStarred = starredIds.includes(msg.message_id) || msg.labels?.includes('starred');
            const hasAttachments = (msg.attachments && msg.attachments.length > 0);

            const senderRaw = msg.from || 'Unknown Sender';
            const senderName = senderRaw.includes('<')
              ? senderRaw.split('<')[0].trim()
              : senderRaw;

            return (
              <div
                key={msg.message_id}
                onClick={() => onSelectMessage(msg.message_id)}
                className={`p-3.5 cursor-pointer transition-all relative group ${
                  isSelectedCard
                    ? 'bg-emerald-500/10 border-l-2 border-emerald-500'
                    : isChecked
                    ? 'bg-white/[0.05] border-l-2 border-cyan-400'
                    : isRead
                    ? 'hover:bg-white/[0.02]'
                    : 'bg-white/[0.02] hover:bg-white/[0.04]'
                }`}
              >
                {/* Header line: Checkbox + Sender + Relative Time */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    {/* Individual selection checkbox */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelect(msg.message_id);
                      }}
                      className={`p-0.5 rounded transition-colors ${
                        isChecked
                          ? 'text-emerald-400'
                          : 'text-slate-400 opacity-30 group-hover:opacity-100 hover:text-white'
                      }`}
                      title={isChecked ? "Deselect" : "Select"}
                    >
                      {isChecked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                    </button>

                    {/* Unread indicator dot */}
                    {!isRead && !isChecked && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 shadow-sm shadow-emerald-400/50" />
                    )}

                    <span className={`text-xs truncate ${!isRead ? 'font-semibold text-white' : 'font-medium text-slate-300'}`}>
                      {senderName}
                    </span>

                    {/* Unified Mode Account Badge */}
                    {isUnified && (msg.accountName || msg.accountId) && (
                      <span
                        className="text-[9px] px-1.5 py-0.2 rounded font-mono shrink-0"
                        style={{
                          backgroundColor: (msg.accountColor || '#10b981') + '20',
                          color: msg.accountColor || '#10b981',
                          border: `1px solid ${msg.accountColor || '#10b981'}35`
                        }}
                      >
                        {msg.accountName?.split(' ')[0] || 'Agent'}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                    {formatRelativeTime(msg.timestamp || msg.created_at)}
                  </span>
                </div>

                {/* Subject line */}
                <div className={`text-xs truncate mb-1 pl-5 ${!isRead ? 'font-semibold text-slate-100' : 'text-slate-300'}`}>
                  {msg.subject || '(No Subject)'}
                </div>

                {/* Preview text */}
                <div className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed pl-5">
                  {msg.preview || msg.text || (msg.html ? msg.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 120) : 'Click to view message content')}
                </div>

                {/* Footer labels and icons */}
                <div className="flex items-center justify-between mt-2 pt-1 pl-5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {msg.labels?.filter(l => !['inbox', 'unread', 'sent'].includes(l)).map(label => (
                      <span
                        key={label}
                        className="text-[9px] px-1.5 py-0.2 rounded bg-white/[0.04] border border-white/5 text-slate-400 uppercase tracking-wider font-mono"
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasAttachments && (
                      <Paperclip className="w-3 h-3 text-slate-400" />
                    )}

                    <button
                      onClick={(e) => onToggleStar(msg.message_id, e)}
                      className={`p-1 rounded hover:bg-white/10 transition-colors ${
                        isStarred ? 'text-amber-400' : 'text-slate-400 hover:text-slate-400'
                      }`}
                      title={isStarred ? 'Unstar' : 'Star'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400' : ''}`} />
                    </button>

                    <button
                      onClick={(e) => onDeleteMessage(msg.message_id, e)}
                      className="p-1 rounded text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      title={currentFolder === 'trash' ? "Permanently Delete" : "Move to Trash"}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirmation Modal: Batch Delete */}
      {showBatchDeleteConfirm && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30 p-5 flex items-center justify-center animate-in fade-in duration-150">
          <div className="bg-[#141722] border border-white/10 rounded-2xl p-5 w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center gap-2.5 text-red-400 font-semibold text-sm">
              <AlertOctagon className="w-5 h-5 shrink-0" />
              <span>
                {currentFolder === 'trash' ? 'Permanently Delete Selected?' : 'Delete Selected Emails?'}
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {currentFolder === 'trash'
                ? `Are you sure you want to permanently delete these ${selectedIds.length} emails? This action cannot be undone.`
                : `Move ${selectedIds.length} selected emails to trash?`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setShowBatchDeleteConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmBatchDelete(currentFolder === 'trash')}
                className="px-4 py-1.5 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
              >
                {isDeleting ? 'Deleting...' : `Delete (${selectedIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Empty Trash */}
      {showEmptyTrashConfirm && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30 p-5 flex items-center justify-center animate-in fade-in duration-150">
          <div className="bg-[#141722] border border-red-500/30 rounded-2xl p-5 w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center gap-2.5 text-red-400 font-semibold text-sm">
              <Flame className="w-5 h-5 shrink-0" />
              <span>Empty Trash Across All Inboxes?</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              This will permanently delete all emails currently in Trash across <strong>all connected agent accounts and inboxes</strong>.
              <br /><br />
              This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setShowEmptyTrashConfirm(false)}
                className="px-3 py-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isEmptyingTrash}
                onClick={handleConfirmEmptyTrash}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isEmptyingTrash ? 'Emptying...' : 'Yes, Empty Trash'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
