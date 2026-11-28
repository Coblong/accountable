import { Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { ContactPage } from "./pages/contacts/ContactPage";
import { ContactsPage } from "./pages/contacts/ContactsPage";
import { ActivityPage } from "./pages/dashboard/ActivityPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { DealPage } from "./pages/deals/DealPage";
import { DealsPage } from "./pages/deals/DealsPage";
import { OrganizationPage } from "./pages/organizations/OrganizationPage";
import { OrganizationsPage } from "./pages/organizations/OrganizationsPage";
import { PipelinePage } from "./pages/pipeline/PipelinePage";

function PageNotFound() {
  return (
    <div className="page">
      <div className="panel not-found">
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>There's no page here.</h1>
        <a href="/">Go to the dashboard</a>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="deals" element={<DealsPage />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="organisations" element={<OrganizationsPage />} />
        <Route path="organisations/:id" element={<OrganizationPage />} />
        <Route path="*" element={<PageNotFound />} />
      </Route>
    </Routes>
  );
}
