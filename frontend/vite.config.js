import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const chefGifPath = path.resolve(__dirname, 'public/mascot/chef.gif');

// Vite configuration with React, Tailwind CSS v4, and automatic chef.gif detection
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Avoids a 404 network error in console when public/mascot/chef.gif is not added yet
    __HAS_CHEF_GIF__: JSON.stringify(fs.existsSync(chefGifPath)),
  },
});
