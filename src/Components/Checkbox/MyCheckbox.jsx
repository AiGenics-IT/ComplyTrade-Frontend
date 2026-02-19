import { ConfigProvider, Checkbox } from 'antd';

const themeConfig = {
  components: {
    Checkbox: {
      colorPrimary: 'rgb(var(--primary-color))',
      colorPrimaryHover: 'rgb(var(--tertiary-color))',
      colorPrimaryBorder: 'rgb(var(--primary-color))',
    },
  },
};

const MyCheckbox = ({ className = '', ...rest }) => (
  <ConfigProvider theme={themeConfig}>
    <Checkbox className={className} {...rest} />
  </ConfigProvider>
);

export default MyCheckbox;
