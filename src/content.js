// Everything the site says lives here. Edit this file to update the portfolio.
const github = 'https://github.com/Arekes101';

export const profile = {
  name: 'Adithyan K R',
  about:
    'I build full-stack applications, and I am exploring AI and data science. I like problems where the hard part is hidden: two people booking the same seat, or a search that has to find the right paragraph.',
  links: [
    { label: 'GitHub', href: github },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/adithyan-k-r-048872320' },
  ],
};

export const projects = [
  {
    name: 'Portfolio Rebalancer',
    summary:
      'Tracks Indian stocks, US stocks and crypto against target weights, suggests how to rebalance, and emails an alert when a holding drifts too far.',
    stack: ['TypeScript', 'React', 'AWS Lambda', 'DynamoDB', 'Terraform'],
    href: `${github}/portfolio-rebalancer`,
  },
  {
    name: 'Seat Booking',
    summary:
      'Two people cannot book the same seat. Kafka keeps the requests for each seat in order, and a conditional database update turns the second one away.',
    stack: ['Java', 'Spring Boot', 'Kafka', 'H2'],
    href: `${github}/real-time-seat-booking`,
  },
  {
    name: 'KnowledgeHub',
    summary:
      'Upload PDFs and ask questions about them. Combines meaning-based and keyword search to find the right passages before the model answers.',
    stack: ['Python', 'FastAPI', 'FAISS', 'BM25', 'Gemini'],
    href: `${github}/knowledgehub-rag`,
  },
  {
    name: 'NewsLens',
    summary:
      'A news feed that adapts to what you read and says why it picked each story. Summaries come from Gemini, with a local model as backup.',
    stack: ['React', 'Express', 'MongoDB', 'Gemini', 'Ollama'],
    href: `${github}/newslens`,
  },
  {
    name: 'Banking Services',
    summary:
      'Six services behind one gateway, covering sign-in, customers, accounts and transactions. Each transaction is published as an event for notifications.',
    stack: ['Java', 'Spring Cloud Gateway', 'PostgreSQL', 'Kafka'],
    href: `${github}/banking-microservices`,
  },
  {
    name: 'ArcadeTab',
    summary:
      'A Chrome extension with five small games that share XP, achievements and daily challenges. Asks for one permission: storage.',
    stack: ['TypeScript', 'React', 'Canvas', 'Manifest V3'],
    href: `${github}/arcadetab`,
  },
  {
    name: 'GrindLog',
    summary:
      'An offline desktop tracker for study plans. Share a plan as a file without sharing your progress.',
    stack: ['JavaScript', 'Electron'],
    href: `${github}/grindlog`,
  },
];

export const skills = [
  { area: 'Front end', items: 'React, TypeScript, JavaScript, Tailwind CSS, Vite' },
  { area: 'Back end', items: 'Java, Spring Boot, Node.js, Express, Python, FastAPI' },
  { area: 'Data and events', items: 'Kafka, PostgreSQL, MongoDB, DynamoDB, FAISS' },
  { area: 'Cloud and tools', items: 'AWS, Terraform, Docker, Git' },
];
