import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './pretendard.css';
import { App } from './App';
import { TooltipProvider } from './components/atoms/Tooltip';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <App />
    </TooltipProvider>
  </StrictMode>,
);
