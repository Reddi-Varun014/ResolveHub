import { useRef, useState } from 'react';
import { KeyRound, Mail, LoaderCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthField } from '../components/auth/AuthField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getAuthErrorMessage, getFieldErrors } from '../utils/authErrors.js';
import { getSafeInternalDestination } from '../utils/authRedirect.js';
import { validateLogin } from '../utils/authValidation.js';

const initialValues = { email: '', password: '' };
const allowedFields = ['email', 'password'];

export default function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);
  const submissionLock = useRef(false);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submissionLock.current) return;

    const validationErrors = validateLogin(values);
    setErrors(validationErrors);
    setFormError('');
    if (Object.keys(validationErrors).length > 0) return;

    submissionLock.current = true;
    setSubmitting(true);
    try {
      const authenticated = await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (authenticated) {
        toast.success('Welcome back.');
        navigate(getSafeInternalDestination(location.state?.from), { replace: true });
      }
    } catch (error) {
      const fieldErrors = getFieldErrors(error, allowedFields);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setFormError(getAuthErrorMessage(error));
      }
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="login-title" className="card-surface w-full max-w-md p-6 sm:p-9">
      <div className="mb-7">
        <p className="text-sm font-semibold text-brand-700">Account access</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink" id="login-title">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sign in to continue to your incident workspace.
        </p>
      </div>

      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        {formError && (
          <p aria-live="assertive" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {formError}
          </p>
        )}
        <AuthField
          autoComplete="email"
          error={errors.email}
          icon={Mail}
          id="login-email"
          label="Email"
          onChange={(value) => updateField('email', value)}
          type="email"
          value={values.email}
        />
        <AuthField
          autoComplete="current-password"
          error={errors.password}
          icon={KeyRound}
          id="login-password"
          label="Password"
          maxLength={128}
          onChange={(value) => updateField('password', value)}
          type="password"
          value={values.password}
        />
        <button
          className="button-primary min-h-11 w-full disabled:cursor-wait disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
          )}
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Don’t have an account?{' '}
        <Link
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
          state={location.state}
          to="/register"
        >
          Create one
        </Link>
      </p>
    </section>
  );
}
