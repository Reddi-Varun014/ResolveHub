import { LogIn } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function LoginPage() {
  return (
    <PlaceholderPage
      description="Sign in to continue to your personal incident workspace."
      eyebrow="Account access"
      icon={LogIn}
      phase="Planned for Phase 6"
      title="Sign in"
    />
  );
}
