import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// KHÔNG dùng build.rollupOptions.output.manualChunks ở đây — đã thử nghiệm
// (xem báo cáo commit "perf: khoi phuc code splitting"): bất kỳ cách gán
// 'three'/'@react-three/*' vào một manualChunks đặt tên riêng nào cũng khiến
// Rollup gộp luôn 'react'/'react-dom' (và helper import() nội bộ của Vite)
// vào CHUNG chunk đó, rồi chunk mục (index) lại import tĩnh từ chunk đó —
// biến chunk "vendor" lẽ ra chỉ tải khi vào bàn 3D thành tải NGAY khi mở
// trang, phá hỏng toàn bộ mục đích code splitting (đã đo: three-vendor
// 1,107 kB/gzip 307 kB bị modulepreload thẳng trong <head>).
//
// Không cấu hình manualChunks, Rollup tự tách theo đúng biên dynamic
// import() của `lazy(() => import('./scene3d/GameBoard3D'))` trong
// Board.tsx: mọi thứ chỉ dùng bên trong GameBoard3D (three, @react-three/
// fiber, @react-three/drei, Dice3D, Token3D...) rơi đúng vào chunk lazy đó,
// còn lại (react, react-dom, socket.io-client, toàn bộ UI lobby) nằm ở
// chunk vào-lần-đầu — đã xác nhận bằng cách đọc dist/index.html: không có
// modulepreload chunk GameBoard3D, và index chunk chỉ có `import(...)`
// động, không có `import ... from` tĩnh trỏ vào chunk đó.
export default defineConfig({
  plugins: [react()],
})
