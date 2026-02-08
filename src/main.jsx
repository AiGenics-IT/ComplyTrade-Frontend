import './index.css'
import App from './App.jsx'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux';
import { store } from './store';
import { BrowserRouter as Router } from "react-router-dom";
import { StrictMode } from 'react';

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <Router>
      <StrictMode>
        <App />
      </StrictMode>
    </Router>
  </Provider>
)
