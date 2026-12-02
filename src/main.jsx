import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { ScanProvider } from './context/ScanningContext.jsx'
import { Provider } from 'react-redux'
import { store } from './redux/store.js'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ScanProvider>
      <Provider store={store}>
        <App />
      </Provider>
    </ScanProvider>
  </BrowserRouter>
)
