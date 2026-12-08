import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SplashScreen } from './SplashScreen';
import { getRootElement } from './root';

createRoot(getRootElement()).render(
  <StrictMode>
    <SplashScreen />
  </StrictMode>
);
