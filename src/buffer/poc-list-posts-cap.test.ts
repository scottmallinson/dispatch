// Proof of concept: listPosts stops at maxPages (5 x 100 = 500 posts) and returns
// no sign that anything was left out. The posts query also has no sort, so the
// 500 kept are whichever order Buffer happens to use.
import { describe, expect, it } from 'vitest';
import { createBufferProvider } from './provider';

function postPage(start: number, count: number, hasNextPage: boolean) {
  const edges = Array.from({ length: count }, (_, i) => ({
    node: {
      id: `post-${start + i}`,
      text: `Post ${start + i}`,
      dueAt: null,
      channelId: 'chan-1',
      status: 'sent',
    },
  }));
  return {
    data: {
      posts: {
        edges,
        pageInfo: { hasNextPage, endCursor: hasNextPage ? `cursor-${start + count}` : null },
      },
    },
  };
}

describe('PoC: listPosts with more than 500 posts', () => {
  it('returns 500 of 600 posts and nothing says the rest were dropped', async () => {
    const total = 600;
    let pages = 0;
    const provider = createBufferProvider({
      apiKey: 'k',
      organizationId: 'org',
      fetchImpl: async () => {
        const start = pages * 100;
        pages += 1;
        const body = postPage(start, 100, start + 100 < total);
        return new Response(JSON.stringify(body), { status: 200 });
      },
    });

    const posts = await provider.listPosts(['chan-1']);
    console.log(`Buffer holds ${total} posts; listPosts returned ${posts.length}`);
    expect(posts).toHaveLength(500);
    expect(posts.some((p) => p.id === 'post-550')).toBe(false);
    // The page Buffer reported as more (hasNextPage) was never requested.
    expect(pages).toBe(5);
  });
});
