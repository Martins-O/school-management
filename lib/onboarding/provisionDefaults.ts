import mongoose from 'mongoose';
import ReportCardTemplate from '@/lib/models/ReportCardTemplate';

export async function provisionDefaults(schoolId: string, schoolName: string): Promise<void> {
  await ReportCardTemplate.updateOne(
    { schoolId },
    {
      $set: {
        schoolId,
        headerText: `${schoolName} - Report Card`,
        footerText: `${schoolName} - Nurturing Excellence`,
        columnLabels: { subject: 'Subject', score: 'Score', grade: 'Grade', remarks: 'Remarks' },
        showAttendanceSummary: true,
      },
    },
    { upsert: true }
  );
}
