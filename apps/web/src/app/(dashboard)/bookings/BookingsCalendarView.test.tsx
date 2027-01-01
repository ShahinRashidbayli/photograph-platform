import React from 'react';
import { screen } from '@testing-library/react';
import { renderWithProviders, setupUser } from '@/test-utils/render';
import { getColors } from '@/lib/design-tokens';
import { BookingsCalendarView } from './BookingsCalendarView';

function renderCalendar(theme: 'light' | 'dark' = 'light') {
  return renderWithProviders(
    <BookingsCalendarView
      bookings={[]}
      selectedId={null}
      onSelect={() => {}}
      onOpenDetails={() => {}}
      isPhotographer
      styles={{}}
      colors={getColors(theme)}
      isDark={theme === 'dark'}
    />,
    { lang: 'en' }
  );
}

describe('BookingsCalendarView', () => {
  /**
   * The month titles of the year view open that month. They were plain text
   * with a click handler: underlined on hover, but unreachable by keyboard.
   */
  it('opens a month from its year-view title by keyboard', async () => {
    const user = setupUser();
    renderCalendar();
    await user.click(screen.getByRole('button', { name: 'Year' }));

    const march = await screen.findByRole('button', { name: 'March' });
    march.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: /^March \d{4}$/ })).toBeInTheDocument();
  });

  /**
   * The stylesheet keeps to the visual system. Today's number in the month
   * grid was fixed white on the ink fill, which dark mode turns near-white,
   * so today was blank there; and it was set in weight 800.
   */
  it('puts no fixed white and no weight above 600 in its stylesheet', () => {
    const { container } = renderCalendar('dark');
    const css = container.querySelector('style')?.textContent ?? '';

    expect(css).toContain('.fc-day-today');
    expect(css).not.toMatch(/#fff(fff)?\b/i);
    expect(css).not.toMatch(/font-weight:\s*[7-9]00/);
  });
});
