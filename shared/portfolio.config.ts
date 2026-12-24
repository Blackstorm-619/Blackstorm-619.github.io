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

  // Text only, no posters (decisions/0020). Add `note: '...'` to any item for a one-line comment.
  interests: [
    { group: 'Music', items: [{ title: 'Water Fountain' }, { title: 'Thanks a Lot' }, { title: 'Mishri' }] },
    {
      group: 'Movies',
      items: [
        { title: 'Avengers: Infinity War' },
        { title: 'The Amazing Spider-Man' },
        { title: 'The Pursuit of Happyness' },
        { title: 'The Chronicles of Narnia' },
        { title: '12th Fail' },
      ],
    },
    {
      group: 'Anime',
      items: [
        { title: 'Attack on Titan (AOT)' },
        { title: 'Naruto' },
        { title: 'The Seven Deadly Sins' },
        { title: 'Vinland Saga' },
        { title: 'Dragon Ball Z (DBZ)' },
      ],
    },
    {
      group: 'Games',
      items: [{ title: 'FIFA' }, { title: 'Clash Royale' }, { title: 'GTA V' }, { title: "Assassin's Creed Odyssey" }],
    },
    {
      group: 'Sports Personalities',
      items: [
        { title: 'Virat Kohli' },
        { title: 'Cristiano Ronaldo' },
        { title: 'Kobe Bryant' },
        { title: 'AB de Villiers (ABD)' },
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
