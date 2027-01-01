// Verified percentage-based assessments recorded by GETI Administration.
// Catalogue copied from the existing GETI classic, teaching and flat assessment configurations.
// No examination questions or answer keys are included.
const CATALOG = {
  "TEFL": {
    "subjects": [
      "TEFL Foundations & Principles",
      "English Grammar",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Listening",
      "Teaching Speaking",
      "Teaching Reading",
      "Teaching Writing",
      "Assessment & Testing"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      168,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "TESOL": {
    "subjects": [
      "Introduction to TESOL",
      "English Grammar for Teachers",
      "Second Language Acquisition",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Listening & Speaking",
      "Teaching Reading & Writing",
      "Teaching Vocabulary & Pronunciation",
      "Assessment & Testing"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      168,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "TEYL": {
    "subjects": [
      "Introduction to TEYL",
      "Child Language Development",
      "Young Learner Psychology",
      "Teaching Vocabulary to Children",
      "Teaching Grammar to Children",
      "Teaching Listening & Speaking",
      "Teaching Reading & Writing",
      "Games & Activities",
      "Classroom Management for Children",
      "Assessment for Young Learners"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      168,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Computer Science": {
    "subjects": [
      "Computer Fundamentals",
      "Programming Fundamentals",
      "Algorithms",
      "Data Structures",
      "Databases",
      "Operating Systems",
      "Computer Networks",
      "Web Technologies",
      "Cybersecurity",
      "Software Engineering"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Microsoft Office": {
    "subjects": [
      "Computer Basics",
      "Microsoft Word",
      "Microsoft Excel",
      "Microsoft PowerPoint",
      "Microsoft Outlook",
      "Microsoft Access",
      "File Management",
      "Office Collaboration",
      "Document Productivity",
      "Office Security"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Management": {
    "subjects": [
      "Principles of Management",
      "Planning",
      "Organizing",
      "Staffing",
      "Leading",
      "Controlling",
      "Decision Making",
      "Operations Management",
      "Strategic Management",
      "Business Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Leadership": {
    "subjects": [
      "Leadership Foundations",
      "Leadership Styles",
      "Communication",
      "Motivation",
      "Team Leadership",
      "Conflict Management",
      "Decision Making",
      "Emotional Intelligence",
      "Change Leadership",
      "Ethical Leadership"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Entrepreneurship": {
    "subjects": [
      "Entrepreneurial Mindset",
      "Business Ideas",
      "Market Research",
      "Business Models",
      "Business Planning",
      "Marketing for Startups",
      "Startup Finance",
      "Operations",
      "Innovation",
      "Growth & Risk Management"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Tourism": {
    "subjects": [
      "Tourism Fundamentals",
      "Tourism Geography",
      "Travel Operations",
      "Tourism Marketing",
      "Customer Service",
      "Sustainable Tourism",
      "Tourism Economics",
      "Tourism Planning",
      "Cultural Tourism",
      "Tourism Management"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Tour Guide Formation": {
    "subjects": [
      "Tour Guiding Fundamentals",
      "Destination Knowledge",
      "Communication Skills",
      "Interpretation Techniques",
      "Tour Planning",
      "Group Management",
      "Safety & First Aid",
      "Cultural Awareness",
      "Customer Care",
      "Professional Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Hospitality Management": {
    "subjects": [
      "Hospitality Fundamentals",
      "Front Office Operations",
      "Housekeeping",
      "Food & Beverage",
      "Guest Service",
      "Hospitality Marketing",
      "Revenue Management",
      "Human Resources",
      "Hospitality Finance",
      "Quality & Safety"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Business English": {
    "subjects": [
      "Business Vocabulary",
      "Business Grammar",
      "Email Writing",
      "Meetings",
      "Presentations",
      "Negotiation",
      "Telephone English",
      "Reports",
      "Cross-cultural Communication",
      "Professional Communication"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Marketing": {
    "subjects": [
      "Marketing Fundamentals",
      "Market Research",
      "Consumer Behavior",
      "Segmentation & Targeting",
      "Branding",
      "Product Strategy",
      "Pricing",
      "Promotion",
      "Digital Marketing",
      "Marketing Analytics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Business Communication": {
    "subjects": [
      "Communication Fundamentals",
      "Business Writing",
      "Email Communication",
      "Meetings",
      "Presentations",
      "Interpersonal Communication",
      "Negotiation",
      "Cross-cultural Communication",
      "Reports & Proposals",
      "Communication Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Digital Communication": {
    "subjects": [
      "Digital Communication Basics",
      "Online Writing",
      "Social Media Communication",
      "Content Strategy",
      "Digital Branding",
      "Email Communication",
      "Visual Communication",
      "Online Collaboration",
      "Digital Etiquette",
      "Digital Analytics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Finance": {
    "subjects": [
      "Finance Fundamentals",
      "Financial Statements",
      "Time Value of Money",
      "Budgeting",
      "Investment Basics",
      "Risk & Return",
      "Working Capital",
      "Corporate Finance",
      "Financial Markets",
      "Financial Analysis"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Accounting": {
    "subjects": [
      "Accounting Fundamentals",
      "Double-entry Bookkeeping",
      "Journals & Ledgers",
      "Trial Balance",
      "Financial Statements",
      "Cash & Bank",
      "Inventory Accounting",
      "Cost Accounting",
      "Budgeting",
      "Accounting Controls"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Human Resources Management": {
    "subjects": [
      "HR Fundamentals",
      "Workforce Planning",
      "Recruitment",
      "Selection",
      "Training & Development",
      "Performance Management",
      "Compensation",
      "Employee Relations",
      "Labor Practices",
      "Strategic HR"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Project Management": {
    "subjects": [
      "Project Fundamentals",
      "Project Initiation",
      "Scope Management",
      "Schedule Management",
      "Cost Management",
      "Quality Management",
      "Resource Management",
      "Risk Management",
      "Communication & Stakeholders",
      "Project Closing"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "International Business": {
    "subjects": [
      "International Business Fundamentals",
      "Global Markets",
      "International Trade",
      "Foreign Market Entry",
      "Global Strategy",
      "International Marketing",
      "International Finance",
      "Cross-cultural Management",
      "Global Supply Chains",
      "International Business Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Customer Service": {
    "subjects": [
      "Customer Service Fundamentals",
      "Customer Needs",
      "Communication",
      "Service Quality",
      "Complaint Handling",
      "Problem Solving",
      "Customer Experience",
      "Telephone Service",
      "Digital Customer Service",
      "Customer Retention"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Environmental Science": {
    "subjects": [
      "Environmental Fundamentals",
      "Ecosystems",
      "Biodiversity",
      "Water Resources",
      "Air Pollution",
      "Waste Management",
      "Climate Change",
      "Energy Resources",
      "Environmental Management",
      "Sustainability"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Administrative Law": {
    "subjects": [
      "Administrative Law Foundations",
      "Public Administration",
      "Administrative Powers",
      "Rulemaking",
      "Administrative Decisions",
      "Public Procedures",
      "Judicial Review",
      "Public Accountability",
      "Public Service Ethics",
      "Administrative Remedies"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "International Cuisine": {
    "subjects": [
      "Culinary Fundamentals",
      "Food Safety",
      "Kitchen Organization",
      "European Cuisine",
      "Asian Cuisine",
      "African Cuisine",
      "American Cuisine",
      "Middle Eastern Cuisine",
      "Menu Planning",
      "International Food Presentation"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Waiter and Waitress Fundamentals": {
    "subjects": [
      "Food Service Fundamentals",
      "Table Setup",
      "Menu Knowledge",
      "Order Taking",
      "Serving Techniques",
      "Beverage Service",
      "Customer Care",
      "Food Safety",
      "Billing & Payment",
      "Professional Conduct"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Office Administration": {
    "subjects": [
      "Office Fundamentals",
      "Document Management",
      "Business Correspondence",
      "Scheduling",
      "Records Management",
      "Office Technology",
      "Meeting Administration",
      "Customer Reception",
      "Office Finance Basics",
      "Professional Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Public Relations": {
    "subjects": [
      "PR Fundamentals",
      "Publics & Stakeholders",
      "Media Relations",
      "PR Writing",
      "Campaign Planning",
      "Corporate Communication",
      "Crisis Communication",
      "Digital PR",
      "Event Communication",
      "PR Evaluation & Ethics"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Logistics and Supply Chain": {
    "subjects": [
      "Supply Chain Fundamentals",
      "Procurement",
      "Inventory Management",
      "Warehousing",
      "Transportation",
      "Distribution",
      "Demand Planning",
      "Supplier Management",
      "Logistics Technology",
      "Supply Chain Risk & Sustainability"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Hotel Management": {
    "subjects": [
      "Hotel Operations",
      "Front Office",
      "Reservations",
      "Housekeeping",
      "Food & Beverage",
      "Guest Relations",
      "Hotel Marketing",
      "Revenue Management",
      "Hotel Finance",
      "Hotel Safety & Quality"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Graphic Design": {
    "subjects": [
      "Graphic Design Foundations",
      "Graphic Design Core Concepts",
      "Graphic Design Principles",
      "Graphic Design Methods & Techniques",
      "Graphic Design Tools & Applications",
      "Graphic Design Planning & Practice",
      "Graphic Design Analysis & Problem Solving",
      "Graphic Design Professional Standards & Ethics",
      "Graphic Design Quality, Risk & Evaluation",
      "Graphic Design Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Web Development": {
    "subjects": [
      "Web Development Foundations",
      "Web Development Core Concepts",
      "Web Development Principles",
      "Web Development Methods & Techniques",
      "Web Development Tools & Applications",
      "Web Development Planning & Practice",
      "Web Development Analysis & Problem Solving",
      "Web Development Professional Standards & Ethics",
      "Web Development Quality, Risk & Evaluation",
      "Web Development Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Web Design": {
    "subjects": [
      "Web Design Foundations",
      "Web Design Core Concepts",
      "Web Design Principles",
      "Web Design Methods & Techniques",
      "Web Design Tools & Applications",
      "Web Design Planning & Practice",
      "Web Design Analysis & Problem Solving",
      "Web Design Professional Standards & Ethics",
      "Web Design Quality, Risk & Evaluation",
      "Web Design Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Cybersecurity": {
    "subjects": [
      "Cybersecurity Foundations",
      "Cybersecurity Core Concepts",
      "Cybersecurity Principles",
      "Cybersecurity Methods & Techniques",
      "Cybersecurity Tools & Applications",
      "Cybersecurity Planning & Practice",
      "Cybersecurity Analysis & Problem Solving",
      "Cybersecurity Professional Standards & Ethics",
      "Cybersecurity Quality, Risk & Evaluation",
      "Cybersecurity Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Data Science": {
    "subjects": [
      "Data Science Foundations",
      "Data Science Core Concepts",
      "Data Science Principles",
      "Data Science Methods & Techniques",
      "Data Science Tools & Applications",
      "Data Science Planning & Practice",
      "Data Science Analysis & Problem Solving",
      "Data Science Professional Standards & Ethics",
      "Data Science Quality, Risk & Evaluation",
      "Data Science Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Artificial Intelligence": {
    "subjects": [
      "Artificial Intelligence Foundations",
      "Artificial Intelligence Core Concepts",
      "Artificial Intelligence Principles",
      "Artificial Intelligence Methods & Techniques",
      "Artificial Intelligence Tools & Applications",
      "Artificial Intelligence Planning & Practice",
      "Artificial Intelligence Analysis & Problem Solving",
      "Artificial Intelligence Professional Standards & Ethics",
      "Artificial Intelligence Quality, Risk & Evaluation",
      "Artificial Intelligence Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Information Technology (IT)": {
    "subjects": [
      "Information Technology (IT) Foundations",
      "Information Technology (IT) Core Concepts",
      "Information Technology (IT) Principles",
      "Information Technology (IT) Methods & Techniques",
      "Information Technology (IT) Tools & Applications",
      "Information Technology (IT) Planning & Practice",
      "Information Technology (IT) Analysis & Problem Solving",
      "Information Technology (IT) Professional Standards & Ethics",
      "Information Technology (IT) Quality, Risk & Evaluation",
      "Information Technology (IT) Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Database Management": {
    "subjects": [
      "Database Management Foundations",
      "Database Management Core Concepts",
      "Database Management Principles",
      "Database Management Methods & Techniques",
      "Database Management Tools & Applications",
      "Database Management Planning & Practice",
      "Database Management Analysis & Problem Solving",
      "Database Management Professional Standards & Ethics",
      "Database Management Quality, Risk & Evaluation",
      "Database Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Networking": {
    "subjects": [
      "Networking Foundations",
      "Networking Core Concepts",
      "Networking Principles",
      "Networking Methods & Techniques",
      "Networking Tools & Applications",
      "Networking Planning & Practice",
      "Networking Analysis & Problem Solving",
      "Networking Professional Standards & Ethics",
      "Networking Quality, Risk & Evaluation",
      "Networking Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Programming Fundamentals": {
    "subjects": [
      "Programming Fundamentals Foundations",
      "Programming Fundamentals Core Concepts",
      "Programming Fundamentals Principles",
      "Programming Fundamentals Methods & Techniques",
      "Programming Fundamentals Tools & Applications",
      "Programming Fundamentals Planning & Practice",
      "Programming Fundamentals Analysis & Problem Solving",
      "Programming Fundamentals Professional Standards & Ethics",
      "Programming Fundamentals Quality, Risk & Evaluation",
      "Programming Fundamentals Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Mobile App Development": {
    "subjects": [
      "Mobile App Development Foundations",
      "Mobile App Development Core Concepts",
      "Mobile App Development Principles",
      "Mobile App Development Methods & Techniques",
      "Mobile App Development Tools & Applications",
      "Mobile App Development Planning & Practice",
      "Mobile App Development Analysis & Problem Solving",
      "Mobile App Development Professional Standards & Ethics",
      "Mobile App Development Quality, Risk & Evaluation",
      "Mobile App Development Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Digital Marketing": {
    "subjects": [
      "Digital Marketing Foundations",
      "Digital Marketing Core Concepts",
      "Digital Marketing Principles",
      "Digital Marketing Methods & Techniques",
      "Digital Marketing Tools & Applications",
      "Digital Marketing Planning & Practice",
      "Digital Marketing Analysis & Problem Solving",
      "Digital Marketing Professional Standards & Ethics",
      "Digital Marketing Quality, Risk & Evaluation",
      "Digital Marketing Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Social Media Management": {
    "subjects": [
      "Social Media Management Foundations",
      "Social Media Management Core Concepts",
      "Social Media Management Principles",
      "Social Media Management Methods & Techniques",
      "Social Media Management Tools & Applications",
      "Social Media Management Planning & Practice",
      "Social Media Management Analysis & Problem Solving",
      "Social Media Management Professional Standards & Ethics",
      "Social Media Management Quality, Risk & Evaluation",
      "Social Media Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Sales Management": {
    "subjects": [
      "Sales Management Foundations",
      "Sales Management Core Concepts",
      "Sales Management Principles",
      "Sales Management Methods & Techniques",
      "Sales Management Tools & Applications",
      "Sales Management Planning & Practice",
      "Sales Management Analysis & Problem Solving",
      "Sales Management Professional Standards & Ethics",
      "Sales Management Quality, Risk & Evaluation",
      "Sales Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Retail Management": {
    "subjects": [
      "Retail Management Foundations",
      "Retail Management Core Concepts",
      "Retail Management Principles",
      "Retail Management Methods & Techniques",
      "Retail Management Tools & Applications",
      "Retail Management Planning & Practice",
      "Retail Management Analysis & Problem Solving",
      "Retail Management Professional Standards & Ethics",
      "Retail Management Quality, Risk & Evaluation",
      "Retail Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Operations Management": {
    "subjects": [
      "Operations Management Foundations",
      "Operations Management Core Concepts",
      "Operations Management Principles",
      "Operations Management Methods & Techniques",
      "Operations Management Tools & Applications",
      "Operations Management Planning & Practice",
      "Operations Management Analysis & Problem Solving",
      "Operations Management Professional Standards & Ethics",
      "Operations Management Quality, Risk & Evaluation",
      "Operations Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Risk Management": {
    "subjects": [
      "Risk Management Foundations",
      "Risk Management Core Concepts",
      "Risk Management Principles",
      "Risk Management Methods & Techniques",
      "Risk Management Tools & Applications",
      "Risk Management Planning & Practice",
      "Risk Management Analysis & Problem Solving",
      "Risk Management Professional Standards & Ethics",
      "Risk Management Quality, Risk & Evaluation",
      "Risk Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Quality Management": {
    "subjects": [
      "Quality Management Foundations",
      "Quality Management Core Concepts",
      "Quality Management Principles",
      "Quality Management Methods & Techniques",
      "Quality Management Tools & Applications",
      "Quality Management Planning & Practice",
      "Quality Management Analysis & Problem Solving",
      "Quality Management Professional Standards & Ethics",
      "Quality Management Quality, Risk & Evaluation",
      "Quality Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Procurement Management": {
    "subjects": [
      "Procurement Management Foundations",
      "Procurement Management Core Concepts",
      "Procurement Management Principles",
      "Procurement Management Methods & Techniques",
      "Procurement Management Tools & Applications",
      "Procurement Management Planning & Practice",
      "Procurement Management Analysis & Problem Solving",
      "Procurement Management Professional Standards & Ethics",
      "Procurement Management Quality, Risk & Evaluation",
      "Procurement Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Supply Chain Management": {
    "subjects": [
      "Supply Chain Management Foundations",
      "Supply Chain Management Core Concepts",
      "Supply Chain Management Principles",
      "Supply Chain Management Methods & Techniques",
      "Supply Chain Management Tools & Applications",
      "Supply Chain Management Planning & Practice",
      "Supply Chain Management Analysis & Problem Solving",
      "Supply Chain Management Professional Standards & Ethics",
      "Supply Chain Management Quality, Risk & Evaluation",
      "Supply Chain Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Event Management": {
    "subjects": [
      "Event Management Foundations",
      "Event Management Core Concepts",
      "Event Management Principles",
      "Event Management Methods & Techniques",
      "Event Management Tools & Applications",
      "Event Management Planning & Practice",
      "Event Management Analysis & Problem Solving",
      "Event Management Professional Standards & Ethics",
      "Event Management Quality, Risk & Evaluation",
      "Event Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Travel Management": {
    "subjects": [
      "Travel Management Foundations",
      "Travel Management Core Concepts",
      "Travel Management Principles",
      "Travel Management Methods & Techniques",
      "Travel Management Tools & Applications",
      "Travel Management Planning & Practice",
      "Travel Management Analysis & Problem Solving",
      "Travel Management Professional Standards & Ethics",
      "Travel Management Quality, Risk & Evaluation",
      "Travel Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Airline & Airport Operations": {
    "subjects": [
      "Airline & Airport Operations Foundations",
      "Airline & Airport Operations Core Concepts",
      "Airline & Airport Operations Principles",
      "Airline & Airport Operations Methods & Techniques",
      "Airline & Airport Operations Tools & Applications",
      "Airline & Airport Operations Planning & Practice",
      "Airline & Airport Operations Analysis & Problem Solving",
      "Airline & Airport Operations Professional Standards & Ethics",
      "Airline & Airport Operations Quality, Risk & Evaluation",
      "Airline & Airport Operations Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Restaurant Management": {
    "subjects": [
      "Restaurant Management Foundations",
      "Restaurant Management Core Concepts",
      "Restaurant Management Principles",
      "Restaurant Management Methods & Techniques",
      "Restaurant Management Tools & Applications",
      "Restaurant Management Planning & Practice",
      "Restaurant Management Analysis & Problem Solving",
      "Restaurant Management Professional Standards & Ethics",
      "Restaurant Management Quality, Risk & Evaluation",
      "Restaurant Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Food & Beverage Management": {
    "subjects": [
      "Food & Beverage Management Foundations",
      "Food & Beverage Management Core Concepts",
      "Food & Beverage Management Principles",
      "Food & Beverage Management Methods & Techniques",
      "Food & Beverage Management Tools & Applications",
      "Food & Beverage Management Planning & Practice",
      "Food & Beverage Management Analysis & Problem Solving",
      "Food & Beverage Management Professional Standards & Ethics",
      "Food & Beverage Management Quality, Risk & Evaluation",
      "Food & Beverage Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Early Childhood Education": {
    "subjects": [
      "Early Childhood Education Foundations",
      "Early Childhood Education Core Concepts",
      "Early Childhood Education Principles",
      "Early Childhood Education Methods & Techniques",
      "Early Childhood Education Tools & Applications",
      "Early Childhood Education Planning & Practice",
      "Early Childhood Education Analysis & Problem Solving",
      "Early Childhood Education Professional Standards & Ethics",
      "Early Childhood Education Quality, Risk & Evaluation",
      "Early Childhood Education Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Teaching Methodology": {
    "subjects": [
      "Teaching Methodology Foundations",
      "Teaching Methodology Core Concepts",
      "Teaching Methodology Principles",
      "Teaching Methodology Methods & Techniques",
      "Teaching Methodology Tools & Applications",
      "Teaching Methodology Planning & Practice",
      "Teaching Methodology Analysis & Problem Solving",
      "Teaching Methodology Professional Standards & Ethics",
      "Teaching Methodology Quality, Risk & Evaluation",
      "Teaching Methodology Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Educational Psychology": {
    "subjects": [
      "Educational Psychology Foundations",
      "Educational Psychology Core Concepts",
      "Educational Psychology Principles",
      "Educational Psychology Methods & Techniques",
      "Educational Psychology Tools & Applications",
      "Educational Psychology Planning & Practice",
      "Educational Psychology Analysis & Problem Solving",
      "Educational Psychology Professional Standards & Ethics",
      "Educational Psychology Quality, Risk & Evaluation",
      "Educational Psychology Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Translation & Interpretation": {
    "subjects": [
      "Translation & Interpretation Foundations",
      "Translation & Interpretation Core Concepts",
      "Translation & Interpretation Principles",
      "Translation & Interpretation Methods & Techniques",
      "Translation & Interpretation Tools & Applications",
      "Translation & Interpretation Planning & Practice",
      "Translation & Interpretation Analysis & Problem Solving",
      "Translation & Interpretation Professional Standards & Ethics",
      "Translation & Interpretation Quality, Risk & Evaluation",
      "Translation & Interpretation Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Professional Communication": {
    "subjects": [
      "Professional Communication Foundations",
      "Professional Communication Core Concepts",
      "Professional Communication Principles",
      "Professional Communication Methods & Techniques",
      "Professional Communication Tools & Applications",
      "Professional Communication Planning & Practice",
      "Professional Communication Analysis & Problem Solving",
      "Professional Communication Professional Standards & Ethics",
      "Professional Communication Quality, Risk & Evaluation",
      "Professional Communication Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Public Speaking": {
    "subjects": [
      "Public Speaking Foundations",
      "Public Speaking Core Concepts",
      "Public Speaking Principles",
      "Public Speaking Methods & Techniques",
      "Public Speaking Tools & Applications",
      "Public Speaking Planning & Practice",
      "Public Speaking Analysis & Problem Solving",
      "Public Speaking Professional Standards & Ethics",
      "Public Speaking Quality, Risk & Evaluation",
      "Public Speaking Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Academic Writing": {
    "subjects": [
      "Academic Writing Foundations",
      "Academic Writing Core Concepts",
      "Academic Writing Principles",
      "Academic Writing Methods & Techniques",
      "Academic Writing Tools & Applications",
      "Academic Writing Planning & Practice",
      "Academic Writing Analysis & Problem Solving",
      "Academic Writing Professional Standards & Ethics",
      "Academic Writing Quality, Risk & Evaluation",
      "Academic Writing Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Creative Writing": {
    "subjects": [
      "Creative Writing Foundations",
      "Creative Writing Core Concepts",
      "Creative Writing Principles",
      "Creative Writing Methods & Techniques",
      "Creative Writing Tools & Applications",
      "Creative Writing Planning & Practice",
      "Creative Writing Analysis & Problem Solving",
      "Creative Writing Professional Standards & Ethics",
      "Creative Writing Quality, Risk & Evaluation",
      "Creative Writing Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Journalism": {
    "subjects": [
      "Journalism Foundations",
      "Journalism Core Concepts",
      "Journalism Principles",
      "Journalism Methods & Techniques",
      "Journalism Tools & Applications",
      "Journalism Planning & Practice",
      "Journalism Analysis & Problem Solving",
      "Journalism Professional Standards & Ethics",
      "Journalism Quality, Risk & Evaluation",
      "Journalism Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Mass Communication": {
    "subjects": [
      "Mass Communication Foundations",
      "Mass Communication Core Concepts",
      "Mass Communication Principles",
      "Mass Communication Methods & Techniques",
      "Mass Communication Tools & Applications",
      "Mass Communication Planning & Practice",
      "Mass Communication Analysis & Problem Solving",
      "Mass Communication Professional Standards & Ethics",
      "Mass Communication Quality, Risk & Evaluation",
      "Mass Communication Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Media Studies": {
    "subjects": [
      "Media Studies Foundations",
      "Media Studies Core Concepts",
      "Media Studies Principles",
      "Media Studies Methods & Techniques",
      "Media Studies Tools & Applications",
      "Media Studies Planning & Practice",
      "Media Studies Analysis & Problem Solving",
      "Media Studies Professional Standards & Ethics",
      "Media Studies Quality, Risk & Evaluation",
      "Media Studies Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Linguistics": {
    "subjects": [
      "Linguistics Foundations",
      "Linguistics Core Concepts",
      "Linguistics Principles",
      "Linguistics Methods & Techniques",
      "Linguistics Tools & Applications",
      "Linguistics Planning & Practice",
      "Linguistics Analysis & Problem Solving",
      "Linguistics Professional Standards & Ethics",
      "Linguistics Quality, Risk & Evaluation",
      "Linguistics Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Applied Linguistics": {
    "subjects": [
      "Applied Linguistics Foundations",
      "Applied Linguistics Core Concepts",
      "Applied Linguistics Principles",
      "Applied Linguistics Methods & Techniques",
      "Applied Linguistics Tools & Applications",
      "Applied Linguistics Planning & Practice",
      "Applied Linguistics Analysis & Problem Solving",
      "Applied Linguistics Professional Standards & Ethics",
      "Applied Linguistics Quality, Risk & Evaluation",
      "Applied Linguistics Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "French Language": {
    "subjects": [
      "French Language Foundations",
      "French Language Core Concepts",
      "French Language Principles",
      "French Language Methods & Techniques",
      "French Language Tools & Applications",
      "French Language Planning & Practice",
      "French Language Analysis & Problem Solving",
      "French Language Professional Standards & Ethics",
      "French Language Quality, Risk & Evaluation",
      "French Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Spanish Language": {
    "subjects": [
      "Spanish Language Foundations",
      "Spanish Language Core Concepts",
      "Spanish Language Principles",
      "Spanish Language Methods & Techniques",
      "Spanish Language Tools & Applications",
      "Spanish Language Planning & Practice",
      "Spanish Language Analysis & Problem Solving",
      "Spanish Language Professional Standards & Ethics",
      "Spanish Language Quality, Risk & Evaluation",
      "Spanish Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Chinese Language": {
    "subjects": [
      "Chinese Language Foundations",
      "Chinese Language Core Concepts",
      "Chinese Language Principles",
      "Chinese Language Methods & Techniques",
      "Chinese Language Tools & Applications",
      "Chinese Language Planning & Practice",
      "Chinese Language Analysis & Problem Solving",
      "Chinese Language Professional Standards & Ethics",
      "Chinese Language Quality, Risk & Evaluation",
      "Chinese Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "German Language": {
    "subjects": [
      "German Language Foundations",
      "German Language Core Concepts",
      "German Language Principles",
      "German Language Methods & Techniques",
      "German Language Tools & Applications",
      "German Language Planning & Practice",
      "German Language Analysis & Problem Solving",
      "German Language Professional Standards & Ethics",
      "German Language Quality, Risk & Evaluation",
      "German Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Japanese Language": {
    "subjects": [
      "Japanese Language Foundations",
      "Japanese Language Core Concepts",
      "Japanese Language Principles",
      "Japanese Language Methods & Techniques",
      "Japanese Language Tools & Applications",
      "Japanese Language Planning & Practice",
      "Japanese Language Analysis & Problem Solving",
      "Japanese Language Professional Standards & Ethics",
      "Japanese Language Quality, Risk & Evaluation",
      "Japanese Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Korean Language": {
    "subjects": [
      "Korean Language Foundations",
      "Korean Language Core Concepts",
      "Korean Language Principles",
      "Korean Language Methods & Techniques",
      "Korean Language Tools & Applications",
      "Korean Language Planning & Practice",
      "Korean Language Analysis & Problem Solving",
      "Korean Language Professional Standards & Ethics",
      "Korean Language Quality, Risk & Evaluation",
      "Korean Language Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Medical English": {
    "subjects": [
      "Medical English Foundations",
      "Medical English Core Concepts",
      "Medical English Principles",
      "Medical English Methods & Techniques",
      "Medical English Tools & Applications",
      "Medical English Planning & Practice",
      "Medical English Analysis & Problem Solving",
      "Medical English Professional Standards & Ethics",
      "Medical English Quality, Risk & Evaluation",
      "Medical English Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Call Center English": {
    "subjects": [
      "Call Center English Foundations",
      "Call Center English Core Concepts",
      "Call Center English Principles",
      "Call Center English Methods & Techniques",
      "Call Center English Tools & Applications",
      "Call Center English Planning & Practice",
      "Call Center English Analysis & Problem Solving",
      "Call Center English Professional Standards & Ethics",
      "Call Center English Quality, Risk & Evaluation",
      "Call Center English Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Medical Terminology": {
    "subjects": [
      "Medical Terminology Foundations",
      "Medical Terminology Core Concepts",
      "Medical Terminology Principles",
      "Medical Terminology Methods & Techniques",
      "Medical Terminology Tools & Applications",
      "Medical Terminology Planning & Practice",
      "Medical Terminology Analysis & Problem Solving",
      "Medical Terminology Professional Standards & Ethics",
      "Medical Terminology Quality, Risk & Evaluation",
      "Medical Terminology Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Legal Studies": {
    "subjects": [
      "Legal Studies Foundations",
      "Legal Studies Core Concepts",
      "Legal Studies Principles",
      "Legal Studies Methods & Techniques",
      "Legal Studies Tools & Applications",
      "Legal Studies Planning & Practice",
      "Legal Studies Analysis & Problem Solving",
      "Legal Studies Professional Standards & Ethics",
      "Legal Studies Quality, Risk & Evaluation",
      "Legal Studies Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "International Relations": {
    "subjects": [
      "International Relations Foundations",
      "International Relations Core Concepts",
      "International Relations Principles",
      "International Relations Methods & Techniques",
      "International Relations Tools & Applications",
      "International Relations Planning & Practice",
      "International Relations Analysis & Problem Solving",
      "International Relations Professional Standards & Ethics",
      "International Relations Quality, Risk & Evaluation",
      "International Relations Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Political Science": {
    "subjects": [
      "Political Science Foundations",
      "Political Science Core Concepts",
      "Political Science Principles",
      "Political Science Methods & Techniques",
      "Political Science Tools & Applications",
      "Political Science Planning & Practice",
      "Political Science Analysis & Problem Solving",
      "Political Science Professional Standards & Ethics",
      "Political Science Quality, Risk & Evaluation",
      "Political Science Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Sociology": {
    "subjects": [
      "Sociology Foundations",
      "Sociology Core Concepts",
      "Sociology Principles",
      "Sociology Methods & Techniques",
      "Sociology Tools & Applications",
      "Sociology Planning & Practice",
      "Sociology Analysis & Problem Solving",
      "Sociology Professional Standards & Ethics",
      "Sociology Quality, Risk & Evaluation",
      "Sociology Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Psychology Fundamentals": {
    "subjects": [
      "Psychology Fundamentals Foundations",
      "Psychology Fundamentals Core Concepts",
      "Psychology Fundamentals Principles",
      "Psychology Fundamentals Methods & Techniques",
      "Psychology Fundamentals Tools & Applications",
      "Psychology Fundamentals Planning & Practice",
      "Psychology Fundamentals Analysis & Problem Solving",
      "Psychology Fundamentals Professional Standards & Ethics",
      "Psychology Fundamentals Quality, Risk & Evaluation",
      "Psychology Fundamentals Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Economics": {
    "subjects": [
      "Economics Foundations",
      "Economics Core Concepts",
      "Economics Principles",
      "Economics Methods & Techniques",
      "Economics Tools & Applications",
      "Economics Planning & Practice",
      "Economics Analysis & Problem Solving",
      "Economics Professional Standards & Ethics",
      "Economics Quality, Risk & Evaluation",
      "Economics Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Business Administration": {
    "subjects": [
      "Business Administration Foundations",
      "Business Administration Core Concepts",
      "Business Administration Principles",
      "Business Administration Methods & Techniques",
      "Business Administration Tools & Applications",
      "Business Administration Planning & Practice",
      "Business Administration Analysis & Problem Solving",
      "Business Administration Professional Standards & Ethics",
      "Business Administration Quality, Risk & Evaluation",
      "Business Administration Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Banking & Financial Services": {
    "subjects": [
      "Banking & Financial Services Foundations",
      "Banking & Financial Services Core Concepts",
      "Banking & Financial Services Principles",
      "Banking & Financial Services Methods & Techniques",
      "Banking & Financial Services Tools & Applications",
      "Banking & Financial Services Planning & Practice",
      "Banking & Financial Services Analysis & Problem Solving",
      "Banking & Financial Services Professional Standards & Ethics",
      "Banking & Financial Services Quality, Risk & Evaluation",
      "Banking & Financial Services Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Insurance Management": {
    "subjects": [
      "Insurance Management Foundations",
      "Insurance Management Core Concepts",
      "Insurance Management Principles",
      "Insurance Management Methods & Techniques",
      "Insurance Management Tools & Applications",
      "Insurance Management Planning & Practice",
      "Insurance Management Analysis & Problem Solving",
      "Insurance Management Professional Standards & Ethics",
      "Insurance Management Quality, Risk & Evaluation",
      "Insurance Management Advanced Applications"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "TESL – Teaching English as a Second Language": {
    "subjects": [
      "TESL Foundations",
      "Second Language Learning",
      "English Grammar for TESL",
      "Teaching Methodologies",
      "Lesson Planning",
      "Classroom Management",
      "Teaching Language Skills",
      "Vocabulary and Pronunciation",
      "Learner Support",
      "Assessment and Feedback"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "TEAL – Teaching English as an Additional Language": {
    "subjects": [
      "TEAL Foundations",
      "Multilingual Learning",
      "Language Acquisition",
      "Inclusive Methodologies",
      "Lesson Planning",
      "Classroom Communication",
      "Integrated Language Skills",
      "Vocabulary Development",
      "Learner Diversity",
      "Assessment and Feedback"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "TOEFL Preparation Teaching Certificate": {
    "subjects": [
      "TOEFL Test Format",
      "Academic Reading",
      "Academic Listening",
      "TOEFL Speaking",
      "TOEFL Writing",
      "Integrated Tasks",
      "Test Strategies",
      "Lesson Planning",
      "Feedback and Scoring",
      "Mock Tests and Assessment"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Classroom Management Certificate": {
    "subjects": [
      "Classroom Management Foundations",
      "Classroom Rules and Routines",
      "Teacher Presence",
      "Learner Engagement",
      "Grouping Strategies",
      "Managing Behavior",
      "Inclusive Classrooms",
      "Conflict Resolution",
      "Time and Resource Management",
      "Classroom Reflection"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Teaching English to Adults Certificate": {
    "subjects": [
      "Adult Learning Principles",
      "Adult Learner Needs",
      "Course Planning",
      "Practical Grammar",
      "Workplace Communication",
      "Teaching Integrated Skills",
      "Adult Motivation",
      "Inclusive Adult Classes",
      "Materials and Activities",
      "Adult Learner Assessment"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Online Course Creation": {
    "subjects": [
      "Online Course Creation — Foundations",
      "Online Course Creation — Learning objectives",
      "Online Course Creation — Learner needs",
      "Online Course Creation — Instructional design",
      "Online Course Creation — Learning activities",
      "Online Course Creation — Digital materials",
      "Online Course Creation — Accessibility",
      "Online Course Creation — Feedback",
      "Online Course Creation — Assessment",
      "Online Course Creation — Quality improvement"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Instructional Design": {
    "subjects": [
      "Instructional Design — Foundations",
      "Instructional Design — Learning objectives",
      "Instructional Design — Learner needs",
      "Instructional Design — Instructional design",
      "Instructional Design — Learning activities",
      "Instructional Design — Digital materials",
      "Instructional Design — Accessibility",
      "Instructional Design — Feedback",
      "Instructional Design — Assessment",
      "Instructional Design — Quality improvement"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "Learning Management Systems": {
    "subjects": [
      "Learning Management Systems — Foundations",
      "Learning Management Systems — Learning objectives",
      "Learning Management Systems — Learner needs",
      "Learning Management Systems — Instructional design",
      "Learning Management Systems — Learning activities",
      "Learning Management Systems — Digital materials",
      "Learning Management Systems — Accessibility",
      "Learning Management Systems — Feedback",
      "Learning Management Systems — Assessment",
      "Learning Management Systems — Quality improvement"
    ],
    "hours": [
      20,
      40,
      60,
      80,
      100,
      120,
      140,
      150,
      180,
      200,
      250,
      300,
      420
    ]
  },
  "A2 Exam": {
    "subjects": [
      "English A2"
    ],
    "hours": [
      20
    ],
    "fixed": true
  },
  "English Proficiency Exam": {
    "subjects": [
      "Listening Comprehension",
      "Pronunciation",
      "Grammar & Usage",
      "Reading Comprehension",
      "Vocabulary & Communication",
      "Vocabulary in Context",
      "Writing & Editing",
      "Functional English",
      "Discourse & Cohesion",
      "Idioms & Phrasal Verbs"
    ],
    "hours": [
      120
    ],
    "dedicated": true
  },
  "Expert Exam": {
    "subjects": [
      "Listening Comprehension",
      "Pronunciation",
      "Grammar & Usage",
      "Vocabulary",
      "Professional English",
      "Advanced Reading & Inference",
      "Academic Writing & Editing",
      "Discourse & Pragmatics",
      "Register & Style",
      "Critical Language Analysis"
    ],
    "hours": [
      420
    ],
    "dedicated": true
  }
};
const FLAT_TEACHING=new Set(["TEFL","TESOL","TEYL","TESL – Teaching English as a Second Language","TEAL – Teaching English as an Additional Language","TOEFL Preparation Teaching Certificate","Classroom Management Certificate","Teaching English to Adults Certificate","Early Childhood Education","Teaching Methodology","Educational Psychology","Applied Linguistics","Online Course Creation","Instructional Design","Learning Management Systems"]);
// Match the 120+ hour menu for new administrative assessments; keep legacy values for saved-request retries.
const CURRENT_MANUAL_HOURS=[120,130,135,140,145,150,155,160,168,170,180,190,200,250,300,420];
function availableManualHours(c:any){return c.dedicated||c.fixed?c.hours:CURRENT_MANUAL_HOURS;}
export function manualCatalog(){return Object.entries(CATALOG).map(([name,c]:[string,any])=>({name,subjects:c.subjects,hours:availableManualHours(c),dedicated:!!c.dedicated,fixed:!!c.fixed,pass_mark:c.dedicated?25:90,flat_hours:FLAT_TEACHING.has(name)?[200,250,300,420]:[]}));}
const clean=(v:unknown,max:number)=>String(v??"").trim().replace(/\s+/g," ").slice(0,max);
export function validateManualAssessment(v:any){
 const entry=(Object.hasOwn(CATALOG,String(v?.programme||""))?(CATALOG as any)[v.programme]:null);
 if(!entry)throw Error("Select an existing GETI programme.");
 const name=clean(v.name,160),email=clean(v.email,254).toLowerCase(),nationality=clean(v.nationality,100),country=clean(v.country,100),suppliedReference=clean(v.evidence_reference,240);
 const requestId=String(v.request_id||"").toLowerCase(),hours=Number(v.hours);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))throw Error("Invalid registration reference. Reload the form.");
 // A stable internal request reference replaces manual entry. Preserve older supplied references for retry compatibility.
 const reference=suppliedReference.length>=3?suppliedReference:"GETI-ADMIN-REQUEST-"+requestId;
 if(!name||!nationality||!country||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split("@").length!==2)throw Error("Complete name, email, nationality and country.");
 if(!entry.hours.includes(hours)&&!availableManualHours(entry).includes(hours))throw Error("Select a valid programme duration.");
 if(v.verified!==true)throw Error("Confirm an actual assessed result before authorizing issuance.");
 if(!Array.isArray(v.percentages)||v.percentages.length!==entry.subjects.length||v.percentages.some((x:any)=>typeof x!=="number"||!Number.isInteger(x)||x<0||x>100))throw Error("Enter all verified subject percentages (whole numbers from 0 to 100).");
 const subjects=entry.subjects.map((subject:string,i:number)=>{const percentage=v.percentages[i];return {subject,score:percentage,totalQuestions:100,percentage,grade:percentage>=90?"A":percentage>=80?"B":percentage>=70?"C":"F",assessment_basis:"VERIFIED_PERCENTAGE",};});
 const total=subjects.reduce((s:number,x:any)=>s+x.percentage,0)/subjects.length;
 const percentage=(entry.dedicated||(FLAT_TEACHING.has(String(v.programme))&&[200,250,300,420].includes(hours)))?Math.floor(total):Math.round(total);
 const passMark=entry.dedicated?25:90;
 if(percentage<passMark)throw Error("Result is below the existing "+passMark+"% pass mark. No certificate can be issued.");
 const program=(entry.dedicated||entry.fixed)?String(v.programme):hours+"-Hour "+String(v.programme);
 return {requestId,name,email,nationality,country,reference,hours:String(hours),program,subjects,percentage,passMark};
}
