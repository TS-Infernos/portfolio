import { asset, assetTitle, gallery } from './assets'

export const person = {
  name: 'Tamilselvan S',
  brand: 'TS-Infernos',
  wordmark: 'TS.Infernos',
  tagline: 'Code. Create. Innovate.',
  intro: 'I build user-friendly web experiences with a focus on secure applications, clean interfaces and practical solutions. Currently pursuing an M.Sc. in Computer Science and growing as a full-stack developer.',
  roles: ['Web Developer', 'Aspiring Full Stack Developer', 'Computer Science Postgraduate Student', 'Ethical Hacking Enthusiast'],
  email: 'tamilselvanss007@gmail.com',
  phone: '+91 9843385037',
  location: 'Mayiladuthurai, Tamil Nadu, India',
  github: 'https://github.com/TS-Infernos',
  linkedin: 'https://www.linkedin.com/in/ts-infernos/',
  photo: asset('images/profile/photo.jpg'),
  portrait: asset('images/profile/portrait-professional.png'),
  resume: asset('documents/Tamilselvan_Resume.pdf'),
}

export const project = {
  name: 'GravityVault',
  subtitle: 'Secure File Sharing Portal',
  description: 'A file management and sharing platform with user authentication, file uploads, a private dashboard, and Firebase integration.',
  features: ['User authentication', 'File uploads', 'Private user dashboard', 'File access and sharing', 'Cloud data management', 'User-friendly interface', 'Firebase integration'],
  technology: 'Firebase',
  source: '',
  demo: '',
  screenshots: gallery('projects/gravityvault').map(({ src, stem }) => ({
    src, alt: `GravityVault screenshot — ${assetTitle(stem)}`,
  })),
}

export const experience = {
  company: 'Astonish InfoTech Private Limited',
  role: 'Intern | Team Leader',
  location: 'Bharathidasan University, Tiruchirappalli, Tamil Nadu, India',
  map: 'https://maps.app.goo.gl/8oPCZZQzv6GRyrm1A',
  description: 'Led my team during the internship, developing leadership, collaboration and team management skills.',
}

export const education = [
  { degree: 'M.Sc. Computer Science', years: '2025–2027 (Expected)', college: "St. Joseph’s College (Autonomous)", place: 'Tiruchirappalli, Tamil Nadu', website: 'https://www.sjctni.edu', logo: asset('images/education/st-josephs-logo.png') },
  { degree: 'B.Sc. Computer Science', years: '2022–2025', college: 'A.V.C. College (Autonomous)', place: 'Mannampandal, Mayiladuthurai, Tamil Nadu', university: 'Annamalai University', logo: asset('images/education/avc-college-logo.png') },
]

export const skills = [
  { title: 'Programming', items: ['Python', 'Java', 'JavaScript'] },
  { title: 'Frontend Development', items: ['HTML5', 'CSS3', 'JavaScript'] },
  { title: 'Backend Development', items: ['Node.js'] },
  { title: 'Database and Cloud', items: ['SQL', 'RDBMS', 'MongoDB', 'Firebase'] },
  { title: 'Development Tools', items: ['VS Code', 'GitHub', 'Jupyter Notebook', 'MS Excel'] },
  { title: 'AI and Automation', items: ['Prompt Engineering', 'AI Tools', 'Automation'] },
  { title: 'Academic Knowledge', items: ['C', 'C++', 'Data Structures', 'XML', 'PHP', 'Oracle', 'Operating Systems'] },
  { title: 'Technical Interests', items: ['Ethical Hacking', 'Web Technologies', 'Linux', 'Open Source'] },
  { title: 'Soft Skills', items: ['Leadership', 'Teamwork', 'Communication', 'Management', 'Creativity', 'Time Management', 'Critical Thinking', 'Problem Solving'] },
  { title: 'Languages', items: ['Tamil', 'English'] },
]

export const certificates = [
  { title: 'Data Analysis: Concepts and Techniques', image: asset('images/certificates/data-analysis.webp') },
  { title: 'Next Gen PC Troubleshooting and Optimization', image: asset('images/certificates/pc-troubleshooting.webp') },
  { title: 'English Typewriting', detail: 'Junior / Lower Grade · 27 October 2023', image: asset('images/certificates/english-typewriting.webp') },
  { title: 'Tamil Typewriting', detail: 'Junior / Lower Grade · 27 October 2023', image: asset('images/certificates/tamil-typewriting.webp') },
]

export const certificateGallery = gallery('certificates')
  .filter(image => !certificates.some(certificate => certificate.image === image.src))
  .map(({ src, stem }) => ({ title: assetTitle(stem), image: src, detail: undefined }))

export const scores = [
  { name: 'RDBMS & Oracle Practical', score: 98 },
  { name: 'Graphics & Animation Lab', score: 91 },
  { name: 'Business Communication & Collaboration Tools Lab', score: 91 },
  { name: 'C++ & Data Structures Practical', score: 90 },
  { name: 'XML & PHP Practical', score: 88 },
  { name: 'Java Practical', score: 81 },
]

