import React from 'react';
import { createRoot } from 'react-dom/client';
import '@ibm/plex-sans/css/ibm-plex-sans-default.min.css';
import '@ibm/plex-mono/fonts/split/woff2/IBMPlexMono-Regular.css';   // the Results figures, as on ibm.com (the browser fetches only the subsets it uses)
import './styles/index.scss';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
