import { Board, CanvasItem, GridStyle } from '../types/zorbi';

const BOARDS_KEY = 'zorbi_boards_v2';
const ACTIVE_BOARD_KEY = 'zorbi_active_board_v2';
const LEGACY_KEY = 'zorbi_canvas_workspace_v1';

export function createBoard(name = 'Untitled Board', gridStyle: GridStyle = 'dots'): Board {
  return {
    id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    updatedAt: Date.now(),
    gridStyle,
    items: [],
    messages: [],
  };
}

export function loadBoardsState(): { boards: Board[]; activeBoardId: string } {
  try {
    const raw = localStorage.getItem(BOARDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const savedActive = localStorage.getItem(ACTIVE_BOARD_KEY);
        const found = parsed.find((b: Board) => b.id === savedActive);
        return {
          boards: parsed,
          activeBoardId: found ? found.id : parsed[0].id,
        };
      }
    }

    // Seamless one-time migration from v1 single-canvas storage
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const first = createBoard(
        'Study Board',
        legacy?.gridStyle === 'grid' || legacy?.gridStyle === 'blank'
          ? legacy.gridStyle
          : 'dots'
      );
      if (Array.isArray(legacy?.items)) {
        first.items = legacy.items as CanvasItem[];
      }
      saveBoardsState([first], first.id);
      return { boards: [first], activeBoardId: first.id };
    }
  } catch {
    // Ignore storage corruption / privacy mode errors
  }

  const starter = createBoard('Study Board', 'dots');
  return { boards: [starter], activeBoardId: starter.id };
}

export function saveBoardsState(boards: Board[], activeBoardId: string) {
  try {
    const trimmed = boards.map((b) => ({
      ...b,
      items: b.items.slice(-220),
      messages: b.messages.slice(-40),
    }));
    localStorage.setItem(BOARDS_KEY, JSON.stringify(trimmed));
    localStorage.setItem(ACTIVE_BOARD_KEY, activeBoardId);
  } catch {
    // Ignore quota exceeded for large embedded uploads
  }
}
