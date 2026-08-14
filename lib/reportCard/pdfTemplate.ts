import type { ReportCardData, GradeEntry, AttendanceSummary } from './aggregateData';
import type { IReportCardTemplate } from '@/types/reportCardTemplate';

function gradeRow(g: GradeEntry) {
  const gradeCell = g.letterGrade
    ? `<td style="padding: 8px; border: 1px solid #ccc; text-align: center; font-weight: bold;">${g.letterGrade}</td>`
    : '<td style="padding: 8px; border: 1px solid #ccc; text-align: center;">—</td>';
  const remarksCell = g.remarks
    ? `<td style="padding: 8px; border: 1px solid #ccc; text-align: left; font-size: 11px; color: #555;">${g.remarks}</td>`
    : '<td style="padding: 8px; border: 1px solid #ccc; text-align: left;">—</td>';
  return `<tr>
    <td style="padding: 8px; border: 1px solid #ccc; text-align: left;">${g.subjectName} (${g.subjectCode})</td>
    <td style="padding: 8px; border: 1px solid #ccc; text-align: center;">${g.score} / ${g.maxScore} (${g.percentage}%)</td>
    ${gradeCell}
    ${remarksCell}
  </tr>`;
}

function attendanceSection(summary: AttendanceSummary) {
  return `<div style="margin-top: 24px;">
    <h3 style="border-bottom: 2px solid #333; padding-bottom: 4px; font-size: 14px;">Attendance Summary</h3>
    <table style="width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px;">
      <tr>
        <td style="padding: 6px 12px; border: 1px solid #ccc; background: #f5f5f5; font-weight: bold;">Present</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; text-align: center;">${summary.present}</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; background: #f5f5f5; font-weight: bold;">Absent</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; text-align: center;">${summary.absent}</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; background: #f5f5f5; font-weight: bold;">Late</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; text-align: center;">${summary.late}</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; background: #f5f5f5; font-weight: bold;">Excused</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; text-align: center;">${summary.excused}</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; background: #f5f5f5; font-weight: bold;">Total</td>
        <td style="padding: 6px 12px; border: 1px solid #ccc; text-align: center;">${summary.total}</td>
      </tr>
    </table>
  </div>`;
}

export function buildReportCardHtml(
  data: ReportCardData,
  template: IReportCardTemplate
): string {
  const labels = template.columnLabels;

  const gradeRows = data.grades.length > 0
    ? data.grades.map((g) => gradeRow(g)).join('')
    : '<tr><td colspan="4" style="padding: 16px; text-align: center; color: #888;">No grades recorded for this term.</td></tr>';

  const attendanceHtml =
    data.attendance && template.showAttendanceSummary
      ? attendanceSection(data.attendance)
      : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Report Card - ${data.student.firstName} ${data.student.lastName}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      line-height: 1.5;
      color: #333;
      margin: 0;
      padding: 0;
    }
    .report-card { max-width: 210mm; margin: 0 auto; padding: 20px; }
    .header { text-align: center; border-bottom: 3px solid #1a56db; padding-bottom: 16px; margin-bottom: 24px; }
    .header img { max-height: 80px; margin-bottom: 8px; }
    .header h1 { font-size: 22px; margin: 4px 0; color: #1a56db; }
    .header h2 { font-size: 16px; margin: 4px 0; font-weight: normal; color: #555; }
    .school-info { text-align: center; font-size: 11px; color: #666; margin-bottom: 16px; }
    .student-info { display: flex; justify-content: space-between; margin-bottom: 24px; padding: 12px; background: #f9fafb; border-radius: 4px; }
    .student-info div { font-size: 12px; }
    .student-info .label { font-weight: 600; color: #555; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { background: #1a56db; color: #fff; padding: 10px 8px; text-align: center; font-size: 12px; }
    .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #ccc; font-size: 10px; color: #888; text-align: center; }
  </style>
</head>
<body>
  <div class="report-card">
    <div class="header">
      ${template.logoUrl ? `<img src="${template.logoUrl}" alt="School logo" />` : ''}
      <h1>${template.headerText}</h1>
      <h2>${data.term} — ${data.academicYear}</h2>
    </div>

    <div class="school-info">
      ${data.school.name} &mdash; ${data.school.address}
    </div>

    <div class="student-info">
      <div>
        <span class="label">Student:</span> ${data.student.firstName} ${data.student.lastName}<br/>
        <span class="label">Class:</span> ${data.className}<br/>
        <span class="label">Level:</span> ${data.student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
      </div>
      <div>
        <span class="label">Date of Birth:</span> ${data.student.dateOfBirth}<br/>
        <span class="label">Gender:</span> ${data.student.gender.toLowerCase()}<br/>
        <span class="label">Class Teacher:</span> ${data.classTeacher || 'N/A'}
      </div>
    </div>

    <h3 style="border-bottom: 2px solid #333; padding-bottom: 4px; font-size: 14px;">Academic Performance</h3>
    <table>
      <thead>
        <tr>
          <th style="text-align: left;">${labels.subject}</th>
          <th>${labels.score}</th>
          <th>${labels.grade}</th>
          <th>${labels.remarks}</th>
        </tr>
      </thead>
      <tbody>
        ${gradeRows}
      </tbody>
    </table>

    ${attendanceHtml}

    ${data.termRemark ? `
    <div style="margin-top: 24px;">
      <h3 style="border-bottom: 2px solid #333; padding-bottom: 4px; font-size: 14px;">Class Teacher&apos;s Remarks</h3>
      <div style="margin-top: 8px; padding: 12px; background: #f9fafb; border-radius: 4px; font-size: 12px; line-height: 1.6;">
        ${data.termRemark}
      </div>
    </div>
    ` : ''}

    <div class="footer">
      ${template.footerText || 'Generated by School Management System'}
    </div>
  </div>
</body>
</html>`;
}
