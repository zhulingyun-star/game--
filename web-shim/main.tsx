import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './web.css';
import '../src/app.css';
import App from '../src/app';
import IndexPage from '../src/pages/index/index';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App>
      <IndexPage />
    </App>
  </StrictMode>
);
