const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const siteRoot = process.env.BLOG_SITE_ROOT || '.';
const read = path => fs.readFileSync(siteRoot + '/' + path, 'utf8');
const window = { addEventListener() {} };
const document = {
  querySelectorAll() { return []; },
  createElement() {
    return { set innerHTML(v) { this.textContent = v.replace(/<[^>]+>/g, ''); }, textContent: '' };
  }
};
const context = { window, document, location: { origin: 'https://nj22az.github.io' }, URL, Set, Intl };
vm.runInNewContext(read('assets/js/blog-posts.js'), context);
vm.runInNewContext(read('assets/js/blog-feed.js'), context);
const posts = window.OFFICE_BLOG_POSTS;
const merge = window.OfficeBlogFeed.merge;
const wordpress = 'https://theofficeofnils.wordpress.com';

const visible = merge(posts, []);
const expected = [
  'the-fog-never-gave-him-back', 'jack-the-ripper-film',
  'scandic-laajavuori-jyvaskyla', 'scandic-elmia-jonkoping', 'scandic-rosendahl-tampere',
  'best-western-plus-hotel-odense', 'hotel-marina-vedbaek',
  'the-torn-poster', 'wp-81', 'wp-76', 'wp-71'
];
assert.deepEqual(Array.from(visible, p => p.id), expected, 'Keep all other entries in chronological order');
assert.equal(posts.length, visible.length, 'The published catalogue contains only listed posts');
assert.equal(visible.find(p => p.id === 'the-torn-poster').date, '2026-10-09');
const reviews = posts.filter(p => p.topic === 'Hotel stay');
assert.equal(reviews.length, 5);
assert.ok(reviews.every(p => p.hotel && p.url.startsWith('/blog/')));
assert.ok(posts.filter(p => p.wpId).every(p => !p.svUrl));

const html = read('blog/index.html');
const staticUrls = Array.from(html.matchAll(/<h2><a href="([^"]+)"/g), match => match[1]);
assert.deepEqual(staticUrls, Array.from(visible, p => p.url), 'Static and scripted lists agree');
assert.equal(html.match(/data-blog-count[^>]*>(\d+) posts/)[1], String(visible.length));
assert.doesNotMatch(html, /\/blog\/elteknik\//);

const ignored = [
  { id: 81, link: wordpress + '/a', title: { rendered: 'Duplicate' }, date: '2025-11-17' },
  { id: 900, link: 'javascript:alert(1)' },
  { id: 901, link: 'https://other.example/a' },
  { id: 902, link: '/blog/elteknik/' }
];
// The archive supplies the real routes, without putting its articles back in Field Notes.
vm.runInNewContext(read('blog/elteknik/series.js'), context);
const lessons = window.ELTEKNIK_SERIES;
assert.equal(lessons.length, 5);
for (const lesson of lessons) {
  const slug = lesson.url.split('/').at(-2);
  for (const url of [lesson.url, lesson.svUrl]) {
    assert.ok(fs.existsSync(siteRoot + url + 'index.html'), 'Direct link remains available: ' + url);
    ignored.push({ id: ignored.length, link: url });
  }
  ignored.push({ id: ignored.length, link: wordpress + '/2026/09/23/' + slug + '/?from=feed' });
  ignored.push({ id: ignored.length, slug, link: wordpress + '/?p=' + ignored.length });
}
assert.deepEqual(merge([...posts, ...lessons], ignored).map(p => p.url), Array.from(visible, p => p.url),
  'Neither a cached catalogue nor a WordPress refresh may restore the series');

const refreshed = merge(posts, [
  { id: 999, link: wordpress + '/new', title: { rendered: '<b>New post</b>' },
    excerpt: { rendered: '<p>A new article</p>' }, date: '2026-10-28T12:00:00' },
  { id: 999, link: wordpress + '/new', title: { rendered: 'Duplicate' } }
]);
assert.equal(refreshed.length, visible.length + 1);
assert.equal(refreshed[2].title, 'New post');
assert.equal(refreshed.filter(p => p.wpId === 81).length, 1);
console.log('PASS: Field Notes chronology, static list, hotel links, WordPress merge and direct-only lesson URLs');
