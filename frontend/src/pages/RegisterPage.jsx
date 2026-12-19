import { UserPlus } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function RegisterPage() {
  return (
    <PlaceholderPage
      description="Create an account to manage your incident tickets."
      eyebrow="Account access"
      icon={UserPlus}
      phase="Planned for Phase 6"
      title="Create account"
    />
  );
}
