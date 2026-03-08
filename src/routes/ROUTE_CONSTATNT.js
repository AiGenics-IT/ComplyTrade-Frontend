import ChecklistPage from "../Pages/CheckListPage";
import CheckListPage2 from "../Pages/CheckListPage2";
import ComplianceRulesPage from "../Pages/ComplianceRulesPage";
import Dashboard from "../Pages/Dashboard";
import CreateNewProject from "../Pages/NewProjectPage";
import ProjectDetailsPage from "../Pages/ProjectDetailsPage";
import Projects from "../Pages/Projects";
import SupportAndHelp from "../Pages/SupportAndHelp";
import SystemSetting from "../Pages/SystemSetting";
import ThemeSelector from "../Pages/ThemeSelectorPage";
import UserManagementPage from "../Pages/UserManagementPage";
import { ADMIN_ROLE, USER_ROLE } from "../utils/roles";


export const DASHBOARD_PATH = "/";
export const THEME_PATH = "/theme";
export const SUPPORT_AND_HELP_PATH = "/support-and-help";
export const PROJECTS_PATH = "/projects";
export const PROJECT_DETAILS_PATH = "/projects/:jobId";
export const SYSTEM_SETTING_PATH = "/system-setting";
export const NEW_PROJECT_PATH = "/new-project";
export const CHECKLIST_PATH = "/:jobId/checklist";
export const COMPLIANCE_RULES_PATH = "/compliance-rules";
export const USER_MANAGEMENT_PATH = "/user-management";


const ROUTES = [
  {
    id: DASHBOARD_PATH,
    path: DASHBOARD_PATH,
    Component: Dashboard,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: SUPPORT_AND_HELP_PATH,
    path: SUPPORT_AND_HELP_PATH,
    Component: SupportAndHelp,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: PROJECTS_PATH,
    path: PROJECTS_PATH,
    Component: Projects,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: SYSTEM_SETTING_PATH,
    path: SYSTEM_SETTING_PATH,
    Component: SystemSetting,
    allowedRoles: [ADMIN_ROLE],
  },
  {
    id: NEW_PROJECT_PATH,
    path: NEW_PROJECT_PATH,
    Component: CreateNewProject,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: PROJECT_DETAILS_PATH,
    path: PROJECT_DETAILS_PATH,
    Component: ProjectDetailsPage,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: CHECKLIST_PATH,
    path: CHECKLIST_PATH,
    Component: CheckListPage2,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: COMPLIANCE_RULES_PATH,
    path: COMPLIANCE_RULES_PATH,
    Component: ComplianceRulesPage,
    allowedRoles: [ADMIN_ROLE, USER_ROLE],
  },
  {
    id: USER_MANAGEMENT_PATH,
    path: USER_MANAGEMENT_PATH,
    Component: UserManagementPage,
    allowedRoles: [ADMIN_ROLE],
  },
  {
    id: THEME_PATH,
    path: THEME_PATH,
    Component: ThemeSelector,
    allowedRoles: [ADMIN_ROLE],
  },
]

export default ROUTES