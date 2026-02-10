import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ProtectedRoute } from "./ProtectedRoute";
import { useEffect } from "react";
import { getUser } from "../slices/userSlice";
import ROUTES from "./ROUTE_CONSTATNT";
import SignIn from "../Pages/Login";
import NotFoundPage from "../Pages/NotFoundPage";


const AllRoutes = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(getUser);

  useEffect(() => {
    console.log(user, "userrrr:acnajncsjcn");
    if (!user && location?.pathname !== "/login") {
      navigate("/login");
    }
  }, []);

  return (
    <Routes>
      <Route index path={`/login`} element={<SignIn />} />
      {user && ROUTES?.map(({ path, Component, allowedRoles, }, index) => {
        if (allowedRoles.includes(user?.role)) {
          return (
            <Route key={path + index} path={path} element={
              <ProtectedRoute isLoggedIn={!!user}>
                <Component />
              </ProtectedRoute>
            } />
          )
        }
        return null;
      }
      )}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AllRoutes;