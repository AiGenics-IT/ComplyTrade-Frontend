import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

const colorsTheme = {
  primary: '0 192 154',
  secondary: '166 218 216',
  tertiary: '0 124 123',
  background: '255 255 255',

  'primary-text': '255 255 255',
  'secondary-text': '0 192 154',
  'tertiary-text': '0 79 78',
};

// Helper function to convert hex color to RGB space-separated format
const hexToRgb = (hex) => {
  if (!hex || typeof hex !== 'string') return null;
  // Remove # if present
  const cleanHex = hex.replace('#', '');
  // Convert to RGB
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `${r} ${g} ${b}`;
};

// Helper function to check if a color value is in hex format
const isHexColor = (value) => {
  return typeof value === 'string' && value.startsWith('#') && value.length === 7;
};

// Helper function to migrate old hex format colors to RGB format
const migrateColors = (colors) => {
  if (!colors || typeof colors !== 'object') return colorsTheme;
  
  const migrated = {};
  let needsMigration = false;
  
  Object.entries(colors).forEach(([key, value]) => {
    if (isHexColor(value)) {
      migrated[key] = hexToRgb(value);
      needsMigration = true;
    } else {
      migrated[key] = value;
    }
  });
  
  // If migration occurred, save the migrated colors back to localStorage
  if (needsMigration) {
    localStorage.setItem("colors", JSON.stringify(migrated));
  }
  
  return migrated;
};

// Load colors from localStorage and migrate if needed
const getInitialColors = () => {
  const storedColors = localStorage?.getItem("colors");
  if (!storedColors) return colorsTheme;
  
  try {
    const parsed = JSON.parse(storedColors);
    return migrateColors(parsed);
  } catch (error) {
    console.error("Error parsing colors from localStorage:", error);
    return colorsTheme;
  }
};

const initialState = {
  allUsers: [],
  isLoading: false,
  error: null,
  loggedInUser: JSON.parse(localStorage?.getItem("user") || null),
  colorTheme: getInitialColors(),
};


const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setColorThemeReducer: (state, action) => {
      state.colorTheme = action.payload;
    },
    setUser: (state, action) => {
        state.loggedInUser = action.payload;
        localStorage.setItem("user", JSON.stringify(action.payload));
    }
  },
  extraReducers: (builder) => {
    
  },
});

export const selectorOfAllUser = (state) => state.user.allUsers;
export const selectorOfColorTheme = (state) => state.user.colorTheme;
export const getUser = (state) => state.user.loggedInUser;

export const { setColorThemeReducer, setUser, } = userSlice.actions;
export default userSlice.reducer;
