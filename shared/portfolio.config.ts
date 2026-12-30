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

  // The hero's two supporting lines (approved 2026-12-30); `title` and `tagline` are the fallback.
  heroLines: [
    'Pre-final year B.Tech student at IIT Hyderabad, open to SWE internships.',
    'I build from the ground up: C++ engines, transformers, backend APIs.',
  ],

  // Shown as the "Download résumé" button in the hero when set.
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

  // Shown in this order. The first four match the "Featured Projects" in the profile README.
  //
  // caseStudy (decisions/0020, 0024): text from the project READMEs; a missing section is hidden (0026).
  // preview: a 16:10 WebP in web/public/projects/ (1280x800, quality 82), cropped from the README's screenshots.
  // demo: an MP4 in web/public/projects/ (H.264, about 960px wide, no audio), from the README's demo GIF or video.
  // gallery: more 16:10 WebP screenshots for the drawer's thumbnail strip, cropped like `preview` (decisions/0025).
  // diagram: the README's architecture flowchart, copied to web/diagrams/<name>.mmd and rendered twice, once per theme,
  //   in web/ (PUPPETEER_SKIP_DOWNLOAD=1, with a puppeteer config pointing at the local Chrome via -p):
  //   npx @mermaid-js/mermaid-cli -i diagrams/<name>.mmd -o public/diagrams/<name>-<mode>.svg -b transparent -c diagrams/mermaid.<mode>.json -p <puppeteer.json>
  //   (<mode> is light or dark). Then set diagram: { src: '/diagrams/<name>', alt: '...' }: no extension, because the
  //   drawer appends -light.svg or -dark.svg to match the current theme.
  // Project sheets (decision 0029): after changing any case-study text, result or media below, re-run
  //   node scripts/make-project-sheets.ts   (in web/)
  // and commit the PDFs in web/public/sheets/.
  featuredRepos: [
    {
      name: 'Motiverse_video_query',
      slug: 'motiverse-video-query',
      result: "2nd place at MotiveVerse AI Hackathon 2025, 83.2/90",
      title: 'Motiverse Video Query',
      description:
        'Natural-language search over dashcam video metadata. 2nd place, MotiveVerse AI Hackathon 2025.',
      caseStudy: {
        hook: 'Search dashcam footage in plain English: Claude turns the query into filters, domain rules fix its mistakes, and the UI shows every step.',
        hardPart:
          'The model alone made systematic mistakes. Five domain correction rules fix them: vehicle model aliasing, mapping loss of traction to the right field, traffic signal reclassification, negation handling, and moving a hit vehicle to objects_hit.',
        architecture:
          'Claude on Amazon Bedrock turns each query into a JSON metadata filter. The filter is checked against a schema, corrected, then applied with substring and colour + vehicle-type matching. A FastAPI backend and a Vite + React UI show every step, and an offline parser runs it without AWS.',
        tradeOff:
          'Prompt engineering beat embeddings for this task. Only allowlisted columns reach the model: no driver names, GPS coordinates, timestamps or IDs.',
        outcome:
          '83.2/90 on the hidden test set, up from about 75/90 for Claude alone. The hackathon notebook later became a tested package with 90 backend tests, fixing six bugs along the way.',
        stack: ['Python', 'FastAPI', 'AWS Bedrock', 'React', 'TypeScript'],
        preview: {
          src: '/projects/motiverse-video-query.webp',
          alt: 'Dashcam search for "Vehicle loses traction in desert with clear weather": the query pipeline shows the raw filter, a vehicle-control correction, and the final filter.',
        },
        demo: {
          src: '/projects/motiverse-video-query-demo.mp4',
          alt: 'Demo: an exclusion query, then a query where a correction rule fires.',
        },
        gallery: [
          {
            src: '/projects/motiverse-video-query-exclusion.webp',
            alt: 'Exclusion query "Show t-bone collisions but exclude silver vehicles": the excluded vehicles are shown in rose, and no correction was needed.',
          },
          {
            src: '/projects/motiverse-video-query-search.webp',
            alt: 'The search screen, "What footage are you looking for?", with example queries.',
          },
        ],
        diagram: {
          src: '/diagrams/motiverse-video-query',
          alt: 'Architecture: the web UI and the CLI send queries into the pipeline. A QueryParser uses Claude on Amazon Bedrock or an offline keyword parser; its filter goes through schema validation, five domain corrections, then filtering over the dataset (sample TSV, local TSV or S3).',
        },
      },
    },
    {
      name: 'LLM_from_scratch_solo',
      slug: 'gpt2-from-scratch',
      result: "Matches the book: 95.67% spam accuracy",
      title: 'GPT-2 from Scratch',
      description:
        'GPT-2 built from first principles in PyTorch, served through FastAPI and a React app that lets you look inside the model while it writes.',
      caseStudy: {
        hook: "GPT-2 built from the ground up in PyTorch, following Sebastian Raschka's Build a Large Language Model (From Scratch).",
        hardPart:
          'Making generation fast and easy to inspect. A KV cache speeds generation up about 3× on CPU. Each token streams to the browser with its top-5 alternatives, so the app can show probabilities without extra requests.',
        architecture:
          'The model code lives in a typed, tested llm/ package: model with KV cache, tokenizer, weight loading, generation, fine-tuning and introspection. The notebooks, scripts and a FastAPI server all use it. The server streams tokens (server-sent events) to a React app with three tabs: Playground, Instruct and Spam Detector.',
        tradeOff:
          'The API is built for one person exploring locally. It runs one generation at a time per model, and extra requests wait, then get a 503.',
        outcome:
          "The fine-tuned models match the book: 95.67% spam test accuracy and a 50.27 instruction judge score (the book reports about 50). The book's section 5.5 example matches token for token.",
        stack: ['Python', 'PyTorch', 'FastAPI', 'React', 'TypeScript'],
        preview: {
          src: '/projects/gpt2-from-scratch.webp',
          alt: 'The Playground: GPT-2 124M continues "Every effort moves you", with greedy and sampled output side by side and the logit lens open on one token.',
        },
        gallery: [
          {
            src: '/projects/gpt2-from-scratch-instruct.webp',
            alt: 'Instruct tab comparing the instruction-tuned 355M model, which answers in one line and stops, with base GPT-2, which repeats the input until the token limit.',
          },
          {
            src: '/projects/gpt2-from-scratch-spam.webp',
            alt: 'Spam Detector labelling the book\'s "cash prize" message as spam, 62.2% confident, matching the book\'s label.',
          },
        ],
        diagram: {
          src: '/diagrams/gpt2-from-scratch',
          alt: 'Architecture: the chapter notebooks, the scripts and the FastAPI server all import the llm/ package. The scripts write checkpoints and the API loads them; the React + Vite web app talks to the API over /api with server-sent events.',
        },
      },
    },
    {
      name: 'feedrank',
      slug: 'feedrank',
      result: "Top k in O(n log k), checked against std::sort",
      title: 'FeedRank',
      caseStudy: {
        hook: 'A social feed whose ranking engine is written in C++17. Its React frontend shows ranks moving live as people like and comment.',
        hardPart:
          'Ranking quickly and consistently. Posts are scored by engagement with time decay, and a bounded min-heap picks the top k in O(n log k) instead of an O(n log n) sort. Each request reads the clock once, and ties always break the same way.',
        architecture:
          'A Crow REST API on SQLite (WAL mode) with transactional writes, behind nginx, which serves a React 19 + TypeScript app with animated rank changes. Docker Compose builds both images in stages and runs the unit tests during the build.',
        tradeOff:
          "A single SQLite connection behind a mutex keeps writes safe and simple, but it caps write throughput. That works on one server, but it won't scale out across several.",
        outcome:
          '35 doctest cases with 1,700+ assertions, including randomized checks against std::sort and an 8-thread concurrent-likes test. The suite runs clean under ASan, UBSan and TSan, plus 44 end-to-end smoke checks.',
        stack: ['C++17', 'Crow', 'SQLite', 'React', 'TypeScript', 'Docker'],
        preview: {
          src: '/projects/feedrank.webp',
          alt: 'The FeedRank feed in the dark theme: user avatars, post and score stats, the ranking formula, and the top-ranked post.',
        },
        demo: {
          src: '/projects/feedrank-demo.mp4',
          alt: 'Demo: liking and commenting on posts moves them up and down the ranked feed, with rank-change chips and the score formula on hover.',
        },
        gallery: [
          {
            src: '/projects/feedrank-rank-change.webp',
            alt: 'The ranked feed after a like, light theme: chips under the rank numbers show which posts moved up or down.',
          },
          {
            src: '/projects/feedrank-score-drawer.webp',
            alt: "A post's drawer, light theme: its score broken into engagement and time decay, above its comments.",
          },
        ],
        diagram: {
          src: '/diagrams/feedrank',
          alt: 'Architecture: the React SPA calls nginx, which serves the static assets and proxies /api to the C++17 Crow API. Behind it sit validation, the FeedManager (bounded min-heap top-k) and a mutex-guarded database layer over SQLite in WAL mode on a named volume.',
        },
      },
    },
    {
      name: 'pathfinding-visualizer',
      slug: 'pathfinding-visualizer',
      result: "Four algorithms, one C++17 core, 47 tests",
      title: 'Pathfinding Visualizer',
      description:
        'Dijkstra, A*, BFS and DFS on an editable grid, from one C++17 core shared by a native SFML desktop app and a React web app.',
      caseStudy: {
        hook: 'Dijkstra, A*, BFS and DFS on an editable grid, from one C++17 core shared by a native SFML desktop app and a React web app.',
        architecture:
          'pathcore is a C++ library with no SFML dependency. It holds the grid, the four searches, maze file I/O and a seeded maze generator. Two programs use it: the SFML 3 desktop app, and pathd, a JSON HTTP server behind a Vite + React frontend that replays each search on a canvas.',
        outcome:
          'A Compare view races all four algorithms on the same maze, with a bar chart of cells visited and path length. Tested with 47 doctest cases, an end-to-end smoke script and GitHub Actions CI that treats warnings as errors.',
        stack: ['C++17', 'SFML', 'React', 'TypeScript', 'Vite'],
        preview: {
          src: '/projects/pathfinding-visualizer.webp',
          alt: 'The Compare view: Dijkstra, A*, BFS and DFS solve the same 51×31 maze side by side, each with its cells visited, path length and time.',
        },
        demo: {
          src: '/projects/pathfinding-visualizer-demo.mp4',
          alt: 'A* solving a generated 81×49 maze in the Visualizer, then Dijkstra, A*, BFS and DFS racing side by side in the Compare view.',
        },
        gallery: [
          {
            src: '/projects/pathfinding-visualizer-grid.webp',
            alt: 'The Visualizer: A* on a generated 51×31 maze, with cells visited, path length and search time.',
          },
          {
            src: '/projects/pathfinding-visualizer-desktop.webp',
            alt: 'The native SFML desktop app: Dijkstra on maze1, 7,894 cells visited, path length 160.',
          },
        ],
        diagram: {
          src: '/diagrams/pathfinding-visualizer',
          alt: 'Architecture: the Vite + React web app calls pathd (cpp-httplib server and JSON API) over HTTP. pathd and the SFML 3 desktop app both use the pathcore static library (grid, search, maze generator) and load maze files; ctest covers pathcore and the API.',
        },
      },
    },
    {
      name: 'flask-ecommerce-app',
      slug: 'ap-market',
      result: "Can't charge twice or sell an item twice",
      title: 'AP Market',
      description:
        'A Flask shop where every item exists once, with Razorpay checkout and two frontends (React + TypeScript, and Jinja) over one database.',
      caseStudy: {
        hook: 'A small shop where every item exists exactly once: buy a print and it hangs on your line until you relist it.',
        hardPart:
          "Payments that can't charge twice or sell an item twice. The server sets the amount, checks Razorpay's HMAC signature, and verification can safely run twice. Each purchase is a single conditional UPDATE, so two buyers or a double click can't both win.",
        architecture:
          'Flask with a JSON API and server-rendered Jinja pages. Both use the same cart and checkout rules. It uses SQLAlchemy with Flask-Migrate, and either the Razorpay gateway or a mock one. The React app calls the API with a session cookie and a CSRF token.',
        tradeOff:
          'If someone else buys an item between payment and verification, the refund is flagged in the log and handled by hand, not automatically.',
        stack: ['Python', 'Flask', 'SQLAlchemy', 'Razorpay', 'React', 'TypeScript'],
        preview: {
          src: '/projects/ap-market.webp',
          alt: 'The AP Market shop floor, "Desk gear, one of each": a bought desk lamp hangs on "Your line" above the grid of items for sale.',
        },
        gallery: [
          {
            src: '/projects/ap-market-product.webp',
            alt: 'An item drawer for the Ergonomic Mouse, with its description, Add to cart and Buy now.',
          },
        ],
        diagram: {
          src: '/diagrams/ap-market',
          alt: 'Architecture: the React SPA calls the Flask JSON API, and the Jinja pages post forms to the HTML routes. Both use the shared cart and checkout rules, which write to the SQLAlchemy database and call the Razorpay or mock payment gateway; the browser opens the Razorpay Checkout widget.',
        },
      },
    },
  ],
}

export default config
