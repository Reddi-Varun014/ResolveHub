import { PanelsTopLeft } from 'lucide-react';
import { PlaceholderPage } from '../components/common/PlaceholderPage.jsx';

export default function DashboardPage() {
  return (
    <PlaceholderPage
      description="A clear overview of your incident workload, priorities, and progress."
      eyebrow="Overview"
      icon={PanelsTopLeft}
      phase="Planned for Phase 8"
      title="Dashboard"
    />
  );
}
