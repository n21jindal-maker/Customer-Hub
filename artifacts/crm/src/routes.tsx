import { Switch, Route } from "wouter";
import { Layout } from "@/components/layout";
import DashboardPage from "@/pages/dashboard";
import ContactsPage from "@/pages/contacts";
import ContactDetailPage from "@/pages/contact-detail";
import CompaniesPage from "@/pages/companies";
import CompanyDetailPage from "@/pages/company-detail";
import DealsPage from "@/pages/deals";
import DealDetailPage from "@/pages/deal-detail";
import NotFound from "@/pages/not-found";

export function AppRoutes() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/contacts" component={ContactsPage} />
        <Route path="/contacts/:id" component={ContactDetailPage} />
        <Route path="/companies" component={CompaniesPage} />
        <Route path="/companies/:id" component={CompanyDetailPage} />
        <Route path="/deals" component={DealsPage} />
        <Route path="/deals/:id" component={DealDetailPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}
