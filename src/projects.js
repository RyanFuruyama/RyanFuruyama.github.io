const projects = [
  { id: 'supio', title: 'Supio', summary: 'building agentic B2B SaaS for the legal industry', video: 'supio-prototype', poster: '/public/work/supio-prototype-poster.png', width: 1600, height: 944, fit: 'contain', background: '#fff', alt: 'Supio prototype walkthrough exploring navigation and workspace panels', heroCaption: 'Design iteration for IA and product redesign to launch Supio agent' },
  { id: 'splice', title: 'Splice AI assistant', summary: 'inventing a sound discovery product for musicians', image: 'splice', header: { image: 'splice-studio-one', width: 3002, height: 1862, widths: [640, 1200, 1800, 3002], fit: 'contain', background: 'transparent', alt: 'Splice Search with Sound in Studio One, with an audio sample dragged into the Splice side panel' }, width: 1084, height: 1740, widths: [480, 800, 1084], fit: 'contain', background: 'transparent', alt: 'An audio sample being dragged into Splice search with sound' },
  { id: 'output', title: 'Output Arcade', summary: 'Netflix for playable sounds', image: 'output-interface', width: 1900, height: 1786, widths: [640, 1200, 1800], fit: 'contain', background: 'transparent', header: { image: 'output-legacy-header', width: 1243, height: 1199, widths: [640, 1200, 1243], fit: 'cover', background: 'transparent', alt: 'Output Arcade Field of Sounds instrument artwork' }, alt: 'Output Arcade browser behind a pastel Drip instrument interface' },
  { id: 'astra', title: 'unreleased synth', summary: 'teaching synth basics while plugging a new subscriber leak', image: 'unreleased-synth', width: 3642, height: 1454, fit: 'contain', background: '#000', alt: 'Unreleased Astra Play synthesizer interface with envelope, FM, and filter controls' },
  { id: 'tomatoshark', title: 'TomatoShark', summary: 'building a novel marketplace from the ground up', image: 'tomatoshark-vinyl', width: 1536, height: 1024, widths: [640, 1200, 1536], header: { image: 'tomatoshark-header', width: 1500, height: 1249, widths: [640, 1200, 1500], background: '#000', alt: 'Browsing vinyl records in a record shop' }, fit: 'contain', background: 'transparent', alt: 'A pink TomatoShark record sleeve beside a translucent red vinyl record' },
];
const playProjects = [
  { id: 'hairtracker', title: 'hairtracker', summary: 'live tracking of all the hair you are growing', section: 'play', width: 1804, height: 1804 },
  { id: 'metaball-painting', title: 'targetcoloring', legacyPath: '/metaball-painting', summary: 'filling outlines with liquid color', section: 'play', width: 1804, height: 1804 },
];

export const allProjects = [...projects, ...playProjects];
export function projectPath(project) {
  return '/' + project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
export function viewPath(view, project) {
  if (view === 'project') return projectPath(project);
  return view === 'about' ? '/about' : '/';
}
export const pagePaths = ['/about', ...allProjects.map(projectPath), ...allProjects.flatMap(project => project.legacyPath || [])];
