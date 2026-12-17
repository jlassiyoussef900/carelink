import { Suspense } from 'react';
import { FormCard, PageMessage } from '@/components/form';
import { LoginForm } from './login-form';

export const metadata = { title: 'Log in · CareLink' };

export default function LoginPage() {
  // LoginForm reads ?next=, which needs a Suspense boundary in this Next.js version.
  return (
    <Suspense fallback={<PageMessage>Loading...</PageMessage>}>
      <FormCard title="Log in">
        <LoginForm />
      </FormCard>
    </Suspense>
  );
}
