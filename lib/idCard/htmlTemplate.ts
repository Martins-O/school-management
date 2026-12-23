export interface IdCardData {
  studentNumber: string;
  firstName: string;
  lastName: string;
  className: string;
  level: string;
  enrollmentYear: string;
  photoData?: string;
  schoolName: string;
  schoolAddress: string;
  schoolLogoUrl?: string;
}

export function buildIdCardHtml(student: IdCardData): string {
  const initials = `${student.firstName.charAt(0)}${student.lastName.charAt(0)}`.toUpperCase();
  const photoSection = student.photoData
    ? `<img src="${student.photoData}" alt="${student.firstName} ${student.lastName}" class="photo" />`
    : `<div class="photo-placeholder">${initials}</div>`;

  const levelLabel =
    student.level === 'PRIMARY' ? 'Primary' : student.level === 'SECONDARY' ? 'Secondary' : student.level;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: "Helvetica Neue", Arial, Helvetica, sans-serif; background: #eef2f7; display: flex; justify-content: center; padding: 6mm; }
  .card {
    width: 85.6mm; height: 53.98mm;
    background: #ffffff;
    border-radius: 3.2mm;
    overflow: hidden;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.15);
    display: flex; flex-direction: column;
    border: 0.4mm solid #cbd5e1;
    position: relative;
  }
  .header {
    background: linear-gradient(135deg, #7C3AED 0%, #A78BFA 100%);
    color: #ffffff;
    padding: 2.2mm 3mm 1.8mm;
    text-align: center;
    position: relative;
  }
  .header::after {
    content: '';
    position: absolute; left: 0; right: 0; bottom: 0;
    height: 0.6mm;
    background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%);
  }
  .school-name {
    font-size: 7.5pt; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.4pt;
    line-height: 1.15;
  }
  .school-address {
    font-size: 4.5pt; font-weight: 400;
    opacity: 0.85; margin-top: 0.4mm;
    line-height: 1.2;
  }
  .card-label {
    position: absolute; top: 1.6mm; right: 2.5mm;
    font-size: 4pt; font-weight: 700;
    letter-spacing: 0.6pt; text-transform: uppercase;
    color: rgba(255,255,255,0.85);
  }
  .body {
    display: flex; flex: 1; padding: 2.2mm 3mm;
    gap: 2.6mm; align-items: center;
  }
  .photo {
    width: 17mm; height: 21mm;
    object-fit: cover;
    border-radius: 2mm;
    border: 0.4mm solid #cbd5e1;
    box-shadow: 0 1px 2px rgba(0,0,0,0.08);
  }
  .photo-placeholder {
    width: 17mm; height: 21mm;
    background: linear-gradient(135deg, #EDE9FE 0%, #F5F3FF 100%);
    color: #7C3AED;
    border-radius: 2mm;
    border: 0.4mm solid #cbd5e1;
    display: flex; align-items: center; justify-content: center;
    font-size: 12pt; font-weight: 700;
  }
  .info { flex: 1; display: flex; flex-direction: column; gap: 0.9mm; }
  .student-name {
    font-size: 9.5pt; font-weight: 700; color: #0f172a;
    line-height: 1.15; margin-bottom: 0.6mm;
  }
  .row { display: flex; gap: 1.2mm; align-items: baseline; }
  .label {
    font-size: 4.8pt; font-weight: 700;
    color: #64748b; text-transform: uppercase;
    letter-spacing: 0.3pt; min-width: 12mm;
  }
  .value { font-size: 6pt; font-weight: 600; color: #1e293b; }
  .footer {
    background: #f8fafc;
    border-top: 0.3mm solid #e2e8f0;
    padding: 1.6mm 3mm;
    display: flex; justify-content: space-between; align-items: center;
    gap: 2mm;
  }
  .id-block { display: flex; flex-direction: column; gap: 0.2mm; }
  .id-label { font-size: 4pt; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.4pt; }
  .id-number { font-size: 8pt; font-weight: 700; color: #7C3AED; font-family: "Courier New", monospace; letter-spacing: 0.6pt; }
  .barcode {
    flex: 1; height: 6mm;
    background: repeating-linear-gradient(
      90deg,
      #0f172a 0px, #0f172a 1px,
      transparent 1px, transparent 2px,
      #0f172a 2px, #0f172a 3px,
      transparent 3px, transparent 5px
    );
    opacity: 0.75;
    border-radius: 0.5mm;
  }
  .validity { font-size: 4pt; color: #94a3b8; text-align: right; }
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <div class="card-label">Student ID</div>
    <div class="school-name">${student.schoolName}</div>
    ${student.schoolAddress ? `<div class="school-address">${student.schoolAddress}</div>` : ''}
  </div>
  <div class="body">
    ${photoSection}
    <div class="info">
      <div class="student-name">${student.firstName} ${student.lastName}</div>
      <div class="row"><span class="label">Student No.</span><span class="value">${student.studentNumber}</span></div>
      <div class="row"><span class="label">Class</span><span class="value">${student.className}</span></div>
      <div class="row"><span class="label">Level</span><span class="value">${levelLabel}</span></div>
      <div class="row"><span class="label">Enrolled</span><span class="value">${student.enrollmentYear}</span></div>
    </div>
  </div>
  <div class="footer">
    <div class="id-block">
      <div class="id-label">ID Number</div>
      <div class="id-number">${student.studentNumber}</div>
    </div>
    <div class="barcode"></div>
    <div class="validity">EDUControl<br/>Valid for current academic year</div>
  </div>
</div>
</body>
</html>`;
}
