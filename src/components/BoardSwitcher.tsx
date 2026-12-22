import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { Board } from '../types/zorbi';

interface BoardSwitcherProps {
  boards: Board[];
  activeBoardId: string;
  onSelectBoard: (boardId: string) => void;
  onCreateBoard: (name: string) => void;
  onRenameBoard: (boardId: string, name: string) => void;
  onDeleteBoard: (boardId: string) => void;
}

export function BoardSwitcher({
  boards,
  activeBoardId,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onDeleteBoard,
}: BoardSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [creating, setCreating] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setEditingId(null);
        setCreating(false);
        setConfirmDeleteId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setEditingId(null);
        setCreating(false);
        setConfirmDeleteId(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const submitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newBoardName.trim() || `Board ${boards.length + 1}`;
    onCreateBoard(name);
    setNewBoardName('');
    setCreating(false);
    setOpen(false);
  };

  const commitRename = (boardId: string) => {
    const trimmed = draftName.trim();
    if (trimmed) onRenameBoard(boardId, trimmed);
    setEditingId(null);
  };

  return (
    <div
      ref={wrapperRef}
      className="fixed left-[max(0.875rem,env(safe-area-inset-left))] top-[max(0.875rem,env(safe-area-inset-top))] sm:left-6 sm:top-6 z-30 flex items-center gap-1.5 sm:gap-2"
    >
      {/* Quiet Brand Wordmark */}
      <span className="font-display text-[17px] sm:text-[19px] font-bold tracking-tight text-slate-900 select-none pl-0.5 sm:pl-1">
        Zorbi
      </span>

      <span aria-hidden="true" className="text-slate-300 select-none">
        /
      </span>

      {/* Compact Board Selector */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Switch study board"
          className="zorbi-glass flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-[12.5px] sm:text-[13px] font-medium text-slate-700 hover:text-slate-900 transition-colors max-w-[132px] sm:max-w-[210px]"
        >
          <span className="truncate">{activeBoard?.name || 'Study Board'}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.78 }}
              className="zorbi-glass-strong absolute left-0 top-11 w-[min(264px,calc(100vw-2rem))] origin-top-left rounded-2xl p-2"
            >
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400 flex items-center justify-between">
                <span>Your boards</span>
                <span className="font-mono-tech">{boards.length}</span>
              </div>

              <div className="zorbi-scroll max-h-60 space-y-0.5 overflow-y-auto px-0.5">
                {boards.map((board) => {
                  const isActive = board.id === activeBoardId;
                  const isEditing = editingId === board.id;
                  const isConfirmingDelete = confirmDeleteId === board.id;

                  return (
                    <div
                      key={board.id}
                      className={`group rounded-xl transition-colors ${
                        isActive ? 'bg-blue-50/85' : 'hover:bg-slate-50'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(board.id);
                          }}
                          className="flex items-center gap-1 p-1.5"
                        >
                          <input
                            autoFocus
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={() => commitRename(board.id)}
                            className="flex-1 min-w-0 rounded-lg border border-blue-300 bg-white px-2 py-1 text-[12.5px] text-slate-900 focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500 text-white"
                            aria-label="Save name"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : isConfirmingDelete ? (
                        <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-[12px]">
                          <span className="text-rose-700 font-medium truncate">
                            Delete board?
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteBoard(board.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectBoard(board.id);
                              setOpen(false);
                            }}
                            className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <div
                                className={`truncate text-[13px] font-medium ${
                                  isActive ? 'text-blue-700' : 'text-slate-800'
                                }`}
                              >
                                {board.name}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {board.items.length} item{board.items.length === 1 ? '' : 's'}
                              </div>
                            </div>
                          </button>

                          <div
                            className={`flex items-center gap-0.5 transition-opacity shrink-0 ${
                              isActive
                                ? 'opacity-100'
                                : 'opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100'
                            }`}
                          >
                            <button
                              type="button"
                              aria-label="Rename board"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(board.id);
                                setDraftName(board.name);
                              }}
                              className="flex h-7 w-7 sm:h-6 sm:w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-slate-700"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            {boards.length > 1 && (
                              <button
                                type="button"
                                aria-label="Delete board"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(board.id);
                                }}
                                className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-1.5 border-t border-slate-200/70 pt-1.5">
                {creating ? (
                  <form onSubmit={submitCreate} className="flex items-center gap-1.5 p-1">
                    <input
                      autoFocus
                      type="text"
                      value={newBoardName}
                      onChange={(e) => setNewBoardName(e.target.value)}
                      placeholder="Board name (e.g., Physics)"
                      className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-500 px-2.5 py-1.5 text-[12px] font-semibold text-white hover:bg-blue-600"
                    >
                      Add
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCreating(true)}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-blue-600 hover:bg-blue-50/70 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New board
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
