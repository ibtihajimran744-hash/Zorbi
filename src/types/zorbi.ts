export type ToolType =
  | 'select'
  | 'hand'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'text'
  | 'sticky';

export type GridStyle = 'dots' | 'grid' | 'blank';

export type MascotMood =
  | 'idle'
  | 'happy'
  | 'thinking'
  | 'talking'
  | 'celebrating'
  | 'encouraging'
  | 'listening';

export type StickyColor = 'sky' | 'cream' | 'mint' | 'lavender' | 'rose';

export type DiagramPreset =
  | 'photosynthesis'
  | 'pythagorean'
  | 'water-cycle'
  | 'bohr-atom'
  | 'newton-law'
  | 'custom-flow';

export interface CustomFlowNode {
  id: string;
  label: string;
  sublabel?: string;
  color?: 'blue' | 'emerald' | 'amber' | 'violet' | 'slate' | 'rose';
}

export interface CustomFlowEdge {
  from: string;
  to: string;
  label?: string;
}

export interface CustomFlowDiagram {
  title: string;
  layout?: 'horizontal' | 'cycle' | 'vertical';
  nodes: CustomFlowNode[];
  edges: CustomFlowEdge[];
}

export interface Point {
  x: number;
  y: number;
}

export interface BaseCanvasItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  createdBy?: 'user' | 'zorbi';
  createdAt: number;
  animationDelay?: number;
  lessonId?: string;
  stepOrder?: number;
  narration?: string;
}

export interface StrokeItem extends BaseCanvasItem {
  type: 'stroke';
  tool: 'pen' | 'highlighter';
  points: Point[];
  color: string;
  strokeWidth: number;
  opacity: number;
}

export interface ShapeItem extends BaseCanvasItem {
  type: 'shape';
  shape: 'rect' | 'ellipse' | 'diamond' | 'arrow' | 'line';
  color: string;
  fillColor?: string;
  strokeWidth: number;
  start?: Point;
  end?: Point;
  label?: string;
}

export interface TextItem extends BaseCanvasItem {
  type: 'text';
  content: string;
  color: string;
  fontSize: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  align?: 'left' | 'center';
}

export interface StickyItem extends BaseCanvasItem {
  type: 'sticky';
  content: string;
  color: StickyColor;
  title?: string;
}

export interface ImageItem extends BaseCanvasItem {
  type: 'image';
  src: string;
  name: string;
}

export interface PdfItem extends BaseCanvasItem {
  type: 'pdf';
  src: string;
  name: string;
  sizeLabel?: string;
}

export interface LessonHeaderItem extends BaseCanvasItem {
  type: 'lesson-header';
  kicker: string;
  title: string;
  subtitle: string;
  topic: string;
}

export interface DefinitionItem extends BaseCanvasItem {
  type: 'definition';
  stepNumber?: number;
  heading: string;
  body: string;
  highlights?: string[];
  accent?: 'blue' | 'emerald' | 'amber' | 'violet';
}

export interface MathItem extends BaseCanvasItem {
  type: 'math';
  label: string;
  latex: string;
  explanation?: string;
}

export interface DiagramItem extends BaseCanvasItem {
  type: 'diagram';
  preset: DiagramPreset;
  title: string;
  caption?: string;
  customFlow?: CustomFlowDiagram;
}

export interface HighlightItem extends BaseCanvasItem {
  type: 'highlight';
  label: string;
  points: string[];
}

export interface PracticeItem extends BaseCanvasItem {
  type: 'practice';
  question: string;
  options?: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
  userAnswer?: string;
  status?: 'unanswered' | 'correct' | 'incorrect';
  feedback?: string;
  showHint?: boolean;
}

export type CanvasItem =
  | StrokeItem
  | ShapeItem
  | TextItem
  | StickyItem
  | ImageItem
  | PdfItem
  | LessonHeaderItem
  | DefinitionItem
  | MathItem
  | DiagramItem
  | HighlightItem
  | PracticeItem;

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'zorbi';
  text: string;
  timestamp: number;
  mode?: 'live' | 'demo';
  addedCount?: number;
  stepSummary?: string[];
}

export interface LessonElement {
  kind: 'lesson-header' | 'definition' | 'math' | 'diagram' | 'highlight' | 'practice';
  narration?: string;
  kicker?: string;
  title?: string;
  subtitle?: string;
  topic?: string;
  stepNumber?: number;
  heading?: string;
  body?: string;
  highlights?: string[];
  accent?: 'blue' | 'emerald' | 'amber' | 'violet';
  label?: string;
  latex?: string;
  explanation?: string;
  preset?: DiagramPreset;
  caption?: string;
  customFlow?: CustomFlowDiagram;
  points?: string[];
  question?: string;
  options?: string[];
  correctAnswer?: string;
  hint?: string;
}

export interface LessonPlanResponse {
  reply: string;
  mood: MascotMood;
  stepSummary: string[];
  mode: 'live' | 'demo';
  elements: LessonElement[];
}

export interface AnswerCheckResponse {
  correct: boolean;
  feedback: string;
  hint?: string;
  mood: MascotMood;
  mode: 'live' | 'demo';
}

export interface StudyAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
  kind: 'image' | 'pdf';
}

export interface ActiveLessonPlayback {
  lessonId: string;
  title: string;
  itemIds: string[];
  currentStepIndex: number; // 0-based; items with index <= currentStepIndex are visible
  autoPlay: boolean;
  mode: 'live' | 'demo';
}

export interface Board {
  id: string;
  name: string;
  updatedAt: number;
  gridStyle: GridStyle;
  items: CanvasItem[];
  messages: TutorMessage[];
  camera?: Camera;
}
