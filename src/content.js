// Everything the site says about you lives here. Edit this file to update the portfolio.
const github = 'https://github.com/Arekes101';

export const profile = {
  name: 'Adithyan K R',
  intro:
    'I build full-stack applications, and I’m exploring AI and data science. I like problems where the hard part is hidden. Follow the red dot to see a few.',
  links: [
    { label: 'GitHub', href: github },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/adithyan-k-r-048872320' },
    { label: 'LeetCode', href: 'https://leetcode.com/u/adithyankr/' },
  ],
};

/** The last words of the page. */
export const farewell = 'Let’s talk';

export const projects = {
  seats: {
    name: 'Seat Booking',
    summary: 'A booking system that cannot sell the same seat twice.',
    text: 'Requests for a seat wait in line in Kafka, and a conditional database update lets only the first one through. Every push is tested with 100 people and one seat.',
    stack: 'Java, Spring Boot, Kafka, PostgreSQL',
    repo: 'real-time-seat-booking',
  },
  search: {
    name: 'KnowledgeHub',
    summary: 'Upload PDFs, ask questions, and get answers from the right passage.',
    text: 'KnowledgeHub answers questions about your PDFs. Searching by words and meaning together put the right passage first for 72.5% of 40 test questions, against 45% for words alone.',
    stack: 'Python, FastAPI, FAISS, BM25, Gemini',
    repo: 'knowledgehub-rag',
  },
  payment: {
    name: 'Banking Services',
    summary: 'Six services behind one gateway, for customers, accounts and safe transfers.',
    text: 'Both balances change in one database transaction, or neither does. When the reply gets lost and the payment is sent again, its reference is already known, so nothing moves twice.',
    stack: 'Java, Spring Cloud Gateway, PostgreSQL, Kafka',
    repo: 'banking-microservices',
  },
  balance: {
    name: 'Portfolio Rebalancer',
    summary: 'Compares your investments with the split you want and says what to change.',
    text: 'Tracks Indian stocks, US stocks and crypto against the split you want. When one drifts by more than 5 points, it says what to increase or reduce, and can email you.',
    stack: 'TypeScript, React, AWS Lambda, DynamoDB, Terraform',
    repo: 'portfolio-rebalancer',
  },
  arcade: {
    name: 'ArcadeTab',
    summary: 'A Chrome extension with five small games that share XP, achievements and daily challenges.',
    text: 'I like making games too. ArcadeTab puts five of them in your Chrome toolbar.',
    stack: 'TypeScript, React, Canvas, Manifest V3',
    repo: 'arcadetab',
  },
  news: {
    name: 'NewsLens',
    summary: 'A news feed that adapts to what you read and says why it picked each story.',
    text: 'NewsLens learns which topics you care about from what you like, save, skip and spend time on. About one time in ten it moves up a story from another topic, so the feed does not narrow.',
    stack: 'React, Express, MongoDB, Gemini, Ollama',
    repo: 'newslens',
  },
  grind: {
    name: 'GrindLog',
    summary: 'An offline desktop tracker for study plans that you can share as files.',
    text: 'GrindLog keeps your study plans on your own computer and works offline. When you share a plan, it leaves as a file without your progress.',
    stack: 'JavaScript, Electron',
    repo: 'grindlog',
  },
};

export const codeOf = ({ repo }) => `${github}/${repo}`;

export const skills = [
  { area: 'Front end', items: ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Vite'] },
  { area: 'Back end', items: ['Java', 'Spring Boot', 'Node.js', 'Express', 'Python', 'FastAPI'] },
  { area: 'Data and events', items: ['Kafka', 'PostgreSQL', 'MongoDB', 'DynamoDB', 'FAISS'] },
  { area: 'Cloud and tools', items: ['AWS', 'Terraform', 'Docker', 'Git'] },
];
