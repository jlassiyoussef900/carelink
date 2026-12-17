import { FormCard } from '@/components/form';
import { RegisterForm } from './register-form';

export const metadata = { title: 'Sign up · CareLink' };

export default function RegisterPage() {
  return (
    <FormCard title="Create your account">
      <RegisterForm />
    </FormCard>
  );
}
