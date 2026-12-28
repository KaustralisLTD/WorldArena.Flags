const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Simulate the legacy static exports where DOMContentLoaded can precede
// hydration. The route announcer is mounted in a Pages Router effect.
for (const app of ['web', 'capital']) {
  const script = fs.readFileSync(require.resolve('../../' + app + '/public/worldarena-social-links.v2.js'), 'utf8');
  test(app + ' waits for hydration and adds only missing footer links', () => {
    let mounted = false;
    const observers = new Set();
    class MutationObserver {
      constructor(callback) { this.callback = callback; }
      observe() { observers.add(this); }
      disconnect() { observers.delete(this); }
    }
    const notify = () => [...observers].forEach(observer => observer.callback());
    const links = [{href: 'https://www.instagram.com/worldarena.games'}];
    const footer = {
      style: {},
      querySelectorAll: () => links,
      append: group => links.push(...group.children)
    };
    const document = {
      readyState: 'interactive',
      body: {},
      getElementById: id => id === '__NEXT_DATA__',
      querySelector: selector => selector === 'next-route-announcer' && mounted,
      querySelectorAll: selector => selector === 'footer' ? [footer] : [],
      createElement: () => ({
        style: {}, dataset: {}, children: [], setAttribute() {},
        append(child) { this.children.push(child); }
      })
    };
    vm.runInNewContext(script, {document, MutationObserver, requestAnimationFrame: fn => fn()});
    notify();
    assert.deepEqual(footer.style, {});
    assert.equal(links.length, 1);
    mounted = true;
    notify();
    assert.equal(links.length, 4);
    notify();
    assert.equal(links.length, 4);
    assert.equal(observers.size, 1);
  });
}
