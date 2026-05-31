import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthSplitLayout>{children}</AuthSplitLayout>;
}
