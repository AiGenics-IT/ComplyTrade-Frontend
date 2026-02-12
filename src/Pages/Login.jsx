import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Form, Input, Spin, message } from "antd";
import { getUser, setUser, } from "../slices/userSlice";
import Button from "../Components/Button/MyButton";
// import ComplyTradeLogo from '../assets/comply_trade.svg'
import ComplyTradeLogo from '../utils/ComplyTradeLogo';
import sideImage1 from '../assets/login-1.avif'
import sideImage2 from '../assets/login-3.png'
import { ADMIN_ROLE, USER_ROLE } from "../utils/roles";
import { PROJECTS_PATH } from "../routes/ROUTE_CONSTATNT";

const DUMMY_USER = [
    { email: 'admin@complytrade.com', password: 'admin123', role: ADMIN_ROLE, name: 'Azhar Naeem' },
    { email: 'user@complytrade.com', password: 'user1234', role: USER_ROLE, name: 'Alqama Shuja' },
]

const SignIn = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const user = useSelector(getUser);

  const validateMessages = {
    required: "${label} is required!",
    types: {
      number: "${label} is not a valid number!",
    },
    number: {
      range: "${label} must be between ${min} and ${max}",
    },
  };


  const onSubmit = ({ email, password }) => {
    // setIsLoading(true);
    console.log({ email, password });
    const user = DUMMY_USER.find(u => u.email === email && u.password === password);
    if (user) {
      dispatch(setUser(user));
      navigate("/");
    } else {
      message.error("Invalid credentials!");
    }
  };

  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, []);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div
        className="flex-1 bg-cover bg-center"
        style={{ backgroundImage: `url(${sideImage2})` }}
      ></div>
      <div className="flex-1 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8 bg-gradient-to-tr from-secondary to-tertiary">
        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-background py-8 px-4 shadow-2xl border border-primary sm:rounded-lg sm:px-10">
            <div className="flex justify-center mb-5">
              {/* <img src={ComplyTradeLogo} /> */}
              <ComplyTradeLogo borderOpacity={0.55} />
            </div>
            <Form validateMessages={validateMessages} onFinish={onSubmit}>
              <div>
                <Form.Item
                  size="large"
                  name="email"
                  rules={[{ required: true, type: 'email' }]}
                  label={
                    <span className="text-gray-800 font-medium">Email</span>
                  }
                  labelCol={{ span: 24 }}
                  wrapperCol={{ span: 24 }}
                >
                  <div className="rounded-lg">
                    <Input
                      size="large"
                      placeholder="Enter Email"
                      style={{ borderRadius: "5px" }}
                    />
                  </div>
                </Form.Item>
              </div>
              <div>
                <Form.Item
                  name="password"
                  size="large"
                  rules={[{ required: true, min: 6 }]}
                  label={
                    <span className="text-gray-800 font-medium">Password</span>
                  }
                  labelCol={{ span: 24 }}
                  wrapperCol={{ span: 24 }}
                >
                  <div className="rounded-lg">
                    <Input.Password
                      size="large"
                      placeholder="Enter password"
                      style={{ borderRadius: "5px" }}
                    />
                  </div>
                </Form.Item>
              </div>
              <div className="flex items-center justify-between mt-8">
                <div className="flex items-center">
                  <a
                    href="#"
                    className="font-medium text-primary hover:text-tertiary"
                  >
                    Forgot your password?
                  </a>
                </div>
              </div>
              <div className="mt-3">
                <Button disabled={isLoading} className={`text-lg uppercase !w-full`}>
                  Sign in
                  {isLoading && <Spin color="#FFF" size={20} />}
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignIn;