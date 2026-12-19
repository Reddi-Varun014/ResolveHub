import { FileText } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function TicketDetailPage() {
  return (
    <PlaceholderPage
      description="Review an incident's details, status, and history."
      eyebrow="Incident tracking"
      icon={FileText}
      phase="Planned for Phase 7"
      title="Ticket details"
    />
  );
}
