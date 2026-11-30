/* Single source of truth for projects: used by the Featured Work grid (work.js) and the
 * case-study pages (project.js → project.html?id=<id>).
 *
 * `cover` (optional) replaces `images.hero` on the home tile only.
 * Projects with only `behance` set render a short page that links out to Behance.
 * Add `overview`, `challenge`, `role`, `impact` and `images` to give one a full case study.
 * `layout: 'horizontal'` renders the long-form, sideways-scrolling case study
 * (see renderHorizontal in project.js); **double asterisks** mark emphasised words.
 */
/* The three enterprise AI platforms share one slide structure, built from their
 * fields: overview, dashboards, challenge / role / impact, key experiences,
 * AI assistant, home screen. Client names, logos and figures are anonymised:
 * every screen is a mockup with demo numbers (assets/projects/*.svg). */
function enterprise(p) {
  const dark = '#0b0b0d';
  return {
    ...p,
    layout: 'horizontal',
    intro: [p.tagline],
    images: { ...p.images, heroBg: dark },
    sections: [
      { type: 'statement', label: 'Overview', text: p.overview },
      { type: 'image', label: 'Dashboards', src: p.images.gallery, alt: `${p.title} dashboards across three laptops`, bg: dark },
      {
        type: 'cards',
        rows: true,
        label: 'Challenge, role & impact',
        items: [
          { name: 'Challenge', text: p.challenge },
          { name: 'My role', text: p.contribution },
          { name: 'Impact', text: p.impact },
        ],
      },
      { type: 'cards', label: 'Key experiences', items: p.features },
      { type: 'image', label: 'AI assistant', src: p.images.prototype, alt: `${p.title} AI assistant answering a question on a laptop`, bg: dark },
      { type: 'image', src: p.screen, alt: `${p.title} home screen`, fit: 'cover', bg: dark },
    ],
  };
}

window.PROJECTS = [
  {
    id: 'insight-os',
    cover: 'assets/projects/insightos-tile.svg',   // home tile only; the case study keeps its own images
    title: 'InsightOS',
    layout: 'horizontal',
    category: 'Enterprise AI · Product design',
    tagline: 'A centralized AI-powered intelligence platform for finance, operations and workforce leaders.',
    accent: '#3d6bff',
    hue: 225,
    intro: [
      'Modern enterprises rely on disconnected systems, making real-time insights difficult to access without analysts or fragmented dashboards.',
      'InsightOS streamlines analytics, forecasting, operational monitoring and reporting workflows, so leaders can uncover trends, forecast outcomes and make faster, data-driven decisions with confidence.',
    ],
    focus: ['AI Insight Assistant', 'Executive KPI Dashboard', 'Variance Analysis', 'Forecasting Visualization', 'Reusable Patterns'],
    links: [{ label: 'Behance', href: 'https://www.behance.net/gallery/249840293/InsightOS' }],
    behance: 'https://www.behance.net/gallery/249840293/InsightOS',
    overview: 'Modern enterprises rely on **disconnected systems,** making real-time insights difficult to access without analysts or fragmented dashboards.\n\nInsightOS was designed as a **centralized AI-powered intelligence platform** that streamlines analytics, forecasting, operational monitoring, and reporting workflows. It enables finance, operations, and workforce leaders to uncover trends, forecast outcomes, and make faster, data-driven decisions with confidence.',
    challenge: 'The challenge was enterprise stakeholders struggled with disconnected data systems, complex reporting workflows, limited forecasting visibility, and insight overload, making fast, data driven decision making inefficient.',
    objective: 'Design an AI-powered enterprise platform to unify analytics, simplify forecasting, enable smarter decision-making, and improve operational visibility across business functions.',
    users: [
      { name: 'Executive Finance Lead', text: 'Responsible for monitoring profitability, forecasting performance, operational risks, and enterprise-wide financial health.' },
      { name: 'Operations Strategy Manager', text: 'Focused on shipment trends, operational efficiency, workforce utilization, and service performance analysis.' },
      { name: 'Workforce Planning Analyst', text: 'Tracks staffing metrics, labor forecasting, productivity analysis, and workforce optimization strategies.' },
    ],
    designChallenges: [
      { name: 'High Information Density', text: 'The platform needed to support large volumes of enterprise data without overwhelming users.' },
      { name: 'Cross Functional Complexity', text: 'Different business teams required unique workflows while operating within the same ecosystem.' },
      { name: 'AI Trust and Transparency', text: 'AI-generated insights had to remain understandable, contextual, and reliable for enterprise usage.' },
      { name: 'Forecasting Visualization', text: 'Complex forecasting outputs needed to be transformed into digestible visual narratives.' },
      { name: 'Scalability', text: 'The system required reusable patterns capable of expanding across multiple business domains.' },
    ],
    features: [
      { name: 'AI Insight Assistant', text: 'Integrated conversational AI allowing users to ask business questions in natural language and receive contextual insights instantly.' },
      { name: 'Executive KPI Dashboard', text: 'A centralised executive dashboard providing visibility into revenue, operational expenses, margins, workforce metrics, shipment trends and forecast performance.' },
      { name: 'Variance Analysis Experience', text: 'Designed visual workflows to help stakeholders identify performance fluctuations and business drivers more effectively.' },
    ],
    improvements: 'Reduced clutter, improved navigation, enhanced KPI visibility, streamlined workflows, lowered cognitive load, and improved AI accessibility.',
    impact: 'Improved access to critical insights, accelerated decision-making, simplified reporting workflows, enhanced forecasting visibility, and enabled scalable AI-driven enterprise intelligence.',
    reflection: [
      'Designing InsightOS reinforced the importance of balancing enterprise-scale complexity with usability.',
      'The project required transforming dense operational and financial data into intuitive analytical workflows while ensuring scalability across multiple business domains and user personas.',
      'It also highlighted how AI-assisted experiences can reduce analytical friction and help enterprise users make faster, more informed strategic decisions.',
    ],
    images: {
      hero: 'assets/projects/insightos-cover.jpg',
      assistant: 'assets/projects/insightos-assistant.jpg',
      screens: 'assets/projects/insightos-screens.jpg',
    },
  },
  {
    id: 'tree-education',
    cover: 'assets/projects/tree-tile.svg',   // home tile only; the case study keeps its own images
    title: 'Tree Education',
    layout: 'horizontal',
    category: 'Social impact · Product design',
    tagline: 'Greenlibrary: reforesting India through a tree education program for Chandigarh.',
    accent: '#4cbb47',
    hue: 120,
    intro: [
      'Reforesting India: a tree educating program. Greenlibrary is an online library of every tree in Chandigarh city, a single platform that connects people with nature in real time.',
      'It gives individuals guidance, education and motivation to take action for nature, from the park itself to their phones.',
    ],
    focus: ['User research', 'Brand & logo', 'WhatsApp chatbot', 'Google Lens scanning', 'Website & mobile'],
    links: [{ label: 'Behance', href: 'https://www.behance.net/gallery/228078265/Tree-Education' }],
    behance: 'https://www.behance.net/gallery/228078265/Tree-Education',
    card: { fit: 'contain', bg: 'linear-gradient(#145c34 50%, #4dba47 50%)' },
    images: {
      hero: 'assets/projects/tree-cover.jpg',
      heroBg: 'linear-gradient(#145c34 50%, #4dba47 50%)',
      heroAlt: 'Illustration of three people planting and watering a tree: "Let\u2019s do something for nature!"',
    },
    sections: [
      {
        type: 'cards',
        label: 'Overview',
        items: [
          { name: 'Goal', text: 'Restore lost forests in India while educating the public about the importance of trees.' },
          { name: 'Activities', text: 'Planting trees and educational workshops or programs focused on the benefits of trees and sustainable forestry practices.' },
          { name: 'Audience', text: 'Students, communities, and the general public.' },
        ],
        pointsHeading: 'Reforesting India: A tree educating program',
        points: [
          'An online library containing information about all the trees in Chandigarh city.',
          'A single platform that connects people with nature in real-time, offering a comprehensive solution.',
          'An online platform that provides guidance, education, and motivation for individuals to take actions towards nature.',
        ],
      },
      {
        type: 'story',
        label: 'The beginning',
        heading: 'How this journey begins?',
        text: 'While traveling through Chandigarh, I noticed trees in a market area that seemed neglected with no one caring for them. It got me thinking about what I could do to help, but I couldn\u2019t find a solution. This made me wonder why people aren\u2019t more motivated to care for nature. I realized that NGOs might be addressing this issue, but I wasn\u2019t sure how. I decided to explore if there are any government rules and laws in place regarding this matter. I wanted to find out more and **contribute something towards nature conservation.**',
      },
      {
        type: 'facts',
        label: 'Empathize',
        big: 'Empathize',
        heading: 'Green areas in Chandigarh',
        paragraphs: [
          'The current analysis of trees in Chandigarh indicates a positive trend, with a reported increase of **15 square kilometers** in tree cover compared to the previous assessment in **2017**, and in **2019** it\u2019s been **25 sq km** area of Chandigarh.',
          'The **Greening Chandigarh Action Plan** aims to boost the city\u2019s greenery by planting trees in both public and private areas. It has successfully increased Chandigarh\u2019s tree cover, with a reported **20%** growth according to data from the Chandigarh Municipal Corporation.',
        ],
      },
      {
        type: 'research',
        label: 'User research',
        heading: 'Understanding the customer',
        intro: 'Based on the analysis there was a clear identification of nature lovers and people having knowledge of heritage trees. Characteristics: **nature lovers who wanted to do something for nature.**',
        meta: ['Sample size: 20', 'Age group: 18–65', 'Location: Chandigarh'],
        stats: [
          { value: 60, text: 'Around 60% understood the ecological role of trees in the city.' },
          { value: 50, text: 'Around 50% used to do some activities in their neighbourhood.' },
          { value: 40, text: 'Around 40% were able to identify common tree species in Chandigarh.' },
          { value: 40, text: 'Around 40% didn\u2019t know about the concept of \u201cHeritage Trees\u201d.' },
          { value: 80, text: 'Around 80% think we should educate people and encourage them to do something for nature.' },
        ],
      },
      {
        type: 'problem',
        label: 'Problem statement',
        text: 'Without understanding the importance of existing trees or the heritage trees, people may struggle to feel connected to the environment and may be less likely to donate towards nature.',
        big: 'We will create something that can contribute towards nature.',
      },
      {
        type: 'image',
        label: 'Let\u2019s talk about logo',
        text: 'A logo for a park dedicated to fostering donations and a desire to learn about various species. The **\u201cg\u201d** is a gateway to a world of knowledge of heritage trees and a commitment to sustainability; the **bulb** stands for innovation, casting light on the technology used in the online library. Two variants were made.',
        src: 'assets/projects/tree-logo.jpg',
        alt: 'The Greenlibrary logo: a lowercase g shaped like a light bulb, shown in two variants over a dark forest',
        fit: 'cover',
        bg: '#0b130d',
      },
      {
        type: 'blocks',
        label: 'Going further',
        items: [
          { heading: 'Is this enough? Naah', text: 'We\u2019re planning to integrate digital interactions into our website. When people use their smartphones to scan the QR code on our advertisements, they\u2019ll be able to easily access all parts of our online platform.' },
          { heading: 'Digital interactions', text: 'For users to not open the website or the mobile app but still get a feel-good interaction with the product, without any hiccups.' },
        ],
      },
      {
        type: 'image',
        label: 'WhatsApp interaction',
        text: 'Upon entering the park, an AI-generated WhatsApp message will be sent to the user.',
        src: 'assets/projects/tree-whatsapp.jpg',
        alt: 'Two phones showing the Greenlibrary WhatsApp chatbot with options to explore the park, explore species and donate',
        bg: '#ffffff',
      },
      {
        type: 'image',
        label: 'Google Lens interaction',
        text: 'Upon scanning the advertisement template, an AI-generated WhatsApp message is sent to the user; scanning a tree opens Google Lens for more information on plants and trees.',
        src: 'assets/projects/tree-lens.jpg',
        alt: 'A phone showing the Greenlibrary mobile site next to a phone scanning a tree QR code in Google Lens',
        bg: '#6ab54a',
      },
      {
        type: 'image',
        src: 'assets/projects/tree-website.jpg',
        alt: 'Greenlibrary website on a laptop: "Understanding them is a need" with an illustrated forest',
        bg: '#ffffff',
        caption: { title: 'The website', text: 'Library, events, map and ways to get involved, with a quote to set the tone: \u201cTrees are like poems that the earth writes upon the sky.\u201d' },
      },
      {
        type: 'image',
        src: 'assets/projects/tree-mobile-1.jpg',
        alt: 'Greenlibrary mobile screens: explore the online tree library, plant collections like Orchids and Fiddle-Leaf Fig, and the newsletter footer',
        fit: 'cover',
        bg: '#ffffff',
      },
      {
        type: 'image',
        src: 'assets/projects/tree-mobile-2.jpg',
        alt: 'Greenlibrary mobile screens: events, library and community, and plants labelled by Greenlibrary experts',
        fit: 'cover',
        bg: '#ffffff',
      },
    ],
  },
  {
    id: 'headspace-gamification',
    cover: 'assets/projects/hs-tile.svg',   // home tile only; the case study keeps its own images
    title: 'Headspace Gamification',
    layout: 'horizontal',
    category: 'UX design · Gamification',
    tagline: 'Thunder: a game inside Headspace that turns daily mindfulness into a habit.',
    accent: '#ff7e1d',
    hue: 28,
    intro: [
      'People finish Headspace courses but struggle to remember what they learned. This concept adds \u201cThunder\u201d, a game layer inside the app that brings people back every day.',
      'Pick a character, set a goal, earn points and claim rewards from partner brands, with a leaderboard to keep the momentum social.',
    ],
    focus: ['Persona', 'Mission & S.M.A.R.T goals', 'Reward system', 'Game mechanics', 'Mobile UI'],
    links: [{ label: 'Behance', href: 'https://www.behance.net/gallery/182234193/Headspace-gamification' }],
    behance: 'https://www.behance.net/gallery/182234193/Headspace-gamification',
    card: { fit: 'contain', bg: '#ffb800' },
    images: {
      hero: 'assets/projects/hs-cover.jpg',
      heroAlt: 'Headspace Gamification cover: the orange Headspace smile character on a phone',
      heroBg: '#ffb800',
    },
    sections: [
      {
        type: 'persona',
        label: 'Hypothetical persona',
        person: {
          avatar: '\ud83e\uddd1\u200d\ud83d\udcbb',
          name: 'Kuldeep Singh',
          role: 'Software Engineer',
          bio: 'Kuldeep is a 28-year-old software engineer working in a fast-paced tech company. They are highly tech savvy and always seeking ways to improve their life, both personally and professionally. Recently, Kuldeep heard about the Headspace app and is interested in using it to enhance their mental well-being, reduce stress, and improve their overall quality of life.',
        },
        groups: [
          { name: 'Pain points', items: ['Balancing between personal and professional life', 'Worried about stress at office work'] },
          { name: 'Needs', items: ['Stress reduction', 'Productivity and focus', 'Mental health', 'Personalization'] },
          { name: 'Frustrations', items: ['Struggles to concentrate on one task for an extended period', 'Has a habit of reacting with aggression or anger towards others during various situations or conflicts'] },
        ],
      },
      {
        type: 'blocks',
        label: 'Understanding the mission',
        items: [
          { label: 'Current scenario', heading: 'People forget what they learn', text: 'If we talk about the current scenario, people are **not able to remember course learnings.**' },
          { label: 'Target scenario', heading: 'Happier, more peaceful people', text: '\u201cHelp frustrated people feel happier and more peaceful by using Headspace.\u201d' },
        ],
      },
      {
        type: 'letters',
        label: 'Mission statement',
        heading: 'Meet \u201cThunder\u201d',
        text: 'Our organization plans to add a new feature to the current Headspace app called **\u2018Thunder\u2019**. With Thunder, you can pick characters and reach your goals. The developer\u2019s goal for job satisfaction, work-life balance and personal growth should be **specific, measurable, achievable, relevant to their life, and time-bound** for a successful outcome.',
        letters: [
          { letter: 'S', word: 'Specific' },
          { letter: 'M', word: 'Measurable' },
          { letter: 'A', word: 'Achievable' },
          { letter: 'R', word: 'Relevant' },
          { letter: 'T', word: 'Time-bound' },
        ],
      },
      {
        type: 'split',
        label: 'Motivations',
        heading: 'Reward system',
        text: 'Through a reward system, we can attract users to our app by encouraging them to make daily tasks a habit. In return, they\u2019ll receive **exciting offers from partner brands.**',
        src: 'assets/projects/hs-reward.jpg',
        alt: 'Reward card: a gold medal, \u201cCongratulations! You have got 40% on Puma store\u201d and a Claim Now button',
        bg: '#ff7e1d',
      },
      {
        type: 'split',
        reverse: true,
        label: 'Introducing a game',
        heading: 'Thunder',
        text: '\u201cThunder\u201d is a game that encourages users to use the app every day and motivates them to play with their favourite players.',
        chips: [
          { icon: '\ud83d\udc3c', text: 'Panda' },
          { icon: '\ud83e\udd81', text: 'Lion' },
          { icon: '\ud83d\udc36', text: 'Dog' },
          { icon: '\ud83d\udc3b', text: 'Bear' },
          { icon: '\ud83d\udc2f', text: 'Tiger' },
        ],
        src: 'assets/projects/hs-characters.jpg',
        alt: 'Character selection card with panda, lion, dog, bear and tiger characters',
        bg: '#ff7e1d',
      },
      {
        type: 'tiers',
        label: 'Game mechanics',
        heading: 'Point system',
        text: '\u201cMax 100 points; set your goal as **\u2018lion\u2019 (80\u2013100)** for a high aim or **\u2018tiger\u2019 (40\u201360)** for something more achievable, your choice.\u201d',
        tiers: [
          { icon: '\ud83e\udd81', range: '80\u2013100', name: 'Lion' },
          { icon: '\ud83d\udc3b', range: '60\u201380', name: 'Bear' },
          { icon: '\ud83d\udc2f', range: '40\u201360', name: 'Tiger' },
        ],
      },
      {
        type: 'rules',
        label: 'Rules of the game',
        big: 'THUNDER',
        rules: [
          'Choose any animal based on your preference.',
          'Goal setting has a maximum limit of 100.',
          'Earn points, click \u2018Claim Now\u2019 and instantly access sponsored offers.',
          'Complete one course to unlock the next.',
          'A leaderboard for social influence displays your character\u2019s name alongside your ID.',
        ],
      },
      {
        type: 'image',
        label: 'UI/UX',
        text: 'Rewards, tap-to-reveal cards, a leaderboard, a feedback loop and micro-interactions bring the game to life.',
        src: 'assets/projects/hs-tiles.jpg',
        alt: 'Collage of Thunder UI: reward card, tap to reveal, leaderboard, feedback loop, health score and micro-interactions',
        bg: '#ffffff',
      },
      {
        type: 'image',
        src: 'assets/projects/hs-screens-1.jpg',
        alt: 'Five phone screens: Headspace welcome, reward cards, claim reward, Thunder character selection and leaderboard',
        fit: 'cover',
        bg: '#ff7e1d',
      },
      {
        type: 'image',
        src: 'assets/projects/hs-screens-2.jpg',
        alt: 'Phone screens: leaderboard, start your day, \u201cYou\u2019re all set up\u201d health score and score celebration',
        fit: 'cover',
        bg: '#ff7e1d',
      },
      {
        type: 'image',
        src: 'assets/projects/hs-welcome.jpg',
        alt: 'Headspace welcome screen on a phone over a chrome 3D background',
        fit: 'cover',
        bg: '#ffb800',
      },
    ],
  },
  enterprise({
    id: 'atlas-freight-intelligence',
    cover: 'assets/projects/atlas-tile.svg',   // home tile only; the case study keeps its own images
    screen: 'assets/projects/atlas-screen.svg',
    title: 'Atlas Freight Intelligence',
    category: 'Enterprise AI · Analytics',
    tagline: 'An AI-powered analytics and forecasting platform for the finance and operations leaders of a global logistics enterprise.',
    accent: '#e8a33d',
    client: 'Global logistics enterprise',
    role: 'Product Designer',
    year: '2025',
    team: 'Team of 8: 3 senior designers, 1 team lead, 4 designers',
    overview: 'Atlas Freight Intelligence brings **finance, network and workforce data** into one place for a global logistics enterprise.\n\nLeaders open one home screen to see the numbers that matter, ask questions in plain language and get **answers with the drivers behind them**, instead of waiting on analysts and stitching together reports.',
    challenge: 'Leadership teams worked across disconnected financial systems, manual reporting and dense dashboards, so a simple question about cost or volume could take days to answer.',
    contribution: [
      'Worked as a product designer in a team of 8 (3 senior designers, 1 team lead, 4 designers).',
      'Designed the executive dashboards, AI-assisted workflows and data visualisations.',
      'Built reusable components and helped set the colour system used across the product.',
    ],
    impact: 'Reporting became a self-serve flow: leaders see their key metrics at a glance, drill into forecasts and get explained answers in seconds, which shortened the path from question to decision.',
    features: [
      { name: 'Executive home', text: 'Five priority metrics, each with its change, comparison and a one-line reason, so the story is clear before anyone clicks.' },
      { name: 'Forecast explorer', text: 'Actuals against forecast with a confidence band, plus regional breakdowns and a variance table for the detail.' },
      { name: 'Ask Atlas', text: 'A conversational assistant that answers in plain language and shows the drivers, with sources, in a small chart.' },
    ],
    images: {
      hero: 'assets/projects/atlas-hero.svg',
      gallery: 'assets/projects/atlas-gallery.svg',
      prototype: 'assets/projects/atlas-prototype.svg',
    },
  }),
  enterprise({
    id: 'value-navigator',
    cover: 'assets/projects/value-tile.svg',   // home tile only; the case study keeps its own images
    screen: 'assets/projects/value-screen.svg',
    title: '360° Value Navigator',
    award: 'iF Design Award',
    category: 'Enterprise AI · Workforce analytics',
    tagline: 'An award-winning AI intelligence platform that makes workforce analytics and business reporting simple.',
    accent: '#8f6bff',
    client: 'Internal enterprise platform',
    role: 'UI Designer',
    year: '2026',
    team: 'Team of 13: 5 senior designers, 3 team leads, 5 designers',
    overview: '360° Value Navigator is an **AI-powered intelligence platform** for workforce analytics and business reporting, recognised with an **iF Design Award 2026**.\n\nIt turns headcount, attrition, utilisation and engagement data into one calm view, with a conversational assistant that explains **what changed and why**.',
    challenge: 'Large organisations struggled to track workforce trends: data lived in disconnected systems, reports were slow and dashboards were too complex to act on.',
    contribution: [
      'Worked as a UI designer in a team of 13 (5 senior designers, 3 team leads, 5 designers).',
      'Designed the dashboard system, AI interaction flows and reporting workflows.',
      'Researched how AI-generated charts could live inside canvas-based interfaces, and designed the assistant experience.',
    ],
    impact: 'Workforce insights became faster to reach and easier to trust: leaders move from a headline metric to its regional drivers in a couple of steps, with AI answers they can verify.',
    features: [
      { name: 'Workforce at a glance', text: 'Headcount, attrition, utilisation, open roles and engagement, each with its trend and a short explanation.' },
      { name: 'Drill-down analytics', text: 'From a headline metric to region, function and time, with forecasts shown against actuals.' },
      { name: 'Ask Nova', text: 'An assistant that answers workforce questions with the numbers and charts behind them, ready to add to a report.' },
    ],
    images: {
      hero: 'assets/projects/value-hero.svg',
      gallery: 'assets/projects/value-gallery.svg',
      prototype: 'assets/projects/value-prototype.svg',
    },
  }),
  enterprise({
    id: 'torque-business-intelligence',
    cover: 'assets/projects/torque-tile.svg',   // home tile only; the case study keeps its own images
    screen: 'assets/projects/torque-screen.svg',
    title: 'Torque Business Intelligence',
    category: 'Enterprise AI · Business intelligence',
    tagline: 'An AI-powered business intelligence platform for the leadership of a global mobility manufacturer.',
    accent: '#ff6a3d',
    client: 'Global mobility manufacturer',
    role: 'UI/UX Designer',
    year: '2026',
    team: 'Team of 7, alongside junior analysts',
    overview: 'Torque Business Intelligence gives leadership one view of **financial performance, operations, demand and sustainability**.\n\nDirectors start from the metrics that matter this quarter, see how they compare with forecast and ask the AI assistant **what moved them**, without waiting for a reporting cycle.',
    challenge: 'Business teams lost time to complex data, heavy reporting workflows and slow insight discovery, which delayed decisions at the top.',
    contribution: [
      'Worked as workflow creator and AI integrator in a team of 7, alongside junior analysts.',
      'Took the project from research to AI integration, designing intelligent workflows and AI-assisted analytics.',
      'Built scalable dashboard experiences tailored to leadership and director-level profiles.',
    ],
    impact: 'Insight discovery sped up: forecasts, variances and their causes now sit one question away, helping leaders act on the quarter while it is still happening.',
    features: [
      { name: 'Quarter at a glance', text: 'Sales, segment income, margin, units and price & mix against forecast, with good and bad news equally clear.' },
      { name: 'Forecast vs actual', text: 'Trends with forecast bands, regional splits and a variance table, built for director-level reviews.' },
      { name: 'Ask Torque', text: 'Plain-language questions answered with a bridge chart of the drivers, so a variance explains itself.' },
    ],
    images: {
      hero: 'assets/projects/torque-hero.svg',
      gallery: 'assets/projects/torque-gallery.svg',
      prototype: 'assets/projects/torque-prototype.svg',
    },
  }),
];

window.CONTACT = {
  email: 'groverkhush.2002@gmail.com',
  phone: '+91 830764 7284',
  linkedin: 'https://www.linkedin.com/in/gurwaanshgrover',
  linkedinLabel: '@gurwaanshgrover',
  thought: 'Design needs patience to build clarity and enough passion to keep refining it until it feels effortless.',
};
