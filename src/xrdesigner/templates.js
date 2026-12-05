// Starter templates for the WebXR Designer. Each returns a fresh scene.

let n = 0;
export const newId = (prefix = 'o') => `${prefix}${Date.now().toString(36)}${(n++).toString(36)}`;

const obj = (type, props = {}) => ({
  id: newId(),
  type,
  name: props.name || type,
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
  ...props,
});

const spawn = (z = 6, yaw = 0) => obj('spawn', { name: 'Visitor start', position: [0, 0, z], rotation: [0, yaw, 0] });

function base(kind, title, env, extra = {}) {
  return { version: 1, kind, title, intro: '', env: { preset: env }, player: { speed: 3 }, game: { mode: 'none' }, objects: [], ...extra };
}

export const TEMPLATES = [
  {
    id: 'blank',
    kind: 'site',
    name: 'Blank space',
    description: 'An empty room to build anything.',
    make: () => ({ ...base('site', 'My experience', 'studio'), objects: [spawn()] }),
  },
  {
    id: 'showroom',
    kind: 'site',
    name: 'Brand showroom',
    description: 'Walk-through site with product pedestals, info points and a portal to your website.',
    make: () => ({
      ...base('site', 'PenGame Showroom', 'night', { intro: 'Explore our latest stories and products. Click the info signs to learn more.' }),
      objects: [
        spawn(7),
        obj('text', { name: 'Headline', text: 'Welcome to PenGame', color: '#ffc21a', position: [0, 3.2, -4], scale: [3, 3, 3] }),
        obj('pedestal', { name: 'Pedestal left', color: '#2a2f3a', position: [-3, 0, -1] }),
        obj('box', { name: 'Product left', color: '#ffc21a', position: [-3, 0.9, -1], scale: [0.6, 0.6, 0.6], spin: true }),
        obj('info', { name: 'Info left', text: 'Product one', info: 'Tell visitors about this product.', color: '#5eead4', position: [-3, 0, 0.2] }),
        obj('pedestal', { name: 'Pedestal right', color: '#2a2f3a', position: [3, 0, -1] }),
        obj('sphere', { name: 'Product right', color: '#5eead4', position: [3, 0.9, -1], scale: [0.6, 0.6, 0.6], spin: true }),
        obj('info', { name: 'Info right', text: 'Product two', info: 'Tell visitors about this product.', color: '#5eead4', position: [3, 0, 0.2] }),
        obj('portal', { name: 'Website portal', text: 'Visit our website', link: 'https://example.com', color: '#a855f7', position: [0, 0, -5] }),
        obj('light', { name: 'Glow', color: '#ffc21a', position: [0, 0, -2] }),
      ],
    }),
  },
  {
    id: 'gallery',
    kind: 'site',
    name: 'Book & art gallery',
    description: 'Picture walls for book covers or artwork, each with a buy or read link.',
    make: () => ({
      ...base('site', 'Gallery', 'studio', { intro: 'Walk the gallery. Click a picture to learn more.' }),
      objects: [
        spawn(6),
        obj('wall', { name: 'Back wall', color: '#e8e2d9', position: [0, 0, -5] }),
        obj('image', { name: 'Picture 1', position: [-1.6, 1.1, -4.85], action: 'info', info: 'Add a cover or artwork in the panel on the right.' }),
        obj('image', { name: 'Picture 2', position: [1.6, 1.1, -4.85], action: 'info', info: 'Add a cover or artwork in the panel on the right.' }),
        obj('button', { name: 'Buy button', text: 'Get the book', link: 'https://example.com', color: '#16a34a', position: [0, 0, -3.5] }),
        obj('text', { name: 'Title', text: 'Featured Titles', color: '#ffffff', position: [0, 3.4, -4.8], scale: [2.5, 2.5, 2.5] }),
      ],
    }),
  },
  {
    id: 'collect',
    kind: 'game',
    name: 'Collect the stars',
    description: 'Find every gem before the timer runs out.',
    make: () => ({
      ...base('game', 'Collect the Stars', 'night', {
        intro: 'Find all the gems before time runs out!',
        game: { mode: 'collect', time_limit: 60, item_label: 'Gems', win_text: 'You found them all!', lose_text: "Time's up! Try again." },
      }),
      objects: [
        spawn(0),
        ...[[-6, -6], [5, -8], [9, 2], [-9, 4], [0, -12], [-3, 8], [7, 9], [-11, -9]].map(([x, z], i) =>
          obj('collectible', { name: `Gem ${i + 1}`, color: i % 2 ? '#5eead4' : '#ffc21a', position: [x, 0, z], bob: true })),
        obj('box', { name: 'Crate', color: '#8b5a2b', position: [-4, 0, -3] }),
        obj('cylinder', { name: 'Pillar', color: '#4b5563', position: [4, 0, 4], scale: [0.6, 2.5, 0.6] }),
      ],
    }),
  },
  {
    id: 'targets',
    kind: 'game',
    name: 'Target practice',
    description: 'Hit as many targets as you can in 45 seconds.',
    make: () => ({
      ...base('game', 'Target Practice', 'day', {
        intro: 'Click (or point and pull the trigger in VR) to hit the targets. They jump to a new spot each time!',
        game: { mode: 'targets', time_limit: 45, area: 7, win_text: 'Nice shooting!' },
      }),
      objects: [
        spawn(4),
        obj('target', { name: 'Target 1', color: '#ef4444', position: [-3, 0, -5] }),
        obj('target', { name: 'Target 2', color: '#ef4444', position: [0, 0, -7] }),
        obj('target', { name: 'Target 3', color: '#ef4444', position: [3, 0, -5] }),
      ],
    }),
  },
  {
    id: 'quiz',
    kind: 'game',
    name: 'Quiz trail',
    description: 'Question boards with answer buttons. Great for classrooms.',
    make: () => ({
      ...base('game', 'Quiz Trail', 'sunset', {
        intro: 'Read each question and pick the right answer.',
        game: { mode: 'quiz', win_text: 'Quiz complete!' },
      }),
      objects: [
        spawn(5),
        obj('text', { name: 'Question 1', text: 'What is 6 × 7?', panel: true, color: '#ffffff', position: [-3, 2.2, -2], scale: [2, 2, 2] }),
        obj('answer', { name: 'Q1 answer A', text: '42', correct: true, group: 'q1', color: '#3b82f6', position: [-4.3, 0, -2] }),
        obj('answer', { name: 'Q1 answer B', text: '36', group: 'q1', color: '#3b82f6', position: [-3, 0, -2] }),
        obj('answer', { name: 'Q1 answer C', text: '48', group: 'q1', color: '#3b82f6', position: [-1.7, 0, -2] }),
        obj('text', { name: 'Question 2', text: 'Which planet is red?', panel: true, color: '#ffffff', position: [3, 2.2, -2], scale: [2, 2, 2] }),
        obj('answer', { name: 'Q2 answer A', text: 'Venus', group: 'q2', color: '#3b82f6', position: [1.7, 0, -2] }),
        obj('answer', { name: 'Q2 answer B', text: 'Mars', correct: true, group: 'q2', color: '#3b82f6', position: [3, 0, -2] }),
        obj('answer', { name: 'Q2 answer C', text: 'Jupiter', group: 'q2', color: '#3b82f6', position: [4.3, 0, -2] }),
      ],
    }),
  },
  {
    id: 'product',
    kind: 'app',
    name: 'Product viewer',
    description: 'One hero product on a turntable with hotspots and a buy button. Works in AR on a table.',
    make: () => ({
      ...base('app', 'Product Viewer', 'studio', { intro: 'Walk around the product. Tap the info signs for details.' }),
      objects: [
        spawn(3.5),
        obj('pedestal', { name: 'Turntable', color: '#1f2937', position: [0, 0, 0], scale: [1.4, 1, 1.4] }),
        obj('box', { name: 'Product', color: '#ffc21a', position: [0, 0.9, 0], scale: [0.7, 0.7, 0.7], spin: true }),
        obj('info', { name: 'Feature 1', text: 'Feature', info: 'Describe a key feature.', color: '#5eead4', position: [-1.4, 0, 0.6] }),
        obj('info', { name: 'Feature 2', text: 'Feature', info: 'Describe another feature.', color: '#5eead4', position: [1.4, 0, 0.6] }),
        obj('button', { name: 'Buy', text: 'Buy now', link: 'https://example.com', color: '#16a34a', position: [0, 0, 1.6] }),
      ],
    }),
  },
  {
    id: 'booth',
    kind: 'app',
    name: 'Trade-show booth',
    description: 'Virtual booth with a logo wall, video screen, brochure link and spinning product.',
    make: () => ({
      ...base('app', 'Virtual Booth', 'studio', { intro: 'Welcome to our booth! Watch the video and grab our brochure.' }),
      objects: [
        spawn(5),
        obj('wall', { name: 'Booth wall', color: '#111827', position: [0, 0, -3], scale: [1.6, 1.1, 1] }),
        obj('text', { name: 'Logo text', text: 'YOUR BRAND', color: '#ffc21a', position: [0, 3.1, -2.9], scale: [3, 3, 3] }),
        obj('video', { name: 'Video screen', position: [-1.6, 1.1, -2.88] }),
        obj('image', { name: 'Poster', position: [1.8, 1.1, -2.88] }),
        obj('pedestal', { name: 'Counter', color: '#374151', position: [0, 0, -0.5], scale: [2.2, 1.1, 0.9] }),
        obj('sphere', { name: 'Product', color: '#5eead4', position: [0, 1, -0.5], scale: [0.5, 0.5, 0.5], spin: true, bob: true }),
        obj('button', { name: 'Brochure', text: 'Get the brochure', link: 'https://example.com', color: '#ffc21a', position: [2.4, 0, -0.6] }),
        obj('light', { name: 'Spotlight', color: '#ffffff', position: [0, 0, -1] }),
      ],
    }),
  },
];

// Things you can add from the toolbar.
export const ADDABLE = [
  { type: 'model', label: '3D model', group: 'Content' },
  { type: 'image', label: 'Image', group: 'Content' },
  { type: 'video', label: 'Video', group: 'Content' },
  { type: 'text', label: 'Text', group: 'Content' },
  { type: 'box', label: 'Box', group: 'Shapes' },
  { type: 'sphere', label: 'Sphere', group: 'Shapes' },
  { type: 'cylinder', label: 'Cylinder', group: 'Shapes' },
  { type: 'pedestal', label: 'Pedestal', group: 'Shapes' },
  { type: 'wall', label: 'Wall', group: 'Shapes' },
  { type: 'portal', label: 'Portal / link', group: 'Interactive' },
  { type: 'button', label: 'Button', group: 'Interactive' },
  { type: 'info', label: 'Info point', group: 'Interactive' },
  { type: 'collectible', label: 'Collectible gem', group: 'Game' },
  { type: 'target', label: 'Target', group: 'Game' },
  { type: 'answer', label: 'Quiz answer', group: 'Game' },
  { type: 'light', label: 'Light', group: 'Scene' },
];

export function makeObject(type, at = [0, 0, 0]) {
  const defaults = {
    text: { text: 'New text', color: '#ffffff', scale: [2, 2, 2], position: [at[0], 1.5, at[2]] },
    portal: { text: 'Portal', link: 'https://example.com', color: '#a855f7' },
    button: { text: 'Click me', link: 'https://example.com', color: '#16a34a' },
    info: { text: 'Info', info: 'Write what visitors should read here.', color: '#5eead4' },
    collectible: { color: '#ffc21a', bob: true },
    target: { color: '#ef4444' },
    answer: { text: 'Answer', group: 'q1', color: '#3b82f6' },
    image: { position: [at[0], 1, at[2]] },
    video: { position: [at[0], 1, at[2]] },
    light: { color: '#ffffff', intensity: 1 },
  }[type] || { color: '#ffc21a' };
  return obj(type, { name: ADDABLE.find((a) => a.type === type)?.label || type, position: at, ...defaults });
}
