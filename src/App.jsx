import { useSelector } from 'react-redux';
import './App.css'
import AllRoutes from './routes/AllRoutes';
import { selectorOfColorTheme } from './slices/userSlice';
import { useEffect } from 'react';


function App() {
  const colorsTheme = useSelector(selectorOfColorTheme);
  
  const setColorOnDoc = (colors) => {
    const root = document.documentElement;
    Object.entries(colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}-color`, value);
    });
  };

  useEffect(()=>{
    setColorOnDoc(colorsTheme);
  }, [colorsTheme])

  return (
    <>
      <AllRoutes />
    </>
  )
}

export default App