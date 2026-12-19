import { useRef, useState } from 'react';
import { KeyRound, LoaderCircle, Mail, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthField } from '../components/auth/AuthField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getAuthErrorMessage, getFieldErrors } from '../utils/authErrors.js';
import { getSafeInternalDestination } from '../utils/authRedirect.js';
import { validateRegistration } from '../utils/authValidation.js';

const initialValues = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};
const allowedFields = ['name', 'email', 'password'];

export default function RegisterPage() {
  const { register } = useAuth();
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

    const validationErrors = validateRegistration(values);
    setErrors(validationErrors);
    setFormError('');
    if (Object.keys(validationErrors).length > 0) return;

    submissionLock.current = true;
    setSubmitting(true);
    try {
      const authenticated = await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (authenticated) {
        toast.success('Your ResolveHub account is ready.');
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
    <section aria-labelledby="register-title" className="card-surface w-full max-w-md p-6 sm:p-9">
      <div className="mb-7">
        <p className="text-sm font-semibold text-brand-700">Get started</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink" id="register-title">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Set up your account to manage incidents and support requests.
        </p>
      </div>

      <form className="space-y-4" noValidate onSubmit={handleSubmit}>
        {formError && (
          <p aria-live="assertive" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {formError}
          </p>
        )}
        <AuthField
          autoComplete="name"
          error={errors.name}
          icon={UserRound}
          id="register-name"
          label="Name"
          maxLength={160}
          onChange={(value) => updateField('name', value)}
          value={values.name}
        />
        <AuthField
          autoComplete="email"
          error={errors.email}
          icon={Mail}
          id="register-email"
          label="Email"
          onChange={(value) => updateField('email', value)}
          type="email"
          value={values.email}
        />
        <AuthField
          autoComplete="new-password"
          error={errors.password}
          hint="Use 8–128 characters, with a maximum of 72 UTF-8 bytes."
          icon={KeyRound}
          id="register-password"
          label="Password"
          maxLength={128}
          onChange={(value) => updateField('password', value)}
          type="password"
          value={values.password}
        />
        <AuthField
          autoComplete="new-password"
          error={errors.confirmPassword}
          icon={KeyRound}
          id="register-confirm-password"
          label="Confirm password"
          maxLength={128}
          onChange={(value) => updateField('confirmPassword', value)}
          type="password"
          value={values.confirmPassword}
        />
        <button
          className="button-primary min-h-11 w-full disabled:cursor-wait disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />
          )}
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
          state={location.state}
          to="/login"
        >
          Sign in
        </Link>
      </p>
    </section>
  );
}
