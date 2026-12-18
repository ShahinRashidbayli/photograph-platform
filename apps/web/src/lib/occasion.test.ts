import { occasionKey } from './occasion';

describe('occasionKey', () => {
  it('translates the request form codes and leaves free text alone', () => {
    expect(occasionKey('HOCHZEIT')).toBe('requestSession.type.HOCHZEIT');
    expect(occasionKey('Firmenfeier')).toBeNull();
    expect(occasionKey(null)).toBeNull();
  });
});
