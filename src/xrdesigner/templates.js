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

// Helpers for laying things out in rings and rows.
const ring = (n, radius, fn, start = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = start + (i / n) * Math.PI * 2;
    return fn(Math.sin(a) * radius, -Math.cos(a) * radius, (a * 180) / Math.PI, i);
  });
const row = (n, gap, fn) => Array.from({ length: n }, (_, i) => fn((i - (n - 1) / 2) * gap, i));

export const TEMPLATES = [
  {
    id: 'blank',
    kind: 'site',
    name: 'Blank space',
    description: 'A clean studio floor with soft light, ready for anything.',
    make: () => ({
      ...base('site', 'My experience', 'studio'),
      objects: [
        spawn(7),
        obj('platform', { name: 'Stage', color: '#232838', position: [0, 0, 0] }),
        obj('spotlight', { name: 'Key light', color: '#ffffff', position: [0, 0, 0] }),
      ],
    }),
  },
  {
    id: 'showroom',
    kind: 'site',
    name: 'Brand showroom',
    description: 'A neon-lit hall: a hero product on a stage, four pedestals with info points, and an arch to your website.',
    make: () => ({
      ...base('site', 'PenGame Showroom', 'neon', { intro: 'Walk the showroom. Click the info signs to learn about each product, then step through the arch to visit the website.' }),
      env: { preset: 'neon', size: 24 },
      objects: [
        spawn(9),
        obj('neon', { name: 'Brand sign', text: 'PENGAME', color: '#ff4fd8', position: [0, 4.2, -6.8], scale: [2.2, 2.2, 2.2] }),
        obj('wall', { name: 'Back wall', color: '#140c22', position: [0, 0, -7], scale: [3, 1.6, 1] }),
        obj('platform', { name: 'Hero stage', color: '#1d1530', glow: '#ff4fd8', position: [0, 0, -2.5] }),
        obj('model', { name: 'Hero product (choose your model)', color: '#ffb547', position: [0, 0.2, -2.5], scale: [1.6, 1.6, 1.6], spin: true }),
        obj('spotlight', { name: 'Hero spotlight', color: '#ffd9a8', intensity: 1.4, position: [0, 0, -2.5] }),
        ...[[-4.5, 0.5], [-4.5, 3.8], [4.5, 0.5], [4.5, 3.8]].flatMap(([x, z], i) => [
          obj('pedestal', { name: `Pedestal ${i + 1}`, color: '#241a3a', position: [x, 0, z - 2] }),
          obj('model', { name: `Product ${i + 1} (choose your model)`, color: ['#5be3f0', '#8b7cff', '#ff7ad9', '#ffb547'][i], position: [x, 0.9, z - 2], scale: [0.7, 0.7, 0.7], spin: true }),
          obj('info', { name: `Info ${i + 1}`, text: `Product ${i + 1}`, info: 'Describe this product: what it is, who it is for, and the price.', color: '#5be3f0', position: [x + (x < 0 ? 1 : -1), 0, z - 1.4] }),
        ]),
        obj('arch', { name: 'Website arch', color: '#2a2140', glow: '#5be3f0', position: [0, 0, -6.2] }),
        obj('portal', { name: 'Website portal', text: 'Visit our website', link: 'https://example.com', color: '#5be3f0', position: [0, 0, -6.15], scale: [1.05, 1.05, 1.05] }),
        ...[-4.5, 4.5].map((x, i) => obj('spotlight', { name: `Pedestal light ${i + 1}`, color: '#c9b8ff', intensity: 0.9, position: [x, 0, 0] })),
        ...row(2, 13, (x) => obj('plant', { name: 'Plant', color: '#2f9e6b', potColor: '#1d1530', position: [x, 0, -6] })),
      ],
    }),
  },
  {
    id: 'gallery',
    kind: 'site',
    name: 'Book & art gallery',
    description: 'A bright gallery with framed covers on three walls, bookshelves, benches and a "Get the book" counter.',
    make: () => ({
      ...base('site', 'The Gallery', 'gallery', { intro: 'Stroll the gallery. Click any frame to read about the book or artwork.' }),
      env: { preset: 'gallery', size: 20 },
      objects: [
        spawn(6.5),
        obj('wall', { name: 'Back wall', color: '#f3efe9', position: [0, 0, -6], scale: [3.2, 1.3, 1] }),
        obj('wall', { name: 'Left wall', color: '#f3efe9', position: [-6.3, 0, -1], rotation: [0, 90, 0], scale: [2.6, 1.3, 1] }),
        obj('wall', { name: 'Right wall', color: '#f3efe9', position: [6.3, 0, -1], rotation: [0, -90, 0], scale: [2.6, 1.3, 1] }),
        ...row(3, 3.2, (x, i) => obj('frame', { name: `Cover ${i + 1} (choose a picture)`, color: '#2b2b2b', text: `Title ${i + 1}`, action: 'info', info: 'Tell readers about this book, then add a link to buy or read it.', position: [x, 0, -5.88] })),
        ...row(2, 3.6, (z, i) => obj('frame', { name: `Left art ${i + 1}`, color: '#b08d57', action: 'info', info: 'Artwork details.', position: [-6.18, 0, z - 1], rotation: [0, 90, 0] })),
        ...row(2, 3.6, (z, i) => obj('frame', { name: `Right art ${i + 1}`, color: '#b08d57', action: 'info', info: 'Artwork details.', position: [6.18, 0, z - 1], rotation: [0, -90, 0] })),
        obj('shelf', { name: 'Bookshelf left', color: '#7a5434', position: [-4.5, 0, -5.6] }),
        obj('shelf', { name: 'Bookshelf right', color: '#7a5434', position: [4.5, 0, -5.6] }),
        obj('bench', { name: 'Bench', color: '#3b3b44', position: [0, 0, -1.5] }),
        obj('rug', { name: 'Rug', color: '#9b4d3c', position: [0, 0, -1.5], scale: [1.6, 1, 1.1] }),
        obj('counter', { name: 'Book counter', color: '#2b2b2b', glow: '#ffb547', position: [0, 0, 2.2] }),
        obj('button', { name: 'Get the book', text: 'Get the book', link: 'https://example.com', color: '#16a34a', position: [0, 0.15, 2.25] }),
        ...[[-5, 4], [5, 4]].map(([x, z]) => obj('plant', { name: 'Plant', color: '#3f8f4f', position: [x, 0, z] })),
      ],
    }),
  },
  {
    id: 'collect',
    kind: 'game',
    name: 'Collect the stars',
    description: 'A starlit garden maze of trees and ruins. Find all 10 gems before the 90-second timer runs out.',
    make: () => ({
      ...base('game', 'Collect the Stars', 'night', {
        intro: 'Ten gems are hidden among the trees and ruins. Find them all before time runs out!',
        game: { mode: 'collect', time_limit: 90, item_label: 'Gems', win_text: 'You found every gem!', lose_text: "Time's up! Try again." },
      }),
      env: { preset: 'night', size: 30, floorStyle: 'grass', floor: '#24402c', fog: true },
      objects: [
        spawn(0),
        obj('platform', { name: 'Start circle', color: '#1c2340', glow: '#5be3f0', position: [0, 0, 0], scale: [0.6, 1, 0.6] }),
        ...ring(10, 11, (x, z, a, i) => obj('collectible', { name: `Gem ${i + 1}`, color: i % 2 ? '#5be3f0' : '#ffb547', position: [x * (0.7 + (i % 3) * 0.2), 0, z * (0.7 + (i % 3) * 0.2)], bob: true })),
        ...ring(14, 15, (x, z, a, i) => obj('tree', { name: `Tree ${i + 1}`, color: i % 2 ? '#2f6f47' : '#3b8556', position: [x, 0, z], scale: [1.2, 1.2 + (i % 3) * 0.2, 1.2] })),
        ...ring(6, 6.5, (x, z, a, i) => obj('column', { name: `Ruin ${i + 1}`, color: '#8c8aa0', position: [x, 0, z], scale: [1, 0.5 + (i % 3) * 0.35, 1] }), 0.3),
        obj('arch', { name: 'Ruined arch', color: '#7d7b90', glow: '#ffb547', position: [0, 0, -9] }),
        ...ring(4, 3, (x, z, a, i) => obj('light', { name: `Lantern ${i + 1}`, color: '#ffcf7a', intensity: 0.8, position: [x, 0, z] }), 0.8),
      ],
    }),
  },
  {
    id: 'targets',
    kind: 'game',
    name: 'Target practice',
    description: 'A sunny shooting range with lanes and barriers. Hit as many jumping targets as you can in 45 seconds.',
    make: () => ({
      ...base('game', 'Target Practice', 'day', {
        intro: 'Click the targets (or point and pull the trigger in VR). Each one jumps to a new spot when hit!',
        game: { mode: 'targets', time_limit: 45, area: 7, win_text: 'Nice shooting!' },
      }),
      env: { preset: 'day', size: 26, floorStyle: 'sand', floor: '#d8c49a' },
      objects: [
        spawn(5.2),
        obj('counter', { name: 'Shooting bench', color: '#5b4632', glow: '#ff5a5a', position: [0, 0, 4.2], scale: [1.3, 0.85, 0.6] }),
        ...row(5, 3.2, (x, i) => obj('wall', { name: `Lane divider ${i + 1}`, color: '#efe6d2', position: [x, 0, -6], rotation: [0, 90, 0], scale: [1.4, 0.35, 0.6] })),
        obj('wall', { name: 'Backstop', color: '#8a6b4a', position: [0, 0, -11], scale: [3.4, 1.1, 1] }),
        obj('banner', { name: 'Score banner', text: 'TARGET RANGE', color: '#e4572e', position: [-6, 0, -9] }),
        obj('banner', { name: 'Score banner 2', text: '45 SECONDS', color: '#2e86e4', position: [6, 0, -9] }),
        ...row(3, 3.2, (x, i) => obj('target', { name: `Target ${i + 1}`, color: '#e4572e', position: [x, 0, -6 - (i % 2) * 2] })),
        ...[[-9, -4], [9, -4], [-9, 2], [9, 2]].map(([x, z], i) => obj('tree', { name: `Tree ${i + 1}`, color: '#4a8f3c', position: [x, 0, z] })),
      ],
    }),
  },
  {
    id: 'quiz',
    kind: 'game',
    name: 'Quiz trail',
    description: 'A sunset path of three question stations, each with three answer pads. Great for classrooms.',
    make: () => ({
      ...base('game', 'Quiz Trail', 'sunset', {
        intro: 'Follow the trail. At each station, read the question and click the answer you think is right.',
        game: { mode: 'quiz', win_text: 'Trail complete! Great thinking.' },
      }),
      env: { preset: 'sunset', size: 26, floorStyle: 'sand' },
      objects: [
        spawn(7),
        ...[
          ['What is 6 × 7?', ['42', '36', '48'], 0],
          ['Which planet is red?', ['Venus', 'Mars', 'Jupiter'], 1],
          ['How many sides does a hexagon have?', ['5', '8', '6'], 2],
        ].flatMap(([q, answers, correct], s) => {
          const z = 2 - s * 5.5;
          const x = s % 2 ? 2.5 : -2.5;
          const g = `q${s + 1}`;
          return [
            obj('rug', { name: `Station ${s + 1} mat`, color: '#7b4b94', position: [x, 0, z], scale: [1.4, 1, 1] }),
            obj('text', { name: `Question ${s + 1}`, text: q, panel: true, color: '#ffffff', position: [x, 2.1, z - 1.2], scale: [1.8, 1.8, 1.8] }),
            ...answers.map((a, i) => obj('answer', { name: `Q${s + 1} answer ${'ABC'[i]}`, text: a, group: g, correct: i === correct, color: '#3b6fe0', position: [x + (i - 1) * 1.35, 0, z - 0.6] })),
            obj('column', { name: `Station ${s + 1} post`, color: '#d7b98a', position: [x - 2.4, 0, z - 1.2], scale: [0.6, 0.7, 0.6] }),
          ];
        }),
        ...row(6, 4, (x, i) => obj('tree', { name: `Palm ${i + 1}`, color: '#4f8a3a', position: [x, 0, -16] })),
        obj('neon', { name: 'Finish sign', text: 'FINISH', color: '#ffb547', position: [0, 3, -14] }),
      ],
    }),
  },
  {
    id: 'product',
    kind: 'app',
    name: 'Product viewer',
    description: 'A museum-style display: your product on a lit turntable with feature hotspots and a buy button. Works in AR on a table.',
    make: () => ({
      ...base('app', 'Product Viewer', 'studio', { intro: 'Walk around the product. Tap the info signs for details, then tap Buy now.' }),
      env: { preset: 'studio', size: 16 },
      objects: [
        spawn(4),
        obj('platform', { name: 'Turntable', color: '#1f2433', glow: '#8b7cff', position: [0, 0, 0], scale: [0.7, 1, 0.7] }),
        obj('pedestal', { name: 'Plinth', color: '#e9e7e2', position: [0, 0.2, 0], scale: [1.1, 1, 1.1] }),
        obj('model', { name: 'Your product (choose your model)', color: '#ffb547', position: [0, 1.1, 0], scale: [1.1, 1.1, 1.1], spin: true }),
        obj('spotlight', { name: 'Top light', color: '#ffffff', intensity: 1.6, position: [0, 0, 0] }),
        obj('info', { name: 'Feature 1', text: 'Feature one', info: 'Describe a key feature.', color: '#5be3f0', position: [-1.5, 0, 0.8] }),
        obj('info', { name: 'Feature 2', text: 'Feature two', info: 'Describe another feature.', color: '#5be3f0', position: [1.5, 0, 0.8] }),
        obj('info', { name: 'Feature 3', text: 'Materials', info: 'What it is made of, sizes and colours.', color: '#5be3f0', position: [0, 0, -1.6] }),
        obj('button', { name: 'Buy', text: 'Buy now', link: 'https://example.com', color: '#16a34a', position: [0, 0, 1.9] }),
        obj('text', { name: 'Price', text: '$49', color: '#ffffff', position: [0, 2.6, 0], scale: [1.6, 1.6, 1.6] }),
      ],
    }),
  },
  {
    id: 'booth',
    kind: 'app',
    name: 'Trade-show booth',
    description: 'A full booth: neon logo, video wall, poster frames, banners, a welcome counter with a brochure button and a product on a stage.',
    make: () => ({
      ...base('app', 'Virtual Booth', 'studio', { intro: 'Welcome to our booth! Watch the video, look around, and grab our brochure at the counter.' }),
      env: { preset: 'studio', size: 18, floorStyle: 'tiles', floor: '#3a3f52' },
      objects: [
        spawn(6),
        obj('rug', { name: 'Booth carpet', color: '#3a2d6b', position: [0, 0, -1], scale: [2.4, 1, 1.7] }),
        obj('wall', { name: 'Back wall', color: '#121521', position: [0, 0, -4], scale: [1.9, 1.25, 1] }),
        obj('neon', { name: 'Logo', text: 'YOUR BRAND', color: '#ffb547', position: [0, 3.15, -3.9], scale: [1.7, 1.7, 1.7] }),
        obj('screen', { name: 'Video wall (choose a video)', position: [0, 0.1, -3.85], stand: false }),
        obj('frame', { name: 'Poster left (choose a picture)', color: '#ffb547', position: [-2.6, 0, -3.88] }),
        obj('frame', { name: 'Poster right (choose a picture)', color: '#ffb547', position: [2.6, 0, -3.88] }),
        obj('banner', { name: 'Banner left', text: 'NEW', color: '#8b7cff', position: [-4.3, 0, -2.2] }),
        obj('banner', { name: 'Banner right', text: 'DEMO', color: '#ff4fd8', position: [4.3, 0, -2.2] }),
        obj('counter', { name: 'Welcome counter', color: '#1d2133', glow: '#5be3f0', position: [-1.6, 0, 0.6] }),
        obj('button', { name: 'Brochure', text: 'Get the brochure', link: 'https://example.com', color: '#ffb547', position: [-1.6, 0.15, 0.65] }),
        obj('platform', { name: 'Product stage', color: '#1d2133', glow: '#ff4fd8', position: [2.2, 0, 0.3], scale: [0.5, 1, 0.5] }),
        obj('model', { name: 'Product (choose your model)', color: '#5be3f0', position: [2.2, 0.2, 0.3], spin: true }),
        obj('spotlight', { name: 'Product light', color: '#ffffff', position: [2.2, 0, 0.3] }),
        obj('plant', { name: 'Plant', color: '#2f9e6b', position: [-4.2, 0, 0.8] }),
        obj('plant', { name: 'Plant 2', color: '#2f9e6b', position: [4.2, 0, 0.8] }),
      ],
    }),
  },
];

// Things you can add from the toolbar.
export const ADDABLE = [
  { type: 'model', label: '3D model', group: 'Content' },
  { type: 'frame', label: 'Picture frame', group: 'Content' },
  { type: 'screen', label: 'Video screen', group: 'Content' },
  { type: 'image', label: 'Image', group: 'Content' },
  { type: 'text', label: 'Text', group: 'Content' },
  { type: 'neon', label: 'Neon sign', group: 'Content' },
  { type: 'banner', label: 'Banner', group: 'Content' },
  { type: 'wall', label: 'Wall', group: 'Build' },
  { type: 'column', label: 'Column', group: 'Build' },
  { type: 'arch', label: 'Arch', group: 'Build' },
  { type: 'platform', label: 'Stage', group: 'Build' },
  { type: 'pedestal', label: 'Pedestal', group: 'Build' },
  { type: 'counter', label: 'Counter', group: 'Build' },
  { type: 'shelf', label: 'Bookshelf', group: 'Build' },
  { type: 'bench', label: 'Bench', group: 'Build' },
  { type: 'rug', label: 'Rug', group: 'Build' },
  { type: 'plant', label: 'Plant', group: 'Build' },
  { type: 'tree', label: 'Tree', group: 'Build' },
  { type: 'box', label: 'Box', group: 'Build' },
  { type: 'sphere', label: 'Sphere', group: 'Build' },
  { type: 'portal', label: 'Portal / link', group: 'Interactive' },
  { type: 'button', label: 'Button', group: 'Interactive' },
  { type: 'info', label: 'Info point', group: 'Interactive' },
  { type: 'collectible', label: 'Collectible gem', group: 'Game' },
  { type: 'target', label: 'Target', group: 'Game' },
  { type: 'answer', label: 'Quiz answer', group: 'Game' },
  { type: 'spotlight', label: 'Spotlight', group: 'Light' },
  { type: 'light', label: 'Glow light', group: 'Light' },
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
    spotlight: { color: '#ffffff', intensity: 1 },
    neon: { text: 'OPEN', color: '#ff4fd8', position: [at[0], 2, at[2]] },
    banner: { text: 'Your brand', color: '#8b7cff' },
    frame: { color: '#2b2b2b' },
    screen: {},
    column: { color: '#cfc9bd' },
    arch: { color: '#2a2140', glow: '#5be3f0' },
    platform: { color: '#232838', glow: '#5be3f0' },
    counter: { color: '#1d2133', glow: '#ffb547' },
    shelf: { color: '#7a5434' },
    bench: { color: '#5b4632' },
    rug: { color: '#7b4b94' },
    plant: { color: '#2f9e6b' },
    tree: { color: '#3b8556' },
    wall: { color: '#e8e2d9' },
    model: { color: '#ffb547' },
  }[type] || { color: '#ffc21a' };
  return obj(type, { name: ADDABLE.find((a) => a.type === type)?.label || type, position: at, ...defaults });
}
