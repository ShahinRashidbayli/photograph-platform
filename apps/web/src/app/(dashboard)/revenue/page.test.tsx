import { redirect } from 'next/navigation';
import RevenuePage from './page';

jest.mock('next/navigation', () => ({ redirect: jest.fn() }));

describe('RevenuePage', () => {
  it('sends an old link to the Reports page', () => {
    RevenuePage();

    expect(redirect).toHaveBeenCalledWith('/reports');
  });
});
