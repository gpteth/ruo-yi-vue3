import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import createVitePlugins from './vite/plugins'

const baseUrl = 'http://localhost:8080' // 后端接口

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd())
  const { VITE_APP_ENV } = env
  return {
    // 部署生产环境和开发环境下的URL。
    // 默认情况下，vite 会假设你的应用是被部署在一个域名的根路径上
    // 例如 https://www.ruoyi.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.ruoyi.vip/admin/，则设置 baseUrl 为 /admin/。
    base: VITE_APP_ENV === 'production' ? '/' : '/',
    plugins: createVitePlugins(env, command === 'build'),
    resolve: {
      // https://cn.vitejs.dev/config/#resolve-alias
      alias: {
        // 设置路径
        '~': path.resolve(__dirname, './'),
        // 设置别名
        '@': path.resolve(__dirname, './src')
      },
      // https://cn.vitejs.dev/config/#resolve-extensions
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    },
    // 打包配置
    build: {
      // https://vite.dev/config/build-options.html
      sourcemap: command === 'build' ? false : 'inline',
      outDir: 'dist',
      assetsDir: 'assets',
      chunkSizeWarningLimit: 2000,
      rollupOptions: {
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]'
        }
      }
    },
    // vite 相关配置
    server: {
      port: 8081,
      host: true,
      open: true,
      proxy: {
        // 这里我们使用 env.VITE_APP_BASE_API 来获取 '/prod-api'，使其更具动态性
        [env.VITE_APP_BASE_API]: {
          target: baseUrl, // 代理目标，即你的 Rust 后端地址 http://localhost:8080
          changeOrigin: true,
          // 路径重写是可选的，但 RuoYi-Vue3 的设计通常需要它。
          // 它的作用是：前端请求 /prod-api/login，代理转发时会变成 /prod-api/login
          // 如果你的 Rust 后端路由就是 /prod-api/login，则不需要 rewrite
          // 如果你的 Rust 后端路由是 /login，则需要 rewrite
          // 根据你的 Rust 项目结构，你的后端路由是 /prod-api/login，所以不需要 rewrite
          // rewrite: (p) => p.replace(new RegExp('^' + env.VITE_APP_BASE_API), '')
        },

        // https://cn.vitejs.dev/config/#server-proxy
        // '/dev-api': {
        //   target: baseUrl,
        //   changeOrigin: true,
        //   rewrite: (p) => p.replace(/^\/dev-api/, '/prod-api/')
        // },

        '/OrderSystem': {
          target: baseUrl, // 代理到Rust后端的目标路径
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/OrderSystem/, '')
        },
        '/OrderSystem_utils': {
          target: baseUrl, // 代理到Rust后端的目标路径
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/OrderSystem_utils/, '/prod-api/OrderSystem_utils')
        },
         // springdoc proxy
         '^/v3/api-docs/(.*)': {
          target: baseUrl,
          changeOrigin: true,
        }
      }
    },
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: 'internal:charset-removal',
            AtRule: {
              charset: (atRule) => {
                if (atRule.name === 'charset') {
                  atRule.remove()
                }
              }
            }
          }
        ]
      }
    }
  }
})
