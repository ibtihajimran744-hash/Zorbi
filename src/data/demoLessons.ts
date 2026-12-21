import { LessonPlanResponse } from '../types/zorbi';

export const STARTER_PROMPTS = [
  'Explain photosynthesis',
  'Derive the Pythagorean theorem',
  'Sketch the water cycle',
  'Explain Newton’s second law',
  'Explore the Bohr atom model',
];

export function buildDemoLesson(prompt: string): LessonPlanResponse {
  const q = prompt.toLowerCase();

  if (q.includes('photo') || q.includes('plant') || q.includes('chlorophyll') || q.includes('leaf')) {
    return {
      reply:
        "I've prepared a guided 6-step lesson on photosynthesis—step through each part with Next or tap Voice to hear me narrate.",
      mood: 'happy',
      mode: 'demo',
      stepSummary: [
        'Wrote core definition',
        'Drew labeled plant diagram',
        'Rendered balanced equation',
        'Highlighted key inputs & outputs',
        'Added practice question',
      ],
      elements: [
        {
          kind: 'lesson-header',
          kicker: 'Biology · Cellular Energy',
          title: 'Photosynthesis',
          subtitle: 'How green plants transform sunlight, water, and carbon dioxide into glucose and oxygen.',
          topic: 'Photosynthesis',
          narration: "Let's explore photosynthesis: how plants turn sunlight, water, and air into food and oxygen.",
        },
        {
          kind: 'definition',
          stepNumber: 1,
          heading: 'Core Definition',
          body: 'Photosynthesis takes place inside chloroplasts using the green pigment chlorophyll. Light energy splits water molecules and powers the conversion of carbon dioxide into chemical energy stored as glucose.',
          highlights: ['chloroplasts', 'chlorophyll', 'glucose', 'oxygen'],
          accent: 'emerald',
          narration: 'Inside chloroplasts, chlorophyll captures sunlight to convert water and carbon dioxide into glucose.',
        },
        {
          kind: 'diagram',
          preset: 'photosynthesis',
          title: 'Energy Flow Inside a Leaf',
          caption: 'Sunlight drives the reaction while roots draw water and stomata exchange CO₂ and O₂.',
          narration: 'Watch the diagram: sunlight shines on the leaf, water rises from the roots, CO₂ enters, and oxygen leaves.',
        },
        {
          kind: 'math',
          label: 'Balanced Chemical Equation',
          latex: '6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{Light} \\longrightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2',
          explanation: 'Six carbon dioxide molecules plus six water molecules yield one glucose molecule and six oxygen molecules.',
          narration: 'Notice how six carbon dioxide and six water molecules balance out into one glucose and six oxygen molecules.',
        },
        {
          kind: 'highlight',
          label: 'Two Stages to Remember',
          points: [
            'Light-dependent reactions capture solar energy in thylakoids and release oxygen.',
            'The Calvin cycle uses that stored energy in the stroma to build glucose.',
            'Inputs: sunlight, water, CO₂ · Outputs: glucose, O₂.',
          ],
          narration: 'Just remember two stages: light reactions release oxygen, and the Calvin cycle builds sugar.',
        },
        {
          kind: 'practice',
          question: 'Which gas is released as a byproduct during the light-dependent stage of photosynthesis?',
          options: ['Carbon dioxide (CO₂)', 'Oxygen (O₂)', 'Nitrogen (N₂)', 'Methane (CH₄)'],
          correctAnswer: 'Oxygen (O₂)',
          hint: 'Look at the right-hand side of the equation and the arrow leaving the leaf.',
          explanation: 'When light splits water molecules (H₂O), oxygen atoms pair up and exit through leaf stomata as O₂.',
          narration: 'Time for a quick check—which gas leaves the leaf during the light-dependent stage?',
        },
      ],
    };
  }

  if (q.includes('pythag') || q.includes('triangle') || q.includes('hypotenuse')) {
    return {
      reply:
        "I prepared a step-by-step visual proof of the Pythagorean theorem—advance through the steps and try the final problem!",
      mood: 'happy',
      mode: 'demo',
      stepSummary: [
        'Introduced theorem scope',
        'Drew geometric area proof',
        'Rendered theorem equation',
        'Added solved example & practice',
      ],
      elements: [
        {
          kind: 'lesson-header',
          kicker: 'Geometry · Right Triangles',
          title: 'Pythagorean Theorem',
          subtitle: 'The exact relationship between the two legs and the hypotenuse of any right triangle.',
          topic: 'Pythagorean Theorem',
          narration: "Let's see why a squared plus b squared always equals c squared on every right triangle.",
        },
        {
          kind: 'definition',
          stepNumber: 1,
          heading: 'When It Applies',
          body: 'In any triangle containing a 90° right angle, the square built on the longest side (the hypotenuse) has the exact same area as the two squares built on the shorter legs combined.',
          highlights: ['90° right angle', 'hypotenuse', 'legs'],
          accent: 'blue',
          narration: 'This rule works for any right triangle, where the longest side opposite the ninety-degree angle is called the hypotenuse.',
        },
        {
          kind: 'diagram',
          preset: 'pythagorean',
          title: '3–4–5 Right Triangle Proof',
          caption: 'The sum of the areas 9 + 16 equals exactly 25 on the hypotenuse.',
          narration: 'On this three-four-five triangle, the square areas of nine and sixteen add up perfectly to twenty-five.',
        },
        {
          kind: 'math',
          label: 'The Theorem',
          latex: 'a^2 + b^2 = c^2 \\quad \\Longrightarrow \\quad c = \\sqrt{a^2 + b^2}',
          explanation: 'Here c is always the side opposite the right angle (the longest side).',
          narration: 'To solve for the hypotenuse, square both legs, add them together, and take the square root.',
        },
        {
          kind: 'highlight',
          label: 'Quick Mental Checks',
          points: [
            'Classic integer triples: (3, 4, 5), (5, 12, 13), and (8, 15, 17).',
            'Always square first, add second, and take the square root last.',
            'To find a missing leg, rearrange to a² = c² − b².',
          ],
          narration: 'Spot classic triples like three-four-five or five-twelve-thirteen to save time in exams.',
        },
        {
          kind: 'practice',
          question: 'A right triangle has legs of length 6 cm and 8 cm. What is the length of its hypotenuse?',
          options: ['10 cm', '12 cm', '14 cm', '9 cm'],
          correctAnswer: '10 cm',
          hint: 'Square 6 and 8, add them together, then take the square root.',
          explanation: '6² + 8² = 36 + 64 = 100, and √100 = 10 cm.',
          narration: 'Your turn! If the legs are six and eight centimeters, what is the hypotenuse?',
        },
      ],
    };
  }

  if (q.includes('water') || q.includes('evapor') || q.includes('rain') || q.includes('condens')) {
    return {
      reply:
        "I mapped the water cycle as a guided lesson—follow the vapor rising, cooling into clouds, and falling back to Earth.",
      mood: 'happy',
      mode: 'demo',
      stepSummary: [
        'Explained closed loop',
        'Drew water cycle diagram',
        'Summarized phase changes',
        'Added practice question',
      ],
      elements: [
        {
          kind: 'lesson-header',
          kicker: 'Earth Science · Systems',
          title: 'The Water Cycle',
          subtitle: 'How Earth continuously recycles water between oceans, atmosphere, and land.',
          topic: 'The Water Cycle',
          narration: "Water never really leaves Earth—it just cycles endlessly powered by the Sun and gravity.",
        },
        {
          kind: 'definition',
          stepNumber: 1,
          heading: 'A Closed Solar-Powered Loop',
          body: 'Driven by thermal energy from the Sun and gravity, water constantly changes state between liquid, vapor, and ice without leaving Earth’s atmosphere.',
          highlights: ['thermal energy', 'gravity', 'state changes'],
          accent: 'blue',
          narration: 'Solar heat lifts water upward as vapor, and gravity pulls it back down as rain or snow.',
        },
        {
          kind: 'diagram',
          preset: 'water-cycle',
          title: 'Continuous Phase Transitions',
          caption: 'Evaporation lifts vapor upward; cooling forms clouds; gravity returns rain to the surface.',
          narration: 'Follow the loop clockwise: evaporation, condensation into clouds, precipitation, and runoff back to the ocean.',
        },
        {
          kind: 'math',
          label: 'Simple Phase Chain',
          latex: '\\text{H}_2\\text{O}_{(l)} \\xrightarrow{\\text{heat}} \\text{H}_2\\text{O}_{(g)} \\xrightarrow{\\text{cool}} \\text{H}_2\\text{O}_{(l,s)}',
          explanation: 'Adding heat speeds up molecules so they evaporate; removing heat slows them down to condense.',
          narration: 'Adding heat drives liquid water into gas, while cooling brings it back into droplets or ice.',
        },
        {
          kind: 'highlight',
          label: 'Four Key Stages',
          points: [
            'Evaporation turns warm surface water into invisible water vapor.',
            'Condensation cools rising vapor into tiny droplets that build clouds.',
            'Precipitation returns water as rain, snow, sleet, or hail.',
            'Collection gathers runoff back into rivers, aquifers, and oceans.',
          ],
          narration: 'Remember those four stages in order: evaporation, condensation, precipitation, and collection.',
        },
        {
          kind: 'practice',
          question: 'Which process transforms rising water vapor into liquid cloud droplets?',
          options: ['Evaporation', 'Condensation', 'Collection', 'Transpiration'],
          correctAnswer: 'Condensation',
          hint: 'Think about what happens when warm gas cools down high in the sky.',
          explanation: 'Condensation happens when water vapor loses heat and gathers into visible droplets around tiny particles in the air.',
          narration: 'Quick check: which process turns rising water vapor back into cloud droplets?',
        },
      ],
    };
  }

  if (q.includes('newton') || q.includes('force') || q.includes('accel') || q.includes('f=ma') || q.includes('mass')) {
    return {
      reply:
        "I laid out Newton's second law step by step with a free-body diagram and practice problem.",
      mood: 'happy',
      mode: 'demo',
      stepSummary: [
        'Defined net force',
        'Drew force & motion diagram',
        'Rendered F = ma equation',
        'Added calculation practice',
      ],
      elements: [
        {
          kind: 'lesson-header',
          kicker: 'Physics · Classical Mechanics',
          title: "Newton's Second Law",
          subtitle: 'Why heavier objects resist changes in motion and stronger pushes accelerate them faster.',
          topic: "Newton's Second Law",
          narration: "Newton's second law links force, mass, and acceleration into one of the most useful equations in physics.",
        },
        {
          kind: 'definition',
          stepNumber: 1,
          heading: 'Force, Mass, and Motion',
          body: 'An object accelerates in the exact direction of the net force acting on it. Acceleration grows directly with net force and shrinks inversely with the object’s mass.',
          highlights: ['net force', 'directly', 'inversely', 'mass'],
          accent: 'violet',
          narration: 'A bigger push produces more acceleration, while a heavier mass resists speeding up.',
        },
        {
          kind: 'diagram',
          preset: 'newton-law',
          title: 'Free-Body Force Diagram',
          caption: 'When applied force exceeds friction, a nonzero net force accelerates the mass to the right.',
          narration: 'Here, the applied force to the right beats friction, so the four-kilogram block accelerates to the right.',
        },
        {
          kind: 'math',
          label: 'Equation of Motion',
          latex: '\\vec{F}_{\\text{net}} = m \\vec{a} \\quad \\Longrightarrow \\quad a = \\frac{F_{\\text{net}}}{m}',
          explanation: 'Measured in Newtons (N), where 1 N = 1 kg·m/s².',
          narration: 'Simply divide the net force in Newtons by mass in kilograms to find acceleration.',
        },
        {
          kind: 'highlight',
          label: 'Intuition Builders',
          points: [
            'Double the net force (same mass) → acceleration doubles.',
            'Double the mass (same force) → acceleration drops in half.',
            'Zero net force means zero acceleration (constant velocity or at rest).',
          ],
          narration: 'Remember: balanced forces mean zero acceleration, even if the object is already moving steadily.',
        },
        {
          kind: 'practice',
          question: 'A net force of 20 N pushes a 4 kg cart across a smooth floor. What is its acceleration?',
          options: ['5 m/s²', '16 m/s²', '80 m/s²', '0.2 m/s²'],
          correctAnswer: '5 m/s²',
          hint: 'Rearrange F = ma to solve for a = F / m.',
          explanation: 'Using a = F / m, we divide 20 N by 4 kg to get 5 m/s².',
          narration: 'Try calculating the acceleration when a twenty-Newton force pushes a four-kilogram cart.',
        },
      ],
    };
  }

  if (q.includes('atom') || q.includes('bohr') || q.includes('electron') || q.includes('proton') || q.includes('quantum')) {
    return {
      reply:
        "I sketched the Bohr atom model as a guided lesson—watch the shells appear and test the shell capacity formula!",
      mood: 'happy',
      mode: 'demo',
      stepSummary: [
        'Explained atomic structure',
        'Drew Bohr shell diagram',
        'Added shell capacity formula',
        'Created quick concept check',
      ],
      elements: [
        {
          kind: 'lesson-header',
          kicker: 'Chemistry · Atomic Structure',
          title: 'The Bohr Atom Model',
          subtitle: 'Visualizing protons and neutrons at the center with electrons orbiting in quantized energy shells.',
          topic: 'Bohr Atom Model',
          narration: "Let's zoom inside an atom using Niels Bohr's clear layered shell model.",
        },
        {
          kind: 'definition',
          stepNumber: 1,
          heading: 'Quantized Energy Levels',
          body: 'Electrons do not drift randomly in the Bohr model; they occupy discrete energy shells around a dense positive nucleus and absorb or emit photons only when jumping between shells.',
          highlights: ['energy shells', 'nucleus', 'photons'],
          accent: 'amber',
          narration: 'Electrons sit in specific energy levels around the nucleus, jumping between them by absorbing or emitting light.',
        },
        {
          kind: 'diagram',
          preset: 'bohr-atom',
          title: 'Carbon Atom (6 Protons, 6 Electrons)',
          caption: 'The inner shell holds 2 electrons; the outer valence shell holds 4 electrons.',
          narration: 'This carbon atom packs six protons and six neutrons at the core, with two inner and four outer electrons.',
        },
        {
          kind: 'math',
          label: 'Shell Capacity Rule',
          latex: 'N_{\\max} = 2n^2 \\quad (n = 1, 2, 3, \\dots)',
          explanation: 'Shell n = 1 holds up to 2 electrons; shell n = 2 holds up to 8; shell n = 3 holds up to 18.',
          narration: 'Use two n squared to find the maximum number of electrons each shell can hold.',
        },
        {
          kind: 'highlight',
          label: 'Key Particles',
          points: [
            'Protons (+) live in the nucleus and define the element.',
            'Neutrons (0) stabilize the nucleus alongside protons.',
            'Electrons (−) orbit outside and drive chemical bonding.',
          ],
          narration: 'Protons define the element, neutrons add stability, and outer electrons drive chemical bonds.',
        },
        {
          kind: 'practice',
          question: 'Using the rule 2n², how many electrons can fit inside the second energy shell (n = 2)?',
          options: ['2 electrons', '4 electrons', '8 electrons', '18 electrons'],
          correctAnswer: '8 electrons',
          hint: 'Substitute n = 2 into 2 × n² and calculate the square first.',
          explanation: '2 × (2²) = 2 × 4 = 8 electrons maximum in the second shell.',
          narration: 'Now apply two n squared to the second shell where n equals two.',
        },
      ],
    };
  }

  const cleanedTopic = prompt
    .replace(/^(explain|teach me|what is|how does|sketch|show me|derive|help with|learn)\s+/i, '')
    .trim();
  const displayTopic = cleanedTopic
    ? cleanedTopic.charAt(0).toUpperCase() + cleanedTopic.slice(1)
    : 'Your Topic';

  return {
    reply: `I'm currently in Demo Mode (no live API key attached), so I prepared a guided concept blueprint on your canvas for "${displayTopic}". Try photosynthesis, Pythagorean theorem, the water cycle, Newton's second law, or the Bohr atom for full rich interactive diagrams!`,
    mood: 'encouraging',
    mode: 'demo',
    stepSummary: [
      'Framed the topic',
      'Drew learning flow diagram',
      'Outlined key breakdown steps',
      'Added reflection check',
    ],
    elements: [
      {
        kind: 'lesson-header',
        kicker: 'Demo Mode · Concept Blueprint',
        title: displayTopic,
        subtitle: 'A structured visual framework to break this idea into clear, testable pieces.',
        topic: displayTopic,
        narration: `Here is a structured study blueprint for ${displayTopic} while running in Demo Mode.`,
      },
      {
        kind: 'definition',
        stepNumber: 1,
        heading: 'How to Master This Concept',
        body: `In Demo Mode, live Gemini generation is paused because no API key is configured. Use this canvas template to map what "${displayTopic}" means, how its parts connect, and test your understanding.`,
        highlights: ['Demo Mode', 'parts connect', 'test your understanding'],
        accent: 'blue',
        narration: 'Start by defining the core idea simply, then connect each part and test it with an example.',
      },
      {
        kind: 'diagram',
        preset: 'custom-flow',
        title: `${displayTopic} — Mental Model`,
        caption: 'Start with the core idea on the left, trace the mechanism, and verify with a real example.',
        narration: 'Follow this four-step learning loop from left to right to lock the idea in memory.',
        customFlow: {
          title: 'Learning Flow',
          layout: 'horizontal',
          nodes: [
            { id: 'n1', label: 'Core Idea', sublabel: 'Define simply', color: 'blue' },
            { id: 'n2', label: 'Key Parts', sublabel: 'How it works', color: 'emerald' },
            { id: 'n3', label: 'Example', sublabel: 'Apply it', color: 'amber' },
            { id: 'n4', label: 'Self-Check', sublabel: 'Explain back', color: 'violet' },
          ],
          edges: [
            { from: 'n1', to: 'n2', label: 'break down' },
            { from: 'n2', to: 'n3', label: 'connect' },
            { from: 'n3', to: 'n4', label: 'verify' },
          ],
        },
      },
      {
        kind: 'highlight',
        label: 'Featured Interactive Demo Lessons',
        points: [
          'Ask: "Explain photosynthesis" for a labeled leaf diagram & balanced equation.',
          'Ask: "Derive the Pythagorean theorem" for an area proof & KaTeX formula.',
          'Ask: "Sketch the water cycle" or "Explain Newton\'s second law" for full lessons.',
        ],
        narration: 'You can also try any of our full built-in visual lessons like photosynthesis or the Pythagorean theorem.',
      },
      {
        kind: 'practice',
        question: `What is usually the fastest way to verify you truly understand "${displayTopic}"?`,
        options: [
          'Explain it in your own words with an example',
          'Re-read the definition silently once',
          'Memorize the title only',
          'Skip straight to the next topic',
        ],
        correctAnswer: 'Explain it in your own words with an example',
        hint: 'Active recall reveals gaps much better than passive reading.',
        explanation: 'Explaining a concept simply (the Feynman technique) and testing it on a fresh example confirms real mastery.',
        narration: 'Here is a quick reflection question on active learning before you move on.',
      },
    ],
  };
}

export function buildCanvasReviewDemoLesson(stats: {
  strokes: number;
  shapes: number;
  notes: number;
  lessons: number;
}, summary: string): LessonPlanResponse {
  const noteSnippet = summary
    .split('\n')
    .filter((l) => l.includes('Sticky note') || l.includes('Canvas text'))
    .slice(0, 3)
    .join(' · ');

  return {
    reply:
      "I scanned your board in Demo Mode! Here's a quick guided review of what you've drawn and noted so far. Connect a live Gemini API key for full visual handwriting & diagram critique.",
    mood: 'happy',
    mode: 'demo',
    stepSummary: [
      `Counted ${stats.strokes} strokes & ${stats.shapes} shapes`,
      `Reviewed ${stats.notes} notes on board`,
      'Added next-step study prompt',
    ],
    elements: [
      {
        kind: 'lesson-header',
        kicker: 'Demo Mode · Canvas Review',
        title: 'Board Feedback',
        subtitle: `Snapshot of your workspace: ${stats.strokes} strokes, ${stats.shapes} shapes, ${stats.notes} notes, and ${stats.lessons} lesson items.`,
        topic: 'Canvas Review',
        narration: `I checked your board and found ${stats.notes} notes, ${stats.strokes} strokes, and ${stats.shapes} drawn shapes.`,
      },
      {
        kind: 'definition',
        stepNumber: 1,
        heading: 'What I Spotted on Your Canvas',
        body: noteSnippet
          ? `Your board includes: ${noteSnippet}. Nice active note-taking! In Live AI mode, I visually inspect your actual sketches and equations too.`
          : stats.strokes > 0 || stats.shapes > 0
          ? `You've sketched ${stats.strokes} freehand strokes and ${stats.shapes} shapes. Try adding a short sticky note label beside your sketch so I can give even sharper feedback.`
          : 'Your board is a clean slate! Sketch a diagram, drop a sticky note, or ask a question to begin.',
        highlights: ['active note-taking', 'Live AI mode', 'clean slate'],
        accent: 'blue',
        narration: noteSnippet
          ? 'Your notes are organized nicely—connect a live API key anytime for deep visual sketch critique.'
          : 'Adding brief labels next to your drawings makes it even easier to review your thinking.',
      },
      {
        kind: 'highlight',
        label: 'Suggested Next Steps',
        points: [
          'Group related drawings and notes closer together to form a clear mental map.',
          'Label arrows with action verbs (e.g., "causes", "converts to", "equals").',
          'Add one question sticky note where you feel unsure—then ask me to review again.',
        ],
        narration: 'Try labeling your arrows and flagging any tricky spot with a sticky note for deeper review.',
      },
    ],
  };
}

export function checkAnswerDemo(
  userAnswer: string,
  correctAnswer: string,
  hint: string,
  explanation: string
) {
  const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const u = norm(userAnswer);
  const c = norm(correctAnswer);
  const isCorrect = Boolean(u) && (u === c || c.includes(u) || u.includes(c));

  if (isCorrect) {
    return {
      correct: true,
      feedback: `Spot on! ${explanation}`,
      mood: 'celebrating' as const,
      mode: 'demo' as const,
    };
  }
  return {
    correct: false,
    feedback: `Almost there — take another look and try again.`,
    hint,
    mood: 'encouraging' as const,
    mode: 'demo' as const,
  };
}
