/**
 * Copy UI assets (HTML, CSS) to dist folder
 */

const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../src/ui');
const distDir = path.join(__dirname, '../dist/ui');

// Create dist/ui directory if it doesn't exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Copy HTML file
fs.copyFileSync(
  path.join(srcDir, 'index.html'),
  path.join(distDir, 'index.html')
);

// Copy CSS file
fs.copyFileSync(
  path.join(srcDir, 'styles.css'),
  path.join(distDir, 'styles.css')
);

console.log('UI assets copied successfully');
