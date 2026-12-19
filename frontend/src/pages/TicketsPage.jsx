import { Ticket } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function TicketsPage() {
  return (
    <PlaceholderPage
      description="Create, find, and follow up on incidents from one organized workspace."
      eyebrow="Incident tracking"
      icon={Ticket}
      phase="Planned for Phase 7"
      title="Tickets"
    />
  );
}
