import React, { useState } from "react";
import {
  selectorOfColorTheme,
  setColorThemeReducer,
} from "../slices/userSlice";
import { useDispatch, useSelector } from "react-redux";
import RecomendedTheme from "../Components/ThemeComponent/RecomendedTheme";

const ThemeSelector = () => {
  const dispatch = useDispatch();
  const colors = useSelector(selectorOfColorTheme);
  const [selectedTheme, setSelectedTheme] = useState(null);

  const setColorOnDoc = (colors) => {
    const root = document.documentElement;
    Object.entries(colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}-color`, value);
    });
  };

  const handleThemeSelect = (theme) => {
    setSelectedTheme(theme);
    dispatch(setColorThemeReducer(theme.colors));
    setColorOnDoc(theme.colors);
  };

  const handleSave = () => {
    if (selectedTheme) {
      localStorage.setItem("colors", JSON.stringify(selectedTheme.colors));
      alert("Theme saved successfully!");
    } else {
      alert("Please select a theme to save.");
    }
  };

  return (
    <div className="flex justify-center mb-3">
        <RecomendedTheme
            handleSave={handleSave}
            handleThemeSelect={handleThemeSelect}
            selectedTheme={selectedTheme}
        />
    </div>
  );
};

export default ThemeSelector;
