import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({ plugins: [react(), VitePWA({ registerType: 'autoUpdate', manifest: { name: '공용 냉장고 반출입 관리 체계', short_name: '공용 냉장고', theme_color: '#0f172a', icons: [] } })] });

