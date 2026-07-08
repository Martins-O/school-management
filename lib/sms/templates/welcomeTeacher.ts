export function buildWelcomeTeacherSms(params: {
  schoolName: string;
  teacherName: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
}): string {
  const baseUrl = params.loginUrl.replace('/auth/login', '');
  return (
    `Welcome to ${params.schoolName}, ${params.teacherName}! ` +
    `Account created. Email: ${params.email}, ` +
    `Temp password: ${params.temporaryPassword}. ` +
    `Login: ${baseUrl}`
  );
}
