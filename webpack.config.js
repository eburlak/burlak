const fs = require('fs');
const path = require('path');
const webpack = require('webpack');

const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const { version } = require('./package.json');

const isProduction = process.argv.some((arg) => arg.includes('production'));

const ROOT_DIR = __dirname;
const buildType = process.env.BUILD_TYPE || 'umd';
const buildTarget = process.env.BUILD_TARGET || 'app';

const PACKAGE_DIR = path.join(ROOT_DIR, 'src/package');
const modulesWithInternalFiles = ['Chart'];

const getModuleEntries = () => {
  const entries = {};

  fs.readdirSync(PACKAGE_DIR, { withFileTypes: true }).forEach((item) => {
    const { name } = path.parse(item.name);

    if (name === 'index') {
      return;
    }

    entries[name] = path.join(PACKAGE_DIR, item.name);

    if (!item.isDirectory() || modulesWithInternalFiles.includes(name)) {
      return;
    }

    fs.readdirSync(entries[name])
      .map((file) => path.parse(file).name)
      .filter((helper) => helper !== 'index')
      .forEach((helper) => {
        entries[`${name}/${helper}`] = path.join(entries[name], helper);
      });
  });

  return entries;
};

const getEntry = () => {
  if (buildTarget === 'app') {
    return { bundle: './src/app/index.ts' };
  }

  return {
    bundle: './src/package/index.ts',
    ...(buildType === 'commonjs2' && getModuleEntries()),
  };
};

const plugins = [];

if (isProduction) {
  plugins.push(new CleanWebpackPlugin());
}

if (buildTarget == 'app') {
  plugins.push(
    new webpack.HotModuleReplacementPlugin(),
    new webpack.DefinePlugin({ VERSION: JSON.stringify(version) }),
    new CopyWebpackPlugin({ patterns: ['./assets/preview.png'] }),
    new HtmlWebpackPlugin({
      template: './src/app/index.html',
      title: 'burlak - canvas charts and browser utilities',
    })
  );
}

module.exports = {
  plugins,
  entry: getEntry(),
  resolve: {
    extensions: ['.tsx', '.ts', '.js'],
  },
  output: {
    path: path.join(
      ROOT_DIR,
      buildTarget === 'package'
        ? buildType === 'umd'
          ? '/dist'
          : '/package'
        : '/docs'
    ),
    filename: '[name].js',
    libraryTarget: buildType,
    publicPath: isProduction ? './' : '/',
  },
  devtool: 'source-map',
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        },
      },
      {
        test: /\.ts$/,
        exclude: /node_modules/,
        use: ['babel-loader', 'ts-loader'],
      },
      {
        test: /\.(s[ac]|c)ss$/i,
        use: [
          'style-loader',
          'css-loader',
          'sass-loader',
          {
            loader: 'postcss-loader',
            options: {
              postcssOptions: {
                plugins: [['autoprefixer']],
              },
            },
          },
        ],
      },
    ],
  },
  devServer: {
    historyApiFallback: true,
    open: true,
    compress: true,
    hot: true,
    port: 8080,
  },
};
