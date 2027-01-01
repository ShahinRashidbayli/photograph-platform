import { act, screen } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { useThemeStore } from '@/store/themeStore';
import { getColors } from '@/lib/design-tokens';
import { DashboardHeader } from './DashboardHeader';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(''),
}));

function renderHeader() {
  const theme = useThemeStore.getState().theme;
  const c = getColors(theme);
  return renderWithProviders(
    <DashboardHeader
      user={null}
      theme={theme}
      handleLogout={jest.fn()}
      colors={{
        headerBg: c.surface,
        border: c.border,
        text: c.text,
        subText: c.textMuted,
        cardBg: c.surface,
        surfaceHover: c.surfaceHover,
        surfaceActive: c.surfaceActive,
        danger: c.danger,
        shadowPopover: 'none',
      }}
      isOpen={false}
      setIsOpen={jest.fn()}
      attentionCount={null}
      attention={null}
      onAttentionHandled={jest.fn()}
    />,
    { lang: 'en' }
  );
}

describe('DashboardHeader theme', () => {
  beforeEach(() => {
    // Following the system, and the system is dark.
    act(() => useThemeStore.setState({ preference: 'system', systemTheme: 'dark', theme: 'dark' }));
  });

  it('keeps the theme toggle', () => {
    renderHeader();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('leaves the theme to the toggle, not the avatar menu', async () => {
    const user = setupUser();
    renderHeader();
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    expect(screen.queryByRole('group', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitemradio')).not.toBeInTheDocument();
  });
});
