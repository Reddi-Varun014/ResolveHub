import { PencilLine } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function EditTicketPage() {
  return (
    <PlaceholderPage
      description="Update an incident as investigation and resolution progress."
      eyebrow="Incident tracking"
      icon={PencilLine}
      phase="Planned for Phase 7"
      title="Edit ticket"
    />
  );
}
