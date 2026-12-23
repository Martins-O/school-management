import type { SubjectLevel } from '@/types/subject';

export interface CatalogSubject {
  name: string;
  level: SubjectLevel;
  category: string;
}

/** Built-in catalog of common school subjects from around the world. */
export const SUBJECT_CATALOG: CatalogSubject[] = [
  { name: 'English Language', level: 'BOTH', category: 'Languages' },
  { name: 'English Literature', level: 'SECONDARY', category: 'Languages' },
  { name: 'Reading and Phonics', level: 'PRIMARY', category: 'Languages' },
  { name: 'Comprehension', level: 'PRIMARY', category: 'Languages' },
  { name: 'Creative Writing', level: 'BOTH', category: 'Languages' },
  { name: 'Spelling', level: 'PRIMARY', category: 'Languages' },
  { name: 'Handwriting', level: 'PRIMARY', category: 'Languages' },
  { name: 'Public Speaking', level: 'BOTH', category: 'Languages' },
  { name: 'Debate', level: 'BOTH', category: 'Languages' },
  { name: 'French', level: 'BOTH', category: 'Languages' },
  { name: 'Spanish', level: 'BOTH', category: 'Languages' },
  { name: 'German', level: 'SECONDARY', category: 'Languages' },
  { name: 'Portuguese', level: 'SECONDARY', category: 'Languages' },
  { name: 'Arabic', level: 'BOTH', category: 'Languages' },
  { name: 'Igbo', level: 'BOTH', category: 'Languages' },
  { name: 'Yoruba', level: 'BOTH', category: 'Languages' },
  { name: 'Hausa', level: 'BOTH', category: 'Languages' },
  { name: 'Swahili', level: 'BOTH', category: 'Languages' },
  { name: 'Mandarin Chinese', level: 'BOTH', category: 'Languages' },
  { name: 'Hindi', level: 'BOTH', category: 'Languages' },
  { name: 'Latin', level: 'SECONDARY', category: 'Languages' },
  { name: 'Sign Language', level: 'BOTH', category: 'Languages' },
  { name: 'Mathematics', level: 'BOTH', category: 'Mathematics' },
  { name: 'Basic Mathematics', level: 'PRIMARY', category: 'Mathematics' },
  { name: 'Further Mathematics', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Additional Mathematics', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Numeracy', level: 'PRIMARY', category: 'Mathematics' },
  { name: 'Statistics', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Geometry', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Algebra', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Calculus', level: 'SECONDARY', category: 'Mathematics' },
  { name: 'Basic Science', level: 'PRIMARY', category: 'Science and Technology' },
  { name: 'Integrated Science', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Applied Science', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Biology', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Chemistry', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Physics', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Agricultural Science', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Environmental Science', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Earth Science', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Astronomy', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Health Education', level: 'PRIMARY', category: 'Science and Technology' },
  { name: 'Physical and Health Education', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Physical Education', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Sports Science', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Computer Science', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Information Technology', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Digital Literacy', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Data Processing', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Coding', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Robotics', level: 'BOTH', category: 'Science and Technology' },
  { name: 'Electronics', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Basic Technology', level: 'PRIMARY', category: 'Science and Technology' },
  { name: 'Technical Drawing', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Engineering Drawing', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Woodwork', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Metalwork', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Electrical Installation', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Building Construction', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Automobile Technology', level: 'SECONDARY', category: 'Science and Technology' },
  { name: 'Social Studies', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Civic Education', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Citizenship Education', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'History', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Geography', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Government', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Economics', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Political Science', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Sociology', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Psychology', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Philosophy', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'International Relations', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Peace and Conflict Studies', level: 'SECONDARY', category: 'Social Studies and Humanities' },
  { name: 'Global Perspectives', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Christian Religious Studies', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Islamic Religious Studies', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Bible Knowledge', level: 'BOTH', category: 'Social Studies and Humanities' },
  { name: 'Moral Education', level: 'PRIMARY', category: 'Social Studies and Humanities' },
  { name: 'Social and Emotional Learning', level: 'PRIMARY', category: 'Social Studies and Humanities' },
  { name: 'General Knowledge', level: 'PRIMARY', category: 'Social Studies and Humanities' },
  { name: 'Business Studies', level: 'BOTH', category: 'Business' },
  { name: 'Commerce', level: 'SECONDARY', category: 'Business' },
  { name: 'Financial Accounting', level: 'SECONDARY', category: 'Business' },
  { name: 'Principles of Accounting', level: 'SECONDARY', category: 'Business' },
  { name: 'Business Administration', level: 'SECONDARY', category: 'Business' },
  { name: 'Marketing', level: 'SECONDARY', category: 'Business' },
  { name: 'Office Practice', level: 'SECONDARY', category: 'Business' },
  { name: 'Secretarial Studies', level: 'SECONDARY', category: 'Business' },
  { name: 'Insurance', level: 'SECONDARY', category: 'Business' },
  { name: 'Entrepreneurship', level: 'BOTH', category: 'Business' },
  { name: 'Career Studies', level: 'BOTH', category: 'Business' },
  { name: 'Fine Arts', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Visual Arts', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Music', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Drama', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Theatre Arts', level: 'SECONDARY', category: 'Arts and Vocational' },
  { name: 'Dance', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Photography', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Design and Technology', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Home Economics', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Food and Nutrition', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Clothing and Textiles', level: 'SECONDARY', category: 'Arts and Vocational' },
  { name: 'Crafts', level: 'PRIMARY', category: 'Arts and Vocational' },
  { name: 'Calligraphy', level: 'BOTH', category: 'Arts and Vocational' },
  { name: 'Hospitality and Tourism', level: 'SECONDARY', category: 'Arts and Vocational' },
  { name: 'Rhymes and Songs', level: 'PRIMARY', category: 'Arts and Vocational' },
  { name: 'Life Skills', level: 'BOTH', category: 'Other' },
  { name: 'Library Studies', level: 'BOTH', category: 'Other' },
  { name: 'Guidance and Counselling', level: 'SECONDARY', category: 'Other' },
  { name: 'Research Methods', level: 'SECONDARY', category: 'Other' },
  { name: 'Project Work', level: 'BOTH', category: 'Other' },
  { name: 'Health and Safety', level: 'PRIMARY', category: 'Other' },
  { name: 'Environmental Management', level: 'SECONDARY', category: 'Other' },
];

export function catalogForLevel(level: SubjectLevel): CatalogSubject[] {
  if (level === 'BOTH') return SUBJECT_CATALOG;
  return SUBJECT_CATALOG.filter((s) => s.level === level || s.level === 'BOTH');
}

const STOP_WORDS = new Set(['and', 'of', 'the', 'in', 'to', 'for', 'a', 'an']);

export function suggestSubjectCode(name: string, existingCodes: string[] = []): string {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 0 && !STOP_WORDS.has(w.toLowerCase()));

  let base: string;
  if (words.length === 0) {
    base = 'SUBJ';
  } else if (words.length === 1) {
    base = words[0].slice(0, 4).toUpperCase();
  } else {
    base = words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
  base = base.slice(0, 6) || 'SUBJ';

  const taken = new Set(existingCodes.map((c) => c.trim().toUpperCase()));
  let code = base;
  let counter = 2;
  while (taken.has(code)) {
    code = `${base}${counter}`;
    counter += 1;
  }
  return code.slice(0, 20);
}
