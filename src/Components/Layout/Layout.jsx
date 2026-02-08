import { useState } from 'react';
import { Layout } from 'antd';
import Sidebar from './SideBar';

const { Content } = Layout;

const MainLayout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(true);

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <Layout style={{ height: '100vh' }}>
      {/* Sidebar */}
      <Sidebar collapsed={collapsed} toggleSidebar={toggleSidebar} />

      {/* Main Layout */}
      <Layout className="site-layout">
        {/* Content */}
        <Content className="relative p-4 overflow-y-auto">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;