import React from 'react';
import { Button, Avatar, Badge, Dropdown, Menu } from 'antd';
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  BellOutlined,
  SearchOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getUser, setUser } from '../../slices/userSlice';

const Header = ({ collapsed, toggleSidebar }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(getUser);

  const handleLogout = () => {
    dispatch(setUser(null));
    localStorage.clear();
    navigate('/login');
  }

  // Menu items for the dropdown
  const menuItems = (
    <Menu>
      {/* <Menu.Item
        key="profile"
        icon={<SettingOutlined style={{ fontSize: '16px' }} />}
        onClick={() => navigate('/profile')} // Navigate to /profile
      >
        Profile
      </Menu.Item> */}
      <Menu.Item
        key="logout"
        icon={<LogoutOutlined style={{ fontSize: '16px' }} />}
        onClick={handleLogout}
      >
        Logout
      </Menu.Item>
    </Menu>
  );

  return (
    <div className="bg-white flex justify-between items-center px-4 py-3 shadow-md">
      <Button
        className="text-lg"
        type="text"
        onClick={toggleSidebar}
        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
      />

      <div className="flex items-center space-x-6">
        <Badge count={12}>
          <BellOutlined style={{ fontSize: '20px' }} />
        </Badge>
        <SettingOutlined style={{ fontSize: '20px' }} />

        {/* Dropdown for Avatar */}
        <Dropdown overlay={menuItems} trigger={['hover']}>
          <div className="flex items-center space-x-2 cursor-pointer">
            <Avatar icon={<UserOutlined />} />
            <span className="font-semibold">{user?.name || user?.email?.split("@")?.[0] || "User"}</span>
          </div>
        </Dropdown>
      </div>
    </div>
  );
};

export default Header;