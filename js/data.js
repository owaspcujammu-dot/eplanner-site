/* =====================================================================
   SENTINEL//EVENTS — event catalog data
   ---------------------------------------------------------------------
   This is the ONLY file you need to edit to change the catalog.

   - FAMILIES        : the filter groups shown as chips in the directory.
   - EVENT_TYPES     : one object per event category (the directory cards).
   - DEFAULT_CHECKLIST: prep items every saved event gets, per group.

   Event type fields
     id          unique, lowercase, no spaces (used in saved data — don't
                 rename an id once people have saved events with it)
     name        display name
     code        2–4 letter badge shown on the card
     family      one of the FAMILIES ids
     formats     any of 'in-person' | 'virtual' | 'hybrid'
     levels      any of 'Beginner' | 'Intermediate' | 'Advanced'
     duration    free text, e.g. '2–5 days'
     audience    who it is for (one sentence)
     summary     one-line card description
     description longer explanation shown in the details dialog
     activities  what participants typically do (bullet list)
     prep        extra checklist items per group, merged with DEFAULT_CHECKLIST
                 groups: registration | setup | materials | followup
   ===================================================================== */

window.CYBER_EVENT_DATA = (function () {
  'use strict';

  /* Filter groups. `accent` is the neon color used on that family's cards. */
  const FAMILIES = [
    { id: 'competitions', name: 'Competitions', accent: '#ff3ec8' },
    { id: 'learning',     name: 'Learning',     accent: '#00e5ff' },
    { id: 'community',    name: 'Community',    accent: '#3dff9a' },
    { id: 'exercises',    name: 'Exercises & Drills', accent: '#ffb547' },
    { id: 'awareness',    name: 'Awareness',    accent: '#b88cff' },
    { id: 'industry',     name: 'Industry & Research', accent: '#5aa9ff' }
  ];

  /* Checklist groups, in display order. */
  const CHECKLIST_GROUPS = [
    { id: 'registration', name: 'Registration' },
    { id: 'setup',        name: 'Tools & setup' },
    { id: 'materials',    name: 'Materials' },
    { id: 'followup',     name: 'Follow-up' }
  ];

  /* Items every saved event starts with. An item may be a plain string, or
     { text, formats } to include it only for events with one of those formats. */
  const DEFAULT_CHECKLIST = {
    registration: [
      'Register and save the confirmation',
      'Block the time in your work calendar',
      { text: 'Book travel and lodging', formats: ['in-person', 'hybrid'] },
      { text: 'Save the join link and test it', formats: ['virtual', 'hybrid'] }
    ],
    setup: [
      'Charge laptop and pack charger / adapters',
      { text: 'Test camera, mic and network', formats: ['virtual', 'hybrid'] }
    ],
    materials: [
      'Write down goals and questions for this event'
    ],
    followup: [
      'Write a short recap of what you learned',
      'Connect with people you met'
    ]
  };

  const EVENT_TYPES = [
    /* ------------------------------ Competitions ------------------------------ */
    {
      id: 'ctf',
      name: 'Capture the Flag (CTF)',
      code: 'CTF',
      family: 'competitions',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '8–48 hours',
      audience: 'Students, hobbyists, and practitioners who want to test offensive and defensive skills.',
      summary: 'Solve security puzzles against the clock to find hidden "flags" for points.',
      description: 'A Capture the Flag is a competition where individuals or teams solve security challenges. ' +
        'Jeopardy-style CTFs offer a board of challenges across categories; attack-defense CTFs give every team ' +
        'a vulnerable service to patch while attacking everyone else\'s. Each solved challenge reveals a flag string ' +
        'that is submitted for points.',
      activities: [
        'Exploit web, binary (pwn), crypto, reversing, forensics, and OSINT challenges',
        'Split the challenge board across team members and share findings',
        'Submit flags to a live scoreboard',
        'Publish write-ups explaining solutions after the event ends'
      ],
      prep: {
        registration: ['Form or join a team and agree on a team name'],
        setup: ['Prepare a Linux VM with your usual tools', 'Set up a shared notes doc and team chat channel'],
        materials: ['Gather cheat sheets for common challenge categories'],
        followup: ['Publish or read write-ups for unsolved challenges']
      }
    },
    {
      id: 'hackathon',
      name: 'Security Hackathon',
      code: 'HACK',
      family: 'competitions',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner', 'Intermediate'],
      duration: '24–72 hours',
      audience: 'Developers, designers, and security folks who want to build something new fast.',
      summary: 'Build a working security tool or prototype with a team in a short sprint.',
      description: 'A hackathon is a build sprint. Teams form around an idea — a detection tool, a privacy app, ' +
        'an automation script — and ship a working prototype before the deadline. Judges score projects on impact, ' +
        'technical depth, and presentation.',
      activities: [
        'Pitch ideas and form teams',
        'Design, code, and test a prototype',
        'Get help from mentors and sponsor engineers',
        'Demo the project to judges in a short presentation'
      ],
      prep: {
        registration: ['Read the theme, rules, and judging criteria'],
        setup: ['Set up a shared code repository', 'Check the sponsor APIs or datasets you plan to use'],
        materials: ['Prepare a slide template for the final demo'],
        followup: ['Clean up the repo and add a README']
      }
    },
    {
      id: 'bugbounty',
      name: 'Live Bug Bounty Event',
      code: 'BBTY',
      family: 'competitions',
      formats: ['in-person', 'virtual'],
      levels: ['Intermediate', 'Advanced'],
      duration: '1–3 days (plus pre-event recon)',
      audience: 'Experienced, often invited, vulnerability researchers.',
      summary: 'Hunt for real vulnerabilities in a sponsor\'s systems for cash rewards.',
      description: 'At a live hacking event, an organization opens a defined scope of its real products to a group ' +
        'of researchers. Valid, in-scope vulnerabilities are reported through a platform and paid according to ' +
        'severity. Strict rules of engagement apply: only test what is in scope.',
      activities: [
        'Study the scope and rules of engagement',
        'Recon targets and test for vulnerabilities',
        'Write clear reports with reproduction steps and impact',
        'Collaborate with the sponsor\'s security team on triage'
      ],
      prep: {
        registration: ['Sign the rules of engagement / NDA', 'Confirm payout and tax details on the platform'],
        setup: ['Configure your proxy, scanners, and test accounts', 'Prepare a report template'],
        materials: ['Collect scope notes and asset lists'],
        followup: ['Track open reports until they are resolved']
      }
    },
    {
      id: 'cyberrange',
      name: 'Cyber Defense Competition',
      code: 'BLUE',
      family: 'competitions',
      formats: ['in-person', 'virtual'],
      levels: ['Intermediate', 'Advanced'],
      duration: '1–3 days',
      audience: 'Student and professional blue teams, SOC analysts, and sysadmins.',
      summary: 'Defend a simulated network against a live red team while keeping services up.',
      description: 'In a cyber defense competition, each team inherits a network on a cyber range — often poorly ' +
        'configured — and must harden it, keep business services running, and respond to attacks from a ' +
        'professional red team. Scoring combines uptime, incident reports, and business "injects".',
      activities: [
        'Inventory and harden systems quickly',
        'Monitor logs and respond to intrusions',
        'Complete business tasks ("injects") under time pressure',
        'Write incident reports for the scoring team'
      ],
      prep: {
        registration: ['Confirm team roster and roles'],
        setup: ['Practice hardening scripts for Windows and Linux'],
        materials: ['Prepare incident report and inject templates'],
        followup: ['Hold a team debrief and review the scoring feedback']
      }
    },

    /* -------------------------------- Learning -------------------------------- */
    {
      id: 'bootcamp',
      name: 'Training Bootcamp',
      code: 'BOOT',
      family: 'learning',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner', 'Intermediate'],
      duration: '1–12 weeks',
      audience: 'Career changers, junior staff, and anyone building a skill set quickly.',
      summary: 'An intensive, structured course that builds job-ready skills fast.',
      description: 'A bootcamp is a short, intense course with lectures, labs, and assessments. It often targets a ' +
        'specific role — SOC analyst, penetration tester, cloud security engineer — and may end with a capstone ' +
        'project or a certification exam voucher.',
      activities: [
        'Attend daily lectures and live demos',
        'Complete hands-on labs and assignments',
        'Work on a capstone project',
        'Practice for certification or job interviews'
      ],
      prep: {
        registration: ['Confirm payment, schedule, and any prerequisites'],
        setup: ['Install the lab environment before day one'],
        materials: ['Review the syllabus and any pre-reading'],
        followup: ['Update your CV and portfolio with new skills']
      }
    },
    {
      id: 'workshop',
      name: 'Hands-on Workshop',
      code: 'WKSP',
      family: 'learning',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '2–8 hours',
      audience: 'Practitioners who want to learn one specific tool or technique.',
      summary: 'A focused, lab-driven session on a single skill — follow along on your own laptop.',
      description: 'Workshops are short, practical sessions led by an instructor. They usually cover one topic, ' +
        'such as malware triage, cloud misconfigurations, threat hunting with a query language, or hardware hacking, ' +
        'and rely on participants following along in a lab.',
      activities: [
        'Follow a guided lab step by step',
        'Ask questions and troubleshoot with the instructor',
        'Take home lab files and exercises'
      ],
      prep: {
        setup: ['Install required tools / download the lab VM in advance'],
        materials: ['Bring any hardware listed by the organizer'],
        followup: ['Repeat the lab once on your own within a week']
      }
    },
    {
      id: 'webinar',
      name: 'Webinar',
      code: 'WEB',
      family: 'learning',
      formats: ['virtual'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '45–90 minutes',
      audience: 'Anyone who wants a quick briefing on a topic without travel.',
      summary: 'An online talk or panel, usually with live Q&A.',
      description: 'A webinar is a presentation or panel streamed online. Topics range from threat briefings and ' +
        'research talks to product overviews. Many offer continuing education (CPE) credits for certification holders.',
      activities: [
        'Watch a live presentation or panel',
        'Ask questions in chat or Q&A',
        'Download slides and the recording'
      ],
      prep: {
        materials: ['Prepare one or two questions for Q&A'],
        followup: ['Claim CPE credits if offered']
      }
    },
    {
      id: 'certexam',
      name: 'Certification Exam Day',
      code: 'CERT',
      family: 'learning',
      formats: ['in-person', 'virtual'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '2–48 hours (practical exams run longer)',
      audience: 'Candidates sitting a security certification exam.',
      summary: 'Sit a proctored exam — multiple choice or hands-on practical.',
      description: 'Exam day is when a candidate takes a proctored certification test, either at a test center or ' +
        'online with remote proctoring. Practical exams may give you a lab and 24 hours or more to compromise ' +
        'targets, followed by a written report.',
      activities: [
        'Check in with ID and complete proctor checks',
        'Answer questions or work through a practical lab',
        'Write an exam report (for practical exams)'
      ],
      prep: {
        registration: ['Confirm exam time, time zone, and test center / proctor', 'Check ID requirements'],
        setup: ['Run the proctoring system check (online exams)', 'Clear your desk and room per exam rules'],
        materials: ['Finish a final review of weak domains', 'Plan meals and breaks for long exams'],
        followup: ['Submit CPE / renewal details once certified']
      }
    },

    /* -------------------------------- Community ------------------------------- */
    {
      id: 'conference',
      name: 'Security Conference',
      code: 'CONF',
      family: 'community',
      formats: ['in-person', 'hybrid'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '2–5 days',
      audience: 'Practitioners, researchers, leaders, and students across the field.',
      summary: 'Multi-track talks, trainings, villages, and an expo hall.',
      description: 'A conference brings the security community together for keynotes, research talks, ' +
        'training courses, and networking. Larger events add an expo hall, contests, and "villages" dedicated to ' +
        'topics like lockpicking, hardware, or cloud.',
      activities: [
        'Attend keynotes and research talks',
        'Visit villages, contests, and the expo hall',
        'Network at socials and hallway conversations',
        'Take paid pre-conference trainings'
      ],
      prep: {
        registration: ['Buy the badge early — popular events sell out'],
        materials: ['Shortlist talks you can\'t miss', 'Bring business cards or a QR code to your profile'],
        followup: ['Watch recordings of talks you missed']
      }
    },
    {
      id: 'communitycon',
      name: 'Community-run Con',
      code: 'CCON',
      family: 'community',
      formats: ['in-person'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '1–2 days',
      audience: 'Local community members, first-time speakers, and students.',
      summary: 'A low-cost, volunteer-run local conference — great for first talks.',
      description: 'Community-run conferences are organized by local volunteers, are inexpensive or free, and give ' +
        'new speakers a stage. They are a friendly entry point into the security scene and a good place to find ' +
        'mentors and local jobs.',
      activities: [
        'Listen to talks from local practitioners',
        'Volunteer or give a first talk',
        'Join small contests and lockpicking tables'
      ],
      prep: {
        registration: ['Consider volunteering — it often includes a free ticket'],
        followup: ['Join the event\'s community chat to stay in touch']
      }
    },
    {
      id: 'meetup',
      name: 'Meetup',
      code: 'MEET',
      family: 'community',
      formats: ['in-person', 'hybrid'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '2–3 hours',
      audience: 'Anyone interested in security — local chapters welcome all levels.',
      summary: 'An informal evening gathering with a talk or two and networking.',
      description: 'Meetups are regular, informal gatherings — often monthly — run by local groups or ' +
        'professional association chapters. Expect one or two short talks, lightning talks, and plenty of time to chat.',
      activities: [
        'Listen to short talks or lightning talks',
        'Network with local professionals',
        'Find study groups and mentors'
      ],
      prep: {
        registration: ['RSVP so organizers can plan food and space']
      }
    },
    {
      id: 'careerfair',
      name: 'Cyber Career Fair',
      code: 'JOBS',
      family: 'community',
      formats: ['in-person', 'virtual'],
      levels: ['Beginner', 'Intermediate'],
      duration: '1 day',
      audience: 'Students, career changers, and job seekers.',
      summary: 'Meet employers, get CV reviews, and interview on the spot.',
      description: 'Career fairs connect employers with candidates. Many security events host one, with resume ' +
        'reviews, mock interviews, and talks on breaking into the field.',
      activities: [
        'Talk with recruiters and hiring managers',
        'Get resume / CV feedback',
        'Take part in on-site or virtual interviews'
      ],
      prep: {
        registration: ['Research the employers attending'],
        materials: ['Print or prepare an updated CV', 'Practice a 30-second introduction'],
        followup: ['Send thank-you notes to recruiters within 48 hours']
      }
    },

    /* ---------------------------- Exercises & Drills -------------------------- */
    {
      id: 'tabletop',
      name: 'Tabletop Exercise',
      code: 'TTX',
      family: 'exercises',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '2–4 hours',
      audience: 'Executives, legal, communications, IT, and security teams together.',
      summary: 'Talk through a simulated incident to test plans and decision-making.',
      description: 'A tabletop exercise is a discussion-based simulation. A facilitator walks the group through a ' +
        'realistic scenario — ransomware, a data breach, a supplier compromise — revealing new details ("injects") ' +
        'over time. No systems are touched; the goal is to find gaps in plans, roles, and communication.',
      activities: [
        'Respond to a scenario as it unfolds',
        'Make decisions on containment, legal, and communications',
        'Identify gaps in the incident response plan',
        'Agree on action items in a hot wash'
      ],
      prep: {
        registration: ['Confirm all required roles (exec, legal, comms, IT) can attend'],
        materials: ['Bring a copy of the incident response plan and contact list'],
        followup: ['Write the after-action report and assign owners to gaps']
      }
    },
    {
      id: 'irdrill',
      name: 'Incident Response Drill',
      code: 'IRD',
      family: 'exercises',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Intermediate', 'Advanced'],
      duration: 'Half day – 2 days',
      audience: 'SOC analysts, incident responders, and IT operations.',
      summary: 'A hands-on, technical rehearsal of detecting and containing an attack.',
      description: 'Unlike a tabletop, an incident response drill is operational: responders use their real tools ' +
        'against simulated attacker activity in a test environment. It measures how quickly the team detects, ' +
        'triages, contains, and recovers.',
      activities: [
        'Detect simulated attacker activity in logs and alerts',
        'Run triage, containment, and evidence collection',
        'Follow and test runbooks / playbooks',
        'Measure time-to-detect and time-to-contain'
      ],
      prep: {
        registration: ['Confirm the drill scope and safe environment with leadership'],
        setup: ['Verify access to SIEM, EDR, and forensic tools', 'Check out-of-band communication channels'],
        materials: ['Print runbooks and escalation contacts'],
        followup: ['Update runbooks with lessons learned']
      }
    },
    {
      id: 'redteam',
      name: 'Red Team Exercise',
      code: 'RED',
      family: 'exercises',
      formats: ['in-person', 'virtual'],
      levels: ['Advanced'],
      duration: '1–6 weeks',
      audience: 'Authorized offensive security teams and the defenders they test.',
      summary: 'An authorized, goal-driven adversary simulation against a real organization.',
      description: 'A red team exercise emulates a real adversary to test an organization\'s detection and ' +
        'response end to end. It runs under written authorization with agreed objectives, rules of engagement, and ' +
        'emergency contacts. Most defenders are not told in advance.',
      activities: [
        'Agree objectives and rules of engagement with sponsors',
        'Emulate attacker tactics to reach defined goals',
        'Keep a detailed activity log for deconfliction',
        'Report findings and replay them with defenders'
      ],
      prep: {
        registration: ['Get signed authorization and rules of engagement'],
        setup: ['Set up and test infrastructure within the agreed scope'],
        materials: ['Share emergency stop contacts with the white cell'],
        followup: ['Deliver the report and run a replay with the blue team']
      }
    },
    {
      id: 'purpleteam',
      name: 'Purple Team Exercise',
      code: 'PRPL',
      family: 'exercises',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Intermediate', 'Advanced'],
      duration: '1–5 days',
      audience: 'Red and blue teams working side by side.',
      summary: 'Attackers and defenders collaborate to test and tune detections in real time.',
      description: 'In a purple team exercise, the offensive team runs techniques one at a time while defenders ' +
        'watch. After each step they check whether it was logged, detected, and alerted, then tune detections on ' +
        'the spot.',
      activities: [
        'Run attack techniques mapped to a framework such as MITRE ATT&CK',
        'Check telemetry and alerts after each technique',
        'Write or tune detection rules together'
      ],
      prep: {
        setup: ['Confirm log sources are flowing to the SIEM'],
        materials: ['Agree a list of techniques to test'],
        followup: ['Track new detections through to production']
      }
    },

    /* -------------------------------- Awareness ------------------------------- */
    {
      id: 'awareness',
      name: 'Security Awareness Week',
      code: 'AWR',
      family: 'awareness',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Beginner'],
      duration: '1 day – 1 month',
      audience: 'All employees, students, or members of the public.',
      summary: 'Short talks, games, and quizzes that build everyday security habits.',
      description: 'Awareness events teach non-specialists the basics — passwords and passkeys, phishing, safe ' +
        'browsing, and reporting incidents. They are often timed with a national awareness month and use games and ' +
        'prizes to keep people engaged.',
      activities: [
        'Attend short talks or lunch-and-learns',
        'Play quizzes, escape rooms, or spot-the-phish games',
        'Learn how to report suspicious activity'
      ],
      prep: {
        registration: ['Announce the schedule to all staff'],
        materials: ['Prepare posters, quizzes, and prizes'],
        followup: ['Share a summary and survey to measure impact']
      }
    },
    {
      id: 'phishsim',
      name: 'Phishing Simulation Campaign',
      code: 'PHSH',
      family: 'awareness',
      formats: ['virtual'],
      levels: ['Beginner'],
      duration: '1–4 weeks',
      audience: 'Employees across an organization; run by the security team.',
      summary: 'Send safe, simulated phishing emails to measure and improve reporting.',
      description: 'A phishing simulation sends realistic but harmless emails to staff, with approval from ' +
        'leadership and HR. It measures click and report rates and gives on-the-spot training to people who click.',
      activities: [
        'Receive and (ideally) report simulated phishing emails',
        'Complete short training if a link is clicked',
        'Review anonymized results as a team'
      ],
      prep: {
        registration: ['Get approval from leadership and HR'],
        setup: ['Allow-list the simulation platform with mail admins'],
        materials: ['Prepare landing-page training content'],
        followup: ['Share results without naming individuals']
      }
    },

    /* --------------------------- Industry & Research -------------------------- */
    {
      id: 'summit',
      name: 'Security Summit / Executive Forum',
      code: 'SUMT',
      family: 'industry',
      formats: ['in-person', 'hybrid'],
      levels: ['Advanced'],
      duration: '1–2 days',
      audience: 'CISOs, security leaders, and policy makers.',
      summary: 'Leadership-focused sessions on strategy, risk, and regulation.',
      description: 'Summits are smaller, invitation-style events for leaders. Sessions cover strategy, budgets, ' +
        'regulation, board reporting, and lessons from major incidents, with time for peer roundtables.',
      activities: [
        'Join panels and closed-door roundtables',
        'Benchmark programs with peers',
        'Meet vendors and policy makers'
      ],
      prep: {
        materials: ['Prepare discussion points on your top program risks'],
        followup: ['Share key takeaways with your leadership team']
      }
    },
    {
      id: 'research',
      name: 'Academic Research Symposium',
      code: 'ACAD',
      family: 'industry',
      formats: ['in-person', 'hybrid'],
      levels: ['Advanced'],
      duration: '2–4 days',
      audience: 'Researchers, PhD students, and industry R&D teams.',
      summary: 'Peer-reviewed papers on new attacks, defenses, and measurement studies.',
      description: 'Research symposia present peer-reviewed papers. Authors give short talks on their work, and ' +
        'attendees discuss results, artifacts, and future research directions. Many also host workshops on ' +
        'focused topics.',
      activities: [
        'Present or listen to paper talks',
        'Attend poster sessions and co-located workshops',
        'Discuss collaborations with other researchers'
      ],
      prep: {
        registration: ['Check visa and travel-grant deadlines early'],
        materials: ['Read the proceedings for sessions you plan to attend'],
        followup: ['Follow up on collaboration ideas']
      }
    },
    {
      id: 'policy',
      name: 'Governance & Compliance Forum',
      code: 'GRC',
      family: 'industry',
      formats: ['in-person', 'virtual', 'hybrid'],
      levels: ['Intermediate', 'Advanced'],
      duration: '1 day',
      audience: 'GRC, audit, privacy, and legal professionals.',
      summary: 'Sessions on regulation, audits, frameworks, and privacy law.',
      description: 'Governance, risk, and compliance (GRC) forums focus on frameworks, new regulations, audit ' +
        'readiness, and privacy. Expect practical sessions on mapping controls and preparing evidence.',
      activities: [
        'Learn about new or upcoming regulations',
        'Compare control frameworks and audit approaches',
        'Earn CPE credits'
      ],
      prep: {
        materials: ['List open audit or compliance questions to ask'],
        followup: ['Log CPE credits and share regulatory updates']
      }
    },
    {
      id: 'demo',
      name: 'Product Demo / Vendor Briefing',
      code: 'DEMO',
      family: 'industry',
      formats: ['in-person', 'virtual'],
      levels: ['Beginner', 'Intermediate', 'Advanced'],
      duration: '1–2 hours',
      audience: 'Security buyers, engineers evaluating tools, and decision makers.',
      summary: 'See a security product in action and ask hard questions before buying.',
      description: 'Vendor briefings and demos show how a security product works. They are most useful when you ' +
        'bring your own use cases and requirements so the demo answers your questions rather than following a ' +
        'standard script.',
      activities: [
        'Watch a live product demonstration',
        'Ask about integration, pricing, and data handling',
        'Request a trial or proof of concept'
      ],
      prep: {
        materials: ['Write down your requirements and must-have features'],
        followup: ['Score the product against your requirements']
      }
    }
  ];

  return { FAMILIES, CHECKLIST_GROUPS, DEFAULT_CHECKLIST, EVENT_TYPES };
})();
