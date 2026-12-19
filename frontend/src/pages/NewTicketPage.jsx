import { CirclePlus } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function NewTicketPage() {
  return (
    <PlaceholderPage
      description="Capture the details your support team needs to investigate an incident."
      eyebrow="Incident tracking"
      icon={CirclePlus}
      phase="Planned for Phase 7"
      title="New ticket"
    />
  );
}
