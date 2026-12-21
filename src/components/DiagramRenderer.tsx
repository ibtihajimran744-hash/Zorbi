import { motion } from 'framer-motion';
import { CustomFlowDiagram, DiagramPreset } from '../types/zorbi';

interface DiagramRendererProps {
  preset: DiagramPreset;
  customFlow?: CustomFlowDiagram;
  animationDelay?: number;
}

const NODE_COLORS = {
  blue: { fill: '#EFF6FF', stroke: '#3B82F6', text: '#1E3A8A' },
  emerald: { fill: '#ECFDF5', stroke: '#10B981', text: '#065F46' },
  amber: { fill: '#FFFBEB', stroke: '#F59E0B', text: '#92400E' },
  violet: { fill: '#F5F3FF', stroke: '#8B5CF6', text: '#4C1D95' },
  slate: { fill: '#F1F5F9', stroke: '#64748B', text: '#1E293B' },
  rose: { fill: '#FFF1F2', stroke: '#F43F5E', text: '#881337' },
};

function PhotosynthesisDiagram({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      {/* Ground line */}
      <motion.path
        d="M 40 192 Q 210 184 380 192"
        stroke="#CBD5E1"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, delay }}
      />

      {/* Sun */}
      <motion.g
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18, delay: delay + 0.1 }}
      >
        <circle cx="72" cy="48" r="22" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
        <motion.path
          d="M 96 66 L 146 98"
          stroke="#F59E0B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="5 5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, delay: delay + 0.25 }}
        />
        <path d="M 140 98 L 148 99 L 145 91" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="72" y="88" textAnchor="middle" fill="#92400E" fontSize="11" fontWeight="600">
          Sunlight
        </text>
      </motion.g>

      {/* Roots */}
      <motion.g
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.6, delay: delay + 0.2 }}
      >
        <path d="M 210 188 C 198 196 184 202 170 208" />
        <path d="M 210 188 C 222 198 238 202 252 208" />
        <path d="M 210 188 L 210 212" />
      </motion.g>

      {/* Stem */}
      <motion.path
        d="M 210 188 C 210 156 210 130 210 92"
        stroke="#10B981"
        strokeWidth="4.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, delay: delay + 0.15 }}
      />

      {/* Left Leaf */}
      <motion.g
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18, delay: delay + 0.3 }}
        style={{ transformOrigin: '208px 132px' }}
      >
        <path
          d="M 208 132 C 168 128 140 112 146 88 C 170 84 198 98 208 132 Z"
          fill="#D1FAE5"
          stroke="#059669"
          strokeWidth="2.2"
        />
        <path d="M 204 128 Q 178 112 154 94" stroke="#059669" strokeWidth="1.4" strokeLinecap="round" />
      </motion.g>

      {/* Right Leaf */}
      <motion.g
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18, delay: delay + 0.38 }}
        style={{ transformOrigin: '212px 118px' }}
      >
        <path
          d="M 212 118 C 254 114 282 96 278 72 C 252 70 222 86 212 118 Z"
          fill="#D1FAE5"
          stroke="#059669"
          strokeWidth="2.2"
        />
        <path d="M 216 114 Q 244 98 270 78" stroke="#059669" strokeWidth="1.4" strokeLinecap="round" />
      </motion.g>

      {/* Crown Flower / Top Leaf */}
      <motion.g
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18, delay: delay + 0.45 }}
        style={{ transformOrigin: '210px 92px' }}
      >
        <path
          d="M 210 92 C 194 74 196 48 210 40 C 224 48 226 74 210 92 Z"
          fill="#A7F3D0"
          stroke="#059669"
          strokeWidth="2.2"
        />
      </motion.g>

      {/* Water rising arrow */}
      <motion.g
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.55 }}
      >
        <path d="M 192 178 L 192 146" stroke="#0EA5E9" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 187 152 L 192 144 L 197 152" stroke="#0EA5E9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="150" y="172" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="600">
          Water (H₂O)
        </text>
      </motion.g>

      {/* CO2 Entering */}
      <motion.g
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.6 }}
      >
        <path d="M 96 126 L 146 118" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
        <path d="M 140 113 L 148 117 L 141 124" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="64" y="130" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="600">
          CO₂ in
        </text>
      </motion.g>

      {/* Oxygen Exiting */}
      <motion.g
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.7 }}
      >
        <path d="M 286 84 L 334 62" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 326 60 L 335 61 L 331 69" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="366" y="60" textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="600">
          O₂ out
        </text>
      </motion.g>

      {/* Glucose Stored */}
      <motion.g
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, delay: delay + 0.78 }}
      >
        <rect x="282" y="128" width="110" height="38" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.6" />
        <text x="337" y="145" textAnchor="middle" fill="#1E3A8A" fontSize="11" fontWeight="600">
          Glucose Stored
        </text>
        <text x="337" y="159" textAnchor="middle" fill="#3B82F6" fontSize="10" fontWeight="500">
          C₆H₁₂O₆
        </text>
        <path d="M 244 128 L 280 144" stroke="#3B82F6" strokeWidth="1.6" strokeDasharray="3 3" />
      </motion.g>
    </svg>
  );
}

function PythagoreanDiagram({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      {/* Square on a (bottom leg) */}
      <motion.rect
        x="130"
        y="148"
        width="88"
        height="58"
        rx="4"
        fill="#DBEAFE"
        stroke="#3B82F6"
        strokeWidth="1.8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: delay + 0.25 }}
      />
      <text x="174" y="182" textAnchor="middle" fill="#1E40AF" fontSize="13" fontWeight="600">
        a² = 9
      </text>

      {/* Square on b (vertical leg) */}
      <motion.rect
        x="52"
        y="60"
        width="78"
        height="88"
        rx="4"
        fill="#D1FAE5"
        stroke="#10B981"
        strokeWidth="1.8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: delay + 0.35 }}
      />
      <text x="91" y="108" textAnchor="middle" fill="#065F46" fontSize="13" fontWeight="600">
        b² = 16
      </text>

      {/* Right Triangle */}
      <motion.polygon
        points="130,60 130,148 218,148"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2.6"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.8, delay }}
      />

      {/* Right-angle marker */}
      <path d="M 130 134 L 144 134 L 144 148" stroke="#0F172A" strokeWidth="1.8" />

      {/* Hypotenuse callout */}
      <motion.g
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.5 }}
      >
        <path d="M 178 96 L 246 74" stroke="#6366F1" strokeWidth="1.8" strokeDasharray="4 4" />
        <rect x="248" y="42" width="136" height="62" rx="12" fill="#EEF2FF" stroke="#6366F1" strokeWidth="1.8" />
        <text x="316" y="66" textAnchor="middle" fill="#3730A3" fontSize="12" fontWeight="600">
          Hypotenuse c
        </text>
        <text x="316" y="88" textAnchor="middle" fill="#4F46E5" fontSize="13" fontWeight="700">
          c² = 9 + 16 = 25
        </text>
      </motion.g>

      {/* Result pill text (clean unboxed) */}
      <motion.text
        x="316"
        y="138"
        textAnchor="middle"
        fill="#0F172A"
        fontSize="14"
        fontWeight="600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.7 }}
      >
        ∴ c = √25 = 5
      </motion.text>

      {/* Side labels */}
      <text x="174" y="141" textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="600">a = 3</text>
      <text x="142" y="106" fill="#047857" fontSize="11" fontWeight="600">b = 4</text>
      <text x="184" y="100" fill="#4338CA" fontSize="11" fontWeight="700">c = 5</text>
    </svg>
  );
}

function WaterCycleDiagram({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      {/* Sun */}
      <motion.circle
        cx="64"
        cy="46"
        r="20"
        fill="#FEF3C7"
        stroke="#F59E0B"
        strokeWidth="2"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay, type: 'spring', stiffness: 200 }}
      />

      {/* Ocean */}
      <motion.path
        d="M 28 168 Q 90 156 154 168 T 280 168 L 280 202 L 28 202 Z"
        fill="#DBEAFE"
        stroke="#3B82F6"
        strokeWidth="1.8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: delay + 0.1 }}
      />
      <text x="128" y="189" textAnchor="middle" fill="#1E40AF" fontSize="11" fontWeight="600">
        Ocean & Lakes (Collection)
      </text>

      {/* Mountain / Land */}
      <motion.path
        d="M 244 176 L 316 96 L 368 140 L 396 176 L 396 202 L 244 202 Z"
        fill="#ECFDF5"
        stroke="#10B981"
        strokeWidth="1.8"
        strokeLinejoin="round"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.18 }}
      />

      {/* Cloud */}
      <motion.path
        d="M 184 62 C 170 62 162 50 170 39 C 176 28 194 26 204 34 C 214 22 238 24 244 38 C 258 40 262 56 250 62 Z"
        fill="#F1F5F9"
        stroke="#64748B"
        strokeWidth="1.8"
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.25, duration: 0.6 }}
      />
      <text x="214" y="50" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="600">
        Condensation
      </text>

      {/* Evaporation rising arrows */}
      <motion.g
        stroke="#0EA5E9"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.65, delay: delay + 0.35 }}
      >
        <path d="M 102 150 Q 94 114 118 82" strokeDasharray="4 4" />
        <path d="M 111 83 L 119 80 L 120 89" />
        <path d="M 136 146 Q 130 112 158 76" strokeDasharray="4 4" />
        <path d="M 150 77 L 159 75 L 158 84" />
      </motion.g>
      <text x="80" y="114" textAnchor="middle" fill="#0369A1" fontSize="11" fontWeight="600">
        Evaporation
      </text>

      {/* Wind arrow */}
      <motion.path
        d="M 264 46 L 304 46"
        stroke="#64748B"
        strokeWidth="1.8"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: delay + 0.5 }}
      />
      <path d="M 299 41 L 306 46 L 299 51" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

      {/* Precipitation rain */}
      <motion.g
        stroke="#2563EB"
        strokeWidth="2"
        strokeLinecap="round"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: delay + 0.58 }}
      >
        <line x1="296" y1="68" x2="290" y2="86" />
        <line x1="312" y1="68" x2="306" y2="86" />
        <line x1="328" y1="68" x2="322" y2="86" />
      </motion.g>
      <text x="358" y="80" textAnchor="middle" fill="#1D4ED8" fontSize="11" fontWeight="600">
        Precipitation
      </text>

      {/* Runoff arrow */}
      <motion.path
        d="M 308 128 Q 278 156 242 164"
        stroke="#0284C7"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: delay + 0.72 }}
      />
      <text x="330" y="182" textAnchor="middle" fill="#065F46" fontSize="11" fontWeight="600">
        Runoff
      </text>
    </svg>
  );
}

function BohrAtomDiagram({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      {/* Inner shell */}
      <motion.circle
        cx="176"
        cy="112"
        r="46"
        stroke="#93C5FD"
        strokeWidth="1.8"
        strokeDasharray="4 4"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: delay + 0.15, duration: 0.6 }}
      />

      {/* Outer shell */}
      <motion.circle
        cx="176"
        cy="112"
        r="82"
        stroke="#3B82F6"
        strokeWidth="1.8"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: delay + 0.25, duration: 0.7 }}
      />

      {/* Nucleus */}
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, delay }}
      >
        <circle cx="176" cy="112" r="22" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
        <text x="176" y="110" textAnchor="middle" fill="#92400E" fontSize="10" fontWeight="700">
          6p⁺
        </text>
        <text x="176" y="122" textAnchor="middle" fill="#B45309" fontSize="10" fontWeight="600">
          6n⁰
        </text>
      </motion.g>

      {/* Orbiting electrons */}
      <motion.g
        animate={{ rotate: 360 }}
        transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '176px 112px' }}
      >
        <circle cx="176" cy="66" r="6" fill="#2563EB" />
        <circle cx="176" cy="158" r="6" fill="#2563EB" />
      </motion.g>

      <motion.g
        animate={{ rotate: -360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '176px 112px' }}
      >
        <circle cx="176" cy="30" r="6" fill="#0EA5E9" />
        <circle cx="258" cy="112" r="6" fill="#0EA5E9" />
        <circle cx="176" cy="194" r="6" fill="#0EA5E9" />
        <circle cx="94" cy="112" r="6" fill="#0EA5E9" />
      </motion.g>

      {/* Clean legend */}
      <motion.g
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.45 }}
      >
        <circle cx="300" cy="76" r="6" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.8" />
        <text x="314" y="80" fill="#0F172A" fontSize="11.5" fontWeight="600">Nucleus (p⁺, n⁰)</text>

        <circle cx="300" cy="112" r="5.5" fill="#2563EB" />
        <text x="314" y="116" fill="#0F172A" fontSize="11.5" fontWeight="600">Shell n=1 (2e⁻)</text>

        <circle cx="300" cy="148" r="5.5" fill="#0EA5E9" />
        <text x="314" y="152" fill="#0F172A" fontSize="11.5" fontWeight="600">Shell n=2 (4e⁻)</text>
      </motion.g>
    </svg>
  );
}

function NewtonLawDiagram({ delay = 0 }: { delay?: number }) {
  return (
    <svg viewBox="0 0 420 220" className="w-full h-full" fill="none">
      {/* Ground surface */}
      <motion.line
        x1="40"
        y1="158"
        x2="380"
        y2="158"
        stroke="#94A3B8"
        strokeWidth="2.4"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, delay }}
      />

      {/* Normal force (up) */}
      <motion.g
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: delay + 0.35 }}
      >
        <line x1="205" y1="90" x2="205" y2="42" stroke="#10B981" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 199 50 L 205 40 L 211 50" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="220" y="52" fill="#047857" fontSize="11" fontWeight="600">Normal (N)</text>
      </motion.g>

      {/* Weight / Gravity (down) */}
      <motion.g
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: delay + 0.42 }}
      >
        <line x1="205" y1="158" x2="205" y2="198" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M 199 190 L 205 200 L 211 190" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="220" y="194" fill="#334155" fontSize="11" fontWeight="600">Weight (mg)</text>
      </motion.g>

      {/* Friction (left) */}
      <motion.g
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.5 }}
      >
        <line x1="164" y1="126" x2="96" y2="126" stroke="#F43F5E" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 104 120 L 94 126 L 104 132" stroke="#F43F5E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x="86" y="114" textAnchor="middle" fill="#BE123C" fontSize="11" fontWeight="600">Friction</text>
      </motion.g>

      {/* Applied force (right) */}
      <motion.g
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.25 }}
      >
        <line x1="246" y1="126" x2="348" y2="126" stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 338 119 L 350 126 L 338 133" stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <text x="310" y="112" textAnchor="middle" fill="#1D4ED8" fontSize="12" fontWeight="700">
          Force F = 20 N
        </text>
      </motion.g>

      {/* Mass block */}
      <motion.g
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, delay: delay + 0.12 }}
      >
        <rect x="164" y="90" width="82" height="68" rx="10" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.4" />
        <text x="205" y="128" textAnchor="middle" fill="#1E3A8A" fontSize="14" fontWeight="700">
          m = 4 kg
        </text>
      </motion.g>

      {/* Acceleration badge text */}
      <motion.text
        x="312"
        y="148"
        textAnchor="middle"
        fill="#4F46E5"
        fontSize="11"
        fontWeight="600"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: delay + 0.65 }}
      >
        accelerates → (a = F/m)
      </motion.text>
    </svg>
  );
}

function CustomFlowSvg({
  flow,
  delay = 0,
}: {
  flow: CustomFlowDiagram;
  delay?: number;
}) {
  const nodes = (flow.nodes || []).slice(0, 5);
  if (nodes.length === 0) return null;

  const isVertical = flow.layout === 'vertical';
  const count = nodes.length;
  const viewW = 420;
  const viewH = 200;

  const positions = nodes.map((node, i) => {
    if (isVertical) {
      const spacing = viewH / (count + 0.4);
      return {
        node,
        cx: viewW / 2,
        cy: 34 + i * spacing,
        w: 240,
        h: 36,
      };
    }
    const margin = 20;
    const gap = count > 3 ? 16 : 26;
    const boxW = Math.min(118, (viewW - margin * 2 - gap * (count - 1)) / count);
    const totalW = count * boxW + (count - 1) * gap;
    const startX = (viewW - totalW) / 2;
    return {
      node,
      cx: startX + i * (boxW + gap) + boxW / 2,
      cy: viewH / 2 + (flow.layout === 'cycle' ? (i % 2 === 0 ? -18 : 24) : 0),
      w: boxW,
      h: 64,
    };
  });

  const posMap = new Map(positions.map((p) => [p.node.id, p]));

  return (
    <svg viewBox={`0 0 ${viewW} ${viewH}`} className="w-full h-full" fill="none">
      {/* Edges */}
      {(flow.edges || []).map((edge, idx) => {
        const from = posMap.get(edge.from);
        const to = posMap.get(edge.to);
        if (!from || !to) return null;

        const x1 = isVertical ? from.cx : from.cx + from.w / 2;
        const y1 = isVertical ? from.cy + from.h / 2 : from.cy;
        const x2 = isVertical ? to.cx : to.cx - to.w / 2 - 4;
        const y2 = isVertical ? to.cy - to.h / 2 - 4 : to.cy;

        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;

        return (
          <motion.g
            key={`${edge.from}-${edge.to}-${idx}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: delay + 0.25 + idx * 0.12 }}
          >
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#64748B"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx={x2} cy={y2} r="2.8" fill="#3B82F6" />
            {edge.label && (
              <text
                x={mx}
                y={my - 7}
                textAnchor="middle"
                fill="#64748B"
                fontSize="9.5"
                fontWeight="600"
              >
                {edge.label.slice(0, 14)}
              </text>
            )}
          </motion.g>
        );
      })}

      {/* Nodes */}
      {positions.map((pos, idx) => {
        const palette = NODE_COLORS[pos.node.color || 'blue'] || NODE_COLORS.blue;
        return (
          <motion.g
            key={pos.node.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: 'spring',
              stiffness: 240,
              damping: 22,
              delay: delay + idx * 0.1,
            }}
          >
            <rect
              x={pos.cx - pos.w / 2}
              y={pos.cy - pos.h / 2}
              width={pos.w}
              height={pos.h}
              rx={12}
              fill={palette.fill}
              stroke={palette.stroke}
              strokeWidth="1.7"
            />
            <text
              x={pos.cx}
              y={pos.cy + (pos.node.sublabel && !isVertical ? -4 : 4)}
              textAnchor="middle"
              fill={palette.text}
              fontSize="11"
              fontWeight="700"
            >
              {pos.node.label.slice(0, 18)}
            </text>
            {pos.node.sublabel && !isVertical && (
              <text
                x={pos.cx}
                y={pos.cy + 13}
                textAnchor="middle"
                fill="#64748B"
                fontSize="9.5"
                fontWeight="500"
              >
                {pos.node.sublabel.slice(0, 20)}
              </text>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}

export function DiagramRenderer({
  preset,
  customFlow,
  animationDelay = 0,
}: DiagramRendererProps) {
  switch (preset) {
    case 'photosynthesis':
      return <PhotosynthesisDiagram delay={animationDelay} />;
    case 'pythagorean':
      return <PythagoreanDiagram delay={animationDelay} />;
    case 'water-cycle':
      return <WaterCycleDiagram delay={animationDelay} />;
    case 'bohr-atom':
      return <BohrAtomDiagram delay={animationDelay} />;
    case 'newton-law':
      return <NewtonLawDiagram delay={animationDelay} />;
    case 'custom-flow':
    default:
      if (customFlow && customFlow.nodes?.length) {
        return <CustomFlowSvg flow={customFlow} delay={animationDelay} />;
      }
      return (
        <CustomFlowSvg
          delay={animationDelay}
          flow={{
            title: 'Concept Map',
            layout: 'horizontal',
            nodes: [
              { id: '1', label: 'Concept', sublabel: 'Core idea', color: 'blue' },
              { id: '2', label: 'Mechanism', sublabel: 'How it works', color: 'emerald' },
              { id: '3', label: 'Application', sublabel: 'Real example', color: 'violet' },
            ],
            edges: [
              { from: '1', to: '2' },
              { from: '2', to: '3' },
            ],
          }}
        />
      );
  }
}
