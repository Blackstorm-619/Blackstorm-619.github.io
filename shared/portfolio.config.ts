import type { PortfolioConfig } from './types.ts'

// Edit this file to change what the site says. Content is taken from the GitHub profile README
// (github.com/Blackstorm-619/Blackstorm-619).
// After changing featuredRepos, run `npm run fetch-repos` (or `npm run build`) to refresh the data.

const config: PortfolioConfig = {
  githubUser: 'Blackstorm-619',

  name: 'Annant Pathak',
  title: 'Pre-final year B.Tech student at IIT Hyderabad',
  tagline:
    'Aspiring software engineer. I build software from the ground up, from graph algorithms in C++ to transformer architectures and backend APIs in Python.',

  // Shown as a "Resume" button in the hero when set.
  resumeUrl: '/resume.pdf', // file lives in web/public/resume.pdf

  about: [
    "I'm a pre-final year B.Tech student at IIT Hyderabad who likes to understand things by building them myself, whether that's a ranking engine, a pathfinding visualizer or a GPT-style language model.",
    "Right now I'm learning system design and distributed systems, solving DSA problems in C++ on LeetCode and GeeksforGeeks, digging into LLM internals by implementing transformers, and building backend services with FastAPI.",
    "I'm open to software engineering internships and roles.",
  ],

  skills: [
    { group: 'Languages', items: ['C++', 'Python', 'C', 'SQL'] },
    { group: 'ML & data', items: ['PyTorch', 'scikit-learn', 'Pandas', 'NumPy'] },
    { group: 'Backend', items: ['FastAPI', 'Flask', 'Crow', 'SQLite'] },
    { group: 'Tools & libraries', items: ['Docker', 'Git', 'Linux', 'SFML'] },
  ],

  // Experience: one full-screen slide each, in this order. Roles, positions and achievements from
  // the resume; the JEE slide from the owner. Keep bullets short: one slide is shown at a time.
  // shortTitle: timeline label on narrow screens. A bullet can link: { text, url }.
  experience: [
    {
      role: 'UG Research Assistant (ML)',
      shortTitle: 'Research',
      org: 'Chemistry Department, IIT Hyderabad',
      start: 'Aug 2025',
      end: 'Dec 2025',
      highlights: [
        'Built datasets of chemical structures (MOFs, COFs) for computational modeling.',
        'Data preprocessing, regression modeling and visualization in Python: Pandas, NumPy, Seaborn, scikit-learn.',
      ],
    },
    {
      role: 'Marketing Lead',
      shortTitle: 'Tayog',
      org: 'Tayog',
      start: 'Jun 2025',
      end: 'Dec 2025',
      highlights: [
        'Grew signups from 100–200 to 1000+ in 3 months, across 15+ colleges.',
        'Top 5 in a startup pitch competition, validating product-market fit.',
        'Recruited and led 5–15 ambassadors across IITs, NITs and IISERs for multi-campus outreach.',
      ],
    },
    {
      role: 'Positions of Responsibility',
      shortTitle: 'PoRs',
      highlights: [
        'Web Dev Head · Alumni Cell',
        'Head · Blockspace, the Blockchain Club',
        'Core member · Blockspace, the Blockchain Club',
        'Coordinator · OCS, the Career Cell',
        'Coordinator · Cultural Council',
      ],
    },
    {
      role: 'Achievements',
      shortTitle: 'Wins',
      highlights: [
        {
          text: 'MotiveVerse AI Hackathon, 2nd place: an LLM-powered video query system using Claude (AWS Bedrock) for video metadata extraction.',
          url: 'https://github.com/Blackstorm-619/Motiverse_video_query',
        },
        {
          text: '300+ DSA problems solved, on platforms including LeetCode and GeeksforGeeks.',
          url: 'https://leetcode.com/u/Blackstorm__007/',
        },
      ],
    },
    {
      role: 'JEE Main & Advanced 2024',
      shortTitle: "JEE '24",
      label: 'Drop year',
      start: '2022',
      end: '2024',
      highlights: ['JEE Main: 99.6 percentile (5.7k rank).', 'JEE Advanced: 8.1k rank.'],
    },
  ],

  // Interests (decisions/0020, 0022). Every media field is optional; until it's set, a styled
  // placeholder is drawn. Put image files in web/public/ and write their site-root path:
  //   cover:   web/public/interests/music/<name>.webp   -> cover: '/interests/music/<name>.webp'   (square)
  //   poster:  web/public/interests/<group>/<name>.webp -> poster: '/interests/movies/<name>.webp' (2:3)
  //   avatar:  web/public/interests/sports/<name>.webp  -> avatar: '/interests/sports/<name>.webp' (transparent)
  // spotifyUrl: a track link from Spotify's Share menu (https://open.spotify.com/track/...).
  // Add `note: '...'` to a poster or Sports item for a one-line comment (songs have none: decisions/0022).
  interests: [
    {
      group: 'Music',
      layout: 'music',
      items: [
        {
          title: 'Water Fountain',
          cover: '/interests/music/water-fountain.webp',
          spotifyUrl: 'https://open.spotify.com/track/4IhKLu7Vk3j2TLmnFPl6To?si=682d0a9da0734a93',
        },
        {
          title: 'Thanks a Lot',
          cover: '/interests/music/thanks-a-lot.webp',
          spotifyUrl: 'https://open.spotify.com/track/3xppgNwnZPlAPttrWLzr1s?si=e1638f28287a4920',
        },
        {
          title: 'Mishri',
          cover: '/interests/music/mishri.webp',
          spotifyUrl: 'https://open.spotify.com/track/6P1pBAEUoHwRMToeVoTPrg?si=7c0ad66b25a24ef2',
        },
        {
          title: 'For a Reason',
          cover: '/interests/music/for-a-reason.webp',
          spotifyUrl: 'https://open.spotify.com/track/0cYohCh24y1aMjJmcS9RBl?si=b2c44a4d75bf4699',
        },
        {
          title: 'Paro',
          cover: '/interests/music/paro.webp',
          spotifyUrl: 'https://open.spotify.com/track/5ByLpy1feHoHXoM4IC4BvW?si=e3e688a9e45f473d',
        },
        {
          title: 'Afsos',
          cover: '/interests/music/afsos.webp',
          spotifyUrl: 'https://open.spotify.com/track/4Qm7r3ImER8S2Ori1gLMAf?si=0ade4dc8ed9a4c69',
        },
        {
          title: 'Maine Tere Hi Bharose',
          cover: '/interests/music/maine-tere-hi-bharose.webp',
          spotifyUrl: 'https://open.spotify.com/track/5TtvunSnujYjeu4v9zGqss?si=35c30b93d9a948d9',
        },
        {
          title: 'Aashiyan',
          cover: '/interests/music/aashiyan.webp',
          spotifyUrl: 'https://open.spotify.com/track/7ttlemwytO21npSmLKqTBg?si=8a74da8902d741b2',
        },
        {
          title: 'Happy Hour',
          cover: '/interests/music/happy-hour.webp',
          spotifyUrl: 'https://open.spotify.com/track/4W822PczAPFY1na9M61Yp3?si=ffb18cd37cfd415a',
        },
        {
          title: 'Us Mod Se Shuroo Karen',
          cover: '/interests/music/us-mod-se-shuroo-karen.webp',
          spotifyUrl: 'https://open.spotify.com/track/6RrGFweUMfgRQ2xwnV1a8Y?si=2a74027533434602',
        },
      ],
    },
    {
      group: 'Movies',
      layout: 'posters',
      items: [
        { title: 'Avengers: Infinity War', poster: '/interests/movies/avengers-infinity-war.webp' },
        { title: 'The Amazing Spider-Man', poster: '/interests/movies/the-amazing-spider-man.webp' },
        { title: 'The Pursuit of Happyness', poster: '/interests/movies/the-pursuit-of-happyness.webp' },
        { title: 'The Chronicles of Narnia', poster: '/interests/movies/the-chronicles-of-narnia.webp' },
        { title: '12th Fail', poster: '/interests/movies/12th-fail.webp' },
      ],
    },
    {
      group: 'Anime',
      layout: 'posters',
      items: [
        { title: 'Attack on Titan', poster: '/interests/anime/attack-on-titan.webp' },
        { title: 'Naruto', poster: '/interests/anime/naruto.webp' },
        { title: 'The Seven Deadly Sins', poster: '/interests/anime/the-seven-deadly-sins.webp' },
        { title: 'Vinland Saga', poster: '/interests/anime/vinland-saga.webp' },
        { title: 'Dragon Ball Z', poster: '/interests/anime/dragon-ball-z.webp' },
        { title: 'Black Clover', poster: '/interests/anime/black-clover.webp' },
      ],
    },
    {
      group: 'Games',
      layout: 'posters',
      items: [
        { title: 'FIFA', poster: '/interests/games/fifa.webp' },
        { title: 'Clash Royale', poster: '/interests/games/clash-royale.webp' },
        { title: 'GTA V', poster: '/interests/games/gta-v.webp' },
        { title: "Assassin's Creed Odyssey", poster: '/interests/games/assassins-creed-odyssey.webp' },
      ],
    },
    {
      group: 'Sports Personalities',
      layout: 'figurines',
      items: [
        // jersey: a stylised kit for the placeholder (colours and cut only, no logos). Replaced by `avatar` when set.
        {
          title: 'Virat Kohli',
          nickname: 'King Kohli',
          number: '18',
          jersey: { cut: 'tee', collar: 'crew', body: '#1f4fd8', trim: '#ff9933', number: '#ffffff' },
        },
        {
          title: 'Cristiano Ronaldo',
          nickname: 'CR7',
          number: '7',
          jersey: { cut: 'tee', collar: 'v', body: '#b3121f', trim: '#0f7a44', number: '#f6c945' },
        },
        {
          title: 'Kobe Bryant',
          nickname: 'Black Mamba',
          number: '24',
          jersey: {
            cut: 'tank',
            body: '#fdb927',
            trim: '#552583',
            number: '#552583',
            numberOutline: '#ffffff',
          },
        },
        {
          title: 'AB de Villiers',
          nickname: 'Mr. 360',
          number: '17',
          jersey: {
            cut: 'tee',
            collar: 'crew',
            body: '#d4161f',
            shoulders: '#111111',
            trim: '#c9a227',
            number: '#d9b44a',
          },
        },
      ],
    },
  ],

  contact: [
    { label: 'Email', url: 'mailto:annantpathak@gmail.com' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/annant-pathak' },
    { label: 'GitHub', url: 'https://github.com/Blackstorm-619' },
    { label: 'LeetCode', url: 'https://leetcode.com/u/Blackstorm__007/' },
  ],

  // Shown in this order. The first three match the "Featured Projects" in the profile README.
  //
  // caseStudy (decisions/0020): text from the resume; a missing section shows "Coming soon".
  // preview / diagram: files in web/public/, as site-root paths. To make a diagram, write
  // web/diagrams/<name>.mmd and run, in web/:
  //   npx @mermaid-js/mermaid-cli -i diagrams/<name>.mmd -o public/diagrams/<name>.svg -b transparent
  // then set diagram: { src: '/diagrams/<name>.svg', alt: '...' }.
  featuredRepos: [
    {
      name: 'LLM_from_scratch_solo',
      title: 'LLM From Scratch',
      description:
        'A GPT-style language model built from first principles in Python and PyTorch: tokenization, multi-head self-attention, transformer blocks and a full pretraining loop.',
      caseStudy: {
        hook: 'A GPT-2 style decoder-only transformer built from scratch in PyTorch, covering the complete ML pipeline.',
        architecture:
          'Reusable PyTorch modules (MultiHeadAttention, TransformerBlock, GPTModel) with proper abstractions, implementing tokenization, causal multi-head self-attention and feedforward networks.',
        outcome:
          'Trained on a custom text corpus with a full pretraining loop (loss computation, optimization, gradient updates), then fine-tuned on instruction-following tasks, with sampling-based text generation.',
        stack: ['Python', 'PyTorch'],
      },
    },
    {
      name: 'feedrank',
      title: 'FeedRank',
      caseStudy: {
        hook: 'A production-grade social feed ranking system built with C++, SQLite and the Crow REST framework.',
        hardPart:
          'Ranking the feed fast: a Max Heap-based ranking algorithm runs in O(n log k) time instead of O(n log n) for a full sort.',
        architecture:
          'A Crow REST API over a normalized SQLite schema, using prepared statements to prevent SQL injection, containerized with Docker multi-stage builds for efficient cloud deployment.',
        tradeOff: 'Like and comment counts are deliberately denormalized to optimize reads.',
        outcome: 'The heap-based ranking improved system throughput by 10×.',
        stack: ['C++', 'Crow', 'SQLite', 'Docker'],
      },
    },
    {
      name: 'pathfinding-visualizer',
      title: 'Pathfinding Visualizer',
      caseStudy: {
        hook: 'An interactive C++ and SFML visualizer that compares Dijkstra, BFS, DFS and A* step by step in real time.',
        architecture:
          'Customizable grid sizes and adjustable animation speed, plus a maze manager with interactive obstacle placement, save and load of maze templates to files, and dynamic path rendering.',
        stack: ['C++', 'SFML'],
      },
    },
    { name: 'Motiverse_video_query' },
    {
      name: 'flask-ecommerce-app',
      title: 'E-Commerce Platform',
      description:
        'Full-stack e-commerce app in Flask: accounts, product pages, cart, checkout and reviews, with SQLAlchemy and SQLite.',
      caseStudy: {
        hook: 'A full-stack e-commerce platform with user authentication, cart management, order history and profile pages.',
        hardPart:
          'Secure payments: the Razorpay payment gateway, with client-side checkout and server-side payment verification through webhook and API routes.',
        architecture:
          'Flask, SQLAlchemy and SQLite, with CSRF-protected forms via Flask-WTF, and a custom dark-themed responsive UI in Bootstrap 4 with an Amazon-style dual purchase flow.',
        stack: ['Python', 'Flask', 'SQLAlchemy', 'SQLite', 'Razorpay', 'Bootstrap'],
      },
    },
    { name: 'Chatbots-', description: 'A collection of chatbot projects in Python.' },
  ],
}

export default config
