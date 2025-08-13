export interface SchoolInfo {
  name: string;
  slug?: string;
}

let cachedSchool: SchoolInfo | null = null;
let schoolFetchPromise: Promise<SchoolInfo | null> | null = null;

export function fetchSchoolInfo(): Promise<SchoolInfo | null> {
  if (cachedSchool) return Promise.resolve(cachedSchool);
  if (schoolFetchPromise) return schoolFetchPromise;
  schoolFetchPromise = fetch('/api/school')
    .then((r) => r.json())
    .then((json) => {
      if (json.success && json.data.school) {
        cachedSchool = json.data.school;
        return cachedSchool;
      }
      return null;
    })
    .catch(() => null);
  return schoolFetchPromise;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
