import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './explorer3d.css';
import { Explorer3DApp } from './Explorer3DApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Explorer3DApp />
  </StrictMode>
);
