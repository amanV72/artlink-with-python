/**
 * reindex-posts.js
 * 
 * Bulk-indexes all existing posts from post-service into Elasticsearch.
 * Run this whenever ES posts index is empty or out of sync:
 *   node reindex-posts.js
 */

const http = require('http');

const POST_SERVICE = 'http://localhost:8082';
const ES_BASE = 'http://localhost:9200';

function request(url, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + (urlObj.search || ''),
      method: options.method || 'GET',
      headers: options.headers || {},
    };
    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function main() {
  // 1. Fetch all posts from feed
  console.log('Fetching posts from post-service...');
  const feedRes = await request(`${POST_SERVICE}/api/posts/feed`);
  const posts = JSON.parse(feedRes.body);
  console.log(`Found ${posts.length} posts to index.`);

  let success = 0, failed = 0;

  // 2. Index each post into Elasticsearch
  for (const p of posts) {
    const firstMedia = p.media && p.media.length > 0 && p.media[0].url ? p.media[0] : null;
    const doc = {
      id: p.id,
      userId: p.userId,
      caption: p.caption || '',
      tags: Array.isArray(p.tags) ? p.tags : [],
      mediaUrl: firstMedia ? firstMedia.url : null,
      mediaType: firstMedia ? firstMedia.type : null,
      likeCount: Number(p.likeCount) || 0,
      commentCount: Number(p.commentCount) || 0,
      createdAt: p.createdAt,
    };

    const body = JSON.stringify(doc);
    const res = await request(
      `${ES_BASE}/posts/_doc/${p.id}`,
      { method: 'PUT', headers: { 'Content-Type': 'application/json' } },
      body
    );

    if (res.status === 200 || res.status === 201) {
      console.log(`  ✓ Indexed ${p.id} (tags: [${doc.tags.join(', ')}])`);
      success++;
    } else {
      console.error(`  ✗ Failed ${p.id}: ${res.body}`);
      failed++;
    }
  }

  // 3. Final count
  const countRes = await request(`${ES_BASE}/posts/_count`);
  const { count } = JSON.parse(countRes.body);
  console.log(`\nDone! Success: ${success}, Failed: ${failed}`);
  console.log(`Total documents in ES 'posts' index: ${count}`);
}

main().catch(console.error);
