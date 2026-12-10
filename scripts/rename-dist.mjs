// Zmienia nazwę dist/index.html na dist/grafik-hybrydowy.html, zostawiając index.html dla Netlify.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/grafik-hybrydowy.html');
console.log('Gotowe: dist/grafik-hybrydowy.html');
