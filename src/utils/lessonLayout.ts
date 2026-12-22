import { Camera, CanvasItem, LessonElement, LessonPlanResponse } from '../types/zorbi';

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function defaultNarration(el: LessonElement): string {
  if (el.narration && el.narration.trim()) return el.narration.trim();
  if (el.kind === 'lesson-header') {
    return el.subtitle || `Let's explore ${el.title || 'this topic'} step by step.`;
  }
  if (el.kind === 'definition') {
    return el.body || `Here is the key idea behind ${el.heading || 'this concept'}.`;
  }
  if (el.kind === 'diagram') {
    return el.caption || `Take a look at this diagram showing ${el.title || 'how it connects'}.`;
  }
  if (el.kind === 'math') {
    return el.explanation || `Here is the core formula for ${el.label || 'this step'}.`;
  }
  if (el.kind === 'highlight') {
    return el.points?.[0] || `Keep these key takeaways in mind.`;
  }
  if (el.kind === 'practice') {
    return `Now let's test your understanding with a quick practice check.`;
  }
  return '';
}

/**
 * Arranges a Zorbi lesson cleanly on the infinite canvas in a balanced
 * two-column studio layout, tagging each element with lessonId, stepOrder,
 * and spoken narration for guided whiteboard playback.
 */
export function layoutLessonOnCanvas(
  lesson: LessonPlanResponse,
  existingItems: CanvasItem[],
  baseZIndex: number
): {
  lessonId: string;
  lessonTitle: string;
  items: CanvasItem[];
  focusBounds: { x: number; y: number; width: number; height: number };
} {
  let originX = -460;
  let originY = -280;

  if (existingItems.length > 0) {
    const maxRight = Math.max(...existingItems.map((item) => item.x + item.width));
    const avgTop = Math.min(...existingItems.map((item) => item.y));
    originX = maxRight + 140;
    originY = Number.isFinite(avgTop) ? Math.max(-320, avgTop) : -280;
  }

  const lessonId = uid('lesson');
  const now = Date.now();
  const created: CanvasItem[] = [];
  let z = baseZIndex + 1;
  let lessonTitle = 'Lesson';

  const colGap = 32;
  const rowGap = 24;
  const leftWidth = 420;
  const rightWidth = 460;
  const totalWidth = leftWidth + colGap + rightWidth;

  let leftY = originY;
  let rightY = originY;

  const elements = lesson.elements || [];

  elements.forEach((el, index) => {
    const stepOrder = index;
    const narration = defaultNarration(el);

    if (el.kind === 'lesson-header') {
      lessonTitle = el.title || 'Lesson';
      const h = 128;
      created.push({
        id: uid('lh'),
        type: 'lesson-header',
        x: originX,
        y: originY,
        width: totalWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        kicker: el.kicker || 'Lesson',
        title: el.title || 'Learning Canvas',
        subtitle: el.subtitle || '',
        topic: el.topic || el.title || 'Concept',
      });
      leftY = originY + h + rowGap;
      rightY = originY + h + rowGap;
      return;
    }

    if (el.kind === 'definition') {
      const estimatedLines = Math.ceil((el.body?.length || 120) / 48);
      const h = Math.max(158, 92 + estimatedLines * 24 + (el.highlights?.length ? 26 : 0));
      created.push({
        id: uid('def'),
        type: 'definition',
        x: originX,
        y: leftY,
        width: leftWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        stepNumber: el.stepNumber ?? 1,
        heading: el.heading || 'Key Concept',
        body: el.body || '',
        highlights: el.highlights || [],
        accent: el.accent || 'blue',
      });
      leftY += h + rowGap;
      return;
    }

    if (el.kind === 'diagram') {
      const h = el.preset === 'custom-flow' ? 280 : 320;
      created.push({
        id: uid('diag'),
        type: 'diagram',
        x: originX + leftWidth + colGap,
        y: rightY,
        width: rightWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        preset: el.preset || 'custom-flow',
        title: el.title || 'Diagram',
        caption: el.caption,
        customFlow: el.customFlow,
      });
      rightY += h + rowGap;
      return;
    }

    if (el.kind === 'math') {
      const h = el.explanation ? 154 : 124;
      const putLeft = leftY <= rightY;
      created.push({
        id: uid('math'),
        type: 'math',
        x: putLeft ? originX : originX + leftWidth + colGap,
        y: putLeft ? leftY : rightY,
        width: putLeft ? leftWidth : rightWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        label: el.label || 'Formula',
        latex: el.latex || 'a^2 + b^2 = c^2',
        explanation: el.explanation,
      });
      if (putLeft) leftY += h + rowGap;
      else rightY += h + rowGap;
      return;
    }

    if (el.kind === 'highlight') {
      const pts = el.points || [];
      const h = Math.max(132, 68 + pts.length * 36);
      const putLeft = leftY <= rightY + 40;
      created.push({
        id: uid('hl'),
        type: 'highlight',
        x: putLeft ? originX : originX + leftWidth + colGap,
        y: putLeft ? leftY : rightY,
        width: putLeft ? leftWidth : rightWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        label: el.label || 'Key Takeaways',
        points: pts,
      });
      if (putLeft) leftY += h + rowGap;
      else rightY += h + rowGap;
      return;
    }

    if (el.kind === 'practice') {
      const h = el.options?.length ? 268 : 210;
      const startY = Math.max(leftY, rightY);
      created.push({
        id: uid('prac'),
        type: 'practice',
        x: originX,
        y: startY,
        width: totalWidth,
        height: h,
        zIndex: z++,
        createdBy: 'zorbi',
        createdAt: now,
        animationDelay: 0,
        lessonId,
        stepOrder,
        narration,
        question: el.question || 'Quick check',
        options: el.options,
        correctAnswer: el.correctAnswer || '',
        hint: el.hint || 'Think through the main relationship above.',
        explanation: el.explanation || '',
        status: 'unanswered',
        showHint: false,
      });
      leftY = startY + h + rowGap;
      rightY = startY + h + rowGap;
    }
  });

  const maxBottom = Math.max(leftY, rightY) - rowGap;
  return {
    lessonId,
    lessonTitle,
    items: created,
    focusBounds: {
      x: originX,
      y: originY,
      width: totalWidth,
      height: Math.max(300, maxBottom - originY),
    },
  };
}

/**
 * Computes a smooth camera that frames a world rectangle nicely inside the viewport,
 * accounting for an open AI Tutor panel on the right side.
 */
export function computeFocusCamera(
  bounds: { x: number; y: number; width: number; height: number },
  viewportWidth: number,
  viewportHeight: number,
  tutorOpen: boolean
): Camera {
  const isMobile = viewportWidth < 640;
  const rightReserve = tutorOpen && viewportWidth >= 1024 ? 380 : isMobile ? 16 : 48;
  const bottomReserve = tutorOpen && isMobile ? Math.round(viewportHeight * 0.56) : isMobile ? 64 : 36;
  const paddingX = isMobile ? 20 : 64;
  const paddingY = isMobile ? 76 : 88;
  const availableW = Math.max(240, viewportWidth - rightReserve - paddingX * 2);
  const availableH = Math.max(180, viewportHeight - bottomReserve - paddingY);

  const zoomX = availableW / bounds.width;
  const zoomY = availableH / bounds.height;
  const minZoom = isMobile ? 0.35 : 0.45;
  const zoom = Math.min(1.02, Math.max(minZoom, Math.min(zoomX, zoomY)));

  const centerWorldX = bounds.x + bounds.width / 2;
  const centerWorldY = bounds.y + bounds.height / 2;

  const usableCenterScreenX = (viewportWidth - (tutorOpen && viewportWidth >= 1024 ? rightReserve : 0)) / 2;
  const usableCenterScreenY = isMobile
    ? 68 + (viewportHeight - bottomReserve - 68) / 2
    : (viewportHeight - 36) / 2;

  return {
    x: usableCenterScreenX - centerWorldX * zoom,
    y: usableCenterScreenY - centerWorldY * zoom,
    zoom,
  };
}
