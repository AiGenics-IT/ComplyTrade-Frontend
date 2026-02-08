import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

const colorsTheme = {
  primary: '#009591',
  secondary: '#A6DAD8',
  tertiary: '#007C7B',
  background: '#FFFFFF',

  'primary-text': '#FFFFFF',
  'secondary-text': '#009591',
  'tertiary-text': '#004F4E',
};


const initialState = {
  allUsers: [],
  isLoading: false,
  error: null,
  loggedInUser: JSON.parse(localStorage?.getItem("user") || null),
  colorTheme: JSON.parse(localStorage?.getItem("colors") || JSON.stringify(colorsTheme)),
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
