import { planName } from './plans';

describe('planName', () => {
  it('names each plan code as the plan cards do', () => {
    expect(planName('STARTER')).toBe('Starter');
    expect(planName('PRO')).toBe('Pro');
    expect(planName('STUDIO')).toBe('Studio');
  });

  it('shows an unknown code unchanged', () => {
    expect(planName('ENTERPRISE')).toBe('ENTERPRISE');
  });
});
