// All site copy lives in src/content. Edit here, not in components.
export const profile = {
  first: 'Sunny',
  last: 'Aaron',
  // Legal name, shown only as the home-page headline. Everywhere else the site says Sunny / Sunny Aaron.
  legal: { given: 'Aaron Prakash', family: 'Gandi' },
  role: 'AI Engineer',
  focus: 'AI engineer · AI security · MLOps',
  tagline: 'I make AI show its work.',
  intro: 'I’m Sunny, an AI engineer in Belfast. I trace answers back to their sources, check the maths and test what AI agents can do.',
  location: 'Belfast, Northern Ireland',
  status: 'Open to work',
  statusTitle: 'Open to work',
  github: 'https://github.com/aaronsunny007',
  linkedin: 'https://www.linkedin.com/in/aaron-prakash-gandi-9432bb223',
  // TODO(Sunny): add a public email and a CV (PDF in public/cv/, then './cv/...'). While these are empty, no email or CV control is shown anywhere.
  email: '',
  cv: '',
  licenceNo: 'Driver ID SA-007',
  licence: [
    ['Discipline', 'AI engineering · Security · MLOps'],
    ['Base', 'Belfast, Northern Ireland'],
    ['AI studies', 'MSc Artificial Intelligence, Ulster University'], // education context only: not stated as awarded
    ['Foundation', 'BTech, Computer Science and Cybersecurity'],
    ['Approach', 'Take ownership. Follow through.'],
    ['Off duty', 'Street cars and racing · Football · Biryani'],
  ],
  // Behind the Wheel (sections/PitCrew): a pass, a statement and three project references.
  // The pass photograph is easy to swap: change `src`, `alt` and the crop (`pos` is the focal point, `zoom` how far in).
  pass: { src: 'images/journey/driver-pass.webp', alt: 'Sunny Aaron in a rose suit and sunglasses by the waterfront.', pos: '53% 35%', zoom: 1.06, reg: 'SA-007' },
  statement: {
    lead: 'Same corner. Two drivers.',
    question: 'Why was one faster?',
    body: 'I’ll spend the next lap trying to figure it out. I work the same way with AI. I change one thing, test it, and keep going until I can explain what made the difference.',
    off: 'Off the clock, it’s street cars, football and biryani.',
  },
  // `slug` finds the project (and its repository) in projects.js.
  references: [
    { slug: 'ledger', question: 'Where did the answer come from?', line: 'Report citations and numerical checks.' },
    { slug: 'warden', question: 'Can I trust this request?', line: 'Taint tracking and defence validation.' },
    { slug: 'financial-nrf', question: 'What if the source is wrong?', line: 'Reliability scores under incorrect supporting material.' },
  ],
};

// The roles panel, shared by the hero and the Finish Line. Target roles only: not past titles, not a claim of seniority.
export const rolesPanel = {
  heading: 'Put me on the build.',
  intro: 'My focus is AI engineering, security and the software that connects them.',
  support: 'I’m looking for work I can take responsibility for, with a team that cares about the details.',
  label: 'Roles Sunny Aaron is targeting',
};

export const roles = [
  { group: 'Build', titles: ['AI Engineer', 'Applied AI Engineer', 'Machine Learning Engineer'] },
  { group: 'Test & defend', titles: ['AI Security Engineer', 'LLM Evaluation Engineer'] },
  { group: 'Run & deliver', titles: ['MLOps Engineer', 'Python Software Engineer', 'Data Engineer'] },
];

export const roleCount = roles.reduce((n, g) => n + g.titles.length, 0);

// Keep the original road marker kinds separate from the printed categories.
export const milestones = [
  {
    id: 'foundation', label: 'BTech', kind: 'Education',
    category: 'Education', title: 'B.Tech', subject: 'Computer Science & Cybersecurity', meta: '',
    text: 'My degree changed the way I read code. I start by tracing what happens to the input I expect.',
    detail: 'Then I try to break it with an input the code doesn’t expect.',
    photo: { src: 'images/journey/01-foundation.webp', alt: 'Sunny Aaron in a green hoodie on a ferry deck, looking out over the water with a can in his hand.' },
  },
  {
    id: 'security', label: 'Internship', kind: 'Internship',
    category: 'Experience', title: 'Internship', subject: 'Web application security', meta: '2024',
    text: 'During my internship I kept running the same checks on web apps. I automated them in Flask.',
    detail: 'My scanner runs approved Nmap scans and checks subdomains.',
    evidence: [{ slug: 'web-security-scanner', label: 'scanner' }],
    photo: { src: 'images/journey/02-security.webp', alt: 'Sunny Aaron smiling in front of carved stone doors, with a blue-and-yellow macaw on his shoulder.' },
  },
  {
    id: 'ulster', label: 'MSc AI', kind: 'Education',
    category: 'Education', title: 'MSc', subject: 'Artificial intelligence', meta: 'Ulster University',
    text: 'At Ulster, I went from testing web apps to building a warehouse patrol robot with my team.',
    detail: 'In Gazebo, we taught the robot to find its way around and spot fires.',
    evidence: [{ slug: 'warehouse-robot', label: 'robot' }],
    photo: { src: 'images/journey/03-ulster.webp', alt: 'Sunny Aaron in a white shirt and sunglasses, leaning on a red motorcycle beside the water at sunset.' },
  },
  {
    id: 'financial-nrf', label: 'Dissertation', kind: 'Project',
    category: 'Research', title: 'Financial-NRF', subject: 'MSc dissertation', meta: '2026',
    text: 'I changed the sources behind financial answers to see if reliability scores would flag the errors.',
    detail: 'Most scores missed errors across four models and two datasets.',
    evidence: [{ slug: 'financial-nrf', label: 'four models' }],
    photo: { src: 'images/journey/04-financial-nrf.webp', alt: 'Sunny Aaron laughing in sunglasses and a patterned shirt at a café table, with an iced drink.' },
  },
  {
    id: 'tom-and-ollie', label: 'Client work', kind: 'Project',
    category: 'Client project', title: 'Tom & Ollie', subject: 'Chilled delivery checkout', meta: 'Belfast · 2026',
    text: 'Cheese has to arrive cold. I built the checkout and order tools around chilled delivery.',
    detail: 'The storefront and FastAPI backend were built but never deployed.',
    evidence: [{ slug: 'tom-and-ollie', label: 'storefront' }],
    photo: { src: 'images/journey/05-tom-and-ollie.webp', alt: 'Sunny Aaron in a cream polo, looking to one side in front of a stone wall, with a castle on a rock behind him.' },
  },
  {
    id: 'warden-aegis', label: 'AI security', kind: 'Project',
    category: 'Projects', title: 'Warden & AEGIS', subject: 'AI security', meta: '2026',
    text: 'Who else would a new rule block? I built two tools to check proposed defences before they go live.',
    detail: 'Warden runs eight validation stages. AEGIS tests rules against traffic.',
    evidence: [{ slug: 'warden', label: 'Warden' }, { slug: 'aegis', label: 'AEGIS' }],
    photo: { src: 'images/journey/06-warden-aegis.webp', alt: 'Sunny Aaron in a navy zip jacket and sunglasses, looking to one side on a bridge, with stone and painted houses behind.' },
  },
];

export const journeyHead = {
  title: 'How did I get into AI?',
  intro: 'My first question was how software breaks.',
};
export const crossing = {
  project: 'ledger',
  title: 'I made AI show its maths.',
};
