import type { PortfolioConfig } from './src/types.ts'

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
    { group: 'Languages', items: ['C++', 'Python'] },
    { group: 'ML', items: ['PyTorch', 'scikit-learn'] },
    { group: 'Backend & tools', items: ['FastAPI', 'Flask', 'SQLite', 'Docker', 'Git', 'Linux'] },
  ],

  contact: [
    { label: 'Email', url: 'mailto:annantpathak@gmail.com' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/annant-pathak' },
    { label: 'GitHub', url: 'https://github.com/Blackstorm-619' },
    { label: 'LeetCode', url: 'https://leetcode.com/u/Blackstorm__007/' },
  ],

  // Shown in this order. The first three match the "Featured Projects" in the profile README.
  featuredRepos: [
    {
      name: 'LLM_from_scratch_solo',
      description:
        'A GPT-style language model built from first principles in Python and PyTorch: tokenization, multi-head self-attention, transformer blocks and a full pretraining loop.',
    },
    { name: 'feedrank' },
    { name: 'pathfinding-visualizer' },
    { name: 'Motiverse_video_query' },
    {
      name: 'flask-ecommerce-app',
      description:
        'Full-stack e-commerce app in Flask: accounts, product pages, cart, checkout and reviews, with SQLAlchemy and SQLite.',
    },
    { name: 'Chatbots-', description: 'A collection of chatbot projects in Python.' },
  ],
}

export default config
