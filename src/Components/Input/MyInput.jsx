import { ConfigProvider, Input } from 'antd';

const themeConfig = {
  components: {
    Input: {
      activeBorderColor: 'rgb(var(--primary-color))',
      hoverBorderColor: 'rgb(var(--tertiary-color))',
      activeShadow: '0 0 0 2px rgba(var(--primary-color), 0.15)',
      colorPrimary: 'rgb(var(--primary-color))',
    },
  },
};

const MyInput = ({ className = '', ...rest }) => (
  <ConfigProvider theme={themeConfig}>
    <Input className={`rounded-lg ${className}`} {...rest} />
  </ConfigProvider>
);

const MyTextArea = ({ className = '', ...rest }) => (
  <ConfigProvider theme={themeConfig}>
    <Input.TextArea className={`rounded-lg ${className}`} {...rest} />
  </ConfigProvider>
);

const MySearch = ({ className = '', ...rest }) => (
  <ConfigProvider theme={themeConfig}>
    <Input.Search className={`rounded-lg ${className}`} {...rest} />
  </ConfigProvider>
);

const MyPassword = ({ className = '', ...rest }) => (
  <ConfigProvider theme={themeConfig}>
    <Input.Password className={`rounded-lg ${className}`} {...rest} />
  </ConfigProvider>
);

MyInput.TextArea = MyTextArea;
MyInput.Search = MySearch;
MyInput.Password = MyPassword;

export { MyTextArea, MySearch, MyPassword };
export default MyInput;
