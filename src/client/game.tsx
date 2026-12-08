import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { getRootElement } from './root';

createRoot(getRootElement()).render(
  <StrictMode>
    <App />
  </StrictMode>
);
