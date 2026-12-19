import { LayoutDashboard, Ticket } from 'lucide-react';

export const primaryNavigation = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'Tickets',
    to: '/tickets',
    icon: Ticket,
    end: false,
  },
];

export const pageTitles = {
  '/dashboard': 'Dashboard',
  '/tickets': 'Tickets',
  '/tickets/new': 'New ticket',
  '/login': 'Sign in',
  '/register': 'Create account',
};
