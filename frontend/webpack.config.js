import HtmlWebpackPlugin from "html-webpack-plugin";
import path from "node:path";
import webpack from "webpack";

const { ModuleFederationPlugin } = webpack.container;

const mode = process.env.DEV_LAB_MODE || "production";
const port = Number(process.env.DEV_LAB_PORT || 3005);
const moduleName = process.env.DEV_LAB_MODULE_NAME || "mfe-routine-rpg";
const apiUrl = process.env.DEV_LAB_API_URL || "http://127.0.0.1:8090";

export default {
  mode,
  entry: "./src/index.js",
  output: {
    filename: "main.[contenthash].js",
    path: path.resolve(process.cwd(), "dist"),
    publicPath: "auto",
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.css$/i,
        type: "asset/source",
      },
    ],
  },
  devServer: {
    host: "0.0.0.0",
    port,
    historyApiFallback: true,
    hot: false,
    liveReload: true,
    headers: { "Access-Control-Allow-Origin": "*" },
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./public/index.html",
      publicPath: "/",
      chunks: ["main"],
    }),
    new ModuleFederationPlugin({
      name: moduleName.replaceAll("-", "_"),
      filename: "remoteEntry.js",
      exposes: {
        "./RoutineApp": "./src/bootstrap.js",
      },
    }),
    new webpack.DefinePlugin({
      "process.env.DEV_LAB_API_URL": JSON.stringify(apiUrl),
      "process.env.DEV_LAB_MODULE_NAME": JSON.stringify(moduleName),
    }),
  ],
};
