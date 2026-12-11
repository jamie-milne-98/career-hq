import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { api } from './lib/api';
import { AppRoot } from './router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppRoot api={api} />
  </StrictMode>,
);
