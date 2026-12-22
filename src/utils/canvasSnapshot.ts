import { CanvasItem, StickyColor } from '../types/zorbi';

const STICKY_HEX: Record<StickyColor, { fill: string; stroke: string }> = {
  sky: { fill: '#E8F4FF', stroke: '#BAE0FF' },
  cream: { fill: '#FFFBE6', stroke: '#FDE68A' },
  mint: { fill: '#EAFAF1', stroke: '#BBF7D0' },
  lavender: { fill: '#F3EFFF', stroke: '#DDD6FE' },
  rose: { fill: '#FFF0F3', stroke: '#FECDD3' },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 6
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * Generates both a human-readable structured summary of canvas contents
 * and a crisp PNG snapshot data URL for multimodal Gemini canvas inspection.
 */
export function captureCanvasForTutor(items: CanvasItem[]): {
  snapshotDataUrl: string | null;
  summary: string;
  stats: { strokes: number; shapes: number; notes: number; lessons: number };
} {
  const strokes = items.filter((i) => i.type === 'stroke');
  const shapes = items.filter((i) => i.type === 'shape');
  const notes = items.filter((i) => i.type === 'sticky' || i.type === 'text');
  const lessons = items.filter(
    (i) =>
      i.type === 'lesson-header' ||
      i.type === 'definition' ||
      i.type === 'math' ||
      i.type === 'diagram' ||
      i.type === 'highlight' ||
      i.type === 'practice'
  );

  const summaryParts: string[] = [];
  if (strokes.length > 0) {
    summaryParts.push(`- ${strokes.length} freehand drawing stroke${strokes.length === 1 ? '' : 's'}`);
  }
  if (shapes.length > 0) {
    const shapeNames = shapes
      .map((s) => (s.type === 'shape' ? s.shape : ''))
      .filter(Boolean)
      .join(', ');
    summaryParts.push(`- ${shapes.length} drawn shape(s): ${shapeNames}`);
  }
  for (const item of items) {
    if (item.type === 'sticky') {
      summaryParts.push(`- Sticky note "${item.title || 'Note'}": ${item.content}`);
    } else if (item.type === 'text') {
      summaryParts.push(`- Canvas text: ${item.content}`);
    } else if (item.type === 'lesson-header') {
      summaryParts.push(`- Lesson heading: ${item.title} — ${item.subtitle}`);
    } else if (item.type === 'math') {
      summaryParts.push(`- Equation (${item.label}): ${item.latex}`);
    } else if (item.type === 'practice') {
      summaryParts.push(
        `- Practice Q: ${item.question}${item.userAnswer ? ` (student answered: ${item.userAnswer})` : ''}`
      );
    }
  }

  const summary = summaryParts.join('\n').slice(0, 2400);

  if (items.length === 0) {
    return {
      snapshotDataUrl: null,
      summary: 'The canvas is currently empty.',
      stats: { strokes: 0, shapes: 0, notes: 0, lessons: 0 },
    };
  }

  try {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const item of items) {
      if (item.type === 'stroke') {
        for (const p of item.points) {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        }
      } else if (item.type === 'shape' && item.start && item.end) {
        minX = Math.min(minX, item.start.x, item.end.x);
        minY = Math.min(minY, item.start.y, item.end.y);
        maxX = Math.max(maxX, item.start.x, item.end.x);
        maxY = Math.max(maxY, item.start.y, item.end.y);
      } else {
        minX = Math.min(minX, item.x);
        minY = Math.min(minY, item.y);
        maxX = Math.max(maxX, item.x + item.width);
        maxY = Math.max(maxY, item.y + item.height);
      }
    }

    const pad = 48;
    const worldW = Math.max(240, maxX - minX + pad * 2);
    const worldH = Math.max(180, maxY - minY + pad * 2);
    const maxDim = 1024;
    const scale = Math.min(1.5, maxDim / Math.max(worldW, worldH));

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(320, Math.round(worldW * scale));
    canvas.height = Math.max(240, Math.round(worldH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        snapshotDataUrl: null,
        summary,
        stats: { strokes: strokes.length, shapes: shapes.length, notes: notes.length, lessons: lessons.length },
      };
    }

    ctx.fillStyle = '#F8FAFE';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX + pad, -minY + pad);

    // Draw cards & notes first
    for (const item of items) {
      if (item.type === 'sticky') {
        const theme = STICKY_HEX[item.color] || STICKY_HEX.sky;
        ctx.fillStyle = theme.fill;
        ctx.strokeStyle = theme.stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(item.x, item.y, item.width, item.height, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = '600 13px sans-serif';
        if (item.title) ctx.fillText(item.title, item.x + 14, item.y + 24);
        ctx.font = '400 13px sans-serif';
        const lines = wrapText(ctx, item.content, item.width - 28, 7);
        lines.forEach((ln, idx) => ctx.fillText(ln, item.x + 14, item.y + (item.title ? 46 : 26) + idx * 18));
      } else if (item.type === 'text') {
        ctx.fillStyle = item.color || '#0F172A';
        ctx.font = `500 ${item.fontSize || 18}px sans-serif`;
        const lines = wrapText(ctx, item.content, Math.max(240, item.width), 6);
        lines.forEach((ln, idx) => ctx.fillText(ln, item.x, item.y + 20 + idx * (item.fontSize * 1.3)));
      } else if (item.type === 'lesson-header' || item.type === 'definition' || item.type === 'math' || item.type === 'highlight' || item.type === 'practice') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(item.x, item.y, item.width, item.height, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        const title =
          item.type === 'lesson-header'
            ? item.title
            : item.type === 'definition'
            ? item.heading
            : item.type === 'math'
            ? `${item.label}: ${item.latex}`
            : item.type === 'highlight'
            ? item.label
            : `Practice: ${item.question}`;
        ctx.font = '600 14px sans-serif';
        const lines = wrapText(ctx, title, item.width - 32, 3);
        lines.forEach((ln, idx) => ctx.fillText(ln, item.x + 16, item.y + 30 + idx * 20));
      }
    }

    // Draw shapes
    for (const item of shapes) {
      if (item.type !== 'shape') continue;
      const s = item.start || { x: item.x, y: item.y };
      const e = item.end || { x: item.x + item.width, y: item.y + item.height };
      const x = Math.min(s.x, e.x);
      const y = Math.min(s.y, e.y);
      const w = Math.max(2, Math.abs(e.x - s.x));
      const h = Math.max(2, Math.abs(e.y - s.y));

      ctx.strokeStyle = item.color || '#0F172A';
      ctx.lineWidth = item.strokeWidth || 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (item.shape === 'rect') {
        ctx.strokeRect(x, y, w, h);
      } else if (item.shape === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y);
        ctx.lineTo(x + w, y + h / 2);
        ctx.lineTo(x + w / 2, y + h);
        ctx.lineTo(x, y + h / 2);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
      }
    }

    // Draw freehand strokes on top
    for (const item of strokes) {
      if (item.type !== 'stroke' || item.points.length === 0) continue;
      ctx.save();
      ctx.globalAlpha = item.opacity ?? 1;
      ctx.strokeStyle = item.color || '#0F172A';
      ctx.lineWidth = item.strokeWidth || 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(item.points[0].x, item.points[0].y);
      for (let i = 1; i < item.points.length; i++) {
        ctx.lineTo(item.points[i].x, item.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    return {
      snapshotDataUrl: canvas.toDataURL('image/jpeg', 0.82),
      summary,
      stats: {
        strokes: strokes.length,
        shapes: shapes.length,
        notes: notes.length,
        lessons: lessons.length,
      },
    };
  } catch {
    return {
      snapshotDataUrl: null,
      summary,
      stats: {
        strokes: strokes.length,
        shapes: shapes.length,
        notes: notes.length,
        lessons: lessons.length,
      },
    };
  }
}
