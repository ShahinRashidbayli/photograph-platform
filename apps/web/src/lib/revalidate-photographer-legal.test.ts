import { revalidateTag } from 'next/cache';
import { fetchPhotographerLegal } from '@/lib/photographer-legal';
import { revalidatePhotographerLegal } from '@/lib/revalidate-photographer-legal';

jest.mock('next/cache', () => ({ revalidateTag: jest.fn() }));

/**
 * A save in Settings has to reach the cached Impressum (#114): the tag the
 * action drops must be the one the pages' fetch is cached under.
 */
describe('revalidatePhotographerLegal', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
    jest.mocked(revalidateTag).mockReset();
  });

  it("drops exactly the cache entry the studio's legal pages read", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ subdomain: 'anna-foto', complete: false }), { status: 200 })
      );
    global.fetch = fetchMock as unknown as typeof fetch;

    await fetchPhotographerLegal('anna-foto');
    await revalidatePhotographerLegal('anna-foto');

    const init = fetchMock.mock.calls[0][1] as { next: { tags: string[] } };
    expect(init.next.tags).toHaveLength(1);
    expect(revalidateTag).toHaveBeenCalledWith(init.next.tags[0]);
  });

  it("keeps one studio's tag apart from another's", async () => {
    await revalidatePhotographerLegal('anna-foto');
    await revalidatePhotographerLegal('ben-foto');

    const [[a], [b]] = jest.mocked(revalidateTag).mock.calls;
    expect(a).not.toEqual(b);
  });

  it('ignores a call without a subdomain', async () => {
    await revalidatePhotographerLegal('');
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
