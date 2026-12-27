/**
 * Site Configuration
 * All hardcoded values, project data, and UI strings in one place.
 */

const CONFIG = {
  site: {
    title: "The Office of Nils Johansson",
    tagline: "Engineering in the field. Building beyond it.",
    description:
      "Field service engineering, industrial commissioning, and practical digital tools shaped by work across marine and international environments.",
    footerTagline: "Field engineering, practical tools, and writing from work across borders.",
    url: "https://nj22az.github.io",
    copyright: "\u00A9 " + new Date().getFullYear() + " Nils Johansson",
  },

  author: {
    name: "Nils Johansson",
    role: "Field Service Engineer \u00b7 Marine Systems",
    location: "Southeast Asia",
    bio: "Marine engineer turned field service engineer, working across maritime systems, precision material testing, and industrial commissioning. I combine hands-on diagnostics with structured delivery, clear documentation, and cross-cultural collaboration.",
    social: {
      github: "https://github.com/nj22az",
      linkedin: "https://www.linkedin.com/in/nils-johansson-86744583",
      store: "https://3va6hr-fw.myshopify.com/",
    },
    locations: [
      {
        name: "Stora Mell\u00f6sa",
        label: "Sweden",
        countryCode: "SE",
        embed: "https://maps.google.com/maps?q=Stora+Mell%C3%B6sa,+Sweden&z=12&output=embed",
      },
      {
        name: "Nam Phuoc",
        label: "Vietnam",
        countryCode: "VN",
        embed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15350.0!2d108.27!3d15.85!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3142b1a8c7fbc96f%3A0x3b7e9c7f9a8c1d3e!2sNam%20Ph%C6%B0%E1%BB%9Bc%2C%20Duy%20Xuy%C3%AAn%2C%20Quang%20Nam%2C%20Vietnam!5e0!3m2!1sen!2s!4v1",
      },
    ],
    schedule: {
      note: "Available Mon\u2013Fri, office hours. Not available on public holidays.",
      defaultLocation: 0,
    },
  },

  navigation: [
    { id: "home", label: "Home" },
    { id: "projects", label: "Projects" },
    { id: "studio", label: "Animation Studio", url: "/animation-studio/" },
    { id: "shop", label: "Shop", url: "https://3va6hr-fw.myshopify.com/" },
    { id: "blog", label: "Blog", url: "/blog/" },
    { id: "hotels", label: "Hotels & Parking", url: "/hotels/" },
    { id: "about", label: "About" },
    { id: "locations", label: "Locations" },
  ],

  projects: [
    {
      title: "Maintenance Desk",
      description:
        "An English maintenance programme for technical equipment, including StepWise for planning test points. It opens on the M/V Chisum: everything aboard, with its scheduled tasks, inspection checklists, risk assessments, service history, drawings and instructions. What you record stays in your browser.",
      url: "/maintenance-demo/",
      icon: "notebook",
      tags: ["Maintenance", "Engineering", "Ship"],
      bento: "wide",
      featured: true,
    },
    {
      title: "Sjöskolan – elteknik",
      description:
        "Svenskt elevmaterial för elteknik ombord: presentationer, bildövningar och metodstöd för vecka 37–45. Multimeter, SELV-rigg, trefas och felsökning.",
      url: "/sjoskolan/",
      icon: "notebook",
      tags: ["Sjöfart", "Elteknik", "Elevmaterial"],
      bento: "wide",
      featured: true,
    },
    {
      title: "Elektrisk felsökning",
      description:
        "Så hittar man ett elfel ombord, i två illustrerade lektioner: sex steg, rörliga kretsscheman, vanliga fel i en motorstartare, jordfel och en checklista att ta med.",
      url: "/felsokning/",
      icon: "zap",
      image: "/felsokning/kort.webp",
      tags: ["Sjöfart", "Elteknik", "Felsökning"],
      bento: "wide",
      featured: true,
    },
    {
      title: "Elteknik och ell\u00e4ra",
      description:
        "A Swedish textbook on marine and industrial electrical engineering, still being written. Read a free sample chapter. The book is not finished and is not for sale.",
      url: "/elteknik/",
      icon: "notebook",
      image: "/elteknik/files/omslag.jpg?v=20261112",
      tags: ["Book", "Elteknik", "YH"],
      bento: "wide",
      featured: true,
    },
    {
      title: "Harbour Island (Minato Island)",
      description:
        "In Johansson World, walk from the ferry quay to Sakura Shōten, browse the shelves at J-Books and meet the neighbours.",
      url: "/johansson-world/",
      icon: "home",
      tags: ["3D World", "Exploration", "Island life"],
      bento: "wide",
      featured: true,
    },
    {
      title: "After the Rain",
      description:
        "A walkable Japanese coastal shop and village in Three.js WebGL 2: explore Minato Shōten, inspect 41 products 360° in 3D, meet Thuận and Ruta, and walk out to the back lot, rear rice fields, R-WASH laundry and Minato Ferry Quay.",
      url: "/after-the-rain/",
      icon: "store",
      tags: ["3D World", "Three.js", "WebGL"],
      bento: "wide",
      featured: true,
    },
    {
      title: "Chisum",
      description:
        "A 125 m ro-ro freight ferry as a 3D model, built as a yard builds a ship: turn her, lift her decks apart, cut her open, walk aboard from the lower hold to the wheelhouse, and see what every fitting on her bridge is and what feeds it.",
      url: "/ferry/",
      icon: "anchor",
      tags: ["3D Model", "Ferry", "Engineering"],
      bento: "wide",
      featured: true,
    },
    {
      title: "GitHub",
      description:
        "Open-source tools, working prototypes, and engineering experiments with an emphasis on practical use.",
      url: "https://github.com/nj22az",
      icon: "github",
      tags: ["Code", "Open Source", "Projects"],
      bento: "wide",
      featured: true,
    },
    {
      title: "LinkedIn",
      description:
        "Career history and professional work across maritime systems, industrial equipment, and international field service.",
      url: "https://www.linkedin.com/in/nils-johansson-86744583",
      icon: "linkedin",
      tags: ["Career", "Networking", "Engineering"],
      bento: "normal",
      featured: true,
    },
    {
      title: "JOJO-Engineering Shop",
      description:
        "Printify-made apparel, drinkware, and field-ready merchandise from JOJO-Engineering.",
      url: "https://3va6hr-fw.myshopify.com/",
      icon: "store",
      tags: ["Printify", "Merchandise", "Shop"],
      bento: "normal",
      featured: true,
    },
    {
      title: "Blog",
      description:
        "Long-form technical dispatches and cultural reflections from engineering work around the world.",
      url: "/blog/",
      icon: "wordpress",
      tags: ["Writing", "Engineering", "Travel"],
      bento: "wide",
      featured: true,
    },
  ],

  archivedProjects: [
    {
      title: "Jonsson's Anslagstavla",
      description:
        "A bilingual shop for practical products made in Stora Mell\u00f6sa, with online ordering and Swish payment.",
      url: "/shop/",
      icon: "package",
      tags: ["Shop", "Products", "Sweden"],
      bento: "wide",
      featured: false,
      archived: true,
    },
  ],

  wordpressApi:
    "https://public-api.wordpress.com/wp/v2/sites/theofficeofnils.wordpress.com/posts",

  navLogo: function (h) {
    var height = h || 32;
    var width = Math.round(height * 5.6);
    return '<svg viewBox="0 0 280 50" width="' + width + '" height="' + height + '" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The Office of Nils Johansson">' +
      '<rect x="1.5" y="1.5" width="277" height="47" rx="8" stroke="currentColor" stroke-width="2"/>' +
      '<text x="140" y="21" font-family="Nunito, system-ui, sans-serif" font-weight="600" font-size="11" fill="currentColor" text-anchor="middle" letter-spacing="3.5">THE OFFICE OF</text>' +
      '<text x="140" y="38" font-family="Nunito, system-ui, sans-serif" font-weight="800" font-size="14" fill="currentColor" text-anchor="middle" letter-spacing="2.5">NILS JOHANSSON</text>' +
    '</svg>';
  },

  logo: (function () {
    var _id = 0;
    return function (size) {
      var s = size || 120;
      var uid = "seal" + (++_id);
      return '<svg viewBox="0 0 200 200" width="' + s + '" height="' + s + '" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The Office of Nils Johansson">' +
        '<defs><path id="' + uid + '" d="M 40 100 A 60 60 0 0 1 160 100"/></defs>' +
        '<circle cx="100" cy="100" r="96" stroke="currentColor" stroke-width="3"/>' +
        '<circle cx="100" cy="100" r="84" stroke="currentColor" stroke-width="1.5"/>' +
        '<text font-family="Nunito, system-ui, sans-serif" font-weight="700" font-size="14" fill="currentColor" letter-spacing="3">' +
          '<textPath href="#' + uid + '" startOffset="50%" text-anchor="middle">THE OFFICE OF</textPath>' +
        '</text>' +
        '<text x="100" y="108" font-family="Nunito, system-ui, sans-serif" font-weight="800" font-size="19" fill="currentColor" text-anchor="middle" letter-spacing="1.5">NILS</text>' +
        '<text x="100" y="130" font-family="Nunito, system-ui, sans-serif" font-weight="800" font-size="19" fill="currentColor" text-anchor="middle" letter-spacing="1.5">JOHANSSON</text>' +
        '<line x1="65" y1="137" x2="135" y2="137" stroke="currentColor" stroke-width="1" opacity="0.4"/>' +
        '<text x="100" y="155" font-family="Nunito, system-ui, sans-serif" font-weight="600" font-size="9" fill="currentColor" text-anchor="middle" letter-spacing="4" opacity="0.6">EST. MMXI</text>' +
      '</svg>';
    };
  })(),

  icons: {
    github:
      "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4M9 18c-4.51 2-5-2-7-2",
    linkedin:
      "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6ZM2 9h4v12H2ZM4 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    store:
      "M4 7V4a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v3M2 7h20l-1.5 9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2ZM12 11v4M8 11v4M16 11v4",
    wordpress:
      "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5ZM15 5l4 4",
    etsy:
      "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0",
    notebook:
      "M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20M8 7h6M8 11h4",
    arrow:
      "M5 12h14M12 5l7 7-7 7",
    menu: "M4 6h16M4 12h16M4 18h16",
    close: "M18 6 6 18M6 6l12 12",
    external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3",
    sun: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    moon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z",
    home: "M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    leaf: "M12 22V8M12 8C12 8 7 3 2 3c0 5 4 9 10 13M12 8c0 0 5-5 10-5 0 5-4 9-10 13",
    plus: "M12 5v14M5 12h14",
    bed: "M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9",
    mappin: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1 1 18 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
    calculator:
      "M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM6 6h12v4H6ZM6 14h2M6 18h2M10 14h2M10 18h2M14 14h4v4h-4Z",
    printer3d:
      "M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6Z",
    joystick:
      "M21 17a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2ZM6 15v-2a6 6 0 0 1 12 0v2M12 9V7M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    package:
      "M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16ZM3.27 6.96 12 12.01l8.73-5.05M12 22.08V12",
    zap:
      "M13 2 3 14h9l-1 8 10-12h-9l1-8Z",
    anchor:
      "M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 8v14M5 12H2a10 10 0 0 0 20 0h-3",
  },
};



/* Homepage project explorer: purpose, first steps and previews. */
CONFIG.projectExplorer = [
  {
    "id": "world",
    "category": "create",
    "title": "Harbour Island (Minato Island)",
    "eyebrow": "JOHANSSON WORLD",
    "summary": "Follow the harbour road to Sakura Shōten, stop at J-Books for the evening paper and find a Hawaiian shirt at J-Mart.",
    "url": "/johansson-town/",
    "action": "Start the game",
    "titleUrl": "/johansson-world/",
    "secondaryUrl": "/johansson-world/sakura/play/",
    "secondaryAction": "Play Sakura Shōten demo",
    "downloadUrl": "/johansson-world/#downloads",
    "platforms": ["Linux", "x86-64", "Steam Deck"],
    "format": "3D exploration",
    "language": "English",
    "status": "Work in progress",
    "firstTry": "Visit J-Books and look for the green reading lamp and the honesty tin.",
    "features": [
      "Pick up and inspect goods at Sakura Shōten and J-Mart",
      "Meet the neighbours as they open and close their shops",
      "Take the ferry to Kitano-jima"
    ],
    "preview": "world"
  },
  {
    "id": "ferry",
    "category": "explore",
    "title": "Chisum",
    "eyebrow": "A FERRY, DECK BY DECK",
    "summary": "A 125 m ro-ro freight ferry in 3D. Turn her, lift her decks apart, cut her open along her length, or walk aboard with her deck plan in hand and work her bridge.",
    "url": "/ferry/",
    "action": "Explore the ferry",
    "format": "3D model viewer",
    "language": "English",
    "status": "Work in progress",
    "firstTry": "Press the walking figure to go aboard, tap the deck plan and choose the wheelhouse on the bridge deck, then tap a lever or a screen to see what it is and what feeds it.",
    "features": [
      "Lift her seven decks apart, from the lower hold to the compass deck",
      "Walk aboard: 133 named rooms, 17 stairs, and a deck plan that shows where you are and takes you to any room",
      "Her navigation bridge fitted out and working: tap a fitting to see what it is, what feeds it and what it talks to"
    ],
    "preview": "ferry"
  },
  {
    "id": "camera",
    "category": "create",
    "title": "Pocket Camera",
    "eyebrow": "EVERY LOOK FROM JOHANSSON WORLD",
    "summary": "A camera and photo editor with the island’s own art styles. Shoot through Pocket, Manga, Woodblock print or Old TV, mix up to three, and stick on the residents’ die-cut stickers.",
    "url": "/camera/",
    "action": "Open the camera",
    "format": "Camera & photo editor",
    "language": "English",
    "status": "Browser app",
    "firstTry": "Start the camera, swipe across the picture to change the Look, tap Mix to add a second, or roll the dice for a surprise. Photos stay on your device.",
    "features": [
      "Every Look from Johansson World, live on the camera or on your own photos",
      "Mix up to three Looks; adjust light, colour and the size of the pattern",
      "Die-cut stickers of Thuan and Fuji, and a film camera’s date stamp"
    ],
    "preview": "camera"
  },
  {
    "id": "maintenance",
    "category": "tools",
    "title": "Maintenance Desk",
    "eyebrow": "FROM THE ENGINEER’S WORKBENCH",
    "summary": "Turn equipment care into a clear programme: scheduled tasks, inspection checklists and follow-up for everything aboard the M/V Chisum, with her drawings and instructions. StepWise, for planning test points, is one of its tools.",
    "url": "/maintenance-demo/",
    "action": "Open Maintenance Desk",
    "secondaryUrl": "/stepbuddy/",
    "secondaryAction": "Open StepWise",
    "format": "Maintenance programme",
    "language": "English",
    "status": "Browser app",
    "firstTry": "Open the register, choose a department (deck, engine or galley), open an item and perform one of its jobs. What you record stays in your browser. For test points, open StepWise.",
    "features": [
      "Calendar and operating-hour maintenance schedules",
      "Risk assessments, checklists and corrective actions",
      "StepWise, for turning a measurement range into test points"
    ],
    "preview": "maintenance"
  },
  {
    "id": "course",
    "category": "learn",
    "title": "Sjöskolan · Electrical engineering",
    "eyebrow": "LEARNING THROUGH DOING",
    "summary": "A practical course space for electrical work on board. Explore the lessons, practise measurements and work through guided exercises.",
    "url": "/sjoskolan/",
    "action": "Browse the course",
    "format": "Course & simulators",
    "language": "Swedish",
    "status": "Learning resource",
    "firstTry": "Open the multimeter simulator and work through a measurement exercise. Course material and instructions are in Swedish.",
    "features": [
      "Lessons connecting electrical theory to marine examples",
      "Interactive simulators and measurement exercises",
      "Guided laboratory material and formula support"
    ],
    "preview": "course",
    "secondaryUrl": "/sjoskolan/multimetersimulator/",
    "secondaryAction": "Try the multimeter"
  },
  {
    "id": "fault",
    "category": "learn",
    "title": "Elektrisk felsökning",
    "eyebrow": "FROM SYMPTOM TO PROVEN REPAIR",
    "summary": "How to find an electrical fault on board, in two illustrated lessons. The same six steps every time, with circuit drawings that move and a checklist to keep.",
    "url": "/felsokning/",
    "action": "Open the presentation",
    "format": "Presentation & checklist",
    "language": "Swedish",
    "status": "Learning resource",
    "firstTry": "Open Monday’s lesson, then use the blue button or the right arrow key for each step. The answer is always one click away.",
    "features": [
      "See a motor starter work, then what eight common faults do to it",
      "Choose one of twelve faults and measure your way to the cause",
      "Follow an earth fault on an insulated ship’s network"
    ],
    "preview": "fault",
    "secondaryUrl": "/felsokning/Checklista.pdf",
    "secondaryAction": "Open the checklist"
  },
  {
    "id": "book",
    "category": "learn",
    "title": "Elteknik och ellära",
    "eyebrow": "THE BOOK BEHIND THE PRACTICE",
    "summary": "Electrical engineering for marine and industrial work, in a Swedish textbook that is still being written.",
    "url": "/elteknik/",
    "action": "Read about the book",
    "format": "Textbook in progress",
    "language": "Swedish",
    "status": "In progress",
    "firstTry": "Read the free sample chapter. It is a preview of the book in progress, not a finished edition.",
    "features": [
      "A working plan from direct current through fault-finding",
      "A free sample of chapter 1, with examples and exercises",
      "Still being written, and not for sale"
    ],
    "preview": "book",
    "secondaryUrl": "/elteknik/files/provkapitel.pdf",
    "secondaryAction": "Read the free sample"
  }
];

