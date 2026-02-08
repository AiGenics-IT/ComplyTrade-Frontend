import { combineReducers, configureStore } from '@reduxjs/toolkit';
// import thunk from "redux-thunk";
import userSlice from './slices/userSlice';

const rootReducer = combineReducers({
    user: userSlice,
});


export const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({ serializableCheck: false })
});