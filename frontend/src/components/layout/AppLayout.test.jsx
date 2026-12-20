import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../context/AppProvider.jsx';
import { AppLayout } from './AppLayout.jsx';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../hooks/useAuth.js', () => ({
  useAuth: () => ({
    user: { id: 'user-1', name: 'Ada Lovelace' },
    logout: vi.fn(),
  }),
}));

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <AppProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<p>Dashboard content</p>} />
            <Route path="/tickets" element={<p>Tickets content</p>} />
          </Route>
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  );
}

describe('mobile navigation accessibility', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
  });

  it('keeps the closed mobile drawer out of keyboard and assistive navigation', () => {
    renderLayout();

    const sidebar = document.getElementById('primary-navigation');
    expect(sidebar).toHaveAttribute('aria-hidden', 'true');
    expect(sidebar).toHaveAttribute('inert');
    expect(screen.queryByRole('navigation', { name: 'Primary navigation' }))
      .not.toBeInTheDocument();
  });

  it('moves focus into the modal drawer and restores it on Escape', async () => {
    const user = userEvent.setup();
    const { container } = renderLayout();
    const trigger = screen.getByRole('button', { name: 'Open navigation' });

    await user.click(trigger);
    const drawer = await screen.findByRole('dialog', { name: 'Application sidebar' });
    expect(container.querySelector('.skip-link')).toHaveAttribute('inert');
    expect(document.activeElement).toBe(
      screen.getByRole('link', { name: 'ResolveHub home' }),
    );
    expect(document.querySelector('main').parentElement).toHaveAttribute('inert');

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Application sidebar' }))
        .not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
    expect(drawer).toHaveAttribute('aria-hidden', 'true');
  });

  it('contains keyboard focus and closes from the backdrop', async () => {
    const user = userEvent.setup();
    const { container } = renderLayout();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    await screen.findByRole('dialog', { name: 'Application sidebar' });

    const sidebar = document.getElementById('primary-navigation');
    const focusable = sidebar.querySelectorAll('a[href], button:not([disabled])');
    focusable[focusable.length - 1].focus();
    await user.tab();
    expect(document.activeElement).toBe(focusable[0]);

    fireEvent.click(container.querySelector('[data-mobile-navigation-backdrop]'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Application sidebar' }))
        .not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveFocus();
    });
  });

  it('closes the drawer after route navigation and restores focus to its trigger', async () => {
    const user = userEvent.setup();
    renderLayout();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    await screen.findByRole('dialog', { name: 'Application sidebar' });

    await user.click(screen.getByRole('link', { name: 'Tickets' }));

    expect(await screen.findByText('Tickets content')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Application sidebar' }))
        .not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveFocus();
    });
  });

  it('closes safely on desktop resize and leaves desktop navigation accessible', async () => {
    let changeHandler;
    const mediaQuery = {
      matches: false,
      addEventListener: vi.fn((_, handler) => {
        changeHandler = handler;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery));

    const user = userEvent.setup();
    const view = renderLayout();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    await screen.findByRole('dialog', { name: 'Application sidebar' });

    mediaQuery.matches = true;
    await act(async () => changeHandler({ matches: true }));

    const sidebar = document.getElementById('primary-navigation');
    expect(sidebar).not.toHaveAttribute('inert');
    expect(sidebar).not.toHaveAttribute('aria-modal');
    expect(screen.getByRole('navigation', { name: 'Primary navigation' }))
      .toBeInTheDocument();

    mediaQuery.matches = false;
    await act(async () => changeHandler({ matches: false }));
    expect(sidebar).toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Open navigation' })).toHaveFocus();
    view.unmount();
    expect(mediaQuery.removeEventListener).toHaveBeenCalled();
  });
});
