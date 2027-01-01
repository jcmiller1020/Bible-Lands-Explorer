// Lets Node resolve the browser's "three/addons/..." imports to the three package.
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s.startsWith('three/addons/')) return n('three/examples/jsm/' + s.slice(13), c); return n(s, c); }`), import.meta.url);
