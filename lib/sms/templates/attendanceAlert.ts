export function buildAttendanceAlertSms(params: {
  schoolName: string;
  studentName: string;
  attendanceRate: number;
}): string {
  return (
    `${params.schoolName}: ${params.studentName}'s attendance is ` +
    `${params.attendanceRate}%. Please ensure regular attendance.`
  );
}
