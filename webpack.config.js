const path = require('path');

module.exports = [
  // Main process (Electron)
  {
    mode: 'development',
    entry: './src/electron-main.ts',
    target: 'electron-main',
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/
        }
      ]
    },
    resolve: {
      extensions: ['.ts', '.js']
    },
    output: {
      filename: 'electron-main.js',
      path: path.resolve(__dirname, 'dist'),
      libraryTarget: 'commonjs2'
    },
    devtool: 'source-map',
    externals: {
      'electron-store': 'commonjs2 electron-store'
    }
  },
  // Renderer process
  {
    mode: 'development',
    entry: './src/ui/renderer.ts',
    target: 'electron-renderer',
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/
        }
      ]
    },
    resolve: {
      extensions: ['.ts', '.js']
    },
    output: {
      filename: 'renderer.js',
      path: path.resolve(__dirname, 'dist/ui'),
      libraryTarget: 'commonjs2'
    },
    devtool: 'source-map'
  },
  // Node library (for testing and CLI)
  {
    mode: 'development',
    entry: './src/main.ts',
    target: 'node',
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/
        }
      ]
    },
    resolve: {
      extensions: ['.ts', '.js']
    },
    output: {
      filename: 'main.js',
      path: path.resolve(__dirname, 'dist'),
      libraryTarget: 'commonjs2'
    },
    devtool: 'source-map'
  }
];
