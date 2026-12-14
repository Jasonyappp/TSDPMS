// TAR UMT faculties and departments (same list as
// server/src/constants/organisation.js, from the official staff directory).
// The database stores the code; the name is shown to the user.

export const FACULTIES = [
  { code: 'FAFB', name: 'Faculty of Accountancy, Finance and Business' },
  { code: 'FOAS', name: 'Faculty of Applied Sciences' },
  { code: 'FOBE', name: 'Faculty of Built Environment' },
  { code: 'FCCI', name: 'Faculty of Communication and Creative Industries' },
  { code: 'FOCS', name: 'Faculty of Computing and Information Technology' },
  { code: 'FOET', name: 'Faculty of Engineering and Technology' },
  { code: 'FSSH', name: 'Faculty of Social Science and Humanities' },
  { code: 'CPUS', name: 'Centre for Pre-University Studies' },
]

export const DEPARTMENTS = [
  ...FACULTIES,
  { code: 'CPSR', name: 'Centre for Postgraduate Studies and Research' },
  { code: 'OPRES', name: 'Office of the President' },
  { code: 'OREG', name: 'Office of the Registrar' },
  { code: 'DACE', name: 'Department of Admissions and Credit Evaluation' },
  { code: 'DAR', name: 'Department of Alumni Relations' },
  { code: 'CCM', name: 'Department of Corporate Communication and Marketing' },
  { code: 'DECA', name: 'Department of Examinations and Credit Accumulation' },
  { code: 'DFM', name: 'Department of Facilities Management' },
  { code: 'DFIN', name: 'Department of Finance' },
  { code: 'DHR', name: 'Department of Human Resource' },
  { code: 'DISO', name: 'Department of International Student Office' },
  { code: 'DQA', name: 'Department of Quality Assurance' },
  { code: 'DOS', name: 'Department of Security' },
  { code: 'DSA', name: 'Department of Student Affairs' },
  { code: 'LIB', name: 'Library' },
  { code: 'CIT', name: 'Communication and Information Technology Centre' },
  { code: 'CPE', name: 'Centre for Continuing and Professional Education' },
  { code: 'CBIEV', name: 'Centre for Business Incubation and Entrepreneurial Ventures' },
  { code: 'SMEC', name: 'SME Centre' },
  { code: 'IRCP', name: 'Institute for Research Capacity and Publication' },
  { code: 'ISER', name: 'Institute of Social Economic Research' },
]

// The department that reviews vehicle registrations (UC18).
export const SECURITY_DEPARTMENT = 'DOS'

const NAMES = Object.fromEntries(DEPARTMENTS.map((d) => [d.code, d.name]))

// Full name of a faculty or department code. Values saved before the list
// existed are shown as they are.
export function unitName(code) {
  return NAMES[code] || code
}
