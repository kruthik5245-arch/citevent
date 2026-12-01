/* ==========================================================================
   CIT Event Registration Portal — sample data for the initial demo
   Dates are generated relative to "today" so the demo always looks current.
   ========================================================================== */
(function (global) {
  'use strict';

  var CIT = (global.CIT = global.CIT || {});

  var DEPARTMENTS = [
    { name: 'Computer Science and Engineering', code: '104', short: 'CSE' },
    { name: 'Information Technology', code: '121', short: 'IT' },
    { name: 'Electronics and Communication Engineering', code: '106', short: 'ECE' },
    { name: 'Electrical and Electronics Engineering', code: '103', short: 'EEE' },
    { name: 'Mechanical Engineering', code: '114', short: 'MECH' },
    { name: 'Civil Engineering', code: '101', short: 'CIVIL' },
    { name: 'Chemical Engineering', code: '113', short: 'CHEM' },
    { name: 'Artificial Intelligence and Data Science', code: '142', short: 'AIDS' },
    { name: 'Biotechnology', code: '130', short: 'BT' },
    { name: 'Computer Applications (MCA)', code: '232', short: 'MCA' }
  ];

  var YEARS = ['I Year', 'II Year', 'III Year', 'IV Year'];
  var YEAR_CODES = { 'I Year': '25', 'II Year': '24', 'III Year': '23', 'IV Year': '22' };
  var EVENT_TYPES = ['Seminar', 'Workshop', 'Hackathon', 'Cultural', 'Sports', 'Outreach'];

  /* --- name pool used to generate believable sample registrations --------- */
  var NAMES = [
    'Aarthi Sundaram', 'Abhinav Ramesh', 'Aditya Krishnan', 'Aishwarya Iyer',
    'Akash Balaji', 'Amritha Nair', 'Anand Sekar', 'Ananya Pillai',
    'Aravind Kumar', 'Archana Devi', 'Arjun Prasad', 'Ashwin Raj',
    'Balaji Subramanian', 'Bhavana Reddy', 'Charulatha Menon', 'Deepak Vignesh',
    'Divya Lakshmi', 'Ganesh Muthu', 'Gayathri Raman', 'Hari Prasad',
    'Indhu Priya', 'Janani Rajesh', 'Karthik Selvam', 'Kavya Suresh',
    'Kiruthika Mani', 'Lokesh Kannan', 'Madhumitha Bala', 'Manoj Pandian',
    'Meenakshi Sundaram', 'Nandhini Devi', 'Naveen Chandran', 'Pavithra Ravi',
    'Pooja Meenakshi', 'Praveen Kumar', 'Priya Dharshini', 'Rahul Venkatesh',
    'Ramesh Babu', 'Sandhya Mohan', 'Sanjay Karthik', 'Saravanan Murugan',
    'Shalini Ganesh', 'Sneha Vijay', 'Sridhar Natarajan', 'Suresh Anand',
    'Swetha Ramesh', 'Tamil Selvan', 'Vaishnavi Kumar', 'Varun Chakravarthy',
    'Vidhya Sagar', 'Vishnu Prasad'
  ];

  /* --- the demo student who owns the sample registration history --------- */
  var DEMO_STUDENT = {
    email: 'arjun.kumar@cit.edu.in',
    fullName: 'Arjun Kumar',
    rollNumber: '711523104042',
    department: 'Computer Science and Engineering',
    year: 'III Year',
    phone: '9843012345'
  };

  function build() {
    var u = CIT.util;
    var now = new Date();
    var stamp = now.toISOString();

    /** date `offset` days from today, at HH:mm -> "YYYY-MM-DDTHH:mm" */
    function slot(offset, time) {
      var d = u.parseDate(u.addDays(now, offset));
      var parts = String(time || '09:00').split(':');
      d.setHours(+parts[0], +parts[1], 0, 0);
      return d;
    }

    function dayOf(offset) {
      return u.toISODate(u.addDays(now, offset));
    }

    function deadline(offset, time) {
      return u.toLocalInput(slot(offset, time));
    }

    /* ================================================================ events */
    var events = [
      {
        id: 'evt-codestorm',
        title: 'CodeStorm 2026 — National Hackathon',
        type: 'Hackathon',
        department: 'Computer Science and Engineering',
        organizer: 'Department of Computer Science & Engineering',
        organizerEmail: 'cse.events@cit.edu.in',
        summary:
          'A twelve-hour build sprint where teams ship a working prototype for civic-tech problem statements, mentored by industry engineers and judged by CIT alumni founders.',
        description: [
          'CodeStorm is CIT\u2019s flagship student hackathon, now in its ninth edition. Teams of two to four pick one of six problem statements released on the morning of the event and build a working prototype before the evening demo round.',
          'Every team is paired with a mentor from the organising alumni network. Mentors rotate through the hall every two hours for design reviews, architecture sanity checks, and deployment help. A hardware corner with sensors, microcontrollers and 3D printing support is available on request.',
          'The final hour is a demo round in front of a jury of engineers from product companies and CIT faculty. Prototypes are judged on problem understanding, working functionality, technical depth and the clarity of the demonstration.'
        ],
        problemStatements: [
          'Campus mobility: help students find and share transport to railway stations and bus stands.',
          'Waste intelligence: a low-cost sensor and dashboard for canteen food waste.',
          'Accessible classrooms: tools that help hearing-impaired students follow lectures.',
          'Open innovation: any problem statement you can defend in the demo round.'
        ],
        highlights: [
          '\u20B940,000 total prize pool with separate first-year track',
          'Direct shortlist to the internal Smart India Hackathon round',
          'Free meals, Wi-Fi, hardware corner and sleep pods',
          'Participation certificates for every team that demos'
        ],
        agenda: [
          { time: '08:00', title: 'Registration and kit distribution' },
          { time: '09:00', title: 'Problem statements released, hacking begins' },
          { time: '13:00', title: 'Lunch and mentor design review round 1' },
          { time: '17:00', title: 'Code freeze and submission on the portal' },
          { time: '18:30', title: 'Demo round with jury' },
          { time: '20:30', title: 'Prize distribution and closing' }
        ],
        date: dayOf(19),
        start: '09:00',
        end: '21:00',
        venue: 'Central Seminar Hall, Main Block',
        venueNote: 'Ground floor, entry from the main quadrangle side.',
        capacity: 120,
        registrationDeadline: deadline(15, '17:00'),
        fee: 'Free for CIT students',
        eligibility: 'Open to all departments. Teams of 2\u20134. Bring your own laptop.',
        contactName: 'Dr. S. Meenakshi',
        contactPhone: '08272 2574071',
        contactEmail: 'cse.events@cit.edu.in',
        tone: 'navy',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-team',
            label: 'Team name',
            type: 'text',
            required: true,
            placeholder: 'e.g. Null Pointer Exception',
            help: 'Use the same team name for all your teammates.'
          },
          {
            id: 'q-size',
            label: 'Team size',
            type: 'select',
            required: true,
            options: ['Solo', '2 members', '3 members', '4 members']
          },
          {
            id: 'q-track',
            label: 'Preferred problem statement',
            type: 'select',
            required: false,
            options: [
              'Campus mobility',
              'Waste intelligence',
              'Accessible classrooms',
              'Open innovation'
            ]
          },
          {
            id: 'q-experience',
            label: 'Have you attended a hackathon before?',
            type: 'radio',
            required: true,
            options: ['This is my first', 'Once or twice', 'Regular participant']
          },
          {
            id: 'q-github',
            label: 'GitHub profile or portfolio (optional)',
            type: 'text',
            required: false,
            placeholder: 'https://github.com/username'
          },
          {
            id: 'q-tshirt',
            label: 'T-shirt size',
            type: 'select',
            required: true,
            options: ['S', 'M', 'L', 'XL', 'XXL']
          }
        ]
      },
      {
        id: 'evt-aiml',
        title: 'Applied AI & Machine Learning Bootcamp',
        type: 'Workshop',
        department: 'Information Technology',
        organizer: 'Department of Information Technology',
        organizerEmail: 'it.events@cit.edu.in',
        summary:
          'A hands-on, laptop-required bootcamp that takes you from a blank notebook to a deployed image-classification API in a single day.',
        description: [
          'This bootcamp is designed for students who have written some Python but have never trained a model end to end. We start with data cleaning and feature preparation, train and evaluate two models, then wrap the better one in a small API and deploy it to a free hosting tier.',
          'Sessions are led by IT department faculty with support from final-year students who have completed industry internships in machine learning. Every participant works on their own machine, and all notebooks are shared at the end of the day.',
          'Bring a laptop with at least 8 GB of RAM and Python 3.10 or newer installed. Lab systems are available for a limited number of participants who do not have a laptop.'
        ],
        highlights: [
          'Train and evaluate two real models on real campus data',
          'Deploy an inference API by the end of the day',
          'All notebooks and datasets shared with participants',
          'Certificate of completion for full-day attendance'
        ],
        agenda: [
          { time: '09:30', title: 'Environment setup and Python refresher' },
          { time: '10:45', title: 'Data cleaning and feature engineering' },
          { time: '12:00', title: 'Training your first model' },
          { time: '14:00', title: 'Evaluation, overfitting and tuning' },
          { time: '15:30', title: 'Wrapping the model in an API' },
          { time: '16:00', title: 'Deployment clinic and Q&A' }
        ],
        date: dayOf(7),
        start: '09:30',
        end: '16:30',
        venue: 'IT Laboratory 3, B Block, 2nd Floor',
        venueNote: 'Lab systems are limited. Laptops strongly recommended.',
        capacity: 60,
        registrationDeadline: deadline(4, '17:00'),
        fee: 'Free for CIT students',
        eligibility: 'II, III and IV year students of any department with basic Python knowledge.',
        contactName: 'Prof. R. Karthikeyan',
        contactPhone: '08272 2574095',
        contactEmail: 'it.events@cit.edu.in',
        tone: 'teal',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-laptop',
            label: 'Will you bring your own laptop?',
            type: 'radio',
            required: true,
            options: ['Yes', 'No \u2014 I need a lab system'],
            help: 'Lab systems are allocated on a first-come basis.'
          },
          {
            id: 'q-python',
            label: 'How would you rate your Python comfort?',
            type: 'select',
            required: true,
            options: ['Beginner', 'Intermediate', 'Advanced']
          },
          {
            id: 'q-learning',
            label: 'What do you most want to learn?',
            type: 'textarea',
            required: false,
            placeholder: 'One or two lines is plenty.'
          }
        ]
      },
      {
        id: 'evt-placement',
        title: 'Placement Readiness Workshop — Aptitude & Interviews',
        type: 'Workshop',
        department: 'Training and Placement',
        organizer: 'Training & Placement Cell',
        organizerEmail: 'placement@cit.edu.in',
        summary:
          'A three-hour clinic on quantitative aptitude, group discussions, and the behavioural interview questions that decide most campus offers.',
        description: [
          'The Training & Placement Cell runs this workshop every semester for students entering the placement cycle. It covers the aptitude patterns used by recruiters who visit CIT, a mock group discussion with live feedback, and a structured approach to the behavioural interview round.',
          'Recruiters consistently tell us that technically strong candidates lose offers on communication and structure rather than on core knowledge. This session is built around that gap.',
          'Participants receive the current aptitude question bank, a resume checklist and a list of the top 40 behavioural questions with suggested answer frameworks.'
        ],
        highlights: [
          'Current aptitude question bank and resume checklist',
          'Live mock group discussion with faculty feedback',
          'Answer frameworks for the 40 most common behavioural questions',
          'Open to III and IV year students of all departments'
        ],
        agenda: [
          { time: '10:00', title: 'Placement process overview and timelines' },
          { time: '10:30', title: 'Quantitative and logical aptitude patterns' },
          { time: '11:30', title: 'Group discussion simulation' },
          { time: '12:15', title: 'Behavioural interviews and resume clinic' }
        ],
        date: dayOf(5),
        start: '10:00',
        end: '13:00',
        venue: 'Training & Placement Cell Auditorium',
        venueNote: 'Admin Block, first floor, above the examination cell.',
        capacity: 150,
        registrationDeadline: deadline(3, '17:00'),
        fee: 'Free',
        eligibility: 'III and IV year students of all departments.',
        contactName: 'Mr. P. Vijayakumar',
        contactPhone: '08272 2574030',
        contactEmail: 'placement@cit.edu.in',
        tone: 'maroon',
        certificate: false,
        status: 'published',
        questions: [
          {
            id: 'q-role',
            label: 'Which role are you targeting?',
            type: 'select',
            required: true,
            options: ['Software development', 'Core engineering', 'Data and analytics', 'Consulting', 'Undecided']
          },
          {
            id: 'q-cgpa',
            label: 'Current CGPA',
            type: 'text',
            required: false,
            placeholder: 'e.g. 8.42'
          }
        ]
      },
      {
        id: 'evt-robotics',
        title: 'Robotics & Automation Showcase',
        type: 'Seminar',
        department: 'Mechanical Engineering',
        organizer: 'Department of Mechanical Engineering & Robotics Club',
        organizerEmail: 'robotics.club@cit.edu.in',
        summary:
          'Student-built robots, industrial automation demos and a talk on the state of collaborative robotics in Coorg\u2019s plantation and food-processing units.',
        description: [
          'The Robotics Club opens its workshop for a day. Final-year project teams demonstrate autonomous ground vehicles, a pick-and-place arm built on a shoestring budget, and an agricultural rover designed for small farms around Coorg.',
          'A guest session from an automation engineer at a local manufacturing firm covers where collaborative robots are actually being deployed, what skills plants are hiring for, and how students can get internships on the shop floor.',
          'The showcase is open to all departments and years, and first-year students are especially encouraged to attend to find a project team to join.'
        ],
        highlights: [
          'Live demos of six student-built robots',
          'Industry talk on collaborative robotics',
          'Robotics Club recruitment desk open all day',
          'Open to all departments, no registration fee'
        ],
        agenda: [
          { time: '10:00', title: 'Inauguration and club overview' },
          { time: '10:30', title: 'Student project demonstrations' },
          { time: '12:00', title: 'Guest talk: collaborative robotics in manufacturing' },
          { time: '14:00', title: 'Open workshop and hands-on stations' }
        ],
        date: dayOf(11),
        start: '10:00',
        end: '15:00',
        venue: 'Mechanical Engineering Annex Auditorium',
        venueNote: 'Next to the thermal engineering lab.',
        capacity: 200,
        registrationDeadline: deadline(8, '12:00'),
        fee: 'Free',
        eligibility: 'Open to all students of CIT.',
        contactName: 'Dr. K. Ramesh Babu',
        contactPhone: '08272 2574052',
        contactEmail: 'robotics.club@cit.edu.in',
        tone: 'gold',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-interest',
            label: 'Are you interested in joining the Robotics Club?',
            type: 'radio',
            required: false,
            options: ['Yes, add me to the mailing list', 'Just attending the showcase']
          }
        ]
      },
      {
        id: 'evt-rangoli',
        title: 'Rangoli & Fine Arts Competition',
        type: 'Cultural',
        department: 'Cultural Committee',
        organizer: 'CIT Cultural Committee',
        organizerEmail: 'cultural@cit.edu.in',
        summary:
          'The traditional kick-off to Kalai Vizha: a rangoli competition on the quadrangle with a simultaneous sketch and poster track.',
        description: [
          'Teams of two to four create a rangoli within a four-by-four foot marked area using colour powder supplied by the committee. Designs must be original and are judged on concept, symmetry, colour balance and finish.',
          'A parallel track invites individual entries in pencil sketching and hand-painted posters on the theme \u201CTraditions in a Modern Campus\u201D. Paper and boards are provided; participants bring their own colours and brushes.',
          'Setup begins at 08:00 and judging closes at 12:00. Winning entries are displayed in the main block lobby for the rest of the festival.'
        ],
        highlights: [
          'Colour powder and marking tape provided',
          'Separate individual track for sketch and poster',
          'Winners announced at the Kalai Vizha valedictory',
          'Best first-year team gets a special mention'
        ],
        agenda: [
          { time: '08:00', title: 'Registration, area allotment and material pickup' },
          { time: '08:45', title: 'Competition begins' },
          { time: '11:45', title: 'Submission and clean-up' },
          { time: '12:00', title: 'Judging and results' }
        ],
        date: dayOf(16),
        start: '08:00',
        end: '13:00',
        venue: 'Main Quadrangle, Near Central Library',
        venueNote: 'Open-air event. Carry water and a cap.',
        capacity: 80,
        registrationDeadline: deadline(12, '20:00'),
        fee: '\u20B9100 per team (collected on the day)',
        eligibility: 'Teams of 2\u20134. Individual entries allowed in the sketch track.',
        contactName: 'Ms. Divya Priyadharshini',
        contactPhone: '08272 2574088',
        contactEmail: 'cultural@cit.edu.in',
        tone: 'maroon',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-track',
            label: 'Which track are you entering?',
            type: 'radio',
            required: true,
            options: ['Rangoli (team)', 'Sketch (individual)', 'Poster (individual)']
          },
          {
            id: 'q-theme',
            label: 'Rough idea or theme for your entry',
            type: 'textarea',
            required: false,
            placeholder: 'Optional, but helps the judges brief you.'
          }
        ]
      },
      {
        id: 'evt-ctf',
        title: 'Cyber Security CTF — Capture The Flag',
        type: 'Hackathon',
        department: 'Computer Science and Engineering',
        organizer: 'CIT Cyber Security Club',
        organizerEmail: 'cybersec@cit.edu.in',
        summary:
          'An eight-hour jeopardy-style capture-the-flag with web exploitation, forensics, cryptography and reverse engineering challenges.',
        description: [
          'A jeopardy-format CTF with four challenge categories and a live scoreboard. Challenges range from beginner to hard, so first-timers can score early flags while experienced players push the deeper reverse engineering and pwn challenges.',
          'Bring your own laptop. A Kali VM image and a set of starter hints are shared a day before the event. Using automated solvers and AI assistants is allowed, but you must be able to explain your approach to claim a bonus flag.',
          'The top three teams qualify for the inter-collegiate finals hosted by the Cyber Security Club in the following semester.'
        ],
        highlights: [
          'Four categories: web, forensics, crypto, reverse engineering',
          'Live scoreboard with instant flag validation',
          'Top three teams qualify for the inter-collegiate finals',
          'Hint system so beginners are never fully stuck'
        ],
        agenda: [
          { time: '10:00', title: 'Rules briefing and platform walkthrough' },
          { time: '10:30', title: 'Challenges go live' },
          { time: '15:00', title: 'Scoreboard freeze and lightning talks' },
          { time: '17:30', title: 'Challenge walkthroughs and prize distribution' }
        ],
        date: dayOf(13),
        start: '10:00',
        end: '18:00',
        venue: 'CSE Network Laboratory, C Block',
        venueNote: 'No personal switches or routers. Wired access provided.',
        capacity: 40,
        registrationDeadline: deadline(9, '17:00'),
        fee: 'Free',
        eligibility: 'CIT students only. Individual or teams of up to three.',
        contactName: 'Mr. V. Santhosh Kumar',
        contactPhone: '08272 2574077',
        contactEmail: 'cybersec@cit.edu.in',
        tone: 'navy',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-skill',
            label: 'How would you describe your CTF experience?',
            type: 'select',
            required: true,
            options: ['First CTF', 'A few practice events', 'Played inter-college events', 'Competed at national level']
          },
          {
            id: 'q-os',
            label: 'Which operating system will you use?',
            type: 'radio',
            required: true,
            options: ['Linux', 'Windows', 'macOS']
          },
          {
            id: 'q-team',
            label: 'Team name (leave blank to be assigned to a team)',
            type: 'text',
            required: false,
            placeholder: 'e.g. HexRiders'
          }
        ]
      },
      {
        id: 'evt-cricket',
        title: 'Inter-Department Cricket Tournament',
        type: 'Sports',
        department: 'Physical Education',
        organizer: 'Department of Physical Education',
        organizerEmail: 'sports@cit.edu.in',
        summary:
          'The annual eight-over knockout tournament between departments, played over three days on the main ground.',
        description: [
          'Every department fields one team of up to sixteen players. Matches are eight overs per side, played on a knockout basis across three days. The final is a twelve-over match under floodlights.',
          'Team captains must submit a playing eleven before their first match. Players may represent only their own department. Certificates are issued to the winning and runner-up teams, and to the player of the tournament.',
          'Spectators are welcome. The canteen runs an extended counter near the ground for the duration of the tournament.'
        ],
        highlights: [
          'Knockout format across three days',
          'Final played under floodlights',
          'Player of the tournament trophy',
          'Clothing and equipment support for teams that need it'
        ],
        agenda: [
          { time: '07:30', title: 'Team check-in and toss' },
          { time: '08:00', title: 'League and knockout matches' },
          { time: '13:00', title: 'Lunch interval' },
          { time: '15:30', title: 'Continued matches' }
        ],
        date: dayOf(21),
        start: '07:30',
        end: '17:00',
        venue: 'Main Sports Ground',
        venueNote: 'Behind the hostels, entry from the east gate.',
        capacity: 160,
        registrationDeadline: deadline(16, '18:00'),
        fee: 'Free',
        eligibility: 'One team per department. Twenty players may be registered per team.',
        contactName: 'Mr. M. Arumugam',
        contactPhone: '08272 2574066',
        contactEmail: 'sports@cit.edu.in',
        tone: 'teal',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-role',
            label: 'Your playing role',
            type: 'select',
            required: true,
            options: ['Batter', 'Bowler', 'All-rounder', 'Wicket keeper', 'Spectator / supporter']
          },
          {
            id: 'q-jersey',
            label: 'Jersey size',
            type: 'select',
            required: true,
            options: ['S', 'M', 'L', 'XL', 'XXL']
          },
          {
            id: 'q-captain',
            label: 'Are you the team captain?',
            type: 'radio',
            required: false,
            options: ['Yes', 'No']
          }
        ]
      },
      {
        id: 'evt-kalaivizha',
        title: 'Kalai Vizha 2026 — Annual Cultural Festival',
        type: 'Cultural',
        department: 'Cultural Committee',
        organizer: 'CIT Cultural Committee',
        organizerEmail: 'cultural@cit.edu.in',
        summary:
          'Two evenings of music, dance, drama and a battle-of-the-bands final on the open air theatre stage.',
        description: [
          'Kalai Vizha is the largest student-run event on the CIT calendar. The evening programme opens with classical performances from the music club, followed by department dance crews, a one-act play and the battle-of-the-bands final.',
          'Registration covers both evenings and includes a festival pass, entry to all stage events and a complimentary snack coupon. Seating is open; the front rows are reserved for participating teams until 30 minutes before each act.',
          'The festival closes with the prize distribution for all Kalai Vizha competitions, including rangoli, poster, solo singing and group dance.'
        ],
        highlights: [
          'Two evenings of stage performances',
          'Battle of the Bands final on day two',
          'Festival pass with snack coupon',
          'Prize distribution for all cultural competitions'
        ],
        agenda: [
          { time: '16:00', title: 'Gates open and festival bazaar' },
          { time: '17:00', title: 'Classical and folk performances' },
          { time: '18:30', title: 'Department dance crews' },
          { time: '20:00', title: 'Battle of the Bands final' },
          { time: '21:30', title: 'Prize distribution and close' }
        ],
        date: dayOf(24),
        start: '16:00',
        end: '22:00',
        venue: 'Open Air Theatre (OAT), Behind Main Block',
        venueNote: 'Outdoor seating. Festival pass required at the gate.',
        capacity: 600,
        registrationDeadline: deadline(20, '23:59'),
        fee: '\u20B9150 per student (includes snack coupon)',
        eligibility: 'Open to all CIT students. Alumni entry with prior registration.',
        contactName: 'Mr. S. Hariharan',
        contactPhone: '08272 2574088',
        contactEmail: 'cultural@cit.edu.in',
        tone: 'maroon',
        certificate: false,
        status: 'published',
        questions: [
          {
            id: 'q-pass',
            label: 'How many passes do you need?',
            type: 'select',
            required: true,
            options: ['1 (just me)', '2 (me and a guest)']
          },
          {
            id: 'q-performing',
            label: 'Are you performing in any event?',
            type: 'radio',
            required: false,
            options: ['Yes', 'No \u2014 attending as audience'],
            help: 'Performers still need a pass to enter the OAT.'
          }
        ]
      },
      {
        id: 'evt-green',
        title: 'Green Campus Drive — Tree Plantation & Clean-Up',
        type: 'Outreach',
        department: 'NSS & Youth Red Cross',
        organizer: 'NSS Unit & Youth Red Cross, CIT',
        organizerEmail: 'nss@cit.edu.in',
        summary:
          'A half-day campus drive to plant 250 saplings and clean up the lake bund, run with the Coorg municipal council\u2019s green wing.',
        description: [
          'The NSS unit and Youth Red Cross jointly organise this drive every semester. Volunteers plant saplings along the northern boundary, clear plastic waste from the lake bund and set up watering schedules for the following weeks.',
          'Gloves, bags, tools and refreshments are provided. Please wear closed shoes and clothing that can get muddy. Volunteers who complete the full drive receive a service certificate that counts toward NSS hours.',
          'Sapling adoption is available for volunteers who want to maintain a tree for the rest of the academic year.'
        ],
        highlights: [
          '250 saplings provided by the corporation green wing',
          'Service certificate counts toward NSS hours',
          'Sapling adoption option for the academic year',
          'Breakfast and refreshments provided'
        ],
        agenda: [
          { time: '08:00', title: 'Assembly and safety briefing at Admin Block portico' },
          { time: '08:30', title: 'Plantation along the northern boundary' },
          { time: '10:00', title: 'Lake bund clean-up' },
          { time: '11:30', title: 'Watering schedule setup and close' }
        ],
        date: dayOf(27),
        start: '08:00',
        end: '12:00',
        venue: 'Campus Grounds — assemble at Admin Block Portico',
        venueNote: 'Wear closed shoes. Tools and gloves are provided.',
        capacity: 100,
        registrationDeadline: deadline(23, '18:00'),
        fee: 'Free',
        eligibility: 'Open to all students, faculty and staff.',
        contactName: 'Dr. A. Lakshmi Priya',
        contactPhone: '08272 2574102',
        contactEmail: 'nss@cit.edu.in',
        tone: 'teal',
        certificate: true,
        status: 'published',
        questions: [
          {
            id: 'q-adopt',
            label: 'Would you like to adopt a sapling?',
            type: 'radio',
            required: false,
            options: ['Yes, assign me one', 'Not this time']
          }
        ]
      },
      {
        id: 'evt-cloud',
        title: 'Cloud Computing Seminar — AWS & Azure Essentials',
        type: 'Seminar',
        department: 'Information Technology',
        organizer: 'Department of Information Technology',
        organizerEmail: 'it.events@cit.edu.in',
        summary:
          'An overview of core cloud services, certification paths and the cost traps that catch students running their first side projects.',
        description: [
          'This seminar walked through the service models that matter in practice: compute, storage, managed databases and identity. Live demos compared the equivalent AWS and Azure offerings side by side.',
          'The second half covered certification paths, free-tier limits and the billing mistakes that regularly cost students money. Slides and a cheat sheet of hands-on labs were shared with all registrants.'
        ],
        highlights: ['Live AWS and Azure service comparison', 'Certification roadmap handout', 'Free-tier and billing cheat sheet'],
        agenda: [
          { time: '14:00', title: 'Cloud service models in practice' },
          { time: '15:00', title: 'Certification paths and free-tier limits' },
          { time: '16:00', title: 'Q&A' }
        ],
        date: dayOf(-18),
        start: '14:00',
        end: '16:30',
        venue: 'IT Seminar Hall, B Block',
        venueNote: 'Session completed.',
        capacity: 120,
        registrationDeadline: deadline(-21, '17:00'),
        fee: 'Free',
        eligibility: 'Open to all students.',
        contactName: 'Prof. R. Karthikeyan',
        contactPhone: '08272 2574095',
        contactEmail: 'it.events@cit.edu.in',
        tone: 'navy',
        certificate: true,
        status: 'published',
        questions: []
      },
      {
        id: 'evt-alumni',
        title: 'Alumni Interaction — Careers in Product Engineering',
        type: 'Seminar',
        department: 'Alumni Association',
        organizer: 'CIT Alumni Association',
        organizerEmail: 'alumni@cit.edu.in',
        summary:
          'Four alumni working as product engineers talked about the difference between service and product roles, and how to prepare for both.',
        description: [
          'An interactive session with four alumni from the 2014\u20132018 batches, now working at product companies in Bengaluru and Chennai. The panel covered how product engineering interviews differ from service company interviews, what portfolio projects actually signal competence, and how to evaluate an offer.',
          'The session closed with an open networking hour and a resume review desk.'
        ],
        highlights: ['Panel of four alumni product engineers', 'Resume review desk', 'Open networking hour'],
        agenda: [
          { time: '15:00', title: 'Panel discussion' },
          { time: '16:15', title: 'Open Q&A' },
          { time: '16:45', title: 'Networking and resume reviews' }
        ],
        date: dayOf(-34),
        start: '15:00',
        end: '17:00',
        venue: 'Central Seminar Hall, Main Block',
        venueNote: 'Session completed.',
        capacity: 180,
        registrationDeadline: deadline(-37, '17:00'),
        fee: 'Free',
        eligibility: 'Open to all students.',
        contactName: 'Ms. R. Nandhini',
        contactPhone: '08272 2574110',
        contactEmail: 'alumni@cit.edu.in',
        tone: 'gold',
        certificate: false,
        status: 'published',
        questions: []
      },
      {
        id: 'evt-iot',
        title: 'IoT Summer Internship Orientation',
        type: 'Seminar',
        department: 'Electronics and Communication Engineering',
        organizer: 'Department of Electronics & Communication Engineering',
        organizerEmail: 'ece.events@cit.edu.in',
        summary:
          'Orientation for the summer internship programme in embedded and IoT systems. Draft \u2014 agenda still being finalised.',
        description: [
          'This orientation explains the structure of the summer internship programme in embedded and IoT systems, the labs students will work in, and the deliverables expected at the end of the internship.'
        ],
        highlights: ['Internship structure and deliverables', 'Lab allocation process'],
        agenda: [],
        date: dayOf(34),
        start: '11:00',
        end: '12:30',
        venue: 'ECE Seminar Hall, D Block',
        venueNote: 'Venue to be confirmed.',
        capacity: 70,
        registrationDeadline: deadline(30, '17:00'),
        fee: 'Free',
        eligibility: 'III year ECE and EEE students.',
        contactName: 'Dr. N. Senthil Kumar',
        contactPhone: '08272 2574060',
        contactEmail: 'ece.events@cit.edu.in',
        tone: 'navy',
        certificate: false,
        status: 'draft',
        questions: []
      }
    ];

    events.forEach(function (ev) {
      ev.createdAt = stamp;
      ev.updatedAt = stamp;
      ev.createdBy = ev.organizerEmail;
      ev.isSeed = true;
    });

    /* ========================================================= registrations */
    var registrations = [];
    var students = {};

    function deptFor(index) {
      return DEPARTMENTS[index % DEPARTMENTS.length];
    }

    function rollFor(dept, year, serial) {
      var yc = YEAR_CODES[year] || '23';
      return '7115' + yc + dept.code + String(serial).padStart(3, '0');
    }

    function makeStudent(index) {
      var dept = deptFor(index * 3 + 1);
      var year = YEARS[index % YEARS.length];
      var name = NAMES[index % NAMES.length];
      var serial = 12 + index * 7;
      var email = name
        .toLowerCase()
        .replace(/[^a-z ]/g, '')
        .split(' ')
        .join('.') + '.' + dept.short.toLowerCase() + '@cit.edu.in';
      return {
        email: email,
        fullName: name,
        rollNumber: rollFor(dept, year, serial),
        department: dept.name,
        year: year,
        phone: '9' + String(840000000 + index * 137911).slice(0, 9)
      };
    }

    function answersFor(event, index) {
      var out = {};
      (event.questions || []).forEach(function (q, qi) {
        if (q.type === 'select' || q.type === 'radio') {
          if (q.options && q.options.length) {
            out[q.id] = q.options[(index + qi) % q.options.length];
          }
        } else if (q.type === 'text' && q.required) {
          out[q.id] = q.id === 'q-team' ? 'Team ' + String.fromCharCode(65 + (index % 26)) : 'Sample answer';
        } else if (q.type === 'textarea' && q.required) {
          out[q.id] = 'Looking forward to this session.';
        }
      });
      return out;
    }

    var eventById = {};
    events.forEach(function (ev) {
      eventById[ev.id] = ev;
    });

    var counter = 0;

    function pushRegistration(eventId, student, status, index) {
      var event = eventById[eventId];
      if (!event) return;

      var registeredAt = u.addHours(u.addDays(now, -(2 + (index % 24))), -((index * 3) % 9));
      var eventStart = u.parseDate(event.date);
      if (registeredAt >= eventStart) {
        registeredAt = u.addDays(eventStart, -(1 + (index % 5)));
      }
      var deadlineAt = u.parseDate(event.registrationDeadline);
      if (deadlineAt && registeredAt > deadlineAt) {
        registeredAt = u.addDays(deadlineAt, -2);
      }

      registrations.push({
        id: 'CIT-' + String(10000 + counter * 37).slice(-4) + String.fromCharCode(65 + (counter % 26)),
        eventId: eventId,
        studentEmail: student.email,
        fullName: student.fullName,
        citEmail: student.email,
        rollNumber: student.rollNumber,
        department: student.department,
        year: student.year,
        phone: student.phone,
        answers: answersFor(event, index),
        registeredAt: registeredAt.toISOString(),
        status: status,
        history: [
          {
            at: registeredAt.toISOString(),
            status: status,
            note: status === 'waitlisted' ? 'Event was full \u2014 added to waitlist' : 'Registration received'
          }
        ]
      });
      counter++;
    }

    // Bulk sample registrations, per event
    var bulkPlan = [
      { eventId: 'evt-codestorm', confirmed: 33, waitlisted: 0 },
      { eventId: 'evt-aiml', confirmed: 60, waitlisted: 2 },
      { eventId: 'evt-placement', confirmed: 61, waitlisted: 0 },
      { eventId: 'evt-robotics', confirmed: 27, waitlisted: 0 },
      { eventId: 'evt-rangoli', confirmed: 31, waitlisted: 0 },
      { eventId: 'evt-ctf', confirmed: 40, waitlisted: 6 },
      { eventId: 'evt-cricket', confirmed: 47, waitlisted: 0 },
      { eventId: 'evt-kalaivizha', confirmed: 96, waitlisted: 0 },
      { eventId: 'evt-green', confirmed: 19, waitlisted: 0 },
      { eventId: 'evt-cloud', confirmed: 68, attended: 44, cancelled: 5 },
      { eventId: 'evt-alumni', confirmed: 0, attended: 52, cancelled: 7 }
    ];

    bulkPlan.forEach(function (plan, planIndex) {
      for (var i = 0; i < plan.confirmed; i++) {
        var student = makeStudent(planIndex * 11 + i);
        pushRegistration(plan.eventId, student, plan.confirmed === 0 ? 'attended' : 'confirmed', i + planIndex);
      }
      for (var w = 0; w < (plan.waitlisted || 0); w++) {
        pushRegistration(plan.eventId, makeStudent(planIndex * 11 + 40 + w), 'waitlisted', 60 + w + planIndex);
      }
      for (var a = 0; a < (plan.attended || 0); a++) {
        pushRegistration(plan.eventId, makeStudent(planIndex * 11 + 70 + a), 'attended', 70 + a + planIndex);
      }
      for (var c = 0; c < (plan.cancelled || 0); c++) {
        var cs = makeStudent(planIndex * 11 + 96 + c);
        var before = registrations.length;
        pushRegistration(plan.eventId, cs, 'cancelled', 96 + c + planIndex);
        if (registrations.length > before) {
          registrations[registrations.length - 1].history.push({
            at: u.addDays(now, -(1 + c)).toISOString(),
            status: 'cancelled',
            note: 'Cancelled by student'
          });
        }
      }
    });

    // The demo student's own history — one of each status
    var demo = DEMO_STUDENT;
    students[u.normaliseEmail(demo.email)] = {
      email: demo.email,
      fullName: demo.fullName,
      rollNumber: demo.rollNumber,
      department: demo.department,
      year: demo.year,
      phone: demo.phone,
      lastSignIn: null
    };

    function demoRegistration(eventId, status, daysAgo, note) {
      var event = eventById[eventId];
      var at = u.addHours(u.addDays(now, -daysAgo), -3);
      registrations.push({
        id: 'CIT-' + u.randomId('', 6),
        eventId: eventId,
        studentEmail: demo.email,
        fullName: demo.fullName,
        citEmail: demo.email,
        rollNumber: demo.rollNumber,
        department: demo.department,
        year: demo.year,
        phone: demo.phone,
        answers: answersFor(event, 3),
        registeredAt: at.toISOString(),
        status: status,
        history: [
          {
            at: at.toISOString(),
            status: status,
            note: status === 'waitlisted' ? 'Event was full \u2014 added to waitlist' : 'Registration received'
          }
        ].concat(
          note
            ? [{ at: u.addDays(at, 2).toISOString(), status: 'cancelled', note: note }]
            : []
        )
      });
    }

    demoRegistration('evt-codestorm', 'confirmed', 6);
    demoRegistration('evt-placement', 'confirmed', 2);
    demoRegistration('evt-ctf', 'waitlisted', 4, null);
    demoRegistration('evt-cloud', 'attended', 26);
    demoRegistration('evt-alumni', 'cancelled', 40, 'Cancelled by student \u2014 schedule clash');
    demoRegistration('evt-kalaivizha', 'confirmed', 1);

    // Fix the demo student's answers so they read like a real submission
    registrations.forEach(function (r) {
      if (u.normaliseEmail(r.studentEmail) !== demo.email) return;
      if (r.eventId === 'evt-codestorm') {
        r.answers = {
          'q-team': 'Null Pointer Exception',
          'q-size': '4 members',
          'q-track': 'Accessible classrooms',
          'q-experience': 'Once or twice',
          'q-github': 'https://github.com/arjunkumar',
          'q-tshirt': 'L'
        };
      }
      if (r.eventId === 'evt-placement') {
        r.answers = { 'q-role': 'Software development', 'q-cgpa': '8.42' };
      }
      if (r.eventId === 'evt-ctf') {
        r.answers = { 'q-skill': 'A few practice events', 'q-os': 'Linux', 'q-team': 'HexRiders' };
      }
      if (r.eventId === 'evt-kalaivizha') {
        r.answers = { 'q-pass': '1 (just me)', 'q-performing': 'No \u2014 attending as audience' };
      }
    });

    // Register the demo student's profile for everyone else too, so the
    // organizer view can show a complete picture if needed.
    registrations.forEach(function (r) {
      var key = u.normaliseEmail(r.studentEmail);
      if (!students[key]) {
        students[key] = {
          email: r.citEmail,
          fullName: r.fullName,
          rollNumber: r.rollNumber,
          department: r.department,
          year: r.year,
          phone: r.phone,
          lastSignIn: null
        };
      }
    });

    return {
      version: 1,
      createdAt: stamp,
      events: events,
      registrations: registrations,
      students: students
    };
  }

  CIT.seed = {
    build: build,
    DEPARTMENTS: DEPARTMENTS,
    YEARS: YEARS,
    EVENT_TYPES: EVENT_TYPES,
    NAMES: NAMES,
    DEMO_STUDENT: DEMO_STUDENT
  };
})(window);
