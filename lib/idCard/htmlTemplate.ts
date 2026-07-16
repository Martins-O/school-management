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
    ? `<img src="${student.photoData}" alt="${student.firstName}" class="photo" />`
    : `<div class="photo-placeholder">${initials}</div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; background: #f0f0f0; display: flex; justify-content: center; padding: 20px; }
  .card {
    width: 85.6mm; height: 53.98mm;
    background: #fff;
    border-radius: 3mm;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0,0,0,0.12);
    display: flex; flex-direction: column;
    border: 0.5mm solid #e0e0e0;
  }
  .header {
    background: linear-gradient(135deg, #1a365d 0%, #2563eb 100%);
    color: #fff;
    padding: 2.5mm 3mm 2mm;
    text-align: center;
  }
  .school-name {
    font-size: 7pt; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.3pt;
    line-height: 1.2;
  }
  .body {
    display: flex; flex: 1; padding: 2mm 3mm;
    gap: 2.5mm;
  }
  .photo {
    width: 14mm; height: 17mm;
    object-fit: cover;
    border-radius: 1.5mm;
    border: 0.3mm solid #d0d0d0;
  }
  .photo-placeholder {
    width: 14mm; height: 17mm;
    background: #e8ecf1; color: #4a6fa5;
    border-radius: 1.5mm;
    display: flex; align-items: center; justify-content: center;
    font-size: 10pt; font-weight: 700;
  }
  .info { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 1mm; }
  .student-name { font-size: 8pt; font-weight: 700; color: #1a1a1a; line-height: 1.2; }
  .detail { font-size: 5.5pt; color: #555; }
  .detail b { color: #333; }
  .footer {
    background: #f8f9fa;
    border-top: 0.3mm solid #e0e0e0;
    padding: 1.5mm 3mm;
    display: flex; justify-content: space-between; align-items: center;
  }
  .id-number { font-size: 6pt; font-weight: 700; color: #2563eb; font-family: monospace; }
  .barcode { font-size: 5pt; color: #999; }
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <div class="school-name">${student.schoolName}</div>
  </div>
  <div class="body">
    ${photoSection}
    <div class="info">
      <div class="student-name">${student.firstName} ${student.lastName}</div>
      <div class="detail"><b>Class:</b> ${student.className}</div>
      <div class="detail"><b>Level:</b> ${student.level}</div>
      <div class="detail"><b>Year:</b> ${student.enrollmentYear}</div>
    </div>
  </div>
  <div class="footer">
    <div class="id-number">${student.studentNumber}</div>
    <div class="barcode">||| ${student.studentNumber} |||</div>
  </div>
</div>
</body>
</html>`;
}
