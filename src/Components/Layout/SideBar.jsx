import React, { useEffect, useState } from "react";
import { Layout, Menu, Button, Avatar } from "antd";
import {
    BgColorsOutlined,
    LogoutOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    UserOutlined,
    ProjectOutlined,
    SettingOutlined,
    CustomerServiceOutlined,
    DashboardOutlined,
    FundProjectionScreenOutlined,
    SafetyCertificateOutlined,
    TeamOutlined,
} from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
    DASHBOARD_PATH,
    NEW_PROJECT_PATH,
    PROJECTS_PATH,
    SUPPORT_AND_HELP_PATH,
    SYSTEM_SETTING_PATH,
    THEME_PATH,
    COMPLIANCE_RULES_PATH,
    USER_MANAGEMENT_PATH,
} from "../../routes/ROUTE_CONSTATNT";

import { getUser, setUser } from "../../slices/userSlice";
import { ADMIN_ROLE, USER_ROLE } from "../../utils/roles";
// import ComplyTradeLogo from "../../assets/comply_trade.svg";
import ComplyTradeLogo from "../../utils/ComplyTradeLogo";

const { Sider } = Layout;

const MENU_ITEMS = [
  {
    key: DASHBOARD_PATH,
    Icon: DashboardOutlined,
    title: "Dashboard",
    visible: [ADMIN_ROLE, USER_ROLE],
  },
  {
    key: PROJECTS_PATH,
    Icon: ProjectOutlined,
    title: "Projects",
    visible: [ADMIN_ROLE, USER_ROLE],
  },
  {
    key: NEW_PROJECT_PATH,
    Icon: FundProjectionScreenOutlined,
    title: "Create Projects",
    visible: [ADMIN_ROLE, USER_ROLE],
  },
  {
    key: COMPLIANCE_RULES_PATH,
    Icon: SafetyCertificateOutlined,
    title: "Compliance Rules",
    visible: [ADMIN_ROLE, USER_ROLE],
  },
  {
    key: USER_MANAGEMENT_PATH,
    Icon: TeamOutlined,
    title: "User Management",
    visible: [ADMIN_ROLE],
  },
  {
    key: SYSTEM_SETTING_PATH,
    Icon: SettingOutlined,
    title: "System Setting",
    visible: [ADMIN_ROLE],
  },
  {
    key: SUPPORT_AND_HELP_PATH,
    Icon: CustomerServiceOutlined,
    title: "Support and Help",
    visible: [ADMIN_ROLE, USER_ROLE],
  },
//   {
//     key: THEME_PATH,
//     Icon: BgColorsOutlined,
//     title: "App Theme",
//     visible: [ADMIN_ROLE, USER_ROLE],
//   },
];


const Sidebar = ({ collapsed, toggleSidebar }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const user = useSelector(getUser);
    const location = useLocation();
    const [selectedKey, setSelectedKey] = useState("1");

    const handleMenuClick = (e) => {
        setSelectedKey(e.key);
        navigate(e.key);
    };

    const handleLogout = () => {
        dispatch(setUser(null));
        navigate("/login");
    };

    useEffect(() => {
        const key = location.pathname;
        if (key !== selectedKey) {
            setSelectedKey(key);
        }
    }, [location.pathname]);

    return (
        <Sider
            trigger={null}
            collapsible
            collapsed={collapsed}
            style={{
                background: "rgb(var(--primary-color))",
                color: "var(--text-color)",
                minHeight: "100vh",
                position: "relative",
                overflow: "hidden",
            }}
        >
            {/* ── HEADER: logo / collapse toggle ── */}
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: collapsed ? "center" : "space-between",
                    padding: collapsed ? "16px 0" : "16px 16px",
                    height: 64,
                    flexShrink: 0,
                }}
            >
                {collapsed ? (
                    // collapsed → only the unfold icon
                    <Button
                        type="text"
                        icon={<MenuUnfoldOutlined />}
                        onClick={toggleSidebar}
                        style={{ color: "white", fontSize: 18, padding: 0 }}
                    />
                ) : (
                    <>
                        {/* logo */}
                        {/* <img
                            src={ComplyTradeLogo}
                            alt="Comply Trade"
                            style={{ height: 36, width: "auto", display: "block" }}
                        /> */}
                        <ComplyTradeLogo
                            primaryColor="rgb(var(--primary-text-color))"
                            polygonFill="rgb(var(--tertiary-color))"
                            tertiaryColor="rgb(var(--primary-text-color))"
                            tertiaryTextColor="rgb(var(--primary-text-color))"
                            checkBg="rgb(var(--tertiary-color))"
                            checkStroke="rgb(var(--primary-text-color))"
                            polygonOpacity={0.88}
                        />
                        {/* fold button on the right */}
                        <Button
                            type="text"
                            icon={<MenuFoldOutlined />}
                            onClick={toggleSidebar}
                            style={{ color: "white", fontSize: 18, padding: 0 }}
                        />
                    </>
                )}
            </div>

            {/* ── MENU ── */}
            <Menu
                theme="dark"
                mode="inline"
                selectedKeys={[selectedKey]}
                onClick={handleMenuClick}
                style={{
                    background: "transparent",
                    paddingBottom: 80, // space so menu doesn't hide behind the absolute card
                }}
            >
                {MENU_ITEMS.filter(({ visible }) =>
                    visible.includes(user?.role)
                ).map(({ Icon, key, title }) => (
                    <Menu.Item 
                        key={key} 
                        icon={<Icon />}
                        className={selectedKey == key ? '!text-textPrimary': ''}
                    >
                        {title}
                    </Menu.Item>
                ))}
            </Menu>

            <div
                style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: collapsed ? "10px 8px" : "10px 16px",
                    background: "rgba(0,0,0,0.2)",
                    borderTop: "1px solid rgba(255,255,255,0.1)",
                }}
            >
                {collapsed ? (
                    // compact: avatar + logout icon stacked
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                        <Avatar
                            size={32}
                            icon={<UserOutlined />}
                            style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}
                        >
                            {user?.name?.charAt(0).toUpperCase()}
                        </Avatar>
                        <Button
                            type="text"
                            size="small"
                            icon={<LogoutOutlined />}
                            onClick={handleLogout}
                            style={{ color: "rgba(255,255,255,0.7)", padding: 0 }}
                        />
                    </div>
                ) : (
                    // expanded: avatar + name + logout in a row
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Avatar
                            size={34}
                            icon={<UserOutlined />}
                            style={{ background: "rgba(255,255,255,0.2)", color: "#fff", flexShrink: 0 }}
                        >
                            {user?.name?.charAt(0).toUpperCase()}
                        </Avatar>
                        <span
                            style={{
                                color: "#fff",
                                fontSize: 14,
                                fontWeight: 600,
                                flex: 1,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                            }}
                        >
                            {user?.name}
                        </span>
                        <Button
                            type="text"
                            size="small"
                            title="Logout"
                            icon={<LogoutOutlined />}
                            onClick={handleLogout}
                            style={{ color: "rgba(255,255,255,0.7)", padding: 0, flexShrink: 0 }}
                        />
                    </div>
                )}
            </div>
        </Sider>
    );
};

export default Sidebar;





// import React, { useEffect, useState } from "react";
// import { Layout, Menu, Button, Avatar } from "antd";
// import {
//     BgColorsOutlined,
//     LogoutOutlined,
//     MenuFoldOutlined,
//     MenuUnfoldOutlined,
//     UserOutlined,
//     ProjectOutlined,
//     SettingOutlined,
//     CustomerServiceOutlined,
//     DashboardOutlined,
//     FundProjectionScreenOutlined,
// } from "@ant-design/icons";
// import { useLocation, useNavigate } from "react-router-dom";
// import { useSelector, useDispatch } from "react-redux";
// import {
//     DASHBOARD_PATH,
//     NEW_PROJECT_PATH,
//     PROJECTS_PATH,
//     SUPPORT_AND_HELP_PATH,
//     SYSTEM_SETTING_PATH,
//     THEME_PATH,
// } from "../../routes/ROUTE_CONSTATNT";

// import { getUser, setUser } from "../../slices/userSlice";
// import { ADMIN_ROLE, USER_ROLE } from "../../utils/roles";
// import ComplyTradeLogo from "../../assets/comply_trade.svg";

// const { Sider } = Layout;

// const MENU_ITEMS = [
//   {
//     key: DASHBOARD_PATH,
//     Icon: DashboardOutlined,
//     title: "Dashboard",
//     visible: [ADMIN_ROLE, USER_ROLE],
//   },
//   {
//     key: PROJECTS_PATH,
//     Icon: ProjectOutlined,
//     title: "Projects",
//     visible: [ADMIN_ROLE, USER_ROLE],
//   },
//   {
//     key: NEW_PROJECT_PATH,
//     Icon: FundProjectionScreenOutlined,
//     title: "Create Projects",
//     visible: [ADMIN_ROLE, USER_ROLE],
//   },
//   {
//     key: SYSTEM_SETTING_PATH,
//     Icon: SettingOutlined,
//     title: "System Setting",
//     visible: [ADMIN_ROLE],
//   },
//   {
//     key: SUPPORT_AND_HELP_PATH,
//     Icon: CustomerServiceOutlined,
//     title: "Support and Help",
//     visible: [ADMIN_ROLE],
//   },
// //   {
// //     key: THEME_PATH,
// //     Icon: BgColorsOutlined,
// //     title: "App Theme",
// //     visible: [ADMIN_ROLE, USER_ROLE],
// //   },
// ];


// const Sidebar = ({ collapsed, toggleSidebar }) => {
//     const navigate = useNavigate();
//     const dispatch = useDispatch();
//     const user = useSelector(getUser);
//     const location = useLocation();
//     const [selectedKey, setSelectedKey] = useState("1");

//     const handleMenuClick = (e) => {
//         setSelectedKey(e.key);
//         navigate(e.key);
//     };

//     const handleLogout = () => {
//         dispatch(setUser(null));
//         navigate("/login");
//     };

//     useEffect(() => {
//         const key = location.pathname;
//         if (key !== selectedKey) {
//             setSelectedKey(key);
//         }
//     }, [location.pathname]);

//     return (
//         <Sider
//             trigger={null}
//             collapsible
//             collapsed={collapsed}
//             style={{
//                 background: "rgb(var(--primary-color))",
//                 color: "var(--text-color)",
//                 minHeight: "100vh",
//                 position: "relative",
//                 overflow: "hidden",
//             }}
//         >
//             {/* ── HEADER: logo / collapse toggle ── */}
//             <div
//                 style={{
//                     display: "flex",
//                     alignItems: "center",
//                     justifyContent: collapsed ? "center" : "space-between",
//                     padding: collapsed ? "16px 0" : "16px 16px",
//                     height: 64,
//                     flexShrink: 0,
//                 }}
//             >
//                 {collapsed ? (
//                     // collapsed → only the unfold icon
//                     <Button
//                         type="text"
//                         icon={<MenuUnfoldOutlined />}
//                         onClick={toggleSidebar}
//                         style={{ color: "white", fontSize: 18, padding: 0 }}
//                     />
//                 ) : (
//                     <>
//                         {/* logo */}
//                         <img
//                             src={ComplyTradeLogo}
//                             alt="Comply Trade"
//                             style={{ height: 36, width: "auto", display: "block" }}
//                         />
//                         {/* fold button on the right */}
//                         <Button
//                             type="text"
//                             icon={<MenuFoldOutlined />}
//                             onClick={toggleSidebar}
//                             style={{ color: "white", fontSize: 18, padding: 0 }}
//                         />
//                     </>
//                 )}
//             </div>

//             {/* ── MENU ── */}
//             <Menu
//                 theme="dark"
//                 mode="inline"
//                 selectedKeys={[selectedKey]}
//                 onClick={handleMenuClick}
//                 style={{
//                     background: "transparent",
//                     paddingBottom: 80, // space so menu doesn't hide behind the absolute card
//                 }}
//             >
//                 {MENU_ITEMS.filter(({ visible }) =>
//                     visible.includes(user?.role)
//                 ).map(({ Icon, key, title }) => (
//                     <Menu.Item key={key} icon={<Icon />} className="!text-textPrimary">
//                         {title}
//                     </Menu.Item>
//                 ))}
//             </Menu>

//             <div
//                 style={{
//                     position: "absolute",
//                     bottom: 0,
//                     left: 0,
//                     right: 0,
//                     padding: collapsed ? "10px 8px" : "10px 16px",
//                     background: "rgba(0,0,0,0.2)",
//                     borderTop: "1px solid rgba(255,255,255,0.1)",
//                 }}
//             >
//                 {collapsed ? (
//                     // compact: avatar + logout icon stacked
//                     <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
//                         <Avatar
//                             size={32}
//                             icon={<UserOutlined />}
//                             style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}
//                         >
//                             {user?.name?.charAt(0).toUpperCase()}
//                         </Avatar>
//                         <Button
//                             type="text"
//                             size="small"
//                             icon={<LogoutOutlined />}
//                             onClick={handleLogout}
//                             style={{ color: "rgba(255,255,255,0.7)", padding: 0 }}
//                         />
//                     </div>
//                 ) : (
//                     // expanded: avatar + name + logout in a row
//                     <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//                         <Avatar
//                             size={34}
//                             icon={<UserOutlined />}
//                             style={{ background: "rgba(255,255,255,0.2)", color: "#fff", flexShrink: 0 }}
//                         >
//                             {user?.name?.charAt(0).toUpperCase()}
//                         </Avatar>
//                         <span
//                             style={{
//                                 color: "#fff",
//                                 fontSize: 14,
//                                 fontWeight: 600,
//                                 flex: 1,
//                                 whiteSpace: "nowrap",
//                                 overflow: "hidden",
//                                 textOverflow: "ellipsis",
//                             }}
//                         >
//                             {user?.name}
//                         </span>
//                         <Button
//                             type="text"
//                             size="small"
//                             title="Logout"
//                             icon={<LogoutOutlined />}
//                             onClick={handleLogout}
//                             style={{ color: "rgba(255,255,255,0.7)", padding: 0, flexShrink: 0 }}
//                         />
//                     </div>
//                 )}
//             </div>
//         </Sider>
//     );
// };

// export default Sidebar;