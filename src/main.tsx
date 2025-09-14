import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Initialize iOS compatibility optimizations
import { optimizeForIOS } from './utils/iosCompatibility';
import { initVersionCheck } from './utils/forceUpdate';

// Apply optimizations and version checking
if (typeof window !== 'undefined') {
  optimizeForIOS();
  initVersionCheck();
}

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
} else {
  console.error("Root element not found!");
}
