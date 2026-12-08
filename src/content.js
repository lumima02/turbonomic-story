// All copy and links live here, so edits never touch layout code.
// Source: Figma "05 Hi-fi Prototype v2" (snapshot 2026-11-16).

export const DEMO_URL = 'https://demo-now.techzone.ibm.com/psl/gvi0r5c'; // Turbonomic product tour (IBM TechZone)
export const CASE_STUDIES = {
  Atruvia: 'https://www.ibm.com/case-studies/atruvia-turbonomic',
  Metzler: 'https://www.ibm.com/case-studies/metzler'
};

// 3D renders: put Blender images in /public/renders and add `render: 'renders/scene-01.png'`
// to a scene (or to a trade-off option). That scene then shows the image instead of the
// animated blocks; scenes without a render keep the blocks.
// Title screen before the story. The wordmark shrinks into the header as you scroll into the first scene.
export const TITLE = {
  eyebrow: 'IBM Software · Application resource management',
  prefix: 'IBM',
  name: 'Turbonomic',
  subtitle: 'Align infrastructure resources with application demand to help maintain performance and control costs.'
};

// Color key shown just above the blocks in The problem, where the colors are introduced. It leaves with that scene.
export const LEGEND = {
  scenes: ['problem'],
  items: [
    { color: 'teal', label: 'Healthy' },
    { color: 'yellow', label: 'Oversized: wasted spend' },
    { color: 'red', label: 'Congested: slow service' }
  ]
};

export const SCENES = [
  {
    id: 'banking',
    eyebrow: 'Any industry, across hybrid cloud environments',
    headline: 'Every business runs on applications.',
    body: 'Checkouts, payments, patient records, production lines: when the app behind them slows down, revenue and trust slip with it. In New Relic’s 2026 survey, businesses reported that high-impact IT outages cost an average of $1.85 million per hour.¹',
    footnote: '¹ New Relic 2026 Observability Forecast, September 2026',
    footnoteUrl: 'https://newrelic.com/press-release/20260922',
    stageLabel: 'A balanced cluster of healthy infrastructure blocks floating above a base plate.'
  },
  {
    id: 'problem',
    eyebrow: 'The problem',
    headline: 'Some resources sit idle while others are overwhelmed.',
    body: 'Teams often size infrastructure for peaks such as market open, month-end close and payday. As demand changes, some workloads have more resources than they need while others face constraints. In Flexera’s 2026 survey, respondents estimated that 29% of their cloud infrastructure and platform services spend was wasted.²',
    footnote: '² Flexera 2026 State of the Cloud Report (IaaS and PaaS spend)',
    footnoteUrl: 'https://www.flexera.com/about-us/press-center/flexera-finds-cloud-value-is-rising-while-ai-waste-grows',
    tags: [
      { label: '3 oversized', status: 'warning' },
      { label: '2 congested', status: 'error' },
      { label: '4 healthy', status: 'success' }
    ],
    tips: {
      idle: 'Idle: a reporting server sized for quarter-end, unused most of the month',
      pressure: 'Under pressure: the payments service is running out of memory during payday volume'
    },
    // Hover reasons for the stage's other unhealthy blocks, keyed 'layer-cell' (cells run back corner to front,
    // row by row). The two hotspot blocks reuse `tips` above. Text before the first colon shows in bold.
    blockTips: {
      '0-5': 'Oversized: a test environment still sized for last year’s migration, using a fraction of its CPU',
      '0-6': 'Oversized: an overnight settlement server that sits mostly idle through the trading day',
      '0-8': 'Congested: the mobile banking app runs short of CPU when lunchtime traffic peaks'
    },
    stageLabel: 'Three blocks are oversized and yellow, two are congested and red, and four are healthy.'
  },
  {
    id: 'trade-off',
    eyebrow: 'The trade-off',
    headline: 'Without real-time insight, every choice is a trade-off.',
    options: [
      { name: 'safe', label: 'Play it safe', body: 'Teams may allocate extra resources to protect client-facing services during peaks. That buffer can increase costs when demand falls.', cost: 90, risk: 20,
        stageLabel: 'Extra oversized blocks are stacked across the plate.',
        blockTips: {   // hypothetical; layer 1 is the stacked extra capacity
          '0-0': 'Oversized: the payments cluster is sized for payday and averages 20% CPU the rest of the month',
          '0-2': 'Oversized: the trading platform got double the memory after last year’s slowdown and was never trimmed back',
          '0-4': 'Oversized: a standby host kept ready for market open sits idle by mid-morning',
          '0-6': 'Oversized: the reporting database is sized for year-end close, eleven months early',
          '0-8': 'Oversized: the customer portal still holds capacity reserved for a campaign that ended in spring',
          '1-0': 'Oversized: an extra host added as a peak-season buffer, running mostly empty',
          '1-1': 'Oversized: spare capacity bought ahead of growth that hasn’t arrived',
          '1-3': 'Oversized: a duplicate environment kept for failover tests that run twice a year',
          '1-4': 'Oversized: headroom added just in case, with no data on whether it’s needed'
        } },
      { name: 'cut', label: 'Cut costs', body: 'Trim capacity to meet budget targets. Costs drop until trading volume spikes and transactions slow down.', cost: 30, risk: 85,
        stageLabel: 'Blocks are removed and most of the remaining ones are congested.',
        blockTips: {   // hypothetical
          '0-2': 'Congested: payments now share a host that runs out of memory at payday volume',
          '0-4': 'Congested: the trading platform queues orders at market open since its CPU was cut',
          '0-6': 'Congested: online banking slows at month-end with half the hosts it had'
        } },
      { name: 'balance', label: 'Use Turbonomic', body: 'Match resources to demand in real time. Performance holds through market open and month-end, and idle capacity stops adding to the bill.', cost: 35, risk: 15,
        stageLabel: 'Every block is healthy and right-sized.', bridge: null }   // no closing line: the scroll cue says it
    ],
    bridge: 'There’s a third option.',   // points at the third tab; an option's own bridge (null for none) replaces it
    footnote: 'Cost and risk bars are illustrative.'
  },
  {
    id: 'visibility',
    eyebrow: 'Full-stack visibility',
    headline: 'See how applications depend on infrastructure.',
    body: 'Turbonomic maps relationships between applications and the infrastructure that supports them. Teams can use that view to understand where a resource constraint may affect performance and where resources are underused.',
    footnote: 'Supply chain counts are illustrative.',
    supplyChain: [
      { label: 'Business application', count: 12, segs: [['green', 0.75], ['yellow', 0.25]] },
      { label: 'Application component', count: 48, segs: [['green', 0.7], ['yellow', 0.2], ['red', 0.1]] },
      { label: 'Virtual machine', count: 320, segs: [['green', 0.55], ['yellow', 0.3], ['red', 0.15]] },
      { label: 'Host', count: 24, segs: [['green', 0.6], ['yellow', 0.15], ['red', 0.25]] },
      { label: 'Storage', count: 16, segs: [['green', 0.8], ['yellow', 0.2]] }
    ],
    platforms: ['VMware vSphere', 'Red Hat OpenShift', 'Kubernetes', 'AWS', 'Microsoft Azure', 'Google Cloud', 'IBM Cloud'],
    stageLabel: 'The stack separates into applications, compute, and storage layers while a scan connects them.'
  },
  {
    id: 'automation',
    eyebrow: 'Intelligent automation',
    headline: 'Choose which actions to automate.',
    body: 'Teams can review recommended changes, execute supported actions manually, or automate selected actions within policies they define.',
    actions: [
      { id: 'payments', title: 'Give the payments service more memory', detail: 'Resize up · payments-api-vm · VMem 8 GB → 12 GB', category: 'Performance', done: false, cell: 8,
        why: 'Memory use peaked at 94% during payday volume, and the service started swapping.' },
      { id: 'risk', title: 'Move risk analytics to a quieter host', detail: 'Move · risk-analytics-vm · host-03 → host-07', category: 'Performance', done: false, cell: 3,
        why: 'host-03 is contended at market open, which slows risk models; host-07 has headroom.' },
      { id: 'reporting', title: 'Trim an oversized quarter-end reporting server', detail: 'Resize down · reporting-vm · 8 vCPU → 4 vCPU', category: 'Efficiency', done: false, cell: 5,
        why: 'CPU use has stayed under 10% for 30 days outside quarter-end.' }
    ],
    // How teams adopt automation at their own pace. The highlighted step follows the demo: Recommend until an action
    // is executed, Approve once one is, Automate when the toggle is on.
    control: [
      { label: 'Recommend', text: 'Review every action first' },
      { label: 'Approve', text: 'Route selected changes through ServiceNow for approval' },
      { label: 'Automate', text: 'Policies run the ones you trust' }
    ],
    quote: {
      text: 'With Turbonomic in automation, managing our environment has become completely effortless.',
      name: 'Thomas Maag',
      role: 'Infrastructure Engineer, Metzler'
    },
    stageLabel: 'Blocks resize and move toward balance as each action is executed.'
  },
  {
    id: 'results',
    eyebrow: 'Proven results',
    headline: 'How customers improved infrastructure efficiency.',
    body: 'Atruvia retired more than 1,000 physical servers in 18 months, reducing its server footprint by 20% while maintaining availability. Metzler Bank supported 10% growth in virtual machines without buying additional hardware.',
    stats: [
      { value: '20%', label: 'smaller server footprint in 18 months', source: 'Atruvia' },
      { value: '10%', label: 'VM growth absorbed with no new hardware', source: 'Metzler' },
      { value: '1,000+', label: 'servers decommissioned without affecting availability', source: 'Atruvia', small: true }
    ],
    // The customer switcher: each one sets the stage's before/after picture (illustrative, drawn from that customer's
    // published result) and highlights its own figures. `name` matches the stats' `source` and CASE_STUDIES.
    customers: [
      {
        name: 'Atruvia',
        before: 'Before · 9 hosts, 5 oversized',
        after: 'After · 7 hosts, all healthy',
        stageLabel: 'Atruvia, illustrated: nine hosts, five of them oversized, consolidate to seven healthy hosts, a footprint about 20% smaller.',
        // Hover reasons for the "before" blocks, drawn from the Atruvia case study (CASE_STUDIES.Atruvia).
        blockTips: {
          '0-0': 'Oversized: Atruvia’s optimization was manual and reactive, so spare capacity went unnoticed',
          '0-2': 'Oversized: capacity like this was consolidated as Atruvia decommissioned over 1,000 physical servers in 18 months',
          '0-4': 'Oversized: without real-time visibility from containers to physical servers, idle headroom was hard to see',
          '0-6': 'Oversized: consolidating it helped cut Atruvia’s hardware footprint by 20% without affecting availability',
          '0-8': 'Oversized: each infrastructure layer was optimized on its own, without the context of the whole estate'
        }
      },
      {
        name: 'Metzler',
        before: 'Before · 10% more VMs, 3 congested, 2 idle',
        after: 'After · Same 9 hosts, all healthy',
        stageLabel: 'Metzler, illustrated: after 10% more virtual machines arrive, three of the nine hosts are congested while two sit oversized; rebalanced, the same nine hosts all run healthy, with no new hardware.',
        // Hover reasons for the "before" blocks, drawn from the Metzler case study (CASE_STUDIES.Metzler).
        blockTips: {
          '0-1': 'Congested: 10% more virtual machines land on the same hardware, with no new hosts to absorb them',
          '0-2': 'Oversized: Turbonomic found underutilized virtual machines at Metzler that the team could size down',
          '0-4': 'Congested: before Turbonomic, Metzler’s team fixed performance issues by hand, on the fly',
          '0-6': 'Oversized: teams kept asking for more resources, but “more does not always equate to better”',
          '0-7': 'Congested: load wasn’t rebalanced automatically; Metzler now automates vMotions across clusters to keep performance healthy'
        }
      }
    ],
    illustrationNote: 'The counts shown here are illustrative. They do not represent actual figures from Atruvia or Metzler.',   // above the before/after blocks
    footnoteNearContent: true,   // sits just under the case study links instead of at the foot of the screen
    footnote: 'Atruvia is the IT provider for Germany’s cooperative banks, serving 91 million bank accounts. Metzler is a Frankfurt-based bank with more than 340 years in financial services.',
    stageLabel: 'A before and after comparison: imbalanced blocks on one side, a fully healthy cluster on the other.'
  },
  {
    id: 'next-steps',
    eyebrow: 'Next steps',
    headline: 'See how Turbonomic makes resource recommendations.',
    body: 'Explore a self-guided product tour and watch Turbonomic assure performance and control costs across hybrid infrastructure. No sign-up needed.',
    audiences: [
      { role: 'IT operations', text: 'See which workloads are constrained and what action to take.' },
      { role: 'FinOps teams', text: 'Identify rightsizing opportunities to review with engineering.' },
      { role: 'Application owners', text: 'Understand which resource changes can help your application handle peak demand.' }
    ],
    share: {
      label: 'Turbonomic product story',
      heading: 'Share this page',
      body: 'Send this overview to colleagues who weren’t in the meeting, like finance, procurement, or your CIO.',
      toastTitle: 'Link copied',
      toastBody: 'Paste it into an email or chat to share this page.'
    },
    stageLabel: 'The balanced cluster lifts off the plate and floats again.'
  }
];
